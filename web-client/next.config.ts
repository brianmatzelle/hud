import type { NextConfig } from "next";

// Fix for localStorage being provided without valid implementation
// This happens when Node.js is started with --localstorage-file without a valid path
// (common in some IDE environments like Cursor)
if (
  typeof globalThis.localStorage !== "undefined" &&
  typeof globalThis.localStorage.getItem !== "function"
) {
  const storage = new Map<string, string>();
  (globalThis as Record<string, unknown>).localStorage = {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
    key: (index: number) => Array.from(storage.keys())[index] ?? null,
    get length() {
      return storage.size;
    },
  };
}

const nextConfig: NextConfig = {
  // Enable server actions for camera handling
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb", // Allow larger payloads for image frames
    },
  },
  // Disable the dev indicator that can cause localStorage issues in some environments
  devIndicators: false,
};

export default nextConfig;

