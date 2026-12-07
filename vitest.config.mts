import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Store tests run in plain Node: the store is vanilla and needs no DOM.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    environment: "node",
    include: ["src/**/*.test.ts"],
  },
});
