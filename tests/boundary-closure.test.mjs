import assert from "node:assert/strict";
import { test } from "node:test";
import { join } from "node:path";
import { ESLint, Linter } from "eslint";
import { createServer } from "vite";
import repositoryConfig from "../eslint.config.mjs";
import {
  boundaryRule,
  moduleRole,
  workspaceModulePath,
  isServerConfiguration,
} from "../scripts/boundaries.mts";
import { routerFixture } from "./react-router.fixture.mjs";
import { root, write } from "./helpers.mjs";

const providers = [
  "postgres",
  "pg-native",
  "pg-boss",
  "@neondatabase/serverless",
  "@shopify/admin-api-client",
  "openai",
  "unreviewed-provider",
  "pg",
  "drizzle-orm",
  "@shopify/shopify-api",
  "@shopify/shopify-app-react-router",
];

async function withLint(callback) {
  const actual = new ESLint({ cwd: root });
  const effective = await actual.calculateConfigForFile(
    join(root, "apps/shopify/app/probe.mjs"),
  );
  await routerFixture(async ({ directory, app, key, metadata }) => {
    Object.assign(
      metadata.dependencies,
      Object.fromEntries(providers.map((name) => [name, "0.0.0"])),
    );
    write(directory, `${key}/package.json`, metadata);
    const config = {
      languageOptions: effective.languageOptions,
      linterOptions: effective.linterOptions,
      rules: effective.rules,
      plugins: {
        ...effective.plugins,
        architecture: { rules: { boundaries: boundaryRule(directory) } },
      },
    };
    const linter = new Linter({ cwd: directory });
    const lint = (file, code) => {
      const result = linter.verify(code, config, { filename: join(app, file) });
      assert.equal(
        result.some((m) => m.fatal || m.ruleId === null),
        false,
        JSON.stringify(result),
      );
      return result.filter((m) => m.ruleId === "architecture/boundaries");
    };
    await callback({ directory, app, key, lint });
  });
}

test("A real ESLint does not exempt test-named application modules and preserves isolated tests", async () => {
  await withLint(async ({ directory, app, key, lint }) => {
    for (const file of [
      "app/routes/app.test.mjs",
      "app/routes/nested/app.spec.mjs",
      "app/components/view.test.mjs",
      "app/shared.spec.mjs",
      "lib/helper.test.mjs",
      "App/routes/app.test.mjs",
      "APP/shared.spec.mjs",
    ])
      for (const code of [
        'import "node:crypto";',
        'await import("pg");',
        "export const value = process.env.NODE_ENV;",
      ])
        assert.ok(lint(file, code).length, `${file}: ${code}`);
    assert.deepEqual(
      lint(
        "tests/probe.test.mjs",
        'import "node:crypto"; export const value = process.env.NODE_ENV;',
      ),
      [],
    );
    for (const file of [
      "app/routes/app.test.tsx",
      "app/routes/app.spec.tsx",
      "app/routes/nested/app.test.tsx",
    ])
      write(
        directory,
        `${key}/${file}`,
        'import "node:crypto"; export const value = process.env.NODE_ENV; export default function Probe() { return <main>probe</main>; }',
      );
    const config = repositoryConfig.map((entry) => ({
      ...entry,
      ...(entry.languageOptions?.parserOptions
        ? {
            languageOptions: {
              ...entry.languageOptions,
              parserOptions: {
                ...entry.languageOptions.parserOptions,
                tsconfigRootDir: directory,
              },
            },
          }
        : {}),
      ...(entry.plugins?.architecture
        ? {
            plugins: {
              ...entry.plugins,
              architecture: { rules: { boundaries: boundaryRule(directory) } },
            },
          }
        : {}),
    }));
    const eslint = new ESLint({
      cwd: directory,
      overrideConfigFile: true,
      overrideConfig: config,
    });
    const results = await eslint.lintFiles([join(app, "app/routes/**/*.tsx")]);
    for (const result of results.filter((r) =>
      /\.(test|spec)\.tsx$/u.test(r.filePath),
    )) {
      assert.equal(
        result.messages.some((m) => m.fatal),
        false,
        JSON.stringify(result.messages),
      );
      const errors = result.messages.filter(
        (m) => m.ruleId === "architecture/boundaries",
      );
      assert.ok(
        errors.some((m) => /environment access/u.test(m.message)),
        result.filePath,
      );
      assert.ok(
        errors.some((m) => /server/u.test(m.message)),
        result.filePath,
      );
    }
    assert.equal(
      results.filter((r) => /\.(test|spec)\.tsx$/u.test(r.filePath)).length,
      3,
    );
  });
});

