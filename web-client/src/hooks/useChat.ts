"use client";

import { useCallback, useState } from "react";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  imageBase64?: string;
  toolCalls?: Array<{
    name: string;
    status: "pending" | "running" | "complete" | "error";
    result?: string;
  }>;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  currentToolCall: string | null;
}

export function useChat() {
  const [state, setState] = useState<ChatState>({
    messages: [],
    isLoading: false,
    error: null,
    currentToolCall: null,
  });

  const sendMessage = useCallback(
    async (content: string, imageBase64?: string) => {
      const userMessage: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        timestamp: new Date(),
        imageBase64,
      };

      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, userMessage],
        isLoading: true,
        error: null,
      }));

      try {
        const response = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: content,
            imageBase64,
            conversationHistory: state.messages.map((m) => ({
              role: m.role,
              content: m.content,
            })),
          }),
        });

        if (!response.ok) {
          throw new Error(`HTTP error: ${response.status}`);
        }

        const reader = response.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let assistantContent = "";
        const toolCalls: Message["toolCalls"] = [];

        // Create assistant message placeholder
        const assistantMessage: Message = {
          id: crypto.randomUUID(),
          role: "assistant",
          content: "",
          timestamp: new Date(),
          toolCalls: [],
        };

        setState((prev) => ({
          ...prev,
          messages: [...prev.messages, assistantMessage],
        }));

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (!line.startsWith("data: ")) continue;

            try {
              const data = JSON.parse(line.slice(6));

              switch (data.type) {
                case "text_delta":
                  assistantContent += data.data.text;
                  setState((prev) => ({
                    ...prev,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, content: assistantContent }
                        : m
                    ),
                  }));
                  break;

                case "tool_use_start":
                  const toolName = data.data.tool.name;
                  toolCalls.push({
                    name: toolName,
                    status: "pending",
                  });
                  setState((prev) => ({
                    ...prev,
                    currentToolCall: toolName,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, toolCalls: [...toolCalls] }
                        : m
                    ),
                  }));
                  break;

                case "tool_execution_start":
                  const runningTool = toolCalls.find(
                    (t) => t.name === data.data.tool_name
                  );
                  if (runningTool) runningTool.status = "running";
                  setState((prev) => ({
                    ...prev,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, toolCalls: [...toolCalls] }
                        : m
                    ),
                  }));
                  break;

                case "tool_execution_complete":
                  const completedTool = toolCalls.find(
                    (t) => t.name === data.data.tool_name
                  );
                  if (completedTool) {
                    completedTool.status = data.data.success
                      ? "complete"
                      : "error";
                    completedTool.result = data.data.result;
                  }
                  setState((prev) => ({
                    ...prev,
                    currentToolCall: null,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, toolCalls: [...toolCalls] }
                        : m
                    ),
                  }));
                  break;

                case "tool_execution_error":
                  const errorTool = toolCalls.find(
                    (t) => t.name === data.data.tool_name
                  );
                  if (errorTool) {
                    errorTool.status = "error";
                    errorTool.result = data.data.error;
                  }
                  setState((prev) => ({
                    ...prev,
                    currentToolCall: null,
                    messages: prev.messages.map((m) =>
                      m.id === assistantMessage.id
                        ? { ...m, toolCalls: [...toolCalls] }
                        : m
                    ),
                  }));
                  break;

                case "complete":
                  setState((prev) => ({
                    ...prev,
                    isLoading: false,
                    currentToolCall: null,
                  }));
                  break;

                case "error":
                  setState((prev) => ({
                    ...prev,
                    isLoading: false,
                    error: data.data.error,
                    currentToolCall: null,
                  }));
                  break;
              }
            } catch {
              // Ignore JSON parse errors for incomplete chunks
            }
          }
        }
      } catch (error) {
        setState((prev) => ({
          ...prev,
          isLoading: false,
          error: error instanceof Error ? error.message : "Unknown error",
        }));
      }
    },
    [state.messages]
  );

  const clearMessages = useCallback(() => {
    setState({
      messages: [],
      isLoading: false,
      error: null,
      currentToolCall: null,
    });
  }, []);

  return {
    ...state,
    sendMessage,
    clearMessages,
  };
}

