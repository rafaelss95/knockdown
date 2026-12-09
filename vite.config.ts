import solid from "@solidjs/vite-plugin";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

export default defineConfig({
  base: "/app/",
  build: {
    emptyOutDir: true,
    outDir: fileURLToPath(new URL("dist/app", import.meta.url)),
  },
  css: {
    lightningcss: { drafts: { customMedia: true } },
    transformer: "lightningcss",
  },
  plugins: [solid()],
  root: fileURLToPath(new URL("source/client", import.meta.url)),
});
