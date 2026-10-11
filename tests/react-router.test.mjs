import { test } from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
import {
  inventory,
  runWorkspaceScript,
  validateReactRouterOutputs,
  validateFrameworkPins,
} from "../scripts/workspaces.mts";
import { smokeReactRouter } from "../scripts/react-router/http.mts";
import { vitestTests } from "../scripts/tests.mts";
import { routerFixture } from "./react-router.fixture.mjs";
import {
  root,
  write,
  fixture,
  workspace as typescriptWorkspace,
} from "./helpers.mjs";

test("framework pins reject root/app declarations and shadow resolutions for all four Router packages", () => {
  fixture((directory) => {
    const app = join(directory, "apps/probe");
    const names = [
      "react-router",
      "@react-router/dev",
      "@react-router/node",
      "@react-router/fs-routes",
    ];
    const rootMetadata = {
      dependencies: { "react-router": "7.18.2", "@react-router/dev": "7.18.2" },
    };
    const metadata = {
      dependencies: Object.fromEntries(names.map((name) => [name, "7.18.2"])),
    };
    const workspace = { path: app, metadata };
    write(directory, "package.json", rootMetadata);
    write(app, "package.json", metadata);
    for (const name of names) {
      write(directory, `node_modules/${name}/package.json`, {
        name,
        version: "7.18.2",
      });
      write(app, `node_modules/${name}/package.json`, {
        name,
        version: "7.18.2",
      });
    }
    assert.doesNotThrow(() => validateFrameworkPins(workspace, directory));
    for (const name of names) {
      metadata.dependencies[name] = "^7.18.2";
      assert.throws(
        () => validateFrameworkPins(workspace, directory),
        /Divergent React Router pin/u,
      );
      metadata.dependencies[name] = "7.18.2";
      write(app, `node_modules/${name}/package.json`, {
        name,
        version: "7.18.1",
      });
      assert.throws(
        () => validateFrameworkPins(workspace, directory),
        /resolved application/u,
      );
      write(app, `node_modules/${name}/package.json`, {
        name,
        version: "7.18.2",
      });
      write(directory, `node_modules/${name}/package.json`, {
        name,
        version: "7.18.1",
      });
      assert.throws(
        () => validateFrameworkPins(workspace, directory),
        /resolved runner/u,
      );
      write(directory, `node_modules/${name}/package.json`, {
        name,
        version: "7.18.2",
      });
      rootMetadata.dependencies[name] = "7.18.1";
      write(directory, "package.json", rootMetadata);
      assert.throws(
        () => validateFrameworkPins(workspace, directory),
        /Divergent React Router pin/u,
      );
      rootMetadata.dependencies[name] = "7.18.2";
      write(directory, "package.json", rootMetadata);
    }
    delete metadata.dependencies["@react-router/node"];
    delete metadata.dependencies["@react-router/fs-routes"];
    assert.doesNotThrow(() => validateFrameworkPins(workspace, directory));
    write(app, "node_modules/@react-router/node/package.json", {
      name: "@react-router/node",
      version: "7.18.1",
    });
    assert.throws(
      () => validateFrameworkPins(workspace, directory),
      /resolved application/u,
    );
    write(app, "node_modules/@react-router/node/package.json", {
      name: "@react-router/node",
      version: "7.18.2",
    });
    delete rootMetadata.dependencies["@react-router/dev"];
    write(directory, "package.json", rootMetadata);
    assert.throws(
      () => validateFrameworkPins(workspace, directory),
      /@react-router\/dev/u,
    );
  });
});

