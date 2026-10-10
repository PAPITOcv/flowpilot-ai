import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { ESLint } from "eslint";
import {
  inventory,
  runWorkspaceScript,
  validateReactRouterOutputs,
} from "../scripts/workspaces.mts";
import { smokeReactRouter } from "../scripts/react-router/http.mts";
import { routerFixture } from "./react-router.fixture.mjs";
import { root, write } from "./helpers.mjs";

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
  const result = await smokeReactRouter(
    entry,
    "/?shop=untrusted.myshopify.com",
  );
  assert.equal(result.status, 200);
  assert.match(result.body, /FlowPilot AI.*local development diagnostic/u);
  assert.match(result.body, /not-implemented/u);
  assert.equal(result.headers["cache-control"], "no-store");
  assert.equal(
    result.headers["x-flowpilot-diagnostic"],
    "FLOWPILOT_C1_SERVER_MODULE",
  );
  assert.equal(result.headers["set-cookie"], undefined);
  for (const path of ["/auth/login", "/app", "/webhooks/app/uninstalled"])
    assert.equal((await smokeReactRouter(entry, path)).status, 404, path);
  const manifest = JSON.parse(
    readFileSync(join(app, "build/client/.vite/manifest.json"), "utf8"),
  );
  assert.match(readFileSync(entry, "utf8"), /FLOWPILOT_C1_SERVER_MODULE/u);
  for (const item of Object.values(manifest))
    assert.doesNotMatch(
      readFileSync(join(app, "build/client", item.file), "utf8"),
      /FLOWPILOT_C1_SERVER_MODULE|node:process/u,
    );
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

test("framework inventory rejects declared application/runtime CLI divergence before typegen", async () => {
  await routerFixture(({ directory, key, metadata }) => {
    for (const name of ["react-router", "@react-router/dev"]) {
      const section =
        name === "react-router"
          ? metadata.dependencies
          : metadata.devDependencies;
      section[name] = "7.18.1";
      write(directory, `${key}/package.json`, metadata);
      assert.throws(() => inventory(directory), /Divergent React Router pin/u);
      section[name] = "7.18.2";
    }
  });
});
