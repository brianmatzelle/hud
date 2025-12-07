import type { Config } from "@/types/config";
import configData from "../../config.json";

// Load and validate config
export const config: Config = configData as Config;

// Helper functions to access config values
export const getAppConfig = () => config.app;
export const getMCPConfig = () => config.mcp;
export const getAIConfig = () => config.ai;
export const getCameraConfig = () => config.camera;
export const getHUDConfig = () => config.hud;

// Get primary MCP server
export const getPrimaryMCPServer = () => config.mcp.servers.primary;

// Get MCP server by ID
export const getMCPServer = (serverId: string) => {
  if (serverId === "primary") {
    return config.mcp.servers.primary;
  }
  return config.mcp.servers[serverId];
};

// Get full MCP URL for a server
export const getMCPServerURL = (serverId: string = "primary") => {
  const server = getMCPServer(serverId);
  if (!server) {
    throw new Error(`MCP server '${serverId}' not found in config`);
  }

  // Check for environment variable override
  const envKey = `NEXT_PUBLIC_${server.id.toUpperCase()}_MCP_URL`;
  const envUrl = process.env[envKey];

  return `${envUrl || server.url}${server.endpoint}`;
};

export default config;

