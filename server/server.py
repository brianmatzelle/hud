"""
HUD Vision MCP Server

Real-time object detection and segmentation server using:
- YOLOv8/v11 for fast object detection
- SAM 2 for precise segmentation on demand
- Claude integration for contextual AI insights

To run: uvicorn server:app --host 0.0.0.0 --port 8000
"""
from contextlib import asynccontextmanager
from fastmcp import FastMCP
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

# Initialize FastMCP server
mcp = FastMCP("HUD Vision Server")

# Import and register all tools
from tools import register_all_tools

register_all_tools(mcp)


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

# Run with: uvicorn server:app --host 0.0.0.0 --port 8000

