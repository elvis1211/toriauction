import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "TORII_");
  const demo = env.TORII_DEMO_SERVER === "true";
  return {
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: demo ? 5284 : 5184,
    strictPort: true,
    cors: true,
    proxy: {
      "/api": {
        target: demo ? "http://127.0.0.1:8284" : "http://127.0.0.1:8184",
        changeOrigin: true,
      },
    },
  },
  preview: { cors: true },
  build: { sourcemap: true },
  };
});
