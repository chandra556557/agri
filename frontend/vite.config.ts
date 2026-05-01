import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

const BACKEND = process.env.VITE_BACKEND ?? "http://127.0.0.1:8765";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5500,
    proxy: {
      "/scan": { target: BACKEND, changeOrigin: true },
      "/pqc":  { target: BACKEND, changeOrigin: true },
      "/kp":   { target: BACKEND, changeOrigin: true },
    },
  },
});
