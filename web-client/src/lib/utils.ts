import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Convert a canvas/video frame to base64
 */
export function frameToBase64(
  canvas: HTMLCanvasElement,
  quality: number = 0.8
): string {
  const dataUrl = canvas.toDataURL("image/jpeg", quality);
  // Remove the data:image/jpeg;base64, prefix
  return dataUrl.split(",")[1];
}

/**
 * Draw a bounding box on canvas
 */
export function drawBoundingBox(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  label: string,
  confidence: number,
  color: string = "#00ffff"
) {
  const width = x2 - x1;
  const height = y2 - y1;

  // Draw box
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(x1, y1, width, height);

  // Draw corner brackets
  const cornerSize = Math.min(15, width / 4, height / 4);
  ctx.lineWidth = 3;

  // Top-left corner
  ctx.beginPath();
  ctx.moveTo(x1, y1 + cornerSize);
  ctx.lineTo(x1, y1);
  ctx.lineTo(x1 + cornerSize, y1);
  ctx.stroke();

  // Top-right corner
  ctx.beginPath();
  ctx.moveTo(x2 - cornerSize, y1);
  ctx.lineTo(x2, y1);
  ctx.lineTo(x2, y1 + cornerSize);
  ctx.stroke();

  // Bottom-left corner
  ctx.beginPath();
  ctx.moveTo(x1, y2 - cornerSize);
  ctx.lineTo(x1, y2);
  ctx.lineTo(x1 + cornerSize, y2);
  ctx.stroke();

  // Bottom-right corner
  ctx.beginPath();
  ctx.moveTo(x2 - cornerSize, y2);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x2, y2 - cornerSize);
  ctx.stroke();

  // Draw label background
  const labelText = `${label} ${Math.round(confidence * 100)}%`;
  ctx.font = "bold 12px JetBrains Mono, monospace";
  const textMetrics = ctx.measureText(labelText);
  const textHeight = 16;
  const padding = 4;

  ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
  ctx.fillRect(
    x1,
    y1 - textHeight - padding * 2,
    textMetrics.width + padding * 2,
    textHeight + padding * 2
  );

  // Draw label text
  ctx.fillStyle = color;
  ctx.fillText(labelText, x1 + padding, y1 - padding - 2);
}

/**
 * Draw tracking info on canvas
 */
export function drawTrackingInfo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  trackId: number,
  direction: string | undefined
) {
  const idText = `ID: ${trackId}`;
  ctx.font = "10px JetBrains Mono, monospace";
  ctx.fillStyle = "#39ff14";
  ctx.fillText(idText, x, y);

  if (direction && direction !== "stationary") {
    const arrows: Record<string, string> = {
      up: "↑",
      down: "↓",
      left: "←",
      right: "→",
    };
    ctx.fillText(arrows[direction] || "", x + 50, y);
  }
}

/**
 * Format confidence as percentage string
 */
export function formatConfidence(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

/**
 * Debounce function
 */
export function debounce<T extends (...args: unknown[]) => unknown>(
  func: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timeout: NodeJS.Timeout | null = null;

  return (...args: Parameters<T>) => {
    if (timeout) clearTimeout(timeout);
    timeout = setTimeout(() => func(...args), wait);
  };
}

