"use client";

import { useCallback, useRef, useState, useEffect } from "react";
import type { Detection } from "@/types/detection";
import { frameToBase64 } from "@/lib/utils";

interface RealtimeDetectionState {
  isActive: boolean;
  fps: number;
  latency: number;
  detections: Detection[];
  error: string | null;
}

interface UseRealtimeDetectionOptions {
  targetFps?: number;
  confidence?: number;
  maxDetections?: number;
  serverUrl?: string;
}

export function useRealtimeDetection(options: UseRealtimeDetectionOptions = {}) {
  const {
    targetFps = 10,
    confidence = 0.5,
    maxDetections = 20,
    serverUrl = "http://localhost:8000",
  } = options;

  const [state, setState] = useState<RealtimeDetectionState>({
    isActive: false,
    fps: 0,
    latency: 0,
    detections: [],
    error: null,
  });

  // Store refs to avoid dependency issues
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isActiveRef = useRef(false);
  const animationFrameRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const fpsIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const isProcessingRef = useRef<boolean>(false);

  const frameInterval = 1000 / targetFps;

  // Detect single frame - stable reference
  const detectFrame = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || isProcessingRef.current) {
      return;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    if (!ctx || video.readyState !== 4) return;

    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    ctx.drawImage(video, 0, 0);

    const imageBase64 = frameToBase64(canvas, 0.7);

    isProcessingRef.current = true;
    const startTime = performance.now();

    try {
      const response = await fetch(`${serverUrl}/detect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_base64: imageBase64,
          confidence,
          max_detections: maxDetections,
        }),
      });

      const result = await response.json();
      const latency = Math.round(performance.now() - startTime);

      if (result.success) {
        setState((prev) => ({
          ...prev,
          detections: result.detections,
          latency,
          error: null,
        }));
        frameCountRef.current++;
      } else {
        setState((prev) => ({
          ...prev,
          error: result.error,
        }));
      }
    } catch (error) {
      setState((prev) => ({
        ...prev,
        error: error instanceof Error ? error.message : "Detection failed",
      }));
    } finally {
      isProcessingRef.current = false;
    }
  }, [serverUrl, confidence, maxDetections]);

  // Animation loop
  useEffect(() => {
    if (!isActiveRef.current) return;

    let running = true;

    const loop = (timestamp: number) => {
      if (!running || !isActiveRef.current) return;

      const elapsed = timestamp - lastFrameTimeRef.current;

      if (elapsed >= frameInterval) {
        lastFrameTimeRef.current = timestamp - (elapsed % frameInterval);
        detectFrame();
      }

      animationFrameRef.current = requestAnimationFrame(loop);
    };

    lastFrameTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(loop);

    return () => {
      running = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [state.isActive, frameInterval, detectFrame]);

  // Start detection - stable function
  const start = useCallback(
    (video: HTMLVideoElement, canvas: HTMLCanvasElement) => {
      videoRef.current = video;
      canvasRef.current = canvas;
      isActiveRef.current = true;

      setState((prev) => ({ ...prev, isActive: true, error: null }));

      // Start FPS counter
      if (fpsIntervalRef.current) {
        clearInterval(fpsIntervalRef.current);
      }
      fpsIntervalRef.current = setInterval(() => {
        setState((prev) => ({
          ...prev,
          fps: frameCountRef.current,
        }));
        frameCountRef.current = 0;
      }, 1000);
    },
    []
  );

  // Stop detection - stable function
  const stop = useCallback(() => {
    isActiveRef.current = false;

    setState((prev) => ({
      ...prev,
      isActive: false,
      fps: 0,
      detections: [],
    }));

    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (fpsIntervalRef.current) {
      clearInterval(fpsIntervalRef.current);
      fpsIntervalRef.current = null;
    }

    frameCountRef.current = 0;
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      isActiveRef.current = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      if (fpsIntervalRef.current) {
        clearInterval(fpsIntervalRef.current);
      }
    };
  }, []);

  return {
    ...state,
    start,
    stop,
  };
}
