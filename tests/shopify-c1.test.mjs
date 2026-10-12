import { test } from "node:test";
import assert from "node:assert/strict";
import {
  readFileSync,
  existsSync,
  readdirSync,
  writeFileSync,
  mkdirSync,
  symlinkSync,
} from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { transformWithEsbuild } from "vite";
import { ESLint, Linter } from "eslint";
import { boundaryRule } from "../scripts/boundaries.mts";
import {
  inventory,
  runWorkspaceScript,
  validateReactRouterOutputs,
} from "../scripts/workspaces.mts";
import { smokeReactRouter } from "../scripts/react-router/http.mts";
import { routerFixture } from "./react-router.fixture.mjs";
import { root, write } from "./helpers.mjs";

const diagnosticSentinel = "FLOWPILOT_C1_SERVER_MODULE";
const loaderSentinel = "FLOWPILOT_PRIVATE_LOADER_SENTINEL";

test("A/B real flat routes discover test-named entries and enforce external server wrappers after minification", async () => {
  await routerFixture(async ({ directory, app, key, metadata, config }) => {
    metadata.devDependencies["@react-router/fs-routes"] = "7.18.2";
    write(directory, `${key}/package.json`, metadata);
    mkdirSync(join(app, "node_modules/@react-router"), { recursive: true });
    symlinkSync(
      join(root, "node_modules/@react-router/fs-routes"),
      join(app, "node_modules/@react-router/fs-routes"),
      "junction",
    );
    config.include.push("lib/**/*.ts", "src/**/*.ts");
    write(directory, `${key}/tsconfig.json`, config);
    write(
      directory,
      `${key}/app/routes.ts`,
      'import { flatRoutes } from "@react-router/fs-routes"; export default flatRoutes();',
    );
    const sentinel = "FLOWPILOT_C22B_PRIVATE_LITERAL";
    write(
      directory,
      `${key}/lib/db.server.ts`,
      `import {createHash} from "node:crypto"; const privateRecord=Object.freeze({value:"${sentinel}"}); export function reply(){createHash("sha256").update(privateRecord.value).digest("hex");return {label:"safe-public-label"};}`,
    );
    write(
      directory,
      `${key}/src/barrel.ts`,
      'export {reply} from "../lib/db.server";',
    );
    write(
      directory,
      `${key}/app/routes/app.spec.tsx`,
      "export default function Probe(){return <main>safe-spec-route</main>;}",
    );
    const negative = [
      'import {reply} from "../../lib/db.server"; export default function Probe(){return <main>{reply().label}</main>;}',
      'import {reply} from "../../src/barrel"; export default function Probe(){return <main>{reply().label}</main>;}',
      'import {reply} from "../../src/barrel"; export function clientLoader(){return reply();} export default function Probe(){return <main>probe</main>;}',
      'export async function clientAction(){return (await import("../../lib/db.server")).reply();} export default function Probe(){return <main>probe</main>;}',
    ];
    for (const code of negative) {
      write(directory, `${key}/app/routes/app.test.tsx`, code);
      assert.throws(
        () => runWorkspaceScript(directory, "build"),
        /Server-only module referenced by client/u,
      );
    }
    write(
      directory,
      `${key}/app/routes/app.test.tsx`,
      'import {reply} from "../../src/barrel"; import {useLoaderData} from "react-router"; export function loader(){return reply();} export function action(){return reply();} export default function Probe(){const data=useLoaderData<typeof loader>();return <main>{data.label}</main>;}',
    );
    runWorkspaceScript(directory, "build");
    const entry = join(app, "build/server/index.js");
    assert.ok(readFileSync(entry, "utf8").includes(sentinel));
    await minifyCompiledBuild(app);
    assert.ok(readFileSync(entry, "utf8").includes(sentinel));
    assertClientIsolation(join(app, "build/client"), sentinel);
    const build = await import(pathToFileURL(entry).href);
    const route = Object.values(build.routes).find(
      (r) => r.file === "routes/app.test.tsx" || r.id === "routes/app.test",
    );
    assert.ok(route, "test-named file must really be registered as a route");
    assert.ok(
      Object.values(build.routes).some(
        (r) => r.file === "routes/app.spec.tsx" || r.id === "routes/app.spec",
      ),
    );
    for (const operation of ["loader", "action"]) {
      const result = await route.module[operation]();
      assert.deepEqual(result, { label: "safe-public-label" });
      assert.equal(JSON.stringify(result).includes(sentinel), false);
    }
    const response = await smokeReactRouter(entry, "/app/test");
    assert.equal(response.status, 200);
    assert.match(response.body, /safe-public-label/u);
    assert.equal(
      (response.body + JSON.stringify(response.headers)).includes(sentinel),
      false,
    );
  });
});

