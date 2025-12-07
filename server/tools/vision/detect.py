"""
Object Detection using YOLOv8/v11

Fast, real-time object detection for HUD applications.
"""
import base64
import io
import json
from typing import Optional
from PIL import Image
import numpy as np

# Lazy load to avoid import errors if ultralytics isn't installed
_model = None


def get_model():
    """Lazy load YOLO model"""
    global _model
    if _model is None:
        from ultralytics import YOLO
        # Use YOLOv8n for speed, can upgrade to yolov8m/l for accuracy
        _model = YOLO("yolov8n.pt")
        print("✅ YOLOv8 model loaded")
    return _model


async def detect_objects(
    image_base64: str,
    confidence_threshold: float = 0.5,
    max_detections: int = 20
) -> str:
    """
    Detect objects in an image using YOLOv8.
    
    Args:
        image_base64: Base64 encoded image (JPEG or PNG)
        confidence_threshold: Minimum confidence score (0-1)
        max_detections: Maximum number of detections to return
    
    Returns:
        JSON string with detected objects, bounding boxes, and confidence scores
    """
    try:
        # Decode base64 image
        image_data = base64.b64decode(image_base64)
        image = Image.open(io.BytesIO(image_data))
        
        # Convert to RGB if necessary
        if image.mode != "RGB":
            image = image.convert("RGB")
        
        # Run detection
        model = get_model()
        results = model(image, conf=confidence_threshold, verbose=False)
        
        detections = []
        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue
                
            for i, box in enumerate(boxes):
                if i >= max_detections:
                    break
                    
                # Get box coordinates (xyxy format)
                xyxy = box.xyxy[0].tolist()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                class_name = model.names[class_id]
                
                # Calculate center point and dimensions
                x1, y1, x2, y2 = xyxy
                center_x = (x1 + x2) / 2
                center_y = (y1 + y2) / 2
                width = x2 - x1
                height = y2 - y1
                
                detections.append({
                    "id": i,
                    "class": class_name,
                    "confidence": round(confidence, 3),
                    "bbox": {
                        "x1": round(x1, 1),
                        "y1": round(y1, 1),
                        "x2": round(x2, 1),
                        "y2": round(y2, 1),
                    },
                    "center": {
                        "x": round(center_x, 1),
                        "y": round(center_y, 1),
                    },
                    "dimensions": {
                        "width": round(width, 1),
                        "height": round(height, 1),
                    }
                })
        
        return json.dumps({
            "success": True,
            "count": len(detections),
            "image_size": {
                "width": image.width,
                "height": image.height
            },
            "detections": detections
        }, indent=2)
        
    except Exception as e:
        return json.dumps({
            "success": False,
            "error": str(e),
            "detections": []
        })

