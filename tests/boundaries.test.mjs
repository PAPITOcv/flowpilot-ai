import assert from "node:assert/strict";
import { ESLint, Linter } from "eslint";
import tseslint from "typescript-eslint";
import { join } from "node:path";
import { test } from "node:test";
import { boundaryRule, isServerConfiguration } from "../scripts/boundaries.mts";
import { fixture, workspace, write, root } from "./helpers.mjs";

test("N1 configuration exemptions are rooted in the workspace on Windows and Linux", () => {
  for (const [workspacePath, separator] of [
    ["/repo/apps/shopify", "/"],
    ["C:\\repo\\apps\\shopify", "\\"],
  ]) {
    const file = (name) =>
      workspacePath + separator + name.replaceAll("/", separator);
    for (const name of [
      "app/config.server.ts",
      "app/.server/config.ts",
      "app/config.server.mjs",
      "app/.server/config.cts",
    ])
      assert.equal(
        isServerConfiguration(workspacePath, file(name)),
        true,
        name,
      );
    for (const name of [
      "app/routes/config.server.ts",
      "app/routes/app/config.server.ts",
      "app/nested/app/.server/config.ts",
      "app/.server/nested/config.ts",
      "src/app/config.server.ts",
      "app/config.server.tsx",
      "app/config.server.ts.bak",
      "../other/app/config.server.ts",
    ])
      assert.equal(
        isServerConfiguration(workspacePath, file(name)),
        false,
        name,
      );
  }
});

