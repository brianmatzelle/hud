"use client";

import { useEffect, useRef } from "react";
import type { Detection } from "@/types/detection";
import { drawBoundingBox } from "@/lib/utils";

interface DetectionOverlayProps {
  detections: Detection[];
  videoDimensions: { width: number; height: number };
}

// Color palette for different object classes
const classColors: Record<string, string> = {
  person: "#00ffff",
  car: "#ff6b6b",
  truck: "#ff6b6b",
  bicycle: "#4ecdc4",
  motorcycle: "#4ecdc4",
  dog: "#ffe66d",
  cat: "#ffe66d",
  laptop: "#a855f7",
  cell_phone: "#a855f7",
  cup: "#22c55e",
  bottle: "#22c55e",
  default: "#39ff14",
};

function getClassColor(className: string): string {
  return classColors[className.toLowerCase()] || classColors.default;
}

export function DetectionOverlay({
  detections,
  videoDimensions,
}: DetectionOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Set canvas size to match video
    canvas.width = videoDimensions.width;
    canvas.height = videoDimensions.height;

    // Clear previous drawings
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw each detection
    detections.forEach((detection) => {
      const color = getClassColor(detection.class);
      drawBoundingBox(
        ctx,
        detection.bbox.x1,
        detection.bbox.y1,
        detection.bbox.x2,
        detection.bbox.y2,
        detection.class,
        detection.confidence,
        color
      );
    });
  }, [detections, videoDimensions]);

  if (detections.length === 0) return null;

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{
        objectFit: "contain",
      }}
    />
  );
}


