"""
Object Segmentation using SAM 2

Precise pixel-level segmentation for detailed object outlines.
"""
import base64
import io
import json
from typing import Optional, List
from PIL import Image
import numpy as np

# Lazy load SAM model
_sam_model = None
_sam_predictor = None


def get_sam_model():
    """Lazy load SAM 2 model"""
    global _sam_model, _sam_predictor
    if _sam_model is None:
        try:
            from segment_anything import sam_model_registry, SamPredictor
            
            # Use SAM ViT-B for balance of speed/accuracy
            # You can use vit_h for better quality, vit_b for speed
            checkpoint = "sam_vit_b_01ec64.pth"
            model_type = "vit_b"
            
            _sam_model = sam_model_registry[model_type](checkpoint=checkpoint)
            _sam_predictor = SamPredictor(_sam_model)
            print("✅ SAM model loaded")
        except Exception as e:
            print(f"⚠️ SAM not available: {e}")
            return None, None
    return _sam_model, _sam_predictor


async def segment_object(
    image_base64: str,
    point_x: Optional[float] = None,
    point_y: Optional[float] = None,
    box_x1: Optional[float] = None,
    box_y1: Optional[float] = None,
    box_x2: Optional[float] = None,
    box_y2: Optional[float] = None,
) -> str:
    """
    Segment an object in an image using SAM 2.
    
    Provide either a point (x, y) or a bounding box to guide segmentation.
    
    Args:
        image_base64: Base64 encoded image
        point_x: X coordinate of point prompt (optional)
        point_y: Y coordinate of point prompt (optional)
        box_x1: Top-left X of bounding box (optional)
        box_y1: Top-left Y of bounding box (optional)
        box_x2: Bottom-right X of bounding box (optional)
        box_y2: Bottom-right Y of bounding box (optional)
    
    Returns:
        JSON with segmentation mask data and polygon outline
    """
    try:
        _, predictor = get_sam_model()
        if predictor is None:
            return json.dumps({
                "success": False,
                "error": "SAM model not available. Please download the model weights.",
                "download_url": "https://github.com/facebookresearch/segment-anything#model-checkpoints"
            })
        
        # Decode image
        image_data = base64.b64decode(image_base64)
        image = Image.open(io.BytesIO(image_data))
        if image.mode != "RGB":
            image = image.convert("RGB")
        image_array = np.array(image)
        
        # Set image for predictor
        predictor.set_image(image_array)
        
        # Prepare prompts
        point_coords = None
        point_labels = None
        box = None
        
        if point_x is not None and point_y is not None:
            point_coords = np.array([[point_x, point_y]])
            point_labels = np.array([1])  # 1 = foreground
        
        if all(v is not None for v in [box_x1, box_y1, box_x2, box_y2]):
            box = np.array([box_x1, box_y1, box_x2, box_y2])
        
        if point_coords is None and box is None:
            return json.dumps({
                "success": False,
                "error": "Please provide either a point (point_x, point_y) or bounding box"
            })
        
        # Run segmentation
        masks, scores, logits = predictor.predict(
            point_coords=point_coords,
            point_labels=point_labels,
            box=box,
            multimask_output=True
        )
        
        # Get best mask
        best_idx = np.argmax(scores)
        mask = masks[best_idx]
        score = float(scores[best_idx])
        
        # Convert mask to polygon outline (simplified)
        # Find contours
        import cv2
        mask_uint8 = (mask * 255).astype(np.uint8)
        contours, _ = cv2.findContours(mask_uint8, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        # Get largest contour and simplify
        polygons = []
        if contours:
            largest_contour = max(contours, key=cv2.contourArea)
            # Simplify polygon
            epsilon = 0.01 * cv2.arcLength(largest_contour, True)
            simplified = cv2.approxPolyDP(largest_contour, epsilon, True)
            polygon = simplified.reshape(-1, 2).tolist()
            polygons.append(polygon)
        
        # Calculate mask area
        area = int(np.sum(mask))
        area_percentage = round(area / (image.width * image.height) * 100, 2)
        
        # Get bounding box of mask
        y_indices, x_indices = np.where(mask)
        if len(x_indices) > 0:
            mask_bbox = {
                "x1": int(np.min(x_indices)),
                "y1": int(np.min(y_indices)),
                "x2": int(np.max(x_indices)),
                "y2": int(np.max(y_indices)),
            }
        else:
            mask_bbox = None
        
        return json.dumps({
            "success": True,
            "confidence": round(score, 3),
            "mask_bbox": mask_bbox,
            "area_pixels": area,
            "area_percentage": area_percentage,
            "polygon_points": len(polygons[0]) if polygons else 0,
            "polygon": polygons[0] if polygons else [],
            "image_size": {
                "width": image.width,
                "height": image.height
            }
        }, indent=2)
        
    except Exception as e:
        return json.dumps({
            "success": False,
            "error": str(e)
        })