test("B real boundary configuration covers external runtime modules and rejects tooling reentry", async () => {
  await withLint(({ lint }) => {
    for (const file of [
      "lib/db.mjs",
      "server/db.mjs",
      "src/db.mjs",
      "App/db.mjs",
      "APP/db.mjs",
      "unknown/db.mjs",
    ])
      for (const code of [
        'import "pg";',
        'import "node:crypto";',
        'export * from "postgres";',
        'await import("openai");',
      ])
        assert.ok(lint(file, code).length, `${file}: ${code}`);
    assert.deepEqual(lint("lib/db.server.mjs", 'import "pg";'), []);
    assert.deepEqual(
      lint("server/.server/db.mjs", 'import "node:crypto";'),
      [],
    );
    assert.deepEqual(lint("lib/pure.mjs", 'import "react";'), []);
    assert.deepEqual(
      lint("app/routes/probe.mjs", 'import "../../lib/pure";'),
      [],
    );
    for (const code of [
      'import "../../tests/probe.test.mjs";',
      'import "../../tests";',
      'import "../../vite.config";',
      'import "~/lib/db";',
      'import "@/lib/db";',
      'import "#db";',
      "await import(target);",
    ])
      assert.ok(lint("app/routes/probe.mjs", code).length, code);
    assert.deepEqual(
      lint("app/routes/probe.mjs", 'import "../../lib/db";'),
      [],
    );
    assert.ok(
      lint("lib/db.mjs", 'import "pg";').length,
      "the external dependency must be checked, even when the route import itself is valid",
    );
    assert.deepEqual(
      lint(
        "vite.config.mjs",
        'import {defineConfig} from "vite"; export default defineConfig({});',
      ),
      [],
    );
    assert.ok(lint("vite.config.mjs", 'import "pg";').length);
    assert.ok(lint("nested/vite.config.mjs", 'import "vite";').length);
  });
});

test("C declared new providers require server wrappers while approved browser entries remain usable", async () => {
  await withLint(({ lint }) => {
    for (const source of providers)
      for (const code of [
        `import "${source}";`,
        `await import("${source}");`,
        `export * from "${source}";`,
      ]) {
        assert.ok(lint("app/routes/probe.mjs", code).length, code);
        assert.ok(lint("lib/helper.mjs", code).length, code);
        assert.deepEqual(lint("app/private.server.mjs", code), [], code);
      }
    for (const source of [
      "react",
      "react/jsx-runtime",
      "react-dom/client",
      "react-router",
      "@shopify/shopify-app-react-router/react",
    ])
      assert.deepEqual(
        lint("app/routes/probe.mjs", `import "${source}";`),
        [],
        source,
      );
    for (const source of [
      "react-dom/server",
      "react/unreviewed",
      "react-router/unreviewed",
      "@shopify/shopify-app-react-router/adapters/node",
    ])
      assert.ok(
        lint("app/routes/probe.mjs", `import "${source}";`).length,
        source,
      );
  });
});

test("B path classification is conservative across Windows/Linux case variants", () => {
  for (const base of ["/repo/apps/probe", "C:\\repo\\apps\\probe"]) {
    for (const name of [
      "app/routes/app.test.tsx",
      "App/routes/app.test.tsx",
      "APP/routes/app.spec.tsx",
      "lib/db.ts",
      "server/db.ts",
      "src/helper.test.ts",
      "Tests/helper.test.ts",
      "nested/vite.config.ts",
    ]) {
      const file = `${base}/${name}`;
      const path = workspaceModulePath(base, file);
      assert.equal(path, name);
      assert.equal(moduleRole(path), "runtime", name);
      assert.equal(isServerConfiguration(base, file), false, name);
    }
    assert.equal(
      moduleRole(workspaceModulePath(base, `${base}/tests/helper.test.ts`)),
      "test",
    );
    assert.equal(
      moduleRole(workspaceModulePath(base, `${base}/vite.config.ts`)),
      "tooling",
    );
    assert.equal(
      isServerConfiguration(base, `${base}/App/config.server.ts`),
      false,
    );
    assert.equal(
      isServerConfiguration(base, `${base}/APP/.server/config.ts`),
      false,
    );
    assert.equal(workspaceModulePath(base, `${base}/../other/db.ts`), "");
    assert.equal(moduleRole(""), "runtime");
  }
});

