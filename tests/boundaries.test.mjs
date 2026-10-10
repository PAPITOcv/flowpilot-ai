import assert from "node:assert/strict";
import { ESLint, Linter } from "eslint";
import tseslint from "typescript-eslint";
import { join } from "node:path";
import { test } from "node:test";
import { boundaryRule } from "../scripts/boundaries.mts";
import { fixture, workspace, write, root } from "./helpers.mjs";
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
    function lint(key, code) {
      const messages = linter.verify(code, config, {
        filename: join(directory, key, "src/probe.ts"),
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
  }));
