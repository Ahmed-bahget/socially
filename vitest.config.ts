import { fileURLToPath } from "node:url";

// Plain object rather than defineConfig so the config loads without resolving
// vitest itself from this directory. PostCSS is switched off: these are unit
// tests of server actions, and there is no CSS to process.
export default {
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  css: { postcss: { plugins: [] } },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
};
