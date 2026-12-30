import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    coverage: {
      provider: "v8",
      include: ["lib/**/*.js", "scripts/**/*.{js,mjs}", "demo/**/*.js"],
      reporter: ["text", "html"],
    },
    projects: [
      {
        test: {
          name: "unit",
          include: ["tests/unit/**/*.test.js"],
          environment: "node",
        },
      },
      {
        test: {
          name: "component",
          include: ["tests/components/**/*.spec.js"],
          environment: "jsdom",
        },
      },
    ],
  },
});
