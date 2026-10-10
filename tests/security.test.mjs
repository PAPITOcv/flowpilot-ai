import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  existsSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const packageDirectory = join(root, "node_modules", "secretlint");
const metadata = JSON.parse(
  readFileSync(join(packageDirectory, "package.json"), "utf8"),
);
const binary =
  typeof metadata.bin === "string" ? metadata.bin : metadata.bin.secretlint;
assert.equal(typeof binary, "string");

function withFixture(callback) {
  const directory = mkdtempSync(join(tmpdir(), "flowpilot-secretlint-"));
  try {
    writeFileSync(join(directory, ".gitignore"), ".env.*\n");
    writeFileSync(
      join(directory, ".secretlintignore"),
      readFileSync(join(root, ".secretlintignore")),
    );
    writeFileSync(join(directory, "clean.txt"), "No credentials here.\n");
    // Synthetic, generated only outside the repository; never a real credential.
    writeFileSync(
      join(directory, ".env.synthetic"),
      "ghp_" + "A".repeat(36) + "\n",
    );
    return callback(directory);
  } finally {
    // Only the exact absolute directory returned by mkdtemp is deleted.
    rmSync(directory, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  }
}
function scan(directory, path, glob = false) {
  const result = spawnSync(
    process.execPath,
    [
      join(packageDirectory, binary),
      "--no-gitignore",
      ...(glob ? [] : ["--no-glob"]),
      path,
      "--secretlintignore",
      join(directory, ".secretlintignore"),
      "--secretlintrc",
      join(root, ".secretlintrc.json"),
    ],
    { cwd: directory, encoding: "utf8", timeout: 30_000 },
  );
  assert.ifError(result.error);
  return result;
}
test("scanner accepts clean input", () =>
  withFixture((directory) => {
    const result = scan(directory, "clean.txt");
    assert.equal(result.status, 0, result.stderr);
  }));
test("scanner rejects synthetic credential", () =>
  withFixture((directory) => {
    const result = scan(directory, ".env.synthetic");
    assert.equal(result.status, 1);
    assert.match(result.stdout + result.stderr, /secretlint-rule-github/u);
  }));
test("production scanner flags a Git-ignored dotfile in an isolated repository", () =>
  withFixture((directory) => {
    const result = scan(directory, "**/*", true);
    assert.equal(result.status, 1);
    assert.match(result.stdout + result.stderr, /secretlint-rule-github/u);
    assert.ok(result.stdout.includes(".env.synthetic"));
  }));
test("fixtures are removed even when an assertion fails", () => {
  let fixture;
  assert.throws(
    () =>
      withFixture((directory) => {
        fixture = directory;
        throw new Error("simulated assertion failure");
      }),
    /simulated assertion failure/u,
  );
  assert.equal(existsSync(fixture), false);
});

test("build output, coverage and non-npm caches cannot hide credentials", () =>
  withFixture((directory) => {
    for (const folder of ["dist", "build", "coverage", ".cache/other"]) {
      mkdirSync(join(directory, folder), { recursive: true });
      writeFileSync(
        join(directory, folder, ".env.synthetic"),
        "ghp_" + "A".repeat(36) + "\n",
      );
    }
    const result = scan(directory, "**/*", true);
    assert.equal(result.status, 1);
    for (const folder of ["dist", "build", "coverage", "other"])
      assert.ok(result.stdout.includes(folder), result.stdout);
  }));