test("N3 actual lint requires sensitive route/shared imports to use declared server modules", async () => {
  const eslint = new ESLint({ cwd: root });
  const sources = [
    "node:crypto",
    "fs",
    "pg",
    "pg/lib/client",
    "drizzle-orm",
    "drizzle-orm/node-postgres",
    "@shopify/shopify-api",
    "@shopify/shopify-app-react-router",
    "@shopify/shopify-app-react-router/server",
    "@shopify/shopify-app-react-router/server/private",
    "@shopify/shopify-app-react-router/adapters/node",
  ];
  for (const path of [
    "routes/probe.mjs",
    "routes/nested/probe.mjs",
    "shared.mjs",
    "root.mjs",
  ]) {
    for (const source of sources) {
      for (const code of [
        `import "${source}";`,
        `export * from "${source}";`,
        `await import("${source}");`,
      ]) {
        const [result] = await eslint.lintText(code, {
          filePath: join(root, "apps/shopify/app", path),
        });
        assert.equal(
          result.messages.some((m) => m.fatal),
          false,
          code,
        );
        assert.ok(
          result.messages.some(
            (m) =>
              m.ruleId === "architecture/boundaries" &&
              /dedicated .server/u.test(m.message),
          ),
          `${path}: ${code}`,
        );
      }
    }
  }
  // Only declaration/classification is tested for uninstalled provider packages.
  // No SDK/DB implementation or provider build is simulated.
  const effective = await eslint.calculateConfigForFile(
    join(root, "apps/shopify/app/probe.mjs"),
  );
  await routerFixture(({ directory, key, metadata, app }) => {
    Object.assign(metadata.dependencies, {
      pg: "8.23.1",
      "drizzle-orm": "0.45.4",
      "@shopify/shopify-api": "15.0.1",
      "@shopify/shopify-app-react-router": "3.0.2",
    });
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
    for (const source of sources) {
      const code = `import "${source}";`;
      for (const file of [
        "private.server.mjs",
        ".server/private.mjs",
        "routes/private.server.mjs",
      ]) {
        assert.deepEqual(
          linter.verify(code, config, { filename: join(app, "app", file) }),
          [],
          source,
        );
      }
      assert.ok(
        linter
          .verify(code, config, { filename: join(app, "app/routes/probe.mjs") })
          .some(
            (m) =>
              m.ruleId === "architecture/boundaries" &&
              /dedicated .server/u.test(m.message),
          ),
        source,
      );
    }
    assert.deepEqual(
      linter.verify(
        'import "@shopify/shopify-app-react-router/react";',
        config,
        { filename: join(app, "app/routes/probe.mjs") },
      ),
      [],
    );
    assert.ok(
      linter
        .verify('import "undeclared-provider";', config, {
          filename: join(app, "app/private.server.mjs"),
        })
        .some((m) => /must be declared/u.test(m.message)),
    );
  });
});

