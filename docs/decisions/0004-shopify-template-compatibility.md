# ADR 0004: Shopify template compatibility

Status: through C2.2a merged and Quality validated on Ubuntu/Windows; only local
C2.2b A/B/C boundary closure authorized. Real Shopify compatibility and
auth/session/storage remain proposed, subject to the
[C2 plan's gates G1-G6 and risks R1-R8](../shopify-c2-plan.md). C1 and its
Windows fixture correction were merged in PR #6 at
f3a41844de52337ef6f496ad7cbc127bb3063283; Ubuntu/Windows Quality and Dependency
audit passed as confirmed by the user. No Shopify SDK, CLI or session adapter is
installed. A pre-existing local PostgreSQL service exists but is not used or
approved for this work. See [the C1 record](../shopify-c1.md).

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
checks, not a tsc command presented as a framework build. The A/B contract now
executes real typegen/build and verifies generated types, client/server output
and local compiled SSR, preserving all shared strict flags. C1 now supplies the
real local application scaffold; no global compiler exception has been added.
See [workspace contracts](../workspace-contracts.md).

## Candidate pins and stage C gate

- Shopify CLI: 4.9.3 (not installed).
- Shopify React Router SDK: 3.0.2 (not installed).
- React Router: 7.18.2 (tested in A/B fixtures, still a Shopify candidate).
- Shopify API: 2026-10 (not exercised).
- Template commit: `48b841a7746e1b08d1e6d8793b1208f3096e41d0` (selected
  structure imported in C1; Shopify SDK/auth compatibility remains pending).

A/B dev pins include React/React DOM 18.3.1, their types, TypeScript 6.0.3 and
Vite 7.3.7. Registry integrity, signatures/provenance and engine/peer review are
recorded in [dependency rationale](../dependencies.md). Vite 7.3.1 is not the
selected pin because its initial dependency audit failed. These checks do not
prove Shopify compatibility. Before importing the template, compare its exact
manifest, scripts/config layout, SSR entry, SDK peer ranges and all remaining
dependency pins. Resolve discrepancies with the architect rather than silently
rewriting or weakening shared contracts. C1 has passed authorized Ubuntu/Windows
CI; new C2.1 changes require their own authorized publication and CI run.

C2.1 checks declared and resolved pins for react-router, @react-router/dev,
@react-router/node and @react-router/fs-routes at 7.18.2. Optional packages need
not be declared in fixtures that do not import them. Sensitive modules use
*.server.ts or app/.server/, with explicit strict compiler inclusion and real
browser-import rejection tests. Runtime environment reads belong only in
designated server configuration modules. These controls are not auth or RLS.

## Spike acceptance

C2.2a was merged in PR #8 at 3ebd0c3d9af938072a6c8570e5986d22328d0a73, with 67
tests passing on both platforms. C2.2b expands the static preflight to runtime
across the workspace, isolated test/tooling paths and an exact reviewed
browser-entry allowlist. It is local, awaits independent audit/authorized CI and
does not approve dependencies, SDK installation or G1. See C2 plan section 12e.

C2.2a was originally local security preflight only. N1 uses exact
workspace-relative config locations; N3 requires dedicated .server modules for
Node/SDK/DB dependencies in application code, leaving mixed route
loaders/actions as consumers of wrappers. Tests exercise Router 7.18.2's actual
removal/rejection behavior and minified SSR, not SDK compatibility. The browser
SDK /react entry remains subject to declaration/exports review when installation
is separately authorized. See
[historical preflight scope and residual risks](../shopify-c2-plan.md#12d-preparação-local-c22a--n1n3-histórico).
No new dependencies, framework pins or G1 authorization are introduced.

- Stage C must verify that the application's resolved react-router and
  @react-router/dev versions are compatible with each other and the approved
  runner pins. Resolve and compare the actual application runtime and CLI
  versions before typegen/build; a CLI must not silently use a divergent root,
  global or hoisted version. Any mismatch must fail validation or receive an
  explicitly reviewed pin/runner adjustment before proceeding.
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
