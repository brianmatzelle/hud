export interface BoundingBox {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Dimensions {
  width: number;
  height: number;
}

export interface Detection {
  id: number;
  class: string;
  confidence: number;
  bbox: BoundingBox;
  center: Point;
  dimensions: Dimensions;
}

export interface DetectionResult {
  success: boolean;
  count: number;
  image_size: Dimensions;
  detections: Detection[];
  error?: string;
}

export interface TrackedObject extends Detection {
  track_id: number;
  movement?: {
    dx: number;
    dy: number;
    direction: string;
  };
  is_new: boolean;
}

export interface TrackingResult {
  success: boolean;
  frame_info: Dimensions;
  tracked_count: number;
  new_objects: number;
  lost_objects: Array<{
    track_id: number;
    class: string;
    last_position: Point;
  }>;
  tracked_objects: TrackedObject[];
  error?: string;
}

export interface SceneAnalysis {
  success: boolean;
  image_size: Dimensions;
  total_objects: number;
  object_counts: Record<string, number>;
  scene_hints: string[];
  focus_area: string | null;
  objects: Array<{
    class: string;
    confidence: number;
    position: string;
    relative_size: number;
  }>;
  error?: string;
}

