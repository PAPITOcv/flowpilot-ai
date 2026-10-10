import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath, URL } from "node:url";

test("Git ignores generated Shopify/test output while retaining source", () => {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const generated = [
    "apps/shopify/.shopify/cache.json",
    "apps/shopify/.react-router/types/routes.ts",
    "playwright-report/index.html",
    "test-results/trace.zip",
    "extensions/widget/dist/index.js",
  ];
  const source = [
    "apps/shopify/app/routes.ts",
    "apps/shopify/shopify.app.toml",
    "extensions/widget/shopify.extension.toml",
    "extensions/widget/blocks/widget.liquid",
    "extensions/widget/assets/widget.js",
    "tests/example.test.mjs",
  ];
  for (const [paths, expected] of [
    [generated, 0],
    [source, 1],
  ]) {
    for (const path of paths) {
      const result = spawnSync(
        "git",
        ["check-ignore", "--no-index", "--stdin"],
        { cwd: root, input: `${path}\n`, encoding: "utf8", timeout: 10_000 },
      );
      assert.ifError(result.error);
      assert.equal(result.status, expected, path);
    }
  }
});
