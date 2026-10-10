import assert from "node:assert/strict";
import { readFileSync, existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import {
  inventory,
  runWorkspaceScript,
  orderedWorkspaces,
} from "../scripts/workspaces.mts";
import { fixture, workspace, write } from "./helpers.mjs";
test("all workspace roots are really compiled", () =>
  fixture((directory) => {
    for (const group of ["apps", "packages", "extensions"])
      workspace(directory, `${group}/probe-${group}`);
    assert.equal(inventory(directory).length, 3);
    runWorkspaceScript(directory, "typecheck");
    for (const group of ["apps", "packages", "extensions"])
      assert.match(
        readFileSync(
          join(directory, `${group}/probe-${group}/dist/index.js`),
          "utf8",
        ),
        /marker/u,
      );
  }));
test("fake, empty and masked scripts are rejected", () =>
  fixture((directory) => {
    const metadata = workspace(directory, "packages/probe");
    for (const value of [
      "",
      "echo success",
      "exit 0",
      "tsc --project tsconfig.build.json || true",
      'node -e "process.exit(0)"',
    ]) {
      metadata.scripts.build = value;
      write(directory, "packages/probe/package.json", metadata);
      assert.throws(() => inventory(directory), /Untrusted build/u);
    }
  }));
test("missing tests and sources excluded by compiler are rejected", () =>
  fixture((directory) => {
    workspace(directory, "packages/probe");
    write(directory, "packages/probe/hidden.ts", "export const omitted = 1;\n");
    assert.throws(() => inventory(directory), /excludes source/u);
    rmSync(join(directory, "packages/probe/hidden.ts"));
    rmSync(join(directory, "packages/probe/tests/probe.test.mjs"));
    assert.throws(() => inventory(directory), /Missing discoverable tests/u);
  }));
test("workspace TypeScript tests cannot escape typechecking", () =>
  fixture((directory) => {
    workspace(directory, "packages/probe");
    write(
      directory,
      "packages/probe/tests/types.test.ts",
      "export const marker: number = 1;\n",
    );
    assert.throws(() => inventory(directory), /excludes source/u);
  }));
test("declared outputs must be emitted, even when stale files exist", () =>
  fixture((directory) => {
    const metadata = workspace(directory, "packages/probe");
    metadata.flowpilot.outputs.push("dist/ghost.js");
    write(directory, "packages/probe/package.json", metadata);
    write(directory, "packages/probe/dist/ghost.js", "stale output\n");
    assert.throws(() => runWorkspaceScript(directory, "build"), /not emitted/u);
  }));
test("strict errors and noEmit builds cannot pass", () =>
  fixture((directory) => {
    workspace(directory, "packages/probe");
    write(
      directory,
      "packages/probe/src/index.ts",
      'export const marker: number = "invalid";\n',
    );
    assert.throws(
      () => runWorkspaceScript(directory, "build"),
      /Quality command failed/u,
    );
    assert.equal(
      existsSync(join(directory, "packages/probe/dist/index.js")),
      false,
    );
    const config = JSON.parse(
      readFileSync(
        join(directory, "packages/probe/tsconfig.build.json"),
        "utf8",
      ),
    );
    config.compilerOptions.noEmit = true;
    write(directory, "packages/probe/tsconfig.build.json", config);
    assert.throws(() => inventory(directory), /must emit/u);
  }));
test("clean installation builds provider before consumer checks and runtime imports", () =>
  fixture((directory) => {
    workspace(directory, "packages/provider");
    const consumer = workspace(directory, "apps/consumer", "application");
    consumer.dependencies = { "@flowpilot/provider": "0.0.0" };
    write(directory, "apps/consumer/package.json", consumer);
    write(
      directory,
      "apps/consumer/src/index.ts",
      'import { marker } from "@flowpilot/provider"; export const result: number = marker + 1;\n',
    );
    const npm = process.env.npm_execpath;
    assert.ok(npm);
    const install = spawnSync(
      process.execPath,
      [
        npm,
        "install",
        "--offline",
        "--ignore-scripts",
        "--no-audit",
        "--no-fund",
      ],
      { cwd: directory, encoding: "utf8", timeout: 30_000 },
    );
    assert.ifError(install.error);
    assert.equal(install.status, 0, install.stderr);
    assert.equal(existsSync(join(directory, "packages/provider/dist")), false);
    const before = spawnSync(
      process.execPath,
      [
        join(import.meta.dirname, "../node_modules/typescript/bin/tsc"),
        "-p",
        "tsconfig.json",
        "--noEmit",
      ],
      { cwd: join(directory, "apps/consumer"), encoding: "utf8" },
    );
    assert.notEqual(
      before.status,
      0,
      "Consumer must fail without provider declarations.",
    );
    runWorkspaceScript(directory, "typecheck");
    const execution = spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        'import {result} from "@flowpilot/consumer"; if(result !== 8) throw new Error("wrong result");',
      ],
      { cwd: directory, encoding: "utf8" },
    );
    assert.equal(execution.status, 0, execution.stderr);
  }));
