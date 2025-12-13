"use client";

import { RefObject } from "react";

interface CameraViewProps {
  videoRef: RefObject<HTMLVideoElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
  isActive: boolean;
  isLoading: boolean;
  error: string | null;
  onStart: () => void;
  onStop: () => void;
}

export function CameraView({
  videoRef,
  canvasRef,
  isActive,
  isLoading,
  error,
  onStart,
  onStop,
}: CameraViewProps) {
  return (
    <div className="relative w-full h-full bg-surface-dark flex items-center justify-center">
      {/* Video Element */}
      <video
        ref={videoRef}
        className={`max-w-full max-h-full object-contain ${
          isActive ? "block" : "hidden"
        }`}
        playsInline
        muted
      />

      {/* Hidden canvas for frame capture */}
      <canvas ref={canvasRef} className="hidden" />

      {/* Inactive State */}
      {!isActive && !isLoading && (
        <div className="text-center p-8">
          <div className="w-32 h-32 mx-auto mb-6 border-2 border-dashed border-surface-border rounded-xl flex items-center justify-center">
            <svg
              className="w-16 h-16 text-text-muted"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"
              />
            </svg>
          </div>

          <h2 className="text-xl font-semibold text-text-primary mb-2">
            HUD Vision
          </h2>
          <p className="text-text-secondary mb-6 max-w-md">
            Enable your camera to start scanning objects with AI-powered
            detection and contextual insights.
          </p>

          {error && (
            <div className="mb-4 p-3 bg-hud-red/10 border border-hud-red/30 rounded-lg text-hud-red text-sm">
              {error}
            </div>
          )}

          <button
            onClick={onStart}
            className="px-8 py-4 bg-hud-cyan/10 border-2 border-hud-cyan text-hud-cyan font-semibold rounded-xl hover:bg-hud-cyan/20 transition-all glow-border text-lg"
          >
            📷 Enable Camera
          </button>
        </div>
      )}

      {/* Loading State */}
      {isLoading && (
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-2 border-hud-cyan border-t-transparent rounded-full animate-spin" />
          <p className="text-text-secondary">Accessing camera...</p>
        </div>
      )}

      {/* Camera Controls Overlay */}
      {isActive && (
        <button
          onClick={onStop}
          className="absolute top-4 right-4 p-2 bg-surface-dark/80 border border-surface-border rounded-lg text-text-secondary hover:text-hud-red hover:border-hud-red transition-all"
          title="Stop camera"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}

      {/* HUD Frame Overlay */}
      {isActive && (
        <div className="absolute inset-4 pointer-events-none">
          {/* Corner brackets */}
          <div className="absolute top-0 left-0 w-8 h-8 border-l-2 border-t-2 border-hud-cyan opacity-60" />
          <div className="absolute top-0 right-0 w-8 h-8 border-r-2 border-t-2 border-hud-cyan opacity-60" />
          <div className="absolute bottom-0 left-0 w-8 h-8 border-l-2 border-b-2 border-hud-cyan opacity-60" />
          <div className="absolute bottom-0 right-0 w-8 h-8 border-r-2 border-b-2 border-hud-cyan opacity-60" />

          {/* Center crosshair */}
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
            <div className="w-8 h-px bg-hud-cyan/40" />
            <div className="w-px h-8 bg-hud-cyan/40 absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2" />
          </div>
        </div>
      )}
    </div>
  );
}


