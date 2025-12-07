import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { createMCPClient } from "@/lib/mcp-client";
import { getAIConfig, getMCPConfig } from "@/lib/config";

// Initialize Anthropic client
function createAnthropicClient() {
  if (!process.env.ANTHROPIC_API_KEY) {
    throw new Error("Anthropic API key not configured");
  }
  return new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
  });
}

// Function to dynamically fetch available tools from MCP server
async function getAvailableTools(
  mcpClient: ReturnType<typeof createMCPClient>
): Promise<Anthropic.Tool[]> {
  try {
    const mcpTools = await mcpClient.listTools();

    // Convert MCP tools to Anthropic tool format
    return mcpTools.map((tool) => ({
      name: tool.name,
      description: tool.description || `Execute ${tool.name} tool`,
      input_schema: tool.inputSchema as Anthropic.Tool.InputSchema,
    }));
  } catch (error) {
    console.error("Error fetching tools from MCP server:", error);

    // Fallback to configured fallback tools if MCP server is unavailable
    const mcpConfig = getMCPConfig();
    return mcpConfig.fallbackTools.map((tool) => ({
      name: tool.name,
      description: tool.description,
      input_schema: tool.inputSchema as Anthropic.Tool.InputSchema,
    }));
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { message, conversationHistory = [], imageBase64 } = body;

    if (!message && !imageBase64) {
      return NextResponse.json(
        { error: "Message or image is required" },
        { status: 400 }
      );
    }

    const aiConfig = getAIConfig();

    const anthropic = createAnthropicClient();
    const mcpClient = createMCPClient("primary");

    // Fetch available tools dynamically from MCP server
    const availableTools = await getAvailableTools(mcpClient);

    // Build user content with optional image
    const userContent: Anthropic.Messages.ContentBlockParam[] = [];

    if (imageBase64) {
      userContent.push({
        type: "image",
        source: {
          type: "base64",
          media_type: "image/jpeg",
          data: imageBase64,
        },
      });
    }

    if (message) {
      userContent.push({
        type: "text",
        text: message,
      });
    }

    // Build conversation messages
    const messages: Anthropic.Messages.MessageParam[] = [
      ...conversationHistory,
      {
        role: "user",
        content: userContent,
      },
    ];

    const systemPrompt = aiConfig.systemPrompt;

    // Create a ReadableStream for streaming response
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();

        const sendEvent = (type: string, data: Record<string, unknown>) => {
          const eventData = `data: ${JSON.stringify({ type, data })}\n\n`;
          controller.enqueue(encoder.encode(eventData));
        };

        try {
          let conversationMessages = [...messages];

          // Handle tool calls in a loop
          for (
            let iteration = 0;
            iteration < aiConfig.maxToolCallIterations;
            iteration++
          ) {
            // Make streaming request to Claude
            const stream = await anthropic.messages.create({
              model: aiConfig.model,
              max_tokens: aiConfig.maxTokens,
              system: systemPrompt,
              messages: conversationMessages,
              tools: availableTools,
              tool_choice: { type: "auto" },
              stream: true,
            });

            let hasToolUse = false;
            let currentContent: (
              | Anthropic.Messages.ContentBlockParam
              | undefined
            )[] = [];
            let toolInputBuffers: Record<number, string> = {};

            // Process streaming response
            for await (const messageStreamEvent of stream) {
              if (messageStreamEvent.type === "content_block_start") {
                if (messageStreamEvent.content_block.type === "text") {
                  sendEvent("text_start", {
                    index: messageStreamEvent.index,
                  });
                } else if (messageStreamEvent.content_block.type === "tool_use") {
                  hasToolUse = true;
                  sendEvent("tool_use_start", {
                    index: messageStreamEvent.index,
                    tool: {
                      id: messageStreamEvent.content_block.id,
                      name: messageStreamEvent.content_block.name,
                      input: messageStreamEvent.content_block.input,
                    },
                  });
                  while (currentContent.length <= messageStreamEvent.index) {
                    currentContent.push(undefined);
                  }
                  currentContent[messageStreamEvent.index] =
                    messageStreamEvent.content_block;
                  toolInputBuffers[messageStreamEvent.index] = "";
                }
              } else if (messageStreamEvent.type === "content_block_delta") {
                if (messageStreamEvent.delta.type === "text_delta") {
                  sendEvent("text_delta", {
                    index: messageStreamEvent.index,
                    text: messageStreamEvent.delta.text,
                  });
                } else if (messageStreamEvent.delta.type === "input_json_delta") {
                  toolInputBuffers[messageStreamEvent.index] =
                    (toolInputBuffers[messageStreamEvent.index] || "") +
                    messageStreamEvent.delta.partial_json;

                  sendEvent("tool_input_delta", {
                    index: messageStreamEvent.index,
                    partial_json: messageStreamEvent.delta.partial_json,
                  });
                }
              } else if (messageStreamEvent.type === "content_block_stop") {
                if (
                  messageStreamEvent.index < currentContent.length &&
                  currentContent[messageStreamEvent.index]?.type === "text"
                ) {
                  sendEvent("text_stop", { index: messageStreamEvent.index });
                } else if (
                  currentContent[messageStreamEvent.index]?.type === "tool_use"
                ) {
                  const toolBlock = currentContent[
                    messageStreamEvent.index
                  ] as Anthropic.Messages.ToolUseBlockParam;
                  const accumulatedInput =
                    toolInputBuffers[messageStreamEvent.index];

                  if (accumulatedInput) {
                    try {
                      toolBlock.input = JSON.parse(accumulatedInput);
                    } catch (error) {
                      console.error(
                        "Failed to parse tool input JSON:",
                        accumulatedInput,
                        error
                      );
                      toolBlock.input = {};
                    }
                  }

                  sendEvent("tool_use_stop", {
                    index: messageStreamEvent.index,
                  });
                }
              } else if (messageStreamEvent.type === "message_start") {
                currentContent = [];
                toolInputBuffers = {};
              } else if (messageStreamEvent.type === "message_stop") {
                break;
              }
            }

            // If there were tool uses, execute them
            if (hasToolUse) {
              const toolResults = [];

              // Tools that require image input - inject the current frame's base64
              const visionTools = [
                "detect_objects",
                "segment_object",
                "track_objects",
                "analyze_scene",
              ];

              for (const block of currentContent) {
                if (block && block.type === "tool_use" && block.id && block.name) {
                  sendEvent("tool_execution_start", {
                    tool_name: block.name,
                    tool_id: block.id,
                  });

                  try {
                    let toolArgs = block.input as Record<string, unknown>;

                    // Auto-inject image_base64 for vision tools if not provided
                    if (visionTools.includes(block.name) && !toolArgs.image_base64) {
                      if (imageBase64) {
                        toolArgs = { ...toolArgs, image_base64: imageBase64 };
                        console.log(
                          `Auto-injected image_base64 for tool: ${block.name}`
                        );
                      } else {
                        // No image available - return error immediately
                        console.log(
                          `Vision tool ${block.name} called without image`
                        );
                        sendEvent("tool_execution_complete", {
                          tool_name: block.name,
                          tool_id: block.id,
                          success: false,
                          result:
                            "Error: No camera image available. The user needs to have their camera active and an image captured for vision tools to work.",
                        });
                        toolResults.push({
                          type: "tool_result" as const,
                          tool_use_id: block.id,
                          content:
                            "Error: No camera image available. Please let the user know they need to have their camera active for you to analyze what they see.",
                        });
                        continue;
                      }
                    }

                    console.log(
                      `Calling MCP tool: ${block.name} with args:`,
                      Object.keys(toolArgs)
                    );

                    // Add timeout to prevent hanging if MCP server is unresponsive
                    const TOOL_TIMEOUT_MS = 30000; // 30 seconds
                    const toolResultPromise = mcpClient.callTool(
                      block.name,
                      toolArgs
                    );
                    const timeoutPromise = new Promise<never>((_, reject) =>
                      setTimeout(
                        () => reject(new Error(`Tool ${block.name} timed out after ${TOOL_TIMEOUT_MS / 1000}s. Is the MCP server running?`)),
                        TOOL_TIMEOUT_MS
                      )
                    );
                    const toolResult = await Promise.race([toolResultPromise, timeoutPromise]);

                    sendEvent("tool_execution_complete", {
                      tool_name: block.name,
                      tool_id: block.id,
                      success: !toolResult.isError,
                      result: toolResult.isError
                        ? `Error: ${toolResult.content}`
                        : JSON.stringify(toolResult.content, null, 2),
                    });

                    toolResults.push({
                      type: "tool_result" as const,
                      tool_use_id: block.id,
                      content: toolResult.isError
                        ? `Error: ${toolResult.content}`
                        : JSON.stringify(toolResult.content, null, 2),
                    });
                  } catch (error) {
                    console.error(`Error calling tool ${block.name}:`, error);

                    sendEvent("tool_execution_error", {
                      tool_name: block.name,
                      tool_id: block.id,
                      error:
                        error instanceof Error ? error.message : "Unknown error",
                    });

                    toolResults.push({
                      type: "tool_result" as const,
                      tool_use_id: block.id,
                      content: `Error calling ${block.name}: ${
                        error instanceof Error ? error.message : "Unknown error"
                      }`,
                    });
                  }
                }
              }

              // Add assistant message and tool results to conversation
              const validContent = currentContent.filter(
                (block) => block !== undefined
              );
              conversationMessages = [
                ...conversationMessages,
                {
                  role: "assistant",
                  content: validContent,
                },
              ];

              if (toolResults.length > 0) {
                conversationMessages = [
                  ...conversationMessages,
                  {
                    role: "user",
                    content: toolResults,
                  },
                ];
                continue;
              } else {
                break;
              }
            } else {
              break;
            }
          }

          sendEvent("complete", {});
          controller.close();
        } catch (error) {
          console.error("Streaming error:", error);
          sendEvent("error", {
            error:
              error instanceof Error ? error.message : "Unknown error occurred",
          });
          controller.close();
        } finally {
          await mcpClient.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Chat API error:", error);
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error occurred";

    return NextResponse.json(
      { error: `Chat processing failed: ${errorMessage}` },
      { status: 500 }
    );
  }
}

// Handle preflight requests for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}

