import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base "./" so the built page works from any sub-path (GitHub Pages serves it under /edumind-funding-page/).
export default defineConfig({
  base: "./",
  plugins: [react()],
  build: { outDir: "dist", sourcemap: false },
});
