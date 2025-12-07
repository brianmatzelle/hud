export interface MCPServer {
  id: string;
  name: string;
  url: string;
  endpoint: string;
}

export interface MCPConfig {
  servers: {
    primary: MCPServer;
    [key: string]: MCPServer;
  };
  client: {
    name: string;
    version: string;
  };
  fallbackTools: Array<{
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
  }>;
}

export interface AIConfig {
  model: string;
  maxTokens: number;
  maxToolCallIterations: number;
  systemPrompt: string;
}

export interface CameraConfig {
  defaultWidth: number;
  defaultHeight: number;
  captureInterval: number;
  autoCapture: boolean;
}

export interface HUDConfig {
  overlayOpacity: number;
  boxColor: string;
  textColor: string;
  fontSize: number;
}

export interface Config {
  app: {
    name: string;
    description: string;
    version: string;
  };
  mcp: MCPConfig;
  ai: AIConfig;
  camera: CameraConfig;
  hud: HUDConfig;
}

