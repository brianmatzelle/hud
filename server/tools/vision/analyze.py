"""
Scene Analysis Tools

Higher-level analysis combining detection with contextual understanding.
"""
import base64
import io
import json
from typing import Optional
from PIL import Image

from .detect import get_model


async def analyze_scene(
    image_base64: str,
    focus_area: Optional[str] = None
) -> str:
    """
    Analyze the overall scene in an image.
    
    Provides a summary of detected objects, their relationships,
    and scene context useful for HUD display.
    
    Args:
        image_base64: Base64 encoded image
        focus_area: Optional area to focus on ('center', 'left', 'right', 'top', 'bottom')
    
    Returns:
        JSON with scene analysis including object inventory and spatial relationships
    """
    try:
        # Decode image
        image_data = base64.b64decode(image_base64)
        image = Image.open(io.BytesIO(image_data))
        if image.mode != "RGB":
            image = image.convert("RGB")
        
        # Run detection
        model = get_model()
        results = model(image, conf=0.4, verbose=False)
        
        # Collect all detections
        objects = []
        object_counts = {}
        
        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue
            
            for box in boxes:
                xyxy = box.xyxy[0].tolist()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                class_name = model.names[class_id]
                
                # Track counts
                object_counts[class_name] = object_counts.get(class_name, 0) + 1
                
                # Calculate position
                x1, y1, x2, y2 = xyxy
                center_x = (x1 + x2) / 2
                center_y = (y1 + y2) / 2
                
                # Determine relative position
                rel_x = center_x / image.width
                rel_y = center_y / image.height
                
                if rel_x < 0.33:
                    h_pos = "left"
                elif rel_x > 0.66:
                    h_pos = "right"
                else:
                    h_pos = "center"
                
                if rel_y < 0.33:
                    v_pos = "top"
                elif rel_y > 0.66:
                    v_pos = "bottom"
                else:
                    v_pos = "middle"
                
                position = f"{v_pos}-{h_pos}"
                
                # Filter by focus area if specified
                if focus_area:
                    if focus_area == "center" and h_pos != "center":
                        continue
                    if focus_area == "left" and h_pos != "left":
                        continue
                    if focus_area == "right" and h_pos != "right":
                        continue
                    if focus_area == "top" and v_pos != "top":
                        continue
                    if focus_area == "bottom" and v_pos != "bottom":
                        continue
                
                objects.append({
                    "class": class_name,
                    "confidence": round(confidence, 3),
                    "position": position,
                    "relative_size": round((x2 - x1) * (y2 - y1) / (image.width * image.height) * 100, 2)
                })
        
        # Sort by confidence
        objects.sort(key=lambda x: x["confidence"], reverse=True)
        
        # Determine scene type based on detected objects
        scene_hints = []
        if "person" in object_counts:
            scene_hints.append("contains people")
        if any(v in object_counts for v in ["car", "truck", "bus", "motorcycle"]):
            scene_hints.append("traffic/vehicles present")
        if any(v in object_counts for v in ["laptop", "keyboard", "mouse", "monitor"]):
            scene_hints.append("workspace/office setting")
        if any(v in object_counts for v in ["cup", "bowl", "fork", "knife", "spoon"]):
            scene_hints.append("dining/kitchen setting")
        if any(v in object_counts for v in ["dog", "cat", "bird"]):
            scene_hints.append("animals present")
        
        return json.dumps({
            "success": True,
            "image_size": {
                "width": image.width,
                "height": image.height
            },
            "total_objects": len(objects),
            "object_counts": object_counts,
            "scene_hints": scene_hints,
            "focus_area": focus_area,
            "objects": objects[:15],  # Top 15 by confidence
        }, indent=2)
        
    except Exception as e:
        return json.dumps({
            "success": False,
            "error": str(e)
        })


async def get_object_context(
    object_class: str,
    image_base64: Optional[str] = None
) -> str:
    """
    Get contextual information about a detected object class.
    
    Provides useful facts, typical uses, and relevant information
    that can be displayed in the HUD.
    
    Args:
        object_class: The class name of the detected object (e.g., 'laptop', 'person', 'car')
        image_base64: Optional image for additional context
    
    Returns:
        JSON with contextual information about the object
    """
    # COCO class contexts - expandable
    contexts = {
        "person": {
            "category": "Human",
            "description": "A human being detected in the frame",
            "common_actions": ["walking", "standing", "sitting", "running"],
            "hud_tips": ["Track movement direction", "Estimate distance", "Count individuals"]
        },
        "car": {
            "category": "Vehicle",
            "description": "Automobile / passenger car",
            "common_attributes": ["color", "make", "model", "license plate"],
            "hud_tips": ["Track speed", "Estimate distance", "Note direction of travel"]
        },
        "laptop": {
            "category": "Electronics",
            "description": "Portable computer",
            "common_brands": ["Apple", "Dell", "HP", "Lenovo", "ASUS"],
            "hud_tips": ["Screen content may be visible", "Check for brand identification"]
        },
        "cell phone": {
            "category": "Electronics", 
            "description": "Mobile smartphone",
            "hud_tips": ["Person likely distracted", "May indicate communication activity"]
        },
        "cup": {
            "category": "Container",
            "description": "Drinking vessel",
            "hud_tips": ["May contain hot liquid", "Indicates break/refreshment time"]
        },
        "dog": {
            "category": "Animal",
            "description": "Domestic canine",
            "hud_tips": ["May be on or off leash", "Watch for movement patterns"]
        },
        "cat": {
            "category": "Animal",
            "description": "Domestic feline",
            "hud_tips": ["Often unpredictable movement", "May be indoor or outdoor"]
        },
        "bicycle": {
            "category": "Vehicle",
            "description": "Human-powered two-wheeled vehicle",
            "hud_tips": ["Track rider presence", "Note direction of travel", "Check for safety gear"]
        },
        "traffic light": {
            "category": "Infrastructure",
            "description": "Traffic control signal",
            "hud_tips": ["Identify current signal color", "Track timing patterns"]
        },
        "stop sign": {
            "category": "Infrastructure",
            "description": "Traffic control sign requiring full stop",
            "hud_tips": ["Important for navigation", "Verify visibility"]
        },
    }
    
    # Get context or provide default
    object_lower = object_class.lower()
    
    if object_lower in contexts:
        context = contexts[object_lower]
    else:
        context = {
            "category": "Object",
            "description": f"Detected object: {object_class}",
            "hud_tips": ["Track position", "Monitor for changes"]
        }
    
    return json.dumps({
        "success": True,
        "object_class": object_class,
        **context
    }, indent=2)

