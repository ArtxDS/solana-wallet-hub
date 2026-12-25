import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

const srcRoot = path.resolve(__dirname, "./src");
const appRoot = path.resolve(__dirname, "./app");
const testsRoot = path.resolve(__dirname, "./tests");

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: /^@\//, replacement: `${srcRoot}/` },
      { find: /^@app\//, replacement: `${appRoot}/` },
      { find: /^@tests\//, replacement: `${testsRoot}/` },
      {
        find: /^server-only$/,
        replacement: path.resolve(testsRoot, "support/server-only.ts"),
      },
    ],
  },
  test: {
    globals: true,
    setupFiles: [path.resolve(testsRoot, "support/setup.ts")],
    restoreMocks: true,
    unstubGlobals: true,
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["tests/unit/**/*.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["tests/integration/**/*.test.{ts,tsx}"],
        },
      },
      {
        extends: true,
        test: {
          name: "components",
          environment: "jsdom",
          include: ["tests/components/**/*.test.{ts,tsx}"],
        },
      },
    ],
  },
});
