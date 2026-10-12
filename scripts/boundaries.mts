import { builtinModules } from "node:module";
import { resolve, isAbsolute, posix, win32 } from "node:path";
import type { Rule } from "eslint";
import { inventory, inside, dependencies, layerAllows } from "./workspaces.mts";

const builtins = new Set(
  builtinModules.map((name) => name.replace(/^node:/u, "")),
);
// Root-relative classification, with explicit path dialects for OS parity tests.
export function workspaceModulePath(workspace: string, file: string): string {
  const paths = /^(?:[A-Za-z]:[\\/]|\\\\)/u.test(workspace) ? win32 : posix;
  if (!paths.isAbsolute(workspace) || !paths.isAbsolute(file)) return "";
  const name = paths.relative(workspace, file).replaceAll("\\", "/");
  return name &&
    name !== ".." &&
    !name.startsWith("../") &&
    !paths.isAbsolute(name)
    ? name
    : "";
}
export function applicationModulePath(workspace: string, file: string): string {
  const name = workspaceModulePath(workspace, file);
  return name.startsWith("app/") ? name : "";
}
export function isServerConfiguration(
  workspace: string,
  file: string,
): boolean {
  return /^app\/(?:config\.server\.[cm]?[jt]s|\.server\/config\.[cm]?[jt]s)$/u.test(
    applicationModulePath(workspace, file),
  );
}
function sensitiveDependency(source: string): boolean {
  return (
    (source.startsWith("@shopify/shopify-app-react-router/") &&
      source !== "@shopify/shopify-app-react-router/react") ||
    source.startsWith("node:") ||
    builtins.has(source) ||
    /^(?:@react-router\/node(?:\/|$)|@shopify\/(?:shopify-api|admin-api-client|shopify-app-session-storage(?:-[^/]+)?)(?:\/|$)|@shopify\/shopify-app-react-router(?:$|\/server(?:\/|$))|pg(?:-native|-boss)?(?:\/|$)|postgres(?:\/|$)|@neondatabase\/serverless(?:\/|$)|openai(?:\/|$)|drizzle-(?:orm|kit)(?:\/|$)|react-dom\/server(?:\.|\/|$))/u.test(
      source,
    )
  );
}
// Exact reviewed entry points, not package-wide approvals. New providers fail
// closed in mixed modules even when declared; .server still requires declarations.
const browserEntries = new Set([
  "react",
  "react/jsx-runtime",
  "react/jsx-dev-runtime",
  "react-dom",
  "react-dom/client",
  "react-router",
  "react-router/dom",
  "@shopify/shopify-app-react-router/react",
]);
export function moduleRole(name: string): "test" | "tooling" | "runtime" {
  if (name === "tests" || name.startsWith("tests/")) return "test";
  if (
    /^(?:vite|vitest|react-router)\.config(?:\.[cm]?[jt]s)?$/u.test(name) ||
    /^app\/routes(?:\.ts)?$/u.test(name)
  )
    return "tooling";
  return "runtime";
}
function toolingEntry(name: string, source: string): boolean {
  if (source.startsWith("node:") || builtins.has(source)) return true;
  if (name === "app/routes.ts")
    return ["@react-router/dev/routes", "@react-router/fs-routes"].includes(
      source,
    );
  if (name.startsWith("vite.config."))
    return ["vite", "@react-router/dev/vite"].includes(source);
  if (name.startsWith("vitest.config."))
    return ["vitest/config"].includes(source);
  return source === "@react-router/dev/config";
}
// ESLint's public visitor nodes omit TypeScript extensions; narrow only inspected fields.
interface SyntaxNode {
  type: string;
  parent?: SyntaxNode;
  literal?: SyntaxNode;
  value?: unknown;
  source?: SyntaxNode;
  argument?: SyntaxNode;
  moduleReference?: SyntaxNode;
  expression?: SyntaxNode;
  callee?: SyntaxNode;
  object?: SyntaxNode;
  property?: SyntaxNode;
  computed?: boolean;
  name?: string;
  arguments?: SyntaxNode[];
  specifiers?: SyntaxNode[];
  imported?: SyntaxNode;
  properties?: SyntaxNode[];
  key?: SyntaxNode;
  id?: SyntaxNode;
  init?: SyntaxNode;
}
export function boundaryRule(root: string): Rule.RuleModule {
  const workspaces = inventory(root);
  return {
    meta: {
      type: "problem",
      schema: [],
      messages: { forbidden: "Architecture boundary rejected: {{reason}}" },
    },
    create(context) {
      const found = workspaces.find((workspace) =>
        inside(workspace.path, context.filename),
      );
      if (!found) return {};
      const owner = found;
      const declared = dependencies(owner.metadata);
      const modulePath = workspaceModulePath(owner.path, context.filename);
      const role = moduleRole(modulePath);
      const router = owner.kind === "react-router";
      const testing = router
        ? role === "test"
        : /\.(?:test|spec)\./u.test(context.filename);
      const runtime = router && role === "runtime";
      const browserOnly =
        !testing &&
        (/\.client(?:\.[cm]?[jt]sx?|[/\\])/u.test(context.filename) ||
          /[/\\]app[/\\](?:ui|components)[/\\]/u.test(context.filename));
      // Mixed route entries use dedicated modules; .server helpers can live
      // anywhere in the workspace. React Router rejects .server route entries itself.
      const serverModule =
        runtime &&
        (/\.server\.[cm]?[jt]sx?$/u.test(modulePath) ||
          /(?:^|\/)\.server\//u.test(modulePath));
      const serverConfiguration = isServerConfiguration(
        owner.path,
        context.filename,
      );
      function environment(node: SyntaxNode): void {
        if (testing || owner.kind !== "react-router" || serverConfiguration)
          return;
        context.report({
          node: node as unknown as Rule.Node,
          messageId: "forbidden",
          data: {
            reason: "environment access requires a server configuration module",
          },
        });
      }
      function check(node: SyntaxNode, source: unknown): void {
        let reason: string | undefined;
        if (typeof source !== "string")
          reason = "computed resolution cannot be validated";
        else if (
          browserOnly &&
          (sensitiveDependency(source) ||
            /\.server(?:\.[cm]?[jt]sx?)?(?:$|[/\\])/u.test(source) ||
            /[/\\]\.server[/\\]/u.test(source) ||
            source.endsWith("/server"))
        )
          reason = "browser-only module cannot import server code";
        else if (runtime && !serverModule && sensitiveDependency(source))
          reason =
            "sensitive dependencies require a dedicated .server application module; routes use server wrappers in loader/action";
        else if (source.startsWith(".")) {
          // Vite splits query/fragment postfixes before resolving relative files.
          // Preserve the physical spelling; fold case only for the conservative
          // destination security check (not source roles or Linux file identity).
          const pathname = router ? source.replace(/[?#].*$/u, "") : source;
          const target = resolve(context.filename, "..", pathname);
          if (!inside(owner.path, target)) reason = "relative workspace escape";
          else if (
            runtime &&
            moduleRole(
              workspaceModulePath(owner.path, target).toLowerCase(),
            ) !== "runtime"
          )
            reason = "runtime cannot import test or tooling modules";
        } else if (builtins.has(source.replace(/^node:/u, ""))) {
          if (["module", "node:module"].includes(source))
            reason = "createRequire can bypass static boundaries";
        } else {
          const packageName = source.startsWith("@")
            ? source.split("/").slice(0, 2).join("/")
            : source.split("/")[0];
          const target = workspaces.find(
            (workspace) => workspace.name === packageName,
          );
          if (
            source.startsWith("#") ||
            source.startsWith("~") ||
            source.startsWith("@/") ||
            isAbsolute(source) ||
            source.startsWith("node:")
          )
            reason = "unknown alias or absolute import";
          else if (
            !packageName ||
            (!declared[packageName] && packageName !== owner.name)
          )
            reason = "dependency must be declared in the importing workspace";
          else if (target) {
            if (browserOnly && ["adapter", "domain"].includes(target.layer))
              reason = "browser-only module cannot import server workspace";
            else if (
              runtime &&
              !serverModule &&
              ["adapter", "domain"].includes(target.layer)
            )
              reason =
                "server workspace requires a dedicated .server application module";
            else if (!testing && !layerAllows(owner.layer, target.layer))
              reason = `${owner.layer} -> ${target.layer}`;
            else if (source !== target.name)
              reason = "deep import; use public package entry";
          } else if (source.startsWith("@flowpilot/"))
            reason = "unknown internal workspace";
          else if (runtime && !serverModule && !browserEntries.has(source))
            reason =
              "unreviewed dependency requires a dedicated .server application module or explicit browser entry review";
          else if (
            router &&
            role === "tooling" &&
            !toolingEntry(modulePath, source)
          )
            reason = "dependency is not approved for this tooling entry";
          else if (
            !testing &&
            ["foundation", "contracts", "domain"].includes(owner.layer)
          )
            reason = "external providers require adapters";
        }
        if (reason)
          context.report({
            node: node as unknown as Rule.Node,
            messageId: "forbidden",
            data: { reason },
          });
      }
      const inspect = (raw: unknown): SyntaxNode => raw as SyntaxNode;
      return {
        ImportDeclaration: (raw) => {
          const node = inspect(raw);
          check(node, node.source?.value);
          if (
            ["node:process", "process"].includes(String(node.source?.value)) &&
            node.specifiers?.some(
              (specifier) => specifier.imported?.name === "env",
            )
          )
            environment(node);
        },
        ExportNamedDeclaration: (raw) => {
          const node = inspect(raw);
          if (node.source) check(node, node.source.value);
        },
        ExportAllDeclaration: (raw) => {
          const node = inspect(raw);
          check(node, node.source?.value);
        },
        ImportExpression: (raw) => {
          const node = inspect(raw);
          check(node, node.source?.value);
        },
        TSImportType: (raw: unknown) => {
          const node = inspect(raw);
          check(node, node.argument?.value ?? node.argument?.literal?.value);
        },
        TSImportEqualsDeclaration: (raw: unknown) => {
          const node = inspect(raw);
          if (node.moduleReference?.type === "TSExternalModuleReference")
            check(node, node.moduleReference.expression?.value);
        },
        CallExpression: (raw) => {
          const node = inspect(raw);
          const callee = node.callee;
          if (
            callee?.type === "Identifier" &&
            ["require", "createRequire"].includes(callee.name ?? "")
          )
            check(
              node,
              callee.name === "require"
                ? node.arguments?.[0]?.value
                : undefined,
            );
          if (
            callee?.type === "MemberExpression" &&
            ((callee.object?.name === "require" &&
              callee.property?.name === "resolve") ||
              (callee.object?.name === "module" &&
                callee.property?.name === "require"))
          )
            check(node, node.arguments?.[0]?.value);
          if (
            callee?.type === "MemberExpression" &&
            callee.object?.type === "MetaProperty" &&
            callee.property?.name === "resolve"
          )
            check(node, node.arguments?.[0]?.value);
        },
        MemberExpression: (raw) => {
          const node = inspect(raw);
          const property = node.computed
            ? node.property?.value
            : node.property?.name;
          const processObject =
            node.object?.name === "process" ||
            (node.object?.type === "MemberExpression" &&
              node.object.object?.name === "globalThis" &&
              (node.object.property?.name ?? node.object.property?.value) ===
                "process");
          if (
            (processObject &&
              (property === "env" ||
                (node.computed && property === undefined))) ||
            (node.object?.type === "MetaProperty" && property === "env")
          )
            environment(node);
          // Disallow detached/computed resolvers rather than pretending aliases can be followed.
          if (node.object?.type === "MetaProperty" && node.computed === true)
            check(node, undefined);
          if (
            node.object?.type === "MetaProperty" &&
            node.property?.name === "resolve" &&
            (node.parent?.type !== "CallExpression" ||
              node.parent.callee !== node)
          )
            check(node, undefined);
        },
        Identifier: (raw) => {
          const node = inspect(raw);
          if (
            node.name === "require" &&
            node.parent?.type !== "CallExpression" &&
            node.parent?.type !== "MemberExpression"
          )
            check(node, undefined);
        },
        VariableDeclarator: (raw) => {
          const node = inspect(raw);
          if (
            node.init?.name === "process" &&
            node.id?.type === "ObjectPattern" &&
            node.id.properties?.some(
              (property) =>
                (property.key?.name ?? property.key?.value) === "env",
            )
          )
            environment(node);
        },
      };
    },
  };
}
