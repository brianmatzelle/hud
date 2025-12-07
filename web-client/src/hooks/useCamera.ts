"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getCameraConfig } from "@/lib/config";
import { frameToBase64 } from "@/lib/utils";

export interface CameraState {
  isActive: boolean;
  isLoading: boolean;
  error: string | null;
  dimensions: { width: number; height: number } | null;
}

export function useCamera() {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [state, setState] = useState<CameraState>({
    isActive: false,
    isLoading: false,
    error: null,
    dimensions: null,
  });

  const startCamera = useCallback(async () => {
    const config = getCameraConfig();

    setState((prev) => ({ ...prev, isLoading: true, error: null }));

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: config.defaultWidth },
          height: { ideal: config.defaultHeight },
          facingMode: "environment", // Prefer back camera on mobile
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const { videoWidth, videoHeight } = videoRef.current;

        setState({
          isActive: true,
          isLoading: false,
          error: null,
          dimensions: { width: videoWidth, height: videoHeight },
        });
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Failed to access camera";
      setState({
        isActive: false,
        isLoading: false,
        error: errorMessage,
        dimensions: null,
      });
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setState({
      isActive: false,
      isLoading: false,
      error: null,
      dimensions: null,
    });
  }, []);

  const captureFrame = useCallback((): string | null => {
    if (!videoRef.current || !canvasRef.current || !state.isActive) {
      return null;
    }

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");

    if (!ctx) return null;

    // Match canvas to video dimensions
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw video frame to canvas
    ctx.drawImage(video, 0, 0);

    // Convert to base64
    return frameToBase64(canvas, 0.85);
  }, [state.isActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  return {
    videoRef,
    canvasRef,
    state,
    startCamera,
    stopCamera,
    captureFrame,
  };
}

