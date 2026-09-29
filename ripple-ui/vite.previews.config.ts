import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

// Separate HTML entrypoints and output: the real app and its API config stay intact.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { host: "127.0.0.1", port: 5186, strictPort: true },
  preview: { host: "127.0.0.1", port: 5186, strictPort: true },
  build: {
    outDir: "previews/dist",
    rollupOptions: { input: {
      manager: fileURLToPath(new URL("./previews/program-manager.html", import.meta.url)),
      team: fileURLToPath(new URL("./previews/team.html", import.meta.url)),
      leadership: fileURLToPath(new URL("./previews/leadership.html", import.meta.url)),
    } },
  },
});
