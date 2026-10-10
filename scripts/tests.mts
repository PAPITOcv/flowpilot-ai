import { run } from "node:test";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { filesIn, testRunner, repository } from "./workspaces.mts";

export function discover(root: string, runner: "node" | "vitest"): string[] {
  const files = filesIn(root);
  for (const file of files)
    if (
      /\.(?:test|spec)\.[^/\\]+$/u.test(file) &&
      !file.endsWith(".snap") &&
      !testRunner(file)
    )
      throw new Error(`Unsupported test extension: ${file}`);
  return files.filter((file) => testRunner(file) === runner).sort();
}
export async function nodeTests(files: string[]): Promise<number> {
  if (!files.length) throw new Error("No Node tests discovered.");
  const checked = new Set<string>();
  const state = { failed: false, total: 0 };
  const stream = run({
    files,
    concurrency: false,
    isolation: "process",
    timeout: 120_000,
  });
  stream.on("test:fail", (event) => {
    state.failed = true;
    process.stderr.write(
      `FAIL ${event.name}: ${String(event.details.error)}\n`,
    );
  });
  stream.on("test:pass", (event) =>
    process.stdout.write(`PASS ${event.name}\n`),
  );
  stream.on("test:summary", (event) => {
    if (!event.file) return;
    checked.add(resolve(event.file));
    state.total += event.counts.tests;
    if (
      !event.success ||
      !event.counts.tests ||
      !event.counts.passed ||
      event.counts.skipped ||
      event.counts.todo ||
      event.counts.cancelled
    )
      state.failed = true;
  });
  stream.resume();
  await new Promise<void>((done, reject) => {
    stream.once("end", done);
    stream.once("error", reject);
  });
  if (state.failed || files.some((file) => !checked.has(resolve(file))))
    throw new Error(
      "Node test contract failed: empty, skipped, TODO, cancelled, failed or missing file.",
    );
  process.stdout.write(
    `Node: ${String(state.total)} tests, ${String(checked.size)} files, no skips.\n`,
  );
  return state.total;
}
interface VitestReport {
  success: boolean;
  testResults: { name: string; assertionResults: { status: string }[] }[];
}
export function vitestTests(root: string): number {
  const files = discover(root, "vitest");
  if (!files.length) throw new Error("No Vitest tests discovered.");
  const directory = mkdtempSync(join(tmpdir(), "flowpilot-vitest-report-"));
  try {
    const reportPath = join(directory, "results.json");
    const result = spawnSync(
      process.execPath,
      [
        join(repository, "node_modules/vitest/vitest.mjs"),
        "run",
        "--root",
        root,
        "--config",
        join(repository, "vitest.config.ts"),
        "--reporter=json",
        `--outputFile=${reportPath}`,
      ],
      {
        cwd: root,
        encoding: "utf8",
        timeout: 120_000,
        maxBuffer: 10 * 1024 * 1024,
      },
    );
    if (result.error) throw result.error;
    if (result.status !== 0)
      throw new Error(`Vitest failed: ${result.stdout}${result.stderr}`);
    const report = JSON.parse(readFileSync(reportPath, "utf8")) as VitestReport;
    if (!report.success) throw new Error("Vitest report indicates failure.");
    let total = 0;
    for (const file of files) {
      const item = report.testResults.find(
        (candidate) => resolve(candidate.name) === resolve(file),
      );
      if (
        !item?.assertionResults.length ||
        item.assertionResults.some((assertion) => assertion.status !== "passed")
      )
        throw new Error(`Vitest empty/skipped/missing test file: ${file}`);
      total += item.assertionResults.length;
    }
    process.stdout.write(
      `Vitest: ${String(total)} tests, ${String(files.length)} files, no skips.\n`,
    );
    return total;
  } finally {
    rmSync(directory, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  }
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const operation = process.argv[2];
  if (operation === "vitest")
    vitestTests(process.argv[3] ? resolve(process.argv[3]) : repository);
  else if (operation === "node")
    await nodeTests(
      process.argv[3]
        ? [resolve(process.argv[3])]
        : discover(repository, "node"),
    );
  else if (["build", "security", "tooling"].includes(operation ?? "")) {
    const group =
      operation === "build"
        ? ["build.test.mjs"]
        : operation === "security"
          ? ["security.test.mjs"]
          : [
              "workspaces.test.mjs",
              "boundaries.test.mjs",
              "ignore.test.mjs",
              "discovery.test.mjs",
              "react-router.test.mjs",
              "shopify-c1.test.mjs",
            ];
    await nodeTests(group.map((file) => join(repository, "tests", file)));
  } else throw new Error("Expected vitest/node/build/security/tooling.");
}