const relativeForms = (source) => [
  `import "${source}";`,
  `await import("${source}");`,
  `export * from "${source}";`,
  `export { value } from "${source}";`,
  `require("${source}");`,
  `require.resolve("${source}");`,
];
function assertRuntimeDestination(lint, source) {
  for (const code of relativeForms(source)) {
    const errors = lint("app/routes/probe.mjs", code);
    assert.equal(errors.length, 1, code);
    assert.match(
      errors[0].message,
      /runtime cannot import test or tooling modules/u,
      code,
    );
  }
}

test("B1 relative destination checks reject case variants without changing physical module roles", async () => {
  await withLint(({ lint }) => {
    for (const source of [
      "../../Tests/helper",
      "../../TESTS/diagnostics.test",
      "../../Tests/helper.ts",
      "../../VITE.CONFIG",
      "../../VITE.CONFIG.ts",
      "../../React-Router.Config.mjs",
      "../Routes",
      "../Routes.ts",
    ])
      assertRuntimeDestination(lint, source);
    for (const source of ["../../lib/pure", "../../TestsAreRuntime/helper"])
      for (const code of relativeForms(source))
        assert.deepEqual(lint("app/routes/probe.mjs", code), [], code);
    // Source identity remains case-sensitive; only security comparisons of
    // destinations are conservative. No Linux filesystem alias is inferred.
    assert.equal(moduleRole("Tests/helper.ts"), "runtime");
    assert.equal(moduleRole("VITE.CONFIG.ts"), "runtime");
  });
});

test("B2 relative destination checks reject fragments and combined query suffixes", async () => {
  await withLint(({ lint }) => {
    for (const base of [
      "../../vite.config",
      "../../vite.config.ts",
      "../../react-router.config",
      "../../react-router.config.ts",
      "../routes",
      "../routes.ts",
      "../../tests",
      "../../tests/helper.ts",
      "../../VITE.CONFIG",
      "../../Tests/helper",
    ])
      for (const suffix of ["#x", "?raw", "?raw#x", "#x?raw"])
        assertRuntimeDestination(lint, `${base}${suffix}`);
    for (const source of [
      "../../lib/pure.ts#x",
      "../../lib/pure?raw#x",
      "../components/view#x?raw",
    ])
      for (const code of relativeForms(source))
        assert.deepEqual(lint("app/routes/probe.mjs", code), [], code);
    assert.match(
      lint("app/routes/probe.mjs", 'import "../../../../outside.ts#x";')[0]
        .message,
      /relative workspace escape/u,
    );
  });
});

test("B2 installed Vite resolves query and fragment imports to the underlying fixture file", async () => {
  await routerFixture(async ({ directory, app, key }) => {
    write(directory, `${key}/lib/pure.ts`, "export const value = 1;\n");
    const server = await createServer({
      configFile: false,
      root: app,
      appType: "custom",
      logLevel: "silent",
      optimizeDeps: { noDiscovery: true, include: [] },
      server: { middlewareMode: true, watch: null, ws: false },
    });
    try {
      for (const base of [
        ["../../vite.config", "vite.config.ts"],
        ["../../vite.config.ts", "vite.config.ts"],
        ["../../react-router.config", "react-router.config.ts"],
        ["../routes", "app/routes.ts"],
        ["../../lib/pure", "lib/pure.ts"],
      ])
        for (const suffix of ["#x", "?raw", "?raw#x", "#x?raw"]) {
          const resolved = await server.pluginContainer.resolveId(
            `${base[0]}${suffix}`,
            join(app, "app/routes/probe.tsx"),
          );
          assert.ok(resolved, `${base[0]}${suffix}`);
          assert.equal(
            resolved.id.replace(/[?#].*$/u, ""),
            join(app, base[1]).replaceAll("\\", "/"),
          );
          assert.ok(resolved.id.endsWith(suffix), resolved.id);
        }
    } finally {
      await server.close();
    }
  });
});