test("N3 real Router rejects browser uses and preserves loader/action server wrappers and minified SSR", async () => {
  await routerFixture(async ({ directory, key, app }) => {
    const sentinel = "FLOWPILOT_N3_PRIVATE_SERVER_LITERAL";
    write(
      directory,
      `${key}/app/.server/operations.ts`,
      `import { createHash } from "node:crypto"; const state = Object.freeze({ sentinel: "${sentinel}", label: "safe-public-label" }); export function reply() { createHash("sha256").update(state.sentinel).digest("hex"); return {label: state.label}; }`,
    );
    write(
      directory,
      `${key}/app/server-bridge.ts`,
      'export { reply } from "./.server/operations";',
    );
    const negatives = [
      'import { reply } from "../.server/operations"; export default function Probe() { return <main>{reply().label}</main>; }',
      'import { reply } from "../server-bridge"; export default function Probe() { return <main>{reply().label}</main>; }',
      'import { reply } from "../.server/operations"; export function clientLoader() { return reply(); } export default function Probe() { return <main>probe</main>; }',
      'export async function clientAction() { return (await import("../.server/operations")).reply(); } export default function Probe() { return <main>probe</main>; }',
      'export { reply as clientLoader } from "../server-bridge"; export default function Probe() { return <main>probe</main>; }',
    ];
    for (const source of negatives) {
      write(
        directory,
        `${key}/app/routes/probe.tsx`,
        'export const marker = "flowpilot-fixture"; ' + source,
      );
      assert.throws(
        () => runWorkspaceScript(directory, "build"),
        /Server-only module referenced by client/u,
      );
    }
    write(
      directory,
      `${key}/app/routes/probe.tsx`,
      'import { reply } from "../server-bridge"; import type { Route } from "./+types/probe"; export const marker = "flowpilot-fixture"; export function loader() { return reply(); } export function action() { return reply(); } export default function Probe({loaderData}: Route.ComponentProps) { return <main>{loaderData.label}</main>; }',
    );
    runWorkspaceScript(directory, "build");
    const entry = join(app, "build/server/index.js");
    assert.ok(readFileSync(entry, "utf8").includes(sentinel));
    await minifyCompiledBuild(app);
    assert.ok(readFileSync(entry, "utf8").includes(sentinel));
    assertClientIsolation(join(app, "build/client"), sentinel);
    for (const chunk of javascriptChunks(join(app, "build/client")))
      assert.equal(readFileSync(chunk, "utf8").includes("node:crypto"), false);
    await assertPrivateLoader(entry, sentinel, { label: "safe-public-label" });
    const build = await import(pathToFileURL(entry).href);
    const actionRoute = Object.values(build.routes).find(
      (r) => typeof r.module.action === "function",
    );
    assert.ok(actionRoute);
    const actionResult = await actionRoute.module.action();
    assert.deepEqual(actionResult, { label: "safe-public-label" });
    assert.equal(JSON.stringify(actionResult).includes(sentinel), false);
    const response = await smokeReactRouter(entry);
    assert.equal(response.status, 200);
    assert.match(response.body, /safe-public-label/u);
    assert.equal(
      (response.body + JSON.stringify(response.headers)).includes(sentinel),
      false,
    );
  });
});

function javascriptChunks(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((item) => {
    const path = join(directory, item.name);
    if (item.isDirectory()) return javascriptChunks(path);
    return item.isFile() && /\.(?:js|mjs|cjs)$/u.test(item.name) ? [path] : [];
  });
}

function assertClientIsolation(directory, sentinel) {
  const chunks = javascriptChunks(directory);
  assert.ok(chunks.length > 0, "client JavaScript chunks must exist");
  for (const path of chunks) {
    const source = readFileSync(path, "utf8");
    assert.equal(
      source.includes(sentinel),
      false,
      `private sentinel in ${path}`,
    );
    assert.equal(source.includes("node:process"), false, path);
  }
}

async function minifyCompiledBuild(app) {
  for (const target of ["server", "client"]) {
    const chunks = javascriptChunks(join(app, "build", target));
    assert.ok(chunks.length > 0, `${target} compiled chunks must exist`);
    for (const path of chunks) {
      const result = await transformWithEsbuild(
        readFileSync(path, "utf8"),
        path,
        {
          minify: true,
          format: "esm",
          target: "es2023",
        },
      );
      assert.ok(result.code.trim().length > 0);
      writeFileSync(path, result.code);
    }
  }
}

async function assertPrivateLoader(entry, sentinel, expected) {
  const build = await import(pathToFileURL(entry).href);
  const routes = Object.values(build.routes).filter(
    (route) => typeof route.module.loader === "function",
  );
  assert.equal(routes.length, 1);
  const result = await routes[0].module.loader();
  assert.deepEqual(result.data ?? result, expected);
  assert.equal(JSON.stringify(result).includes(sentinel), false);
}

test("C1 application rebuilds fresh SSR/client output and serves only unauthenticated diagnostics", async () => {
  const app = join(root, "apps/shopify");
  write(app, "build/stale-c1.txt", "must not satisfy a new build");
  runWorkspaceScript(root, "build");
  assert.equal(existsSync(join(app, "build/stale-c1.txt")), false);
  const workspace = inventory(root).find(
    (item) => item.name === "@flowpilot/shopify",
  );
  assert.ok(workspace);
  validateReactRouterOutputs(workspace);
  const entry = join(app, "build/server/index.js");
  assert.ok(readFileSync(entry, "utf8").includes(diagnosticSentinel));
  await minifyCompiledBuild(app);
  assert.ok(readFileSync(entry, "utf8").includes(diagnosticSentinel));
  assertClientIsolation(join(app, "build/client"), diagnosticSentinel);
  await assertPrivateLoader(entry, diagnosticSentinel, {
    shopifyAuthentication: "not-implemented",
  });
  const result = await smokeReactRouter(
    entry,
    "/?shop=untrusted.myshopify.com",
  );
  assert.equal(result.status, 200);
  assert.match(result.body, /FlowPilot AI.*local development diagnostic/u);
  assert.match(result.body, /not-implemented/u);
  assert.equal(result.headers["cache-control"], "no-store");
  assert.equal(result.headers["x-flowpilot-diagnostic"], undefined);
  assert.doesNotMatch(
    result.body,
    /FLOWPILOT_C1_SERVER_MODULE|"runtime"|"phase"/u,
  );
  assert.equal(result.body.includes(process.versions.node), false);
  assert.equal(result.headers["set-cookie"], undefined);
  for (const path of ["/auth/login", "/app", "/webhooks/app/uninstalled"])
    assert.equal((await smokeReactRouter(entry, path)).status, 404, path);
  assert.equal(
    JSON.stringify(result.headers).includes(diagnosticSentinel),
    false,
  );
});