test("N1 real ESLint rejects route lookalikes and nested config paths while preserving legitimate tooling", async () => {
  const eslint = new ESLint({ cwd: root });
  const source = "export const setting = process.env.NODE_ENV;";
  const allowed = [
    "apps/shopify/app/config.server.mjs",
    "apps/shopify/app/.server/config.mjs",
    "scripts/probe.mjs",
  ];
  const rejected = [
    "apps/shopify/app/routes/config.server.mjs",
    "apps/shopify/app/routes/app/config.server.mjs",
    "apps/shopify/app/nested/app/.server/config.mjs",
    "apps/shopify/app/.server/nested/config.mjs",
    "apps/shopify/app/plain.mjs",
    "apps/shopify/app/private.server.mjs",
    "apps/shopify/src/app/config.server.mjs",
    "apps/shopify/vite.config.mjs",
  ];
  for (const path of [...allowed, ...rejected]) {
    const [result] = await eslint.lintText(source, {
      filePath: join(root, path),
    });
    assert.equal(
      result.messages.some((m) => m.fatal),
      false,
      path,
    );
    assert.equal(
      result.messages.some(
        (m) =>
          m.ruleId === "architecture/boundaries" &&
          /environment access/u.test(m.message),
      ),
      rejected.includes(path),
      path,
    );
    if (allowed.includes(path)) assert.deepEqual(result.messages, [], path);
  }
  const [tooling] = await eslint.lintText(
    'import { defineConfig } from "vite"; export default defineConfig({});',
    { filePath: join(root, "apps/shopify/vite.config.mjs") },
  );
  assert.deepEqual(tooling.messages, []);
});
test("repository ESLint really enables boundaries", async () => {
  const eslint = new ESLint({ cwd: root });
  const [result] = await eslint.lintText('import "openai/resources";', {
    filePath: join(root, "packages/foundation/src/probe.mjs"),
  });
  assert.ok(
    result.messages.some(
      (message) => message.ruleId === "architecture/boundaries",
    ),
  );
});
test("repository ESLint covers JSX and CommonJS without rejecting permitted formats", async () => {
  const eslint = new ESLint({ cwd: root });
  const cases = [
    ["probe.cjs", 'module.exports = require("openai");', true],
    ["probe.jsx", 'import "openai";', true],
    ["probe.jsx", 'import "openai"; export default <div />;', true],
    ["probe.cjs", 'module.exports = require("node:path");', false],
    ["probe.cjs", 'module.exports = require("./index.js");', false],
    ["probe.jsx", 'import "node:path"; export default <div />;', false],
    ["probe.jsx", 'import "./index.js"; export default <div />;', false],
  ];
  for (const [file, code, forbidden] of cases) {
    const [result] = await eslint.lintText(code, {
      filePath: join(root, "packages/foundation/src", file),
    });
    assert.equal(
      result.messages.some((message) => message.fatal),
      false,
      code,
    );
    assert.equal(
      result.messages.some(
        (message) => message.ruleId === "architecture/boundaries",
      ),
      forbidden,
      code,
    );
    if (!forbidden) assert.deepEqual(result.messages, [], code);
  }
});
test("repository ESLint rejects calculated import.meta access and preserves direct metadata", async () => {
  const eslint = new ESLint({ cwd: root });
  const negative = [
    'const key = "resolve"; import.meta[key]("openai");',
    'const key = "resolve"; const resolver = import.meta[key]; resolver("openai");',
    'import.meta["resolve"]("openai");',
    'import.meta["re" + "solve"]("openai");',
    'import.meta[`resolve`]("openai");',
    'const key = "resolve"; import.meta?.[key]("openai");',
  ];
  const positive = [
    'import.meta.resolve("node:path");',
    'import.meta.resolve("./index.js");',
    "export const metadata = [import.meta.url, import.meta.dirname, import.meta.filename, import.meta.main];",
  ];
  for (const code of [...negative, ...positive]) {
    const [result] = await eslint.lintText(code, {
      filePath: join(root, "packages/foundation/src/probe.mjs"),
    });
    assert.equal(
      result.messages.some((message) => message.fatal),
      false,
      code,
    );
    if (negative.includes(code))
      assert.ok(
        result.messages.some(
          (message) => message.ruleId === "architecture/boundaries",
        ),
        code,
      );
    else assert.deepEqual(result.messages, [], code);
  }
});
test("ESM, CommonJS, TypeScript types and resolution forms obey declared layers", () =>
  fixture((directory) => {
    workspace(directory, "packages/core", "domain");
    workspace(directory, "packages/adapter", "adapter");
    const app = workspace(directory, "apps/application", "application");
    app.dependencies = { "@flowpilot/adapter": "0.0.0" };
    write(directory, "apps/application/package.json", app);
    const linter = new Linter({ cwd: directory });
    const config = [
      {
        files: ["**/*.ts"],
        languageOptions: {
          parser: tseslint.parser,
          parserOptions: { sourceType: "module", ecmaVersion: "latest" },
        },
        plugins: {
          architecture: { rules: { boundaries: boundaryRule(directory) } },
        },
        rules: { "architecture/boundaries": "error" },
      },
    ];
    function lint(key, code, file = "src/probe.ts") {
      const messages = linter.verify(code, config, {
        filename: join(directory, key, file),
      });
      assert.equal(
        messages.some((message) => message.fatal || message.ruleId === null),
        false,
        JSON.stringify(messages),
      );
      return messages.filter(
        (message) => message.ruleId === "architecture/boundaries",
      );
    }
    const negative = [
      'import "openai/resources";',
      'export * from "@flowpilot/adapter";',
      'export {x} from "../../adapter/src/index.js";',
      'require("openai");',
      'await import("openai");',
      "await import(provider);",
      "createRequire(import.meta.url);",
      'type X = import("@flowpilot/adapter").X;',
      'import X = require("@flowpilot/adapter");',
      'import.meta.resolve("@flowpilot/adapter");',
      "const resolver = import.meta.resolve;",
      'import.meta["resolve"]("openai");',
      'const key = "resolve"; import.meta[key]("openai");',
      'import.meta["re" + "solve"]("openai");',
      'import "node:module";',
      'import "#/adapter";',
      'require.resolve("openai");',
      'module.require("openai");',
      "const load = require;",
    ];
    for (const code of negative)
      assert.ok(lint("packages/core", code).length, code);
    assert.equal(
      lint("apps/application", 'import "@flowpilot/adapter";').length,
      0,
    );
    assert.equal(
      lint("apps/application", 'type X = import("@flowpilot/adapter").X;')
        .length,
      0,
    );
    assert.equal(
      lint("apps/application", 'import.meta.resolve("@flowpilot/adapter");')
        .length,
      0,
    );
    assert.ok(
      lint("apps/application", 'import "@flowpilot/adapter/src/index.js";')
        .length,
    );
    assert.ok(
      lint("apps/application", 'import "prettier";').length,
      "Hoisted root dependencies are not workspace declarations.",
    );
    assert.equal(lint("packages/core", 'import "node:path";').length, 0);
    assert.ok(
      lint(
        "apps/application",
        'import "@flowpilot/adapter";',
        "src/probe.client.ts",
      ).some((message) =>
        /browser-only module cannot import server workspace/u.test(
          message.message,
        ),
      ),
    );
  }));
