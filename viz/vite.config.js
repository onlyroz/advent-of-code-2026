import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      // Import puzzle code: import { … } from "@aoc/day09/core.js"
      "@aoc": path.resolve(root, "../src/days"),
    },
  },
  server: {
    fs: {
      allow: [path.resolve(root, "..")],
    },
  },
});
