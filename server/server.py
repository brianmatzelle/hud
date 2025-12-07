"""
HUD Vision MCP Server

Real-time object detection and segmentation server using:
- YOLOv8/v11 for fast object detection
- SAM 2 for precise segmentation on demand
- Claude integration for contextual AI insights

To run: uvicorn server:app --host 0.0.0.0 --port 8000
"""
import base64
import io
from contextlib import asynccontextmanager
from typing import Optional

from fastmcp import FastMCP
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from PIL import Image

# Initialize FastMCP server
mcp = FastMCP("HUD Vision Server")

# Import and register all tools
from tools import register_all_tools
from tools.vision.detect import get_model

register_all_tools(mcp)


# Request model for real-time detection
class DetectRequest(BaseModel):
    image_base64: str
    confidence: float = 0.5
    max_detections: int = 20


@mcp.tool()
async def ping_tool():
    """Ping endpoint for health checks"""
    return {
        "status": "pong",
        "service": "HUD Vision Server",
        "version": "0.1.0"
    }


# Create MCP HTTP app
mcp_app = mcp.http_app(path="/vision")


@asynccontextmanager
async def mcp_lifespan(app: FastAPI):
    """Lifespan manager for the MCP application"""
    # Startup - initialize models here if needed
    print("🚀 HUD Vision Server starting up...")
    
    async with mcp_app.lifespan(app):
        yield
    
    # Shutdown
    print("👋 HUD Vision Server shutting down...")


app = FastAPI(
    title="HUD Vision Server",
    version="0.1.0",
    description="Real-time object detection and AI context for HUD applications",
    lifespan=mcp_lifespan
)

# CORS configuration for web client
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "service": "HUD Vision Server",
        "version": "0.1.0"
    }


@app.get("/ping")
async def ping():
    """Ping endpoint"""
    return {"status": "pong"}


# Mount MCP app
app.mount("/mcp", mcp_app)


# ============================================================
# Real-time Detection Endpoint (bypasses MCP for speed)
# ============================================================

@app.post("/detect")
async def realtime_detect(request: DetectRequest):
    """
    Fast real-time object detection endpoint.
    Optimized for low latency - bypasses MCP protocol overhead.
    """
    try:
        # Decode base64 image
        image_data = base64.b64decode(request.image_base64)
        image = Image.open(io.BytesIO(image_data))
        
        if image.mode != "RGB":
            image = image.convert("RGB")
        
        # Run YOLO detection
        model = get_model()
        results = model(image, conf=request.confidence, verbose=False)
        
        detections = []
        for result in results:
            boxes = result.boxes
            if boxes is None:
                continue
            
            for i, box in enumerate(boxes):
                if i >= request.max_detections:
                    break
                
                xyxy = box.xyxy[0].tolist()
                confidence = float(box.conf[0])
                class_id = int(box.cls[0])
                class_name = model.names[class_id]
                
                x1, y1, x2, y2 = xyxy
                
                detections.append({
                    "id": i,
                    "class": class_name,
                    "confidence": round(confidence, 3),
                    "bbox": {
                        "x1": round(x1, 1),
                        "y1": round(y1, 1),
                        "x2": round(x2, 1),
                        "y2": round(y2, 1),
                    }
                })
        
        return {
            "success": True,
            "count": len(detections),
            "detections": detections
        }
        
    except Exception as e:
        return {
            "success": False,
            "error": str(e),
            "detections": []
        }


# Run with: uvicorn server:app --host 0.0.0.0 --port 8000