test("client isolation detects an injected literal in a real compiled chunk after minification", async () => {
  await routerFixture(async ({ directory, app }) => {
    runWorkspaceScript(directory, "build");
    const client = join(app, "build/client");
    assertClientIsolation(client, loaderSentinel);
    const chunk = javascriptChunks(client)[0];
    const original = readFileSync(chunk, "utf8");
    try {
      const contaminated = await transformWithEsbuild(
        original + `\nexport const syntheticLeak = "${loaderSentinel}";`,
        chunk,
        { minify: true, format: "esm", target: "es2023" },
      );
      assert.ok(contaminated.code.includes(loaderSentinel));
      writeFileSync(chunk, contaminated.code);
      assert.throws(
        () => assertClientIsolation(client, loaderSentinel),
        /private sentinel/u,
      );
    } finally {
      writeFileSync(chunk, original);
    }
    assertClientIsolation(client, loaderSentinel);
  });
});

test("actual ESLint rejects server imports in browser-only modules and permits browser/server imports in their contexts", async () => {
  const eslint = new ESLint({ cwd: root });
  const app = join(root, "apps/shopify/app");
  const negative = [
    'import "node:process";',
    'import "@react-router/node";',
    'import "./diagnostics.server";',
    'export * from "./diagnostics.server";',
    'await import("./diagnostics.server");',
    'import.meta.resolve("./diagnostics.server");',
    'import "./.server/private";',
    'export { value } from "./.server/private";',
    'await import("./.server/private");',
    'import "pg";',
    'import "drizzle-orm";',
    'import "@shopify/shopify-api";',
    'import "@shopify/shopify-app-react-router";',
    'import "@shopify/shopify-app-react-router/server";',
    'import "@shopify/shopify-app-react-router/server/private";',
  ];
  const positive = [
    'import "react";',
    'import "react-router";',
    'import "./browser-data";',
  ];
  for (const source of [...negative, ...positive]) {
    const [result] = await eslint.lintText(source, {
      filePath: join(app, "probe.client.mjs"),
    });
    assert.equal(
      result.messages.some((message) => message.fatal),
      false,
      source,
    );
    const errors = result.messages.filter(
      (message) => message.ruleId === "architecture/boundaries",
    );
    if (negative.includes(source))
      assert.ok(
        errors.some((message) => /browser-only/u.test(message.message)),
        source,
      );
    else assert.deepEqual(result.messages, [], source);
  }
  const [server] = await eslint.lintText('import "node:process";', {
    filePath: join(app, "diagnostics.server.ts"),
  });
  assert.deepEqual(server.messages, []);
});

test("real React Router build rejects direct and transitive server modules used by browser components", async () => {
  await routerFixture(({ directory, key }) => {
    write(
      directory,
      `${key}/app/private.server.ts`,
      'export const serverOnlyMarker = "SERVER_BUILD_PROBE";',
    );
    write(
      directory,
      `${key}/app/shared.ts`,
      'export { serverOnlyMarker } from "./private.server";',
    );
    for (const target of ["../private.server", "../shared"]) {
      write(
        directory,
        `${key}/app/routes/probe.tsx`,
        `import { serverOnlyMarker } from "${target}"; export const marker = "flowpilot-fixture"; export default function Probe() { return <main>{serverOnlyMarker}</main>; }`,
      );
      assert.throws(
        () => runWorkspaceScript(directory, "build"),
        /Server-only module referenced by client/u,
      );
    }
  });
});

