import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["**/*.{test,spec}.{ts,tsx,mts,cts,js,jsx}"],
    exclude: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      ".cache/**",
      ".git/**",
      "**/.shopify/**",
      "**/.react-router/**",
    ],
    passWithNoTests: false,
    pool: "forks",
  },
});
