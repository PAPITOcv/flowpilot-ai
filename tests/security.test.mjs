import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmdirSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath, URL } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const cacheDirectory = join(root, ".cache");
mkdirSync(cacheDirectory, { recursive: true });
const fixtureDirectory = mkdtempSync(join(cacheDirectory, "secretlint-test-"));
const emptyIgnore = join(fixtureDirectory, ".ignore");
const cleanFixture = join(fixtureDirectory, "clean.txt");
const secretFixture = join(fixtureDirectory, "synthetic-secret.txt");
const ignoredFixture = join(
  root,
  `.env.${fixtureDirectory.split(/[\\/]/u).at(-1)}`,
);
writeFileSync(emptyIgnore, "");
writeFileSync(cleanFixture, "No credentials are present in this fixture.\n");
// Deliberately synthetic and never a real credential; assembled only in a temporary fixture.
writeFileSync(secretFixture, "ghp_" + "A".repeat(36) + "\n");
writeFileSync(ignoredFixture, "ghp_" + "A".repeat(36) + "\n");

after(() => {
  for (const path of [
    emptyIgnore,
    cleanFixture,
    secretFixture,
    ignoredFixture,
  ]) {
    unlinkSync(path);
  }
  rmdirSync(fixtureDirectory);
});

const packageDirectory = join(root, "node_modules", "secretlint");
const packageMetadata = JSON.parse(
  readFileSync(join(packageDirectory, "package.json"), "utf8"),
);
const binary =
  typeof packageMetadata.bin === "string"
    ? packageMetadata.bin
    : packageMetadata.bin.secretlint;
assert.equal(typeof binary, "string");

function scan(path, { glob = false, ignorePath = emptyIgnore } = {}) {
  const result = spawnSync(
    process.execPath,
    [
      join(packageDirectory, binary),
      "--no-gitignore",
      ...(glob ? [] : ["--no-glob"]),
      path,
      "--secretlintignore",
      ignorePath,
      "--secretlintrc",
      join(root, ".secretlintrc.json"),
    ],
    { cwd: root, encoding: "utf8", timeout: 30_000 },
  );
  assert.ifError(result.error);
  return result;
}

test("the configured scanner accepts a clean file", () => {
  const result = scan(cleanFixture);
  assert.equal(result.status, 0, result.stderr);
});

test("the configured scanner rejects a synthetic GitHub credential", () => {
  const result = scan(secretFixture);
  assert.equal(
    result.status,
    1,
    "The scanner must reject a credential-shaped fixture.",
  );
  assert.match(result.stdout + result.stderr, /secretlint-rule-github/u);
});

test("the repository scan detects synthetic secrets in Git-ignored dotfiles", () => {
  const result = scan("**/*", {
    glob: true,
    ignorePath: join(root, ".secretlintignore"),
  });
  assert.equal(result.status, 1, "Git ignore rules must not conceal a secret.");
  assert.match(result.stdout + result.stderr, /secretlint-rule-github/u);
  assert.ok(result.stdout.includes(".env.secretlint-test-"));
});
