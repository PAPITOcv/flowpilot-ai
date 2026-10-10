import assert from "node:assert/strict";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { discover } from "../scripts/tests.mts";
import { fixture, write, root } from "./helpers.mjs";

const script = join(root, "scripts/tests.mts");
function command(runner, path) {
  const env = { ...process.env };
  delete env.NODE_TEST_CONTEXT;
  const result = spawnSync(process.execPath, [script, runner, path], {
    env,
    encoding: "utf8",
    timeout: 30_000,
  });
  assert.ifError(result.error);
  return result;
}
test("root and future workspace tests are discovered, with generated files excluded", () =>
  fixture((directory) => {
    for (const key of [
      "tests/root",
      "apps/app/tests/probe",
      "packages/package/tests/probe",
      "extensions/widget/tests/probe",
    ]) {
      write(directory, `${key}.test.mjs`, "export {};\n");
      write(directory, `${key}.spec.ts`, "export {};\n");
    }
    write(directory, "packages/package/dist/ignored.test.mjs", "export {};\n");
    assert.equal(discover(directory, "node").length, 4);
    assert.equal(discover(directory, "vitest").length, 4);
  }));
test("Node runner rejects empty, skipped and TODO suites; real assertions pass", () =>
  fixture((directory) => {
    const path = join(directory, "probe.test.mjs");
    for (const source of [
      "export {};\n",
      "import {test} from 'node:test'; test.skip('skipped', () => {});\n",
      "import {test} from 'node:test'; test.todo('later');\n",
    ]) {
      write(directory, "probe.test.mjs", source);
      assert.notEqual(command("node", path).status, 0, source);
    }
    write(
      directory,
      "probe.test.mjs",
      "import {test} from 'node:test'; import assert from 'node:assert/strict'; test('real', () => assert.equal(2 + 3, 5));\n",
    );
    const result = command("node", path);
    assert.equal(result.status, 0, result.stderr);
  }));
test("unsupported test suffixes fail instead of disappearing", () =>
  fixture((directory) => {
    write(directory, "tests/unknown.test.py", "assert True\n");
    assert.throws(
      () => discover(directory, "node"),
      /Unsupported test extension/u,
    );
    assert.throws(
      () => discover(directory, "vitest"),
      /Unsupported test extension/u,
    );
  }));
test("Vitest executes tests in root and all workspace groups and rejects skips", () =>
  fixture((directory) => {
    const vitest = join(root, "node_modules/vitest/dist/index.js").replaceAll(
      "\\",
      "/",
    );
    for (const key of [
      "tests/root",
      "apps/app/tests/probe",
      "packages/package/tests/probe",
      "extensions/widget/tests/probe",
    ])
      write(
        directory,
        `${key}.test.ts`,
        `import {test, expect} from ${JSON.stringify(vitest)}; test('real', () => expect(3 + 4).toBe(7));\n`,
      );
    const success = command("vitest", directory);
    assert.equal(success.status, 0, success.stderr);
    write(
      directory,
      "tests/root.test.ts",
      `import {test} from ${JSON.stringify(vitest)}; test.skip('skipped', () => {});\n`,
    );
    assert.notEqual(command("vitest", directory).status, 0);
    write(directory, "tests/root.test.ts", "export {};\n");
    assert.notEqual(command("vitest", directory).status, 0);
  }));
