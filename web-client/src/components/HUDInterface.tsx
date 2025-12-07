"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useCamera } from "@/hooks/useCamera";
import { useChat, Message } from "@/hooks/useChat";
import { CameraView } from "./CameraView";
import { ChatPanel } from "./ChatPanel";
import { DetectionOverlay } from "./DetectionOverlay";
import { StatusBar } from "./StatusBar";
import type { Detection } from "@/types/detection";

export function HUDInterface() {
  const camera = useCamera();
  const chat = useChat();

  const [detections, setDetections] = useState<Detection[]>([]);
  const [isPanelOpen, setIsPanelOpen] = useState(true);
  const [autoScan, setAutoScan] = useState(false);
  const autoScanIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Handle scan button click
  const handleScan = useCallback(async () => {
    const frame = camera.captureFrame();
    if (!frame) return;

    await chat.sendMessage(
      "Analyze this image. Detect all objects and provide a brief summary of what you see. Include any relevant context about the scene.",
      frame
    );
  }, [camera, chat]);

  // Handle auto-scan toggle
  const toggleAutoScan = useCallback(() => {
    setAutoScan((prev) => !prev);
  }, []);

  // Auto-scan effect
  useEffect(() => {
    if (autoScan && camera.state.isActive) {
      autoScanIntervalRef.current = setInterval(() => {
        handleScan();
      }, 3000); // Scan every 3 seconds
    } else {
      if (autoScanIntervalRef.current) {
        clearInterval(autoScanIntervalRef.current);
        autoScanIntervalRef.current = null;
      }
    }

    return () => {
      if (autoScanIntervalRef.current) {
        clearInterval(autoScanIntervalRef.current);
      }
    };
  }, [autoScan, camera.state.isActive, handleScan]);

  // Parse detections from chat messages
  useEffect(() => {
    const lastMessage = chat.messages[chat.messages.length - 1];
    if (lastMessage?.role === "assistant") {
      // Try to extract detection data from tool results
      const toolCall = lastMessage.toolCalls?.find(
        (t) => t.name === "detect_objects" && t.status === "complete"
      );

      if (toolCall?.result) {
        try {
          const result = JSON.parse(toolCall.result);
          if (result.success && result.detections) {
            setDetections(result.detections);
          }
        } catch {
          // Not JSON or no detections
        }
      }
    }
  }, [chat.messages]);

  // Send custom message with current frame
  const handleSendMessage = useCallback(
    async (message: string) => {
      const frame = camera.captureFrame();
      await chat.sendMessage(message, frame || undefined);
    },
    [camera, chat]
  );

  return (
    <div className="h-screen flex flex-col bg-surface-dark overflow-hidden">
      {/* Status Bar */}
      <StatusBar
        cameraActive={camera.state.isActive}
        isLoading={chat.isLoading}
        currentTool={chat.currentToolCall}
        detectionCount={detections.length}
      />

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Camera View with Overlay */}
        <div className="flex-1 relative">
          <CameraView
            videoRef={camera.videoRef}
            canvasRef={camera.canvasRef}
            isActive={camera.state.isActive}
            isLoading={camera.state.isLoading}
            error={camera.state.error}
            onStart={camera.startCamera}
            onStop={camera.stopCamera}
          />

          {/* Detection Overlay */}
          {camera.state.isActive && camera.state.dimensions && (
            <DetectionOverlay
              detections={detections}
              videoDimensions={camera.state.dimensions}
            />
          )}

          {/* Control Buttons */}
          {camera.state.isActive && (
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 flex gap-3">
              <button
                onClick={handleScan}
                disabled={chat.isLoading}
                className="px-6 py-3 bg-surface-mid border border-hud-cyan text-hud-cyan font-medium rounded-lg hover:bg-hud-cyan/10 disabled:opacity-50 disabled:cursor-not-allowed transition-all glow-border"
              >
                {chat.isLoading ? "Analyzing..." : "🔍 Scan"}
              </button>

              <button
                onClick={toggleAutoScan}
                className={`px-4 py-3 border font-medium rounded-lg transition-all ${
                  autoScan
                    ? "bg-hud-green/20 border-hud-green text-hud-green glow-border-green"
                    : "bg-surface-mid border-surface-border text-text-secondary hover:border-hud-cyan"
                }`}
              >
                {autoScan ? "⏸ Auto" : "▶ Auto"}
              </button>

              <button
                onClick={() => setIsPanelOpen(!isPanelOpen)}
                className="px-4 py-3 bg-surface-mid border border-surface-border text-text-secondary font-medium rounded-lg hover:border-hud-cyan transition-all"
              >
                {isPanelOpen ? "◀" : "▶"} Chat
              </button>
            </div>
          )}
        </div>

        {/* Chat Panel */}
        {isPanelOpen && (
          <ChatPanel
            messages={chat.messages}
            isLoading={chat.isLoading}
            error={chat.error}
            onSendMessage={handleSendMessage}
            onClear={chat.clearMessages}
          />
        )}
      </div>
    </div>
  );
}

