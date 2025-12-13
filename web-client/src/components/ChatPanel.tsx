"use client";

import { useState, useRef, useEffect } from "react";
import { Message } from "@/hooks/useChat";
import ReactMarkdown from "react-markdown";

interface ChatPanelProps {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
  onSendMessage: (message: string) => void;
  onClear: () => void;
}

export function ChatPanel({
  messages,
  isLoading,
  error,
  onSendMessage,
  onClear,
}: ChatPanelProps) {
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    onSendMessage(input.trim());
    setInput("");
  };

  return (
    <div className="w-96 bg-surface-mid border-l border-surface-border flex flex-col">
      {/* Header */}
      <div className="p-4 border-b border-surface-border flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 bg-hud-green rounded-full animate-pulse" />
          <span className="font-medium text-text-primary">AI Assistant</span>
        </div>
        <button
          onClick={onClear}
          className="text-xs text-text-muted hover:text-text-secondary transition-colors"
        >
          Clear
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 && (
          <div className="text-center text-text-muted py-8">
            <p className="mb-2">👋 Hello!</p>
            <p className="text-sm">
              Click &quot;Scan&quot; to analyze what your camera sees, or type a
              question below.
            </p>
          </div>
        )}

        {messages.map((message) => (
          <div
            key={message.id}
            className={`animate-fade-in ${
              message.role === "user" ? "ml-8" : "mr-4"
            }`}
          >
            {/* Message Header */}
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`text-xs font-medium ${
                  message.role === "user" ? "text-hud-cyan" : "text-hud-green"
                }`}
              >
                {message.role === "user" ? "You" : "Assistant"}
              </span>
              <span className="text-xs text-text-muted">
                {message.timestamp.toLocaleTimeString()}
              </span>
            </div>

            {/* Image Preview (if user sent image) */}
            {message.imageBase64 && (
              <div className="mb-2 p-1 bg-surface-dark rounded border border-surface-border inline-block">
                <img
                  src={`data:image/jpeg;base64,${message.imageBase64}`}
                  alt="Captured frame"
                  className="max-w-[120px] max-h-[80px] rounded"
                />
              </div>
            )}

            {/* Tool Calls */}
            {message.toolCalls && message.toolCalls.length > 0 && (
              <div className="mb-2 space-y-1">
                {message.toolCalls.map((tool, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2 text-xs p-2 bg-surface-dark rounded border border-surface-border"
                  >
                    <span
                      className={`w-2 h-2 rounded-full ${
                        tool.status === "complete"
                          ? "bg-hud-green"
                          : tool.status === "error"
                          ? "bg-hud-red"
                          : tool.status === "running"
                          ? "bg-hud-amber animate-pulse"
                          : "bg-text-muted"
                      }`}
                    />
                    <span className="text-text-secondary font-mono">
                      {tool.name}
                    </span>
                    <span className="text-text-muted">
                      {tool.status === "running" ? "Running..." : tool.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Message Content */}
            <div
              className={`p-3 rounded-lg ${
                message.role === "user"
                  ? "bg-hud-cyan/10 border border-hud-cyan/30"
                  : "bg-surface-dark border border-surface-border"
              }`}
            >
              <div className="text-sm text-text-primary prose prose-invert prose-sm max-w-none">
                <ReactMarkdown>{message.content}</ReactMarkdown>
              </div>
            </div>
          </div>
        ))}

        {/* Loading Indicator */}
        {isLoading && (
          <div className="flex items-center gap-2 text-text-muted">
            <div className="w-2 h-2 bg-hud-cyan rounded-full animate-bounce" />
            <div
              className="w-2 h-2 bg-hud-cyan rounded-full animate-bounce"
              style={{ animationDelay: "0.1s" }}
            />
            <div
              className="w-2 h-2 bg-hud-cyan rounded-full animate-bounce"
              style={{ animationDelay: "0.2s" }}
            />
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-hud-red/10 border border-hud-red/30 rounded-lg text-hud-red text-sm">
            {error}
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Input Form */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-surface-border">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about what you see..."
            className="flex-1 px-4 py-2 bg-surface-dark border border-surface-border rounded-lg text-text-primary placeholder-text-muted focus:outline-none focus:border-hud-cyan transition-colors"
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="px-4 py-2 bg-hud-cyan/10 border border-hud-cyan text-hud-cyan rounded-lg hover:bg-hud-cyan/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            →
          </button>
        </div>
      </form>
    </div>
  );
}


