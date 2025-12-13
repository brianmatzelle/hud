#!/bin/bash

# HUD Vision App Startup Script
# Starts both the MCP server and web client

set -e

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

echo -e "${CYAN}🚀 Starting HUD Vision Application${NC}"
echo ""

# Check if tmux is available
if ! command -v tmux &> /dev/null; then
    echo -e "${RED}Error: tmux is required to run this script${NC}"
    echo "Install with: sudo pacman -S tmux (Arch) or brew install tmux (macOS)"
    exit 1
fi

# Create or attach to tmux session
SESSION_NAME="hud"

# Kill existing session if it exists
tmux kill-session -t $SESSION_NAME 2>/dev/null || true

# Create new session with server pane
tmux new-session -d -s $SESSION_NAME -n "hud"

# Split horizontally for server and client
tmux split-window -h -t $SESSION_NAME

# Left pane: MCP Server
tmux send-keys -t $SESSION_NAME:0.0 "cd $(pwd)/server && echo -e '${GREEN}Starting MCP Server...${NC}' && uv run uvicorn server:app --host 0.0.0.0 --port 8000 --reload" C-m

# Right pane: Web Client
tmux send-keys -t $SESSION_NAME:0.1 "cd $(pwd)/web-client && echo -e '${GREEN}Starting Web Client...${NC}' && npm run dev" C-m

echo -e "${GREEN}✅ HUD Vision started in tmux session '${SESSION_NAME}'${NC}"
echo ""
echo "Commands:"
echo "  tmux attach -t $SESSION_NAME    - Attach to the session"
echo "  tmux kill-session -t $SESSION_NAME - Stop the application"
echo ""
echo "URLs:"
echo "  Web Client: http://localhost:3000"
echo "  MCP Server: http://localhost:8000"
echo ""

# Attach to the session
tmux attach -t $SESSION_NAME


