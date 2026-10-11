import {
  mkdtempSync,
  mkdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative } from "node:path";
import { root, write } from "./helpers.mjs";

export async function routerFixture(callback, temporaryRoot = tmpdir()) {
  // Expand filesystem aliases (including Windows 8.3 names) before any config,
  // symlink or framework runner observes the fixture's application root.
  const parent = realpathSync.native(temporaryRoot);
  const created = mkdtempSync(join(parent, "flowpilot-router-"));
  const cleanup = () => {
    // Delete only our exact mkdtemp child. Recursive removal does not follow
    // the dependency junctions; never delete their real repository targets.
    const child = relative(parent, created);
    if (
      !child ||
      isAbsolute(child) ||
      child !== basename(created) ||
      !child.startsWith("flowpilot-router-")
    )
      throw new Error("Unsafe React Router fixture cleanup path.");
    rmSync(created, {
      recursive: true,
      force: true,
      maxRetries: 3,
      retryDelay: 100,
    });
  };
  try {
    const directory = realpathSync.native(created);
    write(directory, "package.json", {
      private: true,
      type: "module",
      workspaces: ["apps/*", "packages/*", "extensions/*"],
    });
    const key = "apps/probe";
    const metadata = {
      name: "@flowpilot/probe",
      private: true,
      type: "module",
      flowpilot: {
        kind: "react-router",
        layer: "application",
        outputs: ["build/server/index.js", "build/client/.vite/manifest.json"],
        typeOutputs: [".react-router/types/app/routes/+types/probe.ts"],
      },
      scripts: {
        build: "react-router build",
        typecheck:
          "react-router typegen && tsc --project tsconfig.json --noEmit",
      },
      dependencies: {
        react: "18.3.1",
        "react-dom": "18.3.1",
        "react-router": "7.18.2",
      },
      devDependencies: {
        "@react-router/dev": "7.18.2",
        vite: "7.3.7",
        typescript: "6.0.3",
        vitest: "5.0.3",
        "@types/node": "24.19.2",
        "@types/react": "18.3.25",
        "@types/react-dom": "18.3.7",
      },
    };
    const config = {
      extends: join(root, "packages/typescript-config/base.json"),
      compilerOptions: {
        lib: ["ES2023", "DOM", "DOM.Iterable"],
        module: "ESNext",
        moduleResolution: "Bundler",
        jsx: "react-jsx",
        types: ["node", "react", "react-dom"],
        noEmit: true,
        rootDirs: [".", ".react-router/types"],
      },
      include: [
        "app/**/*.ts",
        "app/**/*.tsx",
        "app/.server/**/*.ts",
        "app/.server/**/*.tsx",
        "tests/**/*.ts",
        "*.ts",
        ".react-router/types/**/*.ts",
      ],
    };
    write(directory, `${key}/package.json`, metadata);
    write(directory, `${key}/tsconfig.json`, config);
    write(
      directory,
      `${key}/vite.config.ts`,
      'import { defineConfig } from "vite"; import { reactRouter } from "@react-router/dev/vite"; export default defineConfig({ plugins: [reactRouter()], build: { manifest: true } });\n',
    );
    write(
      directory,
      `${key}/react-router.config.ts`,
      'import type { Config } from "@react-router/dev/config"; export default { ssr: true, buildDirectory: "build" } satisfies Config;\n',
    );
    write(
      directory,
      `${key}/app/root.tsx`,
      'import { Outlet, Scripts } from "react-router"; export default function Root() { return <html lang="en"><head><title>Local tooling probe</title></head><body><Outlet /><Scripts /></body></html>; }\n',
    );
    write(
      directory,
      `${key}/app/entry.server.tsx`,
      'import { renderToString } from "react-dom/server"; import { ServerRouter, type EntryContext } from "react-router"; export default function handle(request: Request, status: number, headers: Headers, context: EntryContext) { headers.set("Content-Type", "text/html"); return new Response("<!DOCTYPE html>" + renderToString(<ServerRouter context={context} url={request.url} />), { status, headers }); }\n',
    );
    write(
      directory,
      `${key}/app/routes.ts`,
      'import { index, type RouteConfig } from "@react-router/dev/routes"; export default [index("routes/probe.tsx")] satisfies RouteConfig;\n',
    );
    write(
      directory,
      `${key}/app/routes/probe.tsx`,
      'import type { Route } from "./+types/probe"; export const marker = "flowpilot-fixture"; export function loader({ request }: Route.LoaderArgs) { return { marker, pathname: new URL(request.url).pathname }; } export default function Probe({ loaderData }: Route.ComponentProps) { const label: HTMLElement["tagName"] = "main"; return <main aria-label={label}>{loaderData.marker}:{loaderData.pathname}</main>; }\n',
    );
    write(
      directory,
      `${key}/tests/probe.test.ts`,
      'import { test, expect } from "vitest"; import { marker } from "../app/routes/probe"; test("route marker", () => expect(marker).toBe("flowpilot-fixture"));\n',
    );
    const app = join(directory, key);
    // Reuse installed tooling; all direct imports remain explicitly declared.
    // No installation, downloaded template or external services in the fixture.
    for (const name of Object.keys({
      ...metadata.dependencies,
      ...metadata.devDependencies,
    })) {
      const link = join(app, "node_modules", name);
      mkdirSync(dirname(link), { recursive: true });
      symlinkSync(join(root, "node_modules", name), link, "junction");
    }
    return await callback({ directory, app, key, metadata, config });
  } finally {
    cleanup();
  }
}
