"""
Tool registration for HUD Vision Server

All vision processing tools are registered here.
"""
from fastmcp import FastMCP

from .vision.detect import detect_objects
from .vision.segment import segment_object
from .vision.analyze import analyze_scene, get_object_context
from .vision.track import track_objects


def register_all_tools(mcp: FastMCP):
    """Register all tools with the MCP server"""
    
    # Detection tools
    mcp.tool()(detect_objects)
    
    # Segmentation tools
    mcp.tool()(segment_object)
    
    # Analysis tools
    mcp.tool()(analyze_scene)
    mcp.tool()(get_object_context)
    
    # Tracking tools
    mcp.tool()(track_objects)
    
    print(f"✅ Registered {5} vision tools")

