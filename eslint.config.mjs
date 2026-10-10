import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import tseslint from "typescript-eslint";
import { boundaryRule } from "./scripts/boundaries.mts";

export default defineConfig(
  {
    ignores: [
      "**/node_modules/**",
      "**/dist/**",
      "**/build/**",
      "**/.react-router/**",
      "**/coverage/**",
      ".cache/**",
    ],
  },
  {
    files: ["**/*.{js,jsx,mjs,cjs}"],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "module",
      globals: { process: "readonly" },
    },
  },
  {
    files: ["**/*.cjs"],
    languageOptions: { sourceType: "commonjs" },
  },
  {
    files: ["**/*.jsx"],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
  },
  {
    files: ["**/*.{ts,tsx,mts,cts}"],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
  },
  {
    files: ["{apps,packages,extensions}/**/*.{ts,tsx,mts,cts,js,jsx,mjs,cjs}"],
    plugins: {
      architecture: {
        rules: { boundaries: boundaryRule(import.meta.dirname) },
      },
    },
    rules: { "architecture/boundaries": "error" },
  },
  {
    files: ["packages/foundation/src/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@shopify/**",
                "openai",
                "@supabase/**",
                "react",
                "react-dom",
                "**/apps/**",
              ],
              message:
                "Foundation code must remain independent of product frameworks and providers.",
            },
          ],
        },
      ],
    },
  },
);