test("cycles and illegal manifest dependencies fail", () =>
  fixture((directory) => {
    const first = workspace(directory, "packages/first", "domain");
    const second = workspace(directory, "packages/second", "domain");
    first.dependencies = { [second.name]: "0.0.0" };
    second.dependencies = { [first.name]: "0.0.0" };
    write(directory, "packages/first/package.json", first);
    write(directory, "packages/second/package.json", second);
    assert.throws(() => orderedWorkspaces(inventory(directory)), /cycle/u);
    first.dependencies = { openai: "0.0.0" };
    write(directory, "packages/first/package.json", first);
    assert.throws(() => inventory(directory), /Provider dependency/u);
    first.dependencies = {};
    const adapter = workspace(directory, "packages/adapter", "adapter");
    first.dependencies = { [adapter.name]: "0.0.0" };
    write(directory, "packages/first/package.json", first);
    assert.throws(() => inventory(directory), /Manifest boundary/u);
  }));
test("app-specific bundler configs retain strict gates", () =>
  fixture((directory) => {
    workspace(directory, "apps/consumer", "application");
    for (const file of ["tsconfig.json", "tsconfig.build.json"]) {
      const config = JSON.parse(
        readFileSync(join(directory, "apps/consumer", file), "utf8"),
      );
      Object.assign(config.compilerOptions, {
        module: "ESNext",
        moduleResolution: "Bundler",
      });
      write(directory, `apps/consumer/${file}`, config);
    }
    runWorkspaceScript(directory, "typecheck");
    const config = JSON.parse(
      readFileSync(join(directory, "apps/consumer/tsconfig.json"), "utf8"),
    );
    config.compilerOptions.strict = false;
    write(directory, "apps/consumer/tsconfig.json", config);
    assert.throws(() => inventory(directory), /strict option strict/u);
  }));
test("Liquid and JavaScript assets without package.json have a real copy contract", () =>
  fixture((directory) => {
    write(
      directory,
      "extensions/widget/assets/widget.js",
      "export const enabled = true;\n",
    );
    write(
      directory,
      "extensions/widget/blocks/widget.liquid",
      "<div>{{ shop.name }}</div>\n",
    );
    write(
      directory,
      "extensions/widget/tests/assets.test.mjs",
      "import {test} from 'node:test'; import assert from 'node:assert/strict'; test('asset', () => assert.equal(2 + 2, 4));\n",
    );
    write(directory, "flowpilot.workspaces.json", {
      "extensions/widget": {
        name: "@flowpilot/widget",
        private: true,
        flowpilot: {
          layer: "extension",
          kind: "assets",
          assets: {
            "dist/widget.js": "assets/widget.js",
            "dist/widget.liquid": "blocks/widget.liquid",
          },
        },
      },
    });
    runWorkspaceScript(directory, "build");
    assert.equal(
      readFileSync(
        join(directory, "extensions/widget/dist/widget.liquid"),
        "utf8",
      ),
      "<div>{{ shop.name }}</div>\n",
    );
    write(
      directory,
      "extensions/widget/assets/widget.js",
      "export const = broken;\n",
    );
    assert.throws(
      () => runWorkspaceScript(directory, "build"),
      /Quality command failed/u,
    );
  }));
