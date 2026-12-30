// The private viewer copy of the app: the same screens as the public link, built from the same code.
// It runs inside a frame, so it is plain files next to each other with fixed names.
//
// Build: bun run build:viewer   Output: dist-viewer/
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  base: "./",
  publicDir: false,
  plugins: [
    react(),
    tailwindcss(),
    tsconfigPaths(),
    {
      name: "plain-tags",
      transformIndexHtml: {
        order: "post",
        handler: (html) => html.replaceAll(" crossorigin", ""),
      },
    },
  ],
  build: {
    outDir: "dist-viewer",
    assetsDir: "",
    assetsInlineLimit: 0,
    rolldownOptions: {
      input: "index.viewer.html",
      output: {
        codeSplitting: false,
        entryFileNames: "app.js",
        assetFileNames: ({ names }) => (names[0]?.endsWith(".css") ? "app.css" : "[name][extname]"),
      },
    },
  },
});
