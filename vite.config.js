import { defineConfig } from "vite";
import { assembleHtml } from "./scripts/assemble-html.mjs";

export default defineConfig({
  root: "demo",
  base: "./",
  plugins: [
    {
      name: "assemble-demo-html",
      transformIndexHtml: {
        order: "pre",
        handler: (html) => assembleHtml(html),
      },
    },
  ],
  build: {
    outDir: "../dist",
    emptyOutDir: true,
  },
});
