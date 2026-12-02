import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    preserveSymlinks: true,
  },
  optimizeDeps: {
    // svg-viewer is a linked (source) package, not a prebuilt dep. Keep it out
    // of the dependency pre-bundler so its source is watched and picked up.
    exclude: ["svg-viewer"],
  },
  server: {
    port: 3000,
  },
});