test("real React Router build rejects .server directories and dynamic imports from client loaders", async () => {
  await routerFixture(({ directory, key }) => {
    write(
      directory,
      `${key}/app/.server/private.ts`,
      'export const privateValue = "SERVER_DIRECTORY_PROBE";',
    );
    write(
      directory,
      `${key}/app/browser-barrel.ts`,
      'export { privateValue } from "./.server/private";',
    );
    const sources = [
      'import { privateValue } from "../.server/private"; export default function Probe() { return <main>{privateValue}</main>; }',
      'import { privateValue } from "../browser-barrel"; export default function Probe() { return <main>{privateValue}</main>; }',
      'export async function clientLoader() { return (await import("../.server/private")).privateValue; } export default function Probe() { return <main>probe</main>; }',
    ];
    for (const source of sources) {
      write(
        directory,
        `${key}/app/routes/probe.tsx`,
        'export const marker = "flowpilot-fixture"; ' + source,
      );
      assert.throws(
        () => runWorkspaceScript(directory, "build"),
        /Server-only module referenced by client/u,
      );
    }
  });
});

test("real React Router permits a .server loader and keeps its implementation out of browser chunks", async () => {
  await routerFixture(async ({ directory, key, app }) => {
    write(
      directory,
      `${key}/app/.server/diagnostic.ts`,
      `const privateState = Object.freeze({ sentinel: "${loaderSentinel}", publicData: { label: "safe-public-label" } }); export function SERVER_PRIVATE_LOADER_PROBE() { return privateState.publicData; }`,
    );
    write(
      directory,
      `${key}/app/routes/probe.tsx`,
      'import { SERVER_PRIVATE_LOADER_PROBE } from "../.server/diagnostic"; import type { Route } from "./+types/probe"; export const marker = "flowpilot-fixture"; export function loader() { return SERVER_PRIVATE_LOADER_PROBE(); } export default function Probe({ loaderData }: Route.ComponentProps) { return <main>{loaderData.label}</main>; }',
    );
    runWorkspaceScript(directory, "build");
    const entry = join(app, "build/server/index.js");
    assert.ok(readFileSync(entry, "utf8").includes(loaderSentinel));
    await minifyCompiledBuild(app);
    const compiled = readFileSync(entry, "utf8");
    assert.ok(compiled.includes(loaderSentinel));
    assert.equal(compiled.includes("SERVER_PRIVATE_LOADER_PROBE"), false);
    assertClientIsolation(join(app, "build/client"), loaderSentinel);
    await assertPrivateLoader(entry, loaderSentinel, {
      label: "safe-public-label",
    });
    const result = await smokeReactRouter(entry);
    assert.equal(result.status, 200);
    assert.match(result.body, /safe-public-label/u);
    assert.equal(result.body.includes(loaderSentinel), false);
    assert.equal(
      JSON.stringify(result.headers).includes(loaderSentinel),
      false,
    );
  });
});

test("actual ESLint restricts environment reads to server configuration without blocking server APIs", async () => {
  const eslint = new ESLint({ cwd: root });
  const app = join(root, "apps/shopify/app");
  const negative = [
    "export const value = process.env.SHOPIFY_API_SECRET;",
    'export const value = process["env"];',
    "export const value = globalThis.process.env;",
    'import { env as value } from "node:process"; export { value };',
    "const { env: value } = process; export { value };",
    "export const value = import.meta.env;",
  ];
  for (const source of negative) {
    for (const file of ["probe.client.mjs", "private.server.mjs"]) {
      const [result] = await eslint.lintText(source, {
        filePath: join(app, file),
      });
      assert.equal(
        result.messages.some((message) => message.fatal),
        false,
      );
      assert.ok(
        result.messages.some(
          (message) =>
            message.ruleId === "architecture/boundaries" &&
            /environment access/u.test(message.message),
        ),
        source,
      );
    }
  }
  for (const file of ["config.server.mjs", ".server/config.mjs"]) {
    const [result] = await eslint.lintText(negative[0], {
      filePath: join(app, file),
    });
    assert.deepEqual(result.messages, []);
  }
  const [server] = await eslint.lintText(
    'process.stderr.write("generic failure");',
    { filePath: join(app, "private.server.mjs") },
  );
  assert.deepEqual(server.messages, []);
  const [component] = await eslint.lintText('import "node:crypto";', {
    filePath: join(app, "components/probe.mjs"),
  });
  assert.ok(
    component.messages.some((message) => /browser-only/u.test(message.message)),
  );
});

test("framework inventory rejects declared application/runtime CLI divergence before typegen", async () => {
  await routerFixture(({ directory, key, metadata }) => {
    for (const name of [
      "react-router",
      "@react-router/dev",
      "@react-router/node",
      "@react-router/fs-routes",
    ]) {
      const section =
        name === "react-router"
          ? metadata.dependencies
          : metadata.devDependencies;
      const original = section[name];
      section[name] = "7.18.1";
      write(directory, `${key}/package.json`, metadata);
      assert.throws(() => inventory(directory), /Divergent React Router pin/u);
      if (original === undefined) delete section[name];
      else section[name] = original;
    }
  });
});
