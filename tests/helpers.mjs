import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, URL } from "node:url";
export const root = fileURLToPath(new URL("../", import.meta.url));
export function write(directory, path, value) {
  mkdirSync(join(directory, path, ".."), { recursive: true });
  writeFileSync(
    join(directory, path),
    typeof value === "string" ? value : JSON.stringify(value),
  );
}
export function fixture(callback) {
  const directory = mkdtempSync(join(tmpdir(), "flowpilot-contract-"));
  try {
    write(directory, "package.json", {
      private: true,
      type: "module",
      workspaces: ["apps/*", "packages/*", "extensions/*"],
    });
    return callback(directory);
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  }
}
export function workspace(directory, key, layer = "foundation") {
  const name = `@flowpilot/${key.split("/").at(-1)}`;
  const metadata = {
    name,
    version: "0.0.0",
    private: true,
    type: "module",
    flowpilot: {
      kind: "typescript",
      layer,
      outputs: ["dist/index.js", "dist/index.d.ts"],
    },
    scripts: {
      build: "tsc --project tsconfig.build.json",
      typecheck: "tsc --project tsconfig.json --noEmit",
    },
    exports: { ".": { types: "./dist/index.d.ts", import: "./dist/index.js" } },
  };
  write(directory, `${key}/package.json`, metadata);
  const compilerOptions = { types: [], rootDir: "src" };
  const extendsPath = join(root, "packages/typescript-config/base.json");
  write(directory, `${key}/tsconfig.json`, {
    extends: extendsPath,
    compilerOptions: { ...compilerOptions, noEmit: true },
    include: ["src/**/*.ts"],
  });
  write(directory, `${key}/tsconfig.build.json`, {
    extends: extendsPath,
    compilerOptions: { ...compilerOptions, outDir: "dist", declaration: true },
    include: ["src/**/*.ts"],
  });
  write(directory, `${key}/src/index.ts`, "export const marker: number = 7;\n");
  write(
    directory,
    `${key}/tests/probe.test.mjs`,
    "import { test } from 'node:test'; import assert from 'node:assert/strict'; test('probe', () => assert.equal(7, 7));\n",
  );
  return metadata;
}
