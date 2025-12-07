"""
Object Tracking Tools

Track objects across frames for persistent identification.
"""
import base64
import io
import json
from typing import Optional, List
from PIL import Image
import numpy as np

from .detect import get_model

# Simple in-memory tracker state
_tracker_state = {
    "previous_detections": [],
    "tracked_objects": {},
    "next_track_id": 1
}


def _calculate_iou(box1: dict, box2: dict) -> float:
    """Calculate Intersection over Union between two boxes"""
    x1 = max(box1["x1"], box2["x1"])
    y1 = max(box1["y1"], box2["y1"])
    x2 = min(box1["x2"], box2["x2"])
    y2 = min(box1["y2"], box2["y2"])
    
    if x2 < x1 or y2 < y1:
        return 0.0
    
    intersection = (x2 - x1) * (y2 - y1)
    area1 = (box1["x2"] - box1["x1"]) * (box1["y2"] - box1["y1"])
    area2 = (box2["x2"] - box2["x1"]) * (box2["y2"] - box2["y1"])
    union = area1 + area2 - intersection
    
    return intersection / union if union > 0 else 0.0


async def track_objects(
    image_base64: str,
    confidence_threshold: float = 0.5,
    iou_threshold: float = 0.3,
    reset_tracking: bool = False
) -> str:
    """
    Track objects across frames, assigning persistent IDs.
    
    Uses simple IoU-based tracking to maintain object identity
    between frames. Call with sequential frames for best results.
    
    Args:
        image_base64: Base64 encoded image (current frame)
        confidence_threshold: Minimum detection confidence
        iou_threshold: IoU threshold for matching objects between frames
        reset_tracking: If True, clear all tracking state and start fresh
    
    Returns:
        JSON with tracked objects including persistent track IDs
    """
    global _tracker_state
    
    if reset_tracking:
        _tracker_state = {
            "previous_detections": [],
            "tracked_objects": {},
            "next_track_id": 1
        }
    
    try:
        # Decode image
        image_data = base64.b64decode(image_base64)
        image = Image.open(io.BytesIO(image_data))
        if image.mode != "RGB":
            image = image.convert("RGB")
        
        # Run detection
        model = get_model()
        results = model(image, conf=confidence_threshold, verbose=False)
        
        # Collect current detections
        current_detections = []
        
        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue
            
            for box in boxes:
                xyxy = box.xyxy[0].tolist()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                class_name = model.names[class_id]
                
                x1, y1, x2, y2 = xyxy
                
                current_detections.append({
                    "class": class_name,
                    "confidence": round(confidence, 3),
                    "bbox": {
                        "x1": round(x1, 1),
                        "y1": round(y1, 1),
                        "x2": round(x2, 1),
                        "y2": round(y2, 1),
                    },
                    "center": {
                        "x": round((x1 + x2) / 2, 1),
                        "y": round((y1 + y2) / 2, 1),
                    }
                })
        
        # Match with previous detections
        previous = _tracker_state["previous_detections"]
        tracked = []
        matched_prev_indices = set()
        
        for curr_det in current_detections:
            best_match_idx = -1
            best_iou = iou_threshold
            
            # Find best matching previous detection of same class
            for i, prev_det in enumerate(previous):
                if i in matched_prev_indices:
                    continue
                if prev_det["class"] != curr_det["class"]:
                    continue
                
                iou = _calculate_iou(curr_det["bbox"], prev_det["bbox"])
                if iou > best_iou:
                    best_iou = iou
                    best_match_idx = i
            
            if best_match_idx >= 0:
                # Matched with previous detection
                matched_prev_indices.add(best_match_idx)
                track_id = previous[best_match_idx].get("track_id", _tracker_state["next_track_id"])
            else:
                # New object, assign new track ID
                track_id = _tracker_state["next_track_id"]
                _tracker_state["next_track_id"] += 1
            
            # Calculate movement if we have previous position
            movement = None
            if best_match_idx >= 0:
                prev_center = previous[best_match_idx]["center"]
                dx = curr_det["center"]["x"] - prev_center["x"]
                dy = curr_det["center"]["y"] - prev_center["y"]
                movement = {
                    "dx": round(dx, 1),
                    "dy": round(dy, 1),
                    "direction": _get_direction(dx, dy)
                }
            
            tracked_obj = {
                "track_id": track_id,
                **curr_det,
                "movement": movement,
                "is_new": best_match_idx < 0
            }
            tracked.append(tracked_obj)
        
        # Detect lost objects (in previous but not matched)
        lost_objects = []
        for i, prev_det in enumerate(previous):
            if i not in matched_prev_indices:
                lost_objects.append({
                    "track_id": prev_det.get("track_id"),
                    "class": prev_det["class"],
                    "last_position": prev_det["center"]
                })
        
        # Update state for next frame
        for t in tracked:
            t_copy = t.copy()
            t_copy["track_id"] = t["track_id"]
            _tracker_state["previous_detections"] = tracked
        
        _tracker_state["previous_detections"] = [
            {**t, "track_id": t["track_id"]} for t in tracked
        ]
        
        return json.dumps({
            "success": True,
            "frame_info": {
                "width": image.width,
                "height": image.height
            },
            "tracked_count": len(tracked),
            "new_objects": sum(1 for t in tracked if t["is_new"]),
            "lost_objects": lost_objects,
            "tracked_objects": tracked
        }, indent=2)
        
    except Exception as e:
        return json.dumps({
            "success": False,
            "error": str(e)
        })


def _get_direction(dx: float, dy: float) -> str:
    """Get cardinal direction from movement delta"""
    if abs(dx) < 5 and abs(dy) < 5:
        return "stationary"
    
    if abs(dx) > abs(dy):
        return "right" if dx > 0 else "left"
    else:
        return "down" if dy > 0 else "up"

