# ADR 0004: Shopify template compatibility

Status: proposed; requires architecture/user approval and an authorized spike.
No template, frontend, Shopify SDK, session adapter, or database is installed.

## Context and proposal

Use the official React Router template as the future application shell in
`apps/shopify`, keeping domain packages independent. Preserve the single-server
architecture; do not introduce Fastify. Pin the template commit, SDK version,
API version and engines at spike time, rather than assuming today's moving
template is compatible with TypeScript 6 or our lint rules.

The template currently documents Prisma session storage. Drizzle/PostgreSQL is
our proposed single-stack replacement, subject to contract tests. Retaining the
template's adapter for an isolated spike is an alternative, not authorization to
add a second production data-access stack. If a custom adapter cannot satisfy
the Shopify contract, return the decision to the architect before
implementation.

## Monorepo, configs and assets proposal

Keep the application shell at apps/shopify with shopify.app.toml in that app's
directory, alongside the app-specific package.json, web configuration and
tsconfig.json. Run the Shopify CLI from that directory or with its explicit
project path; do not assume it treats the npm root as the app. Root package.json
owns orchestration and the lockfile, not duplicated Shopify app config.

Keep domain modules, browser-safe contracts, integration adapters and optional
UI packages under packages/*. Domain cannot import UI or Shopify; adapters
translate Shopify data through domain interfaces; contracts contain DTOs shared
with the widget/UI; UI and extensions cannot import server domain/adapters.
Applications compose them. Provider types must not leak into shared contracts.
Future WooCommerce/standalone adapters reuse those boundaries.

Root extensions/* may contain Liquid/JavaScript with shopify.extension.toml and
no package.json. Register such units in flowpilot.workspaces.json as assets; do
not manufacture npm metadata or fake tsc checks. npm ignores directories without
manifests; the quality inventory does not. The current copy/syntax contract
proves asset integrity only. Real theme/schema/Liquid checks and CLI packaging
remain integration acceptance gates.

Shopify documents extension_directories overrides. Propose explicit paths from
apps/shopify to root extensions; validate discovery, build, file watching and
packaging against the pinned CLI rather than claiming the relative path layout
is already proven. If unsupported, change the registry/layout with review.
Sources:
[app structure](https://shopify.dev/docs/apps/build/cli-for-apps/app-structure)
and
[extension config](https://shopify.dev/docs/apps/build/app-extensions/configure-app-extensions).

Each app's TypeScript config inherits strict base options but owns module
resolution (e.g. Bundler), DOM libs, JSX, generated route types and test
inclusion. The root project checks tooling/root tests; it does not force
NodeNext onto all apps. Inventory enforces strict flags and complete project
input coverage; ESLint project service selects the owning config. A React
Router/Vite build needs a reviewed trusted build adapter and actual output
checks, not a tsc command presented as a framework build. No app/compiler
exceptions are implemented now.

## Spike acceptance

- Install/launch the pinned template in a development store and prove install,
  authenticated navigation, offline/online session lifecycle, expiration,
  uninstall and reinstall. Stubs do not prove actual store compatibility.
- Verify the session adapter's store/load/delete/find-by-shop contract, token
  encryption/rotation, tenant routing before RLS, and concurrent access.
- Validate workspace package exports, server/browser boundaries, bundler module
  resolution, TSX and generated React Router types. Keep shared strict options;
  any per-app compiler override needs review. Do not weaken root checks to make
  a copied template compile.
- Validate app-specific webhook subscriptions in an actual install.
  CLI-triggered deliveries do not prove subscription registration. Exercise
  valid and invalid HMAC, privacy topics, replay/idempotency, and post-uninstall
  cleanup.
- Run typecheck, lint, unit/integration tests and real template build on Windows
  and Linux. Confirm Shopify extension tooling fits the workspace contract; a
  Liquid-only extension needs an approved alternative test/build contract.

## Sources and remaining decisions

Reviewed 2026-10-10:
[official template](https://github.com/Shopify/shopify-app-template-react-router)
and
[React Router guide](https://shopify.dev/docs/apps/build/build?framework=reactRouter).
Versions, prices and future platform requirements must be rechecked at
integration time. Open choices: template SHA, session storage adapter, requested
scopes, extension packaging, approved compiler boundaries and distribution
model.