test("React Router canonicalizes temporary aliases before real build and cleans only its fixture", async () => {
  const temp = realpathSync.native(tmpdir());
  const parent = mkdtempSync(join(temp, "flowpilot-router-alias-test-"));
  const cleanup = () => {
    const child = relative(temp, parent);
    if (
      isAbsolute(child) ||
      child !== basename(parent) ||
      !child.startsWith("flowpilot-router-alias-test-")
    )
      throw new Error("Unsafe alias regression cleanup path.");
    rmSync(parent, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  };
  try {
    const physical = join(parent, "physical-temporary-root");
    mkdirSync(physical);
    const link = join(parent, "temporary-root-alias");
    symlinkSync(physical, link, "junction");
    let alias = link;
    if (process.platform === "win32") {
      const short = execFileSync(
        "cmd.exe",
        ["/d", "/c", `for %I in ("${physical}") do @echo %~sI`],
        { encoding: "utf8", windowsVerbatimArguments: true },
      ).trim();
      assert.equal(realpathSync.native(short), physical);
      if (short !== physical) alias = short;
    }
    assert.notEqual(alias, realpathSync.native(alias));
    write(physical, "outside-fixture.txt", "preserve this parent file");
    const dependency = join(root, "node_modules/react-router/package.json");
    const dependencyBefore = readFileSync(dependency, "utf8");
    let successfulDirectory;
    await routerFixture(async ({ directory, app }) => {
      successfulDirectory = directory;
      assert.equal(directory, realpathSync.native(directory));
      assert.equal(app, realpathSync.native(app));
      assert.equal(dirname(directory), physical);
      runWorkspaceScript(directory, "build");
      const response = await smokeReactRouter(
        join(app, "build/server/index.js"),
      );
      assert.equal(response.status, 200);
      assert.match(response.body, /flowpilot-fixture/u);
    }, alias);
    assert.equal(existsSync(successfulDirectory), false);
    let failedDirectory;
    await assert.rejects(
      routerFixture(({ directory }) => {
        failedDirectory = directory;
        throw new Error("deliberate fixture callback failure");
      }, alias),
      /deliberate fixture callback failure/u,
    );
    assert.equal(existsSync(failedDirectory), false);
    assert.equal(
      readFileSync(join(physical, "outside-fixture.txt"), "utf8"),
      "preserve this parent file",
    );
    assert.equal(readFileSync(dependency, "utf8"), dependencyBefore);
  } finally {
    cleanup();
  }
});

test("React Router rejects fake commands and missing declared tooling", async () => {
  await routerFixture(({ directory, key, metadata }) => {
    for (const command of [
      "echo ok",
      "react-router build || exit 0",
      "",
      "node -e process.exit(0)",
    ]) {
      metadata.scripts.build = command;
      write(directory, `${key}/package.json`, metadata);
      assert.throws(() => inventory(directory), /Untrusted build/u);
    }
    metadata.scripts.build = "react-router build";
    metadata.scripts.typecheck = "tsc --noEmit";
    write(directory, `${key}/package.json`, metadata);
    assert.throws(() => inventory(directory), /Untrusted typecheck/u);
    metadata.scripts.typecheck =
      "react-router typegen && tsc --project tsconfig.json --noEmit";
    delete metadata.devDependencies.vite;
    write(directory, `${key}/package.json`, metadata);
    assert.throws(
      () => inventory(directory),
      /Missing framework dependency: vite/u,
    );
  });
});

test("React Router retains strict flags and requires Bundler, DOM, JSX and generated roots", async () => {
  await routerFixture(({ directory, key, config }) => {
    assert.equal(inventory(directory)[0].kind, "react-router");
    for (const [option, value] of Object.entries({
      strict: false,
      skipLibCheck: true,
      moduleResolution: "NodeNext",
      jsx: "preserve",
      lib: ["ES2023"],
      rootDirs: ["."],
    })) {
      write(directory, `${key}/tsconfig.json`, {
        ...config,
        compilerOptions: { ...config.compilerOptions, [option]: value },
      });
      assert.throws(
        () => inventory(directory),
        /Required strict|React Router requires/u,
      );
    }
    write(directory, `${key}/tsconfig.json`, { ...config, include: ["*.ts"] });
    assert.throws(() => inventory(directory), /excludes source/u);
  });
});

test("React Router requires server, manifest, generated types and safe output paths", async () => {
  await routerFixture(({ directory, key, metadata }) => {
    const original = { ...metadata.flowpilot };
    for (const change of [
      { outputs: ["build/server/index.js"] },
      { outputs: [...original.outputs, "build/../../outside.js"] },
      { outputs: [...original.outputs, "build/../app/root.tsx"] },
      { typeOutputs: [] },
      { typeOutputs: [".react-router/types/*.ts"] },
    ]) {
      metadata.flowpilot = { ...original, ...change };
      write(directory, `${key}/package.json`, metadata);
      assert.throws(
        () => inventory(directory),
        /requires explicit|escapes workspace|Non-canonical/u,
      );
    }
  });
});

test("React Router rejects incomplete real builds and missing SSR entries", async () => {
  await routerFixture(async ({ directory, app, key }) => {
    await assert.rejects(
      smokeReactRouter(join(app, "build/server/index.js")),
      /Cannot find module/u,
    );
    write(
      directory,
      `${key}/vite.config.ts`,
      'import { defineConfig } from "vite"; import { reactRouter } from "@react-router/dev/vite"; export default defineConfig({ plugins: [reactRouter()] });',
    );
    assert.throws(
      () => runWorkspaceScript(directory, "build"),
      /Missing or empty framework output: build\/client\/\.vite\/manifest.json/u,
    );
    rmSync(join(app, "app/entry.server.tsx"));
    assert.throws(() => inventory(directory), /explicit app\/entry.server/u);
  });
});

test("React Router real typegen, strict check, fresh build and compiled HTTP response", async () => {
  await routerFixture(async ({ directory, app, key, metadata }) => {
    assert.equal(existsSync(join(app, "build")), false);
    assert.equal(existsSync(join(app, ".react-router")), false);
    const provider = typescriptWorkspace(
      directory,
      "packages/a-contracts",
      "contracts",
    );
    metadata.dependencies[provider.name] = "0.0.0";
    write(directory, `${key}/package.json`, metadata);
    mkdirSync(join(app, "node_modules/@flowpilot"), { recursive: true });
    symlinkSync(
      join(directory, "packages/a-contracts"),
      join(app, "node_modules", provider.name),
      "junction",
    );
    const route = readFileSync(join(app, "app/routes/probe.tsx"), "utf8");
    write(
      directory,
      `${key}/app/routes/probe.tsx`,
      'import { marker as internalMarker } from "@flowpilot/a-contracts";\n' +
        route.replace(
          "return { marker, pathname:",
          'return { marker: marker + "-" + String(internalMarker), pathname:',
        ),
    );
    assert.equal(
      existsSync(join(directory, "packages/a-contracts/dist")),
      false,
    );
    write(directory, `${key}/build/stale.txt`, "must be removed");
    write(
      directory,
      `${key}/.react-router/types/stale.ts`,
      "invalid stale type",
    );
    runWorkspaceScript(directory, "typecheck");
    assert.equal(vitestTests(app), 1);
    assert.equal(existsSync(join(app, "build/stale.txt")), false);
    assert.equal(existsSync(join(app, ".react-router/types/stale.ts")), false);
    for (const output of [
      ...metadata.flowpilot.outputs,
      ...metadata.flowpilot.typeOutputs,
    ])
      assert.ok(readFileSync(join(app, output), "utf8").trim());
    const response = await smokeReactRouter(join(app, "build/server/index.js"));
    assert.equal(response.status, 200);
    assert.match(response.body, /<main[^>]*>flowpilot-fixture-7.*\//u);
    const workspace = inventory(directory)[0];
    const manifestPath = join(app, "build/client/.vite/manifest.json");
    const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
    const chunk = Object.values(manifest).find((entry) => entry.isEntry);
    const chunkPath = join(app, "build/client", chunk.file);
    const contents = readFileSync(chunkPath);
    rmSync(chunkPath);
    assert.throws(
      () => validateReactRouterOutputs(workspace),
      /Missing or empty/u,
    );
    write(directory, `${key}/build/client/${chunk.file}`, "");
    assert.throws(
      () => validateReactRouterOutputs(workspace),
      /Missing or empty/u,
    );
    write(directory, `${key}/build/client/${chunk.file}`, contents.toString());
    write(directory, `${key}/build/client/.vite/manifest.json`, {});
    assert.throws(() => validateReactRouterOutputs(workspace), /Empty client/u);
    write(directory, `${key}/build/client/.vite/manifest.json`, {
      entry: { file: "../server/index.js", isEntry: true },
    });
    assert.throws(
      () => validateReactRouterOutputs(workspace),
      /escapes workspace/u,
    );
    write(directory, `${key}/build/client/.vite/manifest.json`, manifest);
    write(directory, `${key}/build/server/index.js`, "");
    assert.throws(
      () => validateReactRouterOutputs(workspace),
      /Missing or empty/u,
    );
  });
});

test("React Router refuses stale types, excluded generated types and failed compiler inputs", async () => {
  await routerFixture(({ directory, key, metadata, config }) => {
    metadata.flowpilot.typeOutputs = [
      ".react-router/types/app/routes/+types/nonexistent.ts",
    ];
    write(directory, `${key}/package.json`, metadata);
    write(
      directory,
      `${key}/${metadata.flowpilot.typeOutputs[0]}`,
      "export type Stale = string;",
    );
    assert.throws(
      () => runWorkspaceScript(directory, "build"),
      /Missing or empty framework output/u,
    );
    metadata.flowpilot.typeOutputs = [
      ".react-router/types/app/routes/+types/probe.ts",
    ];
    write(directory, `${key}/package.json`, metadata);
    write(directory, `${key}/tsconfig.json`, {
      ...config,
      exclude: [".react-router"],
    });
    assert.throws(
      () => runWorkspaceScript(directory, "build"),
      /Compiler excludes source/u,
    );
    write(directory, `${key}/tsconfig.json`, config);
    write(
      directory,
      `${key}/app/invalid.ts`,
      'export const invalid: number = "wrong";',
    );
    assert.throws(
      () => runWorkspaceScript(directory, "build"),
      /Quality command failed.*error TS/su,
    );
  });
});
