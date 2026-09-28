import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  build: { outDir: "dist" },
  // Stage 3: the Ripple service (backend/, FastAPI) runs on port 8000; the
  // development and preview servers forward /api to it, so the browser talks
  // to one origin and no cross-origin setup is needed.
  server: { host: "127.0.0.1", port: 5174, proxy: { "/api": "http://127.0.0.1:8000" } },
  preview: { host: "127.0.0.1", port: 5174, proxy: { "/api": "http://127.0.0.1:8000" } },
});
