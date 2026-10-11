import {
  readdirSync,
  readFileSync,
  existsSync,
  statSync,
  mkdirSync,
  copyFileSync,
  lstatSync,
  rmSync,
} from "node:fs";
import { join, resolve, relative, isAbsolute, sep, dirname } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import ts from "typescript";

export const roots = ["apps", "packages", "extensions"];
export const repository = fileURLToPath(new URL("../", import.meta.url));
const ignored = new Set([
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".cache",
  ".react-router",
  ".shopify",
  ".git",
]);
export type Layer =
  | "config"
  | "foundation"
  | "contracts"
  | "domain"
  | "adapter"
  | "application"
  | "ui"
  | "extension";
export interface Metadata {
  name: string;
  private?: boolean;
  flowpilot?: {
    layer: Layer;
    kind: "typescript" | "react-router" | "assets" | "config";
    outputs?: string[];
    typeOutputs?: string[];
    assets?: Record<string, string>;
  };
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
  optionalDependencies?: Record<string, string>;
  exports?: unknown;
}
export interface Workspace {
  name: string;
  layer: Layer;
  kind: "typescript" | "react-router" | "assets" | "config";
  path: string;
  metadata: Metadata;
  files: string[];
}
export function json(path: string): unknown {
  const value: unknown = JSON.parse(readFileSync(path, "utf8"));
  return value;
}
export function inside(directory: string, file: string): boolean {
  const path = relative(directory, file);
  return path !== ".." && !path.startsWith(`..${sep}`) && !isAbsolute(path);
}
export function local(directory: string, path: string): string {
  const target = resolve(directory, path);
  if (!inside(directory, target) || target === directory)
    throw new Error(`Path escapes workspace: ${path}`);
  return target;
}
export function filesIn(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (ignored.has(entry.name)) return [];
    if (entry.isSymbolicLink())
      throw new Error(`Source symlink is not supported: ${entry.name}`);
    const path = join(directory, entry.name);
    return entry.isDirectory() ? filesIn(path) : [path];
  });
}
export function testRunner(path: string): "node" | "vitest" | undefined {
  if (/\.(?:test|spec)\.(?:mjs|cjs)$/u.test(path)) return "node";
  if (/\.(?:test|spec)\.(?:ts|tsx|mts|cts|js|jsx)$/u.test(path))
    return "vitest";
  return undefined;
}
export function dependencies(metadata: Metadata): Record<string, string> {
  return {
    ...metadata.dependencies,
    ...metadata.devDependencies,
    ...metadata.peerDependencies,
    ...metadata.optionalDependencies,
  };
}
function exportPaths(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (value && typeof value === "object")
    return Object.values(value).flatMap(exportPaths);
  return [];
}
export function inventory(root: string): Workspace[] {
  const manifest = json(join(root, "package.json")) as { workspaces: string[] };
  if (
    JSON.stringify(manifest.workspaces) !==
    JSON.stringify(roots.map((name) => `${name}/*`))
  )
    throw new Error("Workspace globs must cover all three roots.");
  const registryPath = join(root, "flowpilot.workspaces.json");
  const registry = existsSync(registryPath)
    ? (json(registryPath) as Record<string, Metadata>)
    : {};
  const used = new Set<string>();
  const workspaces: Workspace[] = [];
  for (const group of roots) {
    if (!existsSync(join(root, group))) continue;
    for (const entry of readdirSync(join(root, group), {
      withFileTypes: true,
    })) {
      if (entry.isSymbolicLink())
        throw new Error("Workspace symlinks are unsupported.");
      if (!entry.isDirectory()) continue;
      const key = `${group}/${entry.name}`;
      const path = local(root, key);
      const packagePath = join(path, "package.json");
      let metadata: Metadata;
      if (existsSync(packagePath)) {
        if (registry[key])
          throw new Error(`Duplicate workspace registration: ${key}`);
        metadata = json(packagePath) as Metadata;
      } else {
        const registered = registry[key];
        if (
          group !== "extensions" ||
          !registered ||
          registered.flowpilot?.kind !== "assets"
        )
          throw new Error(
            `Missing manifest or explicit asset contract: ${key}`,
          );
        metadata = registered;
        used.add(key);
      }
      if (!metadata.name.startsWith("@flowpilot/") || metadata.private !== true)
        throw new Error(`Invalid private workspace: ${path}`);
      const layer = metadata.flowpilot?.layer;
      const kind = metadata.flowpilot?.kind;
      if (
        !layer ||
        ![
          "config",
          "foundation",
          "contracts",
          "domain",
          "adapter",
          "application",
          "ui",
          "extension",
        ].includes(layer) ||
        !kind ||
        !["config", "typescript", "react-router", "assets"].includes(kind)
      )
        throw new Error(`Missing quality kind/layer: ${path}`);
      if (workspaces.some((workspace) => workspace.name === metadata.name))
        throw new Error(`Duplicate name: ${metadata.name}`);
      const files = filesIn(path);
      const sources = files.filter(
        (file) =>
          /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs|liquid)$/u.test(file) &&
          !testRunner(file),
      );
      if (kind === "config") {
        if (
          layer !== "config" ||
          metadata.name !== "@flowpilot/typescript-config" ||
          sources.length
        )
          throw new Error("Only the source-free compiler config is exempt.");
      } else {
        if (!files.some(testRunner))
          throw new Error(`Missing discoverable tests: ${metadata.name}`);
        if (kind === "typescript") {
          const required = {
            build: "tsc --project tsconfig.build.json",
            typecheck: "tsc --project tsconfig.json --noEmit",
          };
          for (const [name, command] of Object.entries(required))
            if (metadata.scripts?.[name] !== command)
              throw new Error(`Untrusted ${name} script: ${metadata.name}`);
          const outputs = metadata.flowpilot?.outputs;
          if (
            !outputs?.length ||
            outputs.some(
              (output) => !output.startsWith("dist/") || /[*?]/u.test(output),
            )
          )
            throw new Error(`Missing explicit dist outputs: ${metadata.name}`);
          for (const output of [...outputs, ...exportPaths(metadata.exports)]) {
            const normalized = output.replace(/^\.\//u, "");
            local(path, normalized);
            if (!outputs.includes(normalized))
              throw new Error(`Export absent from declared outputs: ${output}`);
          }
          for (const config of ["tsconfig.json", "tsconfig.build.json"]) {
            const checked =
              config === "tsconfig.json"
                ? files.filter(
                    (file) =>
                      /\.(?:ts|tsx|mts|cts)$/u.test(file) ||
                      sources.includes(file),
                  )
                : sources;
            compilerProject(
              path,
              config,
              checked,
              config === "tsconfig.build.json",
            );
          }
        } else if (kind === "react-router") {
          if (group !== "apps" || layer !== "application")
            throw new Error(
              "React Router is an application contract under apps.",
            );
          // Without an entry, the CLI may edit package.json and install isbot.
          if (
            !["tsx", "jsx", "ts", "js"].some((extension) =>
              existsSync(join(path, `app/entry.server.${extension}`)),
            )
          )
            throw new Error(
              "React Router requires an explicit app/entry.server to avoid CLI auto-installation.",
            );
          for (const [name, command] of Object.entries({
            build: "react-router build",
            typecheck:
              "react-router typegen && tsc --project tsconfig.json --noEmit",
          }))
            if (metadata.scripts?.[name] !== command)
              throw new Error(`Untrusted ${name} script: ${metadata.name}`);
          for (const name of [
            "react",
            "react-dom",
            "react-router",
            "@react-router/dev",
            "vite",
            "typescript",
          ])
            if (!dependencies(metadata)[name])
              throw new Error(`Missing framework dependency: ${name}`);
          validateFrameworkPins({
            name: metadata.name,
            layer,
            kind,
            path,
            metadata,
            files,
          });
          const outputs = metadata.flowpilot?.outputs;
          const typeOutputs = metadata.flowpilot?.typeOutputs;
          if (
            !outputs?.includes("build/server/index.js") ||
            !outputs.includes("build/client/.vite/manifest.json") ||
            outputs.some(
              (output) => !output.startsWith("build/") || /[*?]/u.test(output),
            )
          )
            throw new Error(
              "React Router requires explicit server/client outputs.",
            );
          if (
            !typeOutputs?.length ||
            typeOutputs.some(
              (output) =>
                !output.startsWith(".react-router/types/") ||
                !output.endsWith(".ts") ||
                /[*?]/u.test(output),
            )
          )
            throw new Error(
              "React Router requires explicit generated type outputs.",
            );
          for (const output of [...outputs, ...typeOutputs]) {
            const target = local(path, output);
            if (relative(path, target).split(sep).join("/") !== output)
              throw new Error(`Non-canonical framework output: ${output}`);
          }
          for (const output of exportPaths(metadata.exports))
            if (!outputs.includes(output.replace(/^\.\//u, "")))
              throw new Error(`Export absent from declared outputs: ${output}`);
          reactRouterProject(
            path,
            files.filter((file) =>
              /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/u.test(file),
            ),
          );
        } else {
          if (
            layer !== "extension" ||
            !metadata.flowpilot?.assets ||
            !Object.keys(metadata.flowpilot.assets).length
          )
            throw new Error(`Missing asset copy contract: ${path}`);
          if (metadata.scripts?.["build"] || metadata.scripts?.["typecheck"])
            throw new Error(
              "Asset checks use the trusted runner, not workspace scripts.",
            );
          for (const [output, input] of Object.entries(
            metadata.flowpilot.assets,
          )) {
            if (
              !/^dist\/(?!\.)(?!.*\/\.).+\.(js|mjs|css|liquid|json)$/u.test(
                output,
              ) ||
              !/^(assets|blocks|snippets|locales)\/(?!\.)(?!.*\/\.).+\.(js|mjs|css|liquid|json)$/u.test(
                input,
              )
            )
              throw new Error("Invalid asset source/output.");
            local(path, output);
            local(path, input);
          }
          if (
            sources.some((source) =>
              /\.(?:ts|tsx|mts|cts|jsx|cjs)$/u.test(source),
            )
          )
            throw new Error("Asset kind cannot bypass TypeScript quality.");
        }
      }
      workspaces.push({
        name: metadata.name,
        layer,
        kind,
        path,
        metadata,
        files,
      });
    }
  }
  for (const key of Object.keys(registry))
    if (!used.has(key)) throw new Error(`Unused asset registration: ${key}`);
  validateDependencies(workspaces);
  return workspaces;
}
const allowed: Record<Layer, Layer[]> = {
  config: [],
  foundation: ["foundation", "contracts"],
  contracts: ["contracts"],
  domain: ["domain", "foundation", "contracts"],
  adapter: ["domain", "foundation", "contracts"],
  application: ["adapter", "domain", "foundation", "contracts", "ui"],
  ui: ["contracts"],
  extension: ["contracts"],
};
export function validateDependencies(workspaces: Workspace[]): void {
  for (const workspace of workspaces)
    for (const name of Object.keys(dependencies(workspace.metadata))) {
      const target = workspaces.find((candidate) => candidate.name === name);
      if (
        target &&
        target.kind !== "config" &&
        !allowed[workspace.layer].includes(target.layer)
      )
        throw new Error(`Manifest boundary: ${workspace.name} -> ${name}`);
      if (!target && name.startsWith("@flowpilot/"))
        throw new Error(`Unknown internal dependency: ${name}`);
      if (
        !target &&
        ["foundation", "domain", "contracts"].includes(workspace.layer) &&
        (workspace.metadata.dependencies?.[name] ||
          workspace.metadata.optionalDependencies?.[name] ||
          workspace.metadata.peerDependencies?.[name])
      )
        throw new Error(`Provider dependency in core manifest: ${name}`);
    }
}
export function layerAllows(from: Layer, to: Layer): boolean {
  return allowed[from].includes(to);
}
export function compilerProject(
  path: string,
  config: string,
  sources: string[],
  build: boolean,
): ts.ParsedCommandLine {
  const parsed = ts.getParsedCommandLineOfConfigFile(
    join(path, config),
    {},
    {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: () => {
        throw new Error(`Invalid compiler config: ${path}`);
      },
    },
  );
  if (!parsed || parsed.errors.length)
    throw new Error(`Invalid compiler config: ${path}`);
  const strictConfig = json(
    join(repository, "packages/typescript-config/base.json"),
  ) as { compilerOptions: Record<string, unknown> };
  const strictOptions = ts.convertCompilerOptionsFromJson(
    strictConfig.compilerOptions,
    path,
  ).options;
  for (const [option, value] of Object.entries(strictOptions)) {
    if (
      ["target", "lib", "module", "moduleResolution", "types"].includes(option)
    )
      continue;
    if (parsed.options[option] !== value)
      throw new Error(`Required strict option ${option}: ${path}`);
  }
  if (
    !parsed.fileNames.length ||
    parsed.options.incremental ||
    parsed.options.composite
  )
    throw new Error(`Empty or incremental compiler project: ${path}`);
  if (
    sources.some((source) => /\.(?:js|jsx|mjs|cjs)$/u.test(source)) &&
    (!parsed.options.allowJs || !parsed.options.checkJs)
  )
    throw new Error(`JavaScript sources require allowJs and checkJs: ${path}`);
  for (const source of sources)
    if (
      /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/u.test(source) &&
      !parsed.fileNames.some((file) => resolve(file) === resolve(source))
    )
      throw new Error(`Compiler excludes source: ${source}`);
  if (
    build &&
    (parsed.options.noEmit ||
      !parsed.options.outDir ||
      resolve(parsed.options.outDir) !== join(path, "dist"))
  )
    throw new Error(`Build must emit into workspace dist: ${path}`);
  return parsed;
}
export function orderedWorkspaces(workspaces: Workspace[]): Workspace[] {
  const ordered: Workspace[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(workspace: Workspace): void {
    if (visited.has(workspace.name)) return;
    if (visiting.has(workspace.name))
      throw new Error(`Workspace dependency cycle: ${workspace.name}`);
    visiting.add(workspace.name);
    for (const name of Object.keys(dependencies(workspace.metadata))) {
      const target = workspaces.find((candidate) => candidate.name === name);
      if (target) visit(target);
    }
    visiting.delete(workspace.name);
    visited.add(workspace.name);
    ordered.push(workspace);
  }
  for (const workspace of workspaces) visit(workspace);
  return ordered;
}
function reactRouterProject(
  path: string,
  sources: string[],
): ts.ParsedCommandLine {
  const parsed = compilerProject(path, "tsconfig.json", sources, false);
  if (
    parsed.options.module !== ts.ModuleKind.ESNext ||
    parsed.options.moduleResolution !== ts.ModuleResolutionKind.Bundler ||
    parsed.options.jsx !== ts.JsxEmit.ReactJSX ||
    !parsed.options.noEmit ||
    !parsed.options.lib?.includes("lib.dom.d.ts") ||
    !parsed.options.lib.includes("lib.dom.iterable.d.ts") ||
    !parsed.options.rootDirs?.some(
      (directory) => resolve(directory) === path,
    ) ||
    !parsed.options.rootDirs.some(
      (directory) => resolve(directory) === join(path, ".react-router/types"),
    )
  )
    throw new Error(
      "React Router requires strict Bundler/JSX/DOM/noEmit and generated rootDirs.",
    );
  return parsed;
}
function clearGenerated(
  path: string,
  output: "build" | ".react-router/types",
): void {
  const target = local(path, output);
  // Resolve and inspect every ancestor before any recursive removal (Windows too).
  let cursor = target;
  while (cursor !== path) {
    if (existsSync(cursor) && lstatSync(cursor).isSymbolicLink())
      throw new Error(`Generated output symlink is unsupported: ${cursor}`);
    cursor = dirname(cursor);
  }
  rmSync(target, { recursive: true, force: true });
}
function nonemptyFile(directory: string, output: string): void {
  const target = local(directory, output);
  let cursor = target;
  while (cursor !== directory) {
    if (existsSync(cursor) && lstatSync(cursor).isSymbolicLink())
      throw new Error(`Output symlink is unsupported: ${output}`);
    cursor = dirname(cursor);
  }
  if (
    !existsSync(target) ||
    !statSync(target).isFile() ||
    !readFileSync(target, "utf8").trim()
  )
    throw new Error(`Missing or empty framework output: ${output}`);
}
export function validateReactRouterOutputs(workspace: Workspace): void {
  for (const output of workspace.metadata.flowpilot?.outputs ?? [])
    nonemptyFile(workspace.path, output);
  const client = local(workspace.path, "build/client");
  const manifest = json(join(client, ".vite/manifest.json"));
  if (!manifest || typeof manifest !== "object" || Array.isArray(manifest))
    throw new Error("Invalid client manifest.");
  const entries: unknown[] = Object.values(manifest);
  if (
    !entries.length ||
    !entries.some((entry) => isRecord(entry) && entry["isEntry"] === true)
  )
    throw new Error("Empty client manifest or no client entry.");
  for (const entry of entries) {
    if (!isRecord(entry) || typeof entry["file"] !== "string")
      throw new Error("Invalid client entry.");
    nonemptyFile(client, entry["file"]);
    for (const key of ["css", "assets"] as const) {
      const files = entry[key];
      if (files !== undefined) {
        if (!Array.isArray(files))
          throw new Error("Invalid client asset list.");
        for (const file of files as unknown[]) {
          if (typeof file !== "string")
            throw new Error("Invalid client asset list.");
          nonemptyFile(client, file);
        }
      }
    }
    for (const key of ["imports", "dynamicImports"] as const) {
      const names = entry[key];
      if (
        names !== undefined &&
        (!Array.isArray(names) ||
          names.some(
            (name: unknown) =>
              typeof name !== "string" || !Object.hasOwn(manifest, name),
          ))
      )
        throw new Error("Missing client chunk manifest entry.");
    }
  }
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}
export function validateFrameworkPins(
  workspace: Workspace,
  toolingRoot = repository,
): void {
  const pin = "7.18.2";
  const names = [
    "react-router",
    "@react-router/dev",
    "@react-router/node",
    "@react-router/fs-routes",
  ];
  const rootRequire = createRequire(join(toolingRoot, "package.json"));
  const appRequire = createRequire(join(workspace.path, "package.json"));
  const declared = dependencies(workspace.metadata);
  const rootDeclared = dependencies(
    json(join(toolingRoot, "package.json")) as Metadata,
  );
  for (const name of names) {
    const runner = json(rootRequire.resolve(`${name}/package.json`)) as {
      version: string;
    };
    // The runner has all four packages, including transitive SSR tooling.
    // A fixture may legitimately omit node/fs-routes when it does not import them.
    // Runtime/dev are mandatory direct requirements in both root and application.
    const required = name === "react-router" || name === "@react-router/dev";
    if (
      runner.version !== pin ||
      ((required || rootDeclared[name] !== undefined) &&
        rootDeclared[name] !== pin)
    )
      throw new Error(`Divergent React Router pin or resolved runner: ${name}`);
    if (required || declared[name] !== undefined) {
      if (declared[name] !== pin)
        throw new Error(
          `Divergent React Router pin or resolved application: ${name}`,
        );
    }
    let resolved: string;
    try {
      resolved = appRequire.resolve(`${name}/package.json`);
    } catch (error) {
      if (
        !required &&
        declared[name] === undefined &&
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "MODULE_NOT_FOUND"
      )
        continue;
      throw error;
    }
    const application = json(resolved) as { version: string };
    if (application.version !== pin)
      throw new Error(
        `Divergent React Router pin or resolved application: ${name}`,
      );
  }
}
function buildReactRouter(workspace: Workspace): void {
  validateFrameworkPins(workspace);
  clearGenerated(workspace.path, ".react-router/types");
  execute(
    [join(repository, "node_modules/@react-router/dev/bin.js"), "typegen"],
    workspace.path,
  );
  const types = workspace.metadata.flowpilot?.typeOutputs ?? [];
  for (const output of types) nonemptyFile(workspace.path, output);
  const generated = filesIn(join(workspace.path, ".react-router/types"));
  reactRouterProject(
    workspace.path,
    [...workspace.files, ...generated].filter((file) =>
      /\.(?:ts|tsx|mts|cts|js|jsx|mjs|cjs)$/u.test(file),
    ),
  );
  execute(
    [
      join(repository, "node_modules/typescript/bin/tsc"),
      "--project",
      "tsconfig.json",
      "--noEmit",
      "--pretty",
      "false",
    ],
    workspace.path,
  );
  clearGenerated(workspace.path, "build");
  execute(
    [join(repository, "node_modules/@react-router/dev/bin.js"), "build"],
    workspace.path,
  );
  validateReactRouterOutputs(workspace);
}
function execute(args: string[], cwd: string): string {
  const result = spawnSync(process.execPath, args, {
    cwd,
    encoding: "utf8",
    timeout: 120_000,
    maxBuffer: 10 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`Quality command failed: ${result.stdout}${result.stderr}`);
  return result.stdout;
}
function build(workspace: Workspace): void {
  if (workspace.kind === "config") return;
  if (workspace.kind === "react-router") {
    buildReactRouter(workspace);
  } else if (workspace.kind === "assets") {
    for (const source of workspace.files.filter((file) => !testRunner(file))) {
      if (/\.(?:js|mjs)$/u.test(source))
        execute(["--check", source], workspace.path);
      if (
        /\.(?:liquid|json|css)$/u.test(source) &&
        !readFileSync(source, "utf8").trim()
      )
        throw new Error(`Empty asset: ${source}`);
      if (source.endsWith(".json")) json(source);
    }
    for (const [output, input] of Object.entries(
      workspace.metadata.flowpilot?.assets ?? {},
    )) {
      const source = local(workspace.path, input);
      const target = local(workspace.path, output);
      if (!readFileSync(source).length)
        throw new Error(`Empty asset: ${source}`);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(source, target);
      if (!readFileSync(source).equals(readFileSync(target)))
        throw new Error(`Asset copy differs: ${output}`);
    }
  } else {
    const stdout = execute(
      [
        join(repository, "node_modules/typescript/bin/tsc"),
        "--project",
        "tsconfig.build.json",
        "--noEmitOnError",
        "--listEmittedFiles",
        "--pretty",
        "false",
      ],
      workspace.path,
    );
    const emitted = stdout
      .split(/\r?\n/u)
      .filter((line) => line.startsWith("TSFILE: "))
      .map((line) => resolve(line.slice(8)));
    for (const output of workspace.metadata.flowpilot?.outputs ?? []) {
      const target = local(workspace.path, output);
      if (
        !emitted.includes(target) ||
        !existsSync(target) ||
        !statSync(target).size
      )
        throw new Error(`Declared output not emitted: ${output}`);
    }
  }
}
export function runWorkspaceScript(
  root: string,
  operation: "build" | "typecheck",
): void {
  const workspaces = orderedWorkspaces(inventory(root));
  if (!workspaces.some((workspace) => workspace.kind !== "config"))
    throw new Error("No code workspaces.");
  // Every dependency emits fresh exports before consumer compilation or checking.
  for (const workspace of workspaces) build(workspace);
  if (operation === "typecheck")
    for (const workspace of workspaces)
      if (workspace.kind === "typescript")
        execute(
          [
            join(repository, "node_modules/typescript/bin/tsc"),
            "--project",
            "tsconfig.json",
            "--noEmit",
            "--pretty",
            "false",
          ],
          workspace.path,
        );
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const operation = process.argv[2];
  if (operation === "check")
    process.stdout.write(
      `Validated ${String(orderedWorkspaces(inventory(repository)).length)} workspaces.\n`,
    );
  else if (operation === "build" || operation === "typecheck")
    runWorkspaceScript(repository, operation);
  else throw new Error("Expected check, build or typecheck.");
}
