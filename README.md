# HUD Vision 🎯

AI-powered heads-up display application with real-time object detection and contextual AI insights.

## Features

- **📷 Real-time Camera Feed**: Browser-based webcam access with HUD overlay
- **🔍 Object Detection**: YOLOv8 for fast, accurate object detection
- **✂️ Precise Segmentation**: SAM 2 for pixel-perfect object outlines
- **🤖 AI Context**: Claude integration for intelligent insights about detected objects
- **💬 Chat Interface**: Natural language interaction with your visual environment

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                      Web Client (Next.js)                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ Camera View │  │ HUD Overlay │  │ Chat Panel          │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    MCP Vision Server                        │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │ YOLO        │  │ SAM         │  │ Analysis Tools      │  │
│  │ Detection   │  │ Segmentation│  │ Context, Tracking   │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      Claude API                             │
│         Contextual understanding & natural language         │
└─────────────────────────────────────────────────────────────┘
```

## Quick Start

### Prerequisites

- Python 3.11+
- Node.js 18+
- [uv](https://github.com/astral-sh/uv) (Python package manager)
- Anthropic API key

### 1. Clone and Setup

```bash
cd hud

# Setup server
cd server
uv sync
cd ..

# Setup web client
cd web-client
npm install
cp .env.example .env.local
# Edit .env.local and add your ANTHROPIC_API_KEY
cd ..
```

### 2. Start the Application

**Option A: Using the startup script (recommended)**

```bash
chmod +x start-app.sh
./start-app.sh
```

**Option B: Manual startup**

Terminal 1 - MCP Server:
```bash
cd server
uv run uvicorn server:app --host 0.0.0.0 --port 8000 --reload
```

Terminal 2 - Web Client:
```bash
cd web-client
npm run dev
```

### 3. Open the App

Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. **Enable Camera**: Click the "Enable Camera" button to start your webcam
2. **Scan**: Click the "🔍 Scan" button to analyze the current frame
3. **Auto Mode**: Enable "Auto" for continuous scanning every 3 seconds
4. **Chat**: Type questions about what you see in the chat panel

### Example Queries

- "What objects do you see?"
- "Tell me about that person on the left"
- "Is there anything dangerous in view?"
- "Count how many people are in the frame"
- "What brand is that laptop?"

## MCP Tools Available

| Tool | Description |
|------|-------------|
| `detect_objects` | Fast YOLO-based object detection with bounding boxes |
| `segment_object` | Precise SAM-based segmentation with point/box prompts |
| `analyze_scene` | High-level scene analysis with spatial relationships |
| `get_object_context` | Contextual information about detected object classes |
| `track_objects` | Track objects across frames with persistent IDs |

## Configuration

### Web Client (`web-client/config.json`)

- `camera.captureInterval`: Auto-scan interval in milliseconds
- `ai.model`: Claude model to use
- `ai.maxToolCallIterations`: Max tool calls per request
- `hud.boxColor`: Detection box color

### Server Environment

The server will automatically download YOLOv8 weights on first run. For SAM:

1. Download SAM weights from [Meta's repo](https://github.com/facebookresearch/segment-anything#model-checkpoints)
2. Place in `server/` directory or set `SAM_MODEL_PATH`

## Development

### Server

```bash
cd server
uv run uvicorn server:app --reload
```

### Web Client

```bash
cd web-client
npm run dev
```

## Roadmap

- [ ] Vision Pro integration (ARKit + visionOS)
- [ ] Real-time object tracking overlay
- [ ] Voice commands for hands-free operation
- [ ] Custom object training
- [ ] Multi-camera support
- [ ] Cloud deployment

## Tech Stack

**Server**:
- FastMCP 2.0 - MCP protocol implementation
- YOLOv8 - Object detection
- SAM 2 - Instance segmentation
- FastAPI - HTTP server

**Client**:
- Next.js 15 - React framework
- Tailwind CSS 4 - Styling
- MCP SDK - Server communication
- Anthropic SDK - Claude integration

## License

MIT

