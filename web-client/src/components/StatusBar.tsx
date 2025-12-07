"use client";

import { useEffect, useState } from "react";

interface StatusBarProps {
  cameraActive: boolean;
  isLoading: boolean;
  currentTool: string | null;
  detectionCount: number;
  detectionMode: "off" | "live" | "auto";
  realtimeFps?: number;
  realtimeLatency?: number;
}

export function StatusBar({
  cameraActive,
  isLoading,
  currentTool,
  detectionCount,
  detectionMode,
  realtimeFps = 0,
  realtimeLatency = 0,
}: StatusBarProps) {
  const [time, setTime] = useState<string>("");

  // Update time every second
  useEffect(() => {
    const updateTime = () => setTime(new Date().toLocaleTimeString());
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  return (
    <header className="h-12 bg-surface-mid border-b border-surface-border flex items-center px-4 gap-6">
      {/* Logo */}
      <div className="flex items-center gap-2">
        <div className="w-6 h-6 rounded bg-hud-cyan/20 border border-hud-cyan flex items-center justify-center">
          <span className="text-hud-cyan text-xs font-bold">H</span>
        </div>
        <span className="font-semibold text-text-primary">HUD Vision</span>
      </div>

      <div className="h-4 w-px bg-surface-border" />

      {/* Camera Status */}
      <div className="flex items-center gap-2">
        <div
          className={`w-2 h-2 rounded-full ${
            cameraActive ? "bg-hud-green" : "bg-text-muted"
          }`}
        />
        <span className="text-xs text-text-secondary">
          {cameraActive ? "Camera Active" : "Camera Off"}
        </span>
      </div>

      {/* Detection Mode Badge */}
      {cameraActive && detectionMode !== "off" && (
        <>
          <div className="h-4 w-px bg-surface-border" />
          <div
            className={`px-2 py-0.5 rounded text-xs font-medium ${
              detectionMode === "live"
                ? "bg-hud-green/20 text-hud-green border border-hud-green/30"
                : "bg-hud-amber/20 text-hud-amber border border-hud-amber/30"
            }`}
          >
            {detectionMode === "live" ? "🔴 LIVE" : "🔄 AUTO"}
          </div>
        </>
      )}

      {/* Real-time Stats */}
      {detectionMode === "live" && (
        <>
          <div className="h-4 w-px bg-surface-border" />
          <div className="flex items-center gap-4 text-xs font-mono">
            <span className="text-text-muted">
              FPS: <span className="text-hud-green">{realtimeFps}</span>
            </span>
            <span className="text-text-muted">
              Latency:{" "}
              <span
                className={
                  realtimeLatency > 200 ? "text-hud-red" : "text-hud-cyan"
                }
              >
                {realtimeLatency}ms
              </span>
            </span>
          </div>
        </>
      )}

      {/* Detection Count */}
      {cameraActive && detectionCount > 0 && (
        <>
          <div className="h-4 w-px bg-surface-border" />
          <div className="flex items-center gap-2">
            <span className="text-xs text-text-muted">Objects:</span>
            <span className="text-xs font-mono text-hud-cyan">
              {detectionCount}
            </span>
          </div>
        </>
      )}

      {/* Current Tool */}
      {currentTool && (
        <>
          <div className="h-4 w-px bg-surface-border" />
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 bg-hud-amber rounded-full animate-pulse" />
            <span className="text-xs font-mono text-hud-amber">
              {currentTool}
            </span>
          </div>
        </>
      )}

      {/* Loading Indicator */}
      {isLoading && !currentTool && (
        <>
          <div className="h-4 w-px bg-surface-border" />
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 border border-hud-cyan border-t-transparent rounded-full animate-spin" />
            <span className="text-xs text-text-secondary">Processing...</span>
          </div>
        </>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Time */}
      <div className="text-xs font-mono text-text-muted">{time}</div>
    </header>
  );
}

