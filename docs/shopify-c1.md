# C1: local Shopify template structure

## Subsequent integration and C2.1 hygiene

C1 plus its Windows fixture correction were merged in PR #6 at
f3a41844de52337ef6f496ad7cbc127bb3063283. Quality Ubuntu/Windows and Dependency
audit passed as confirmed by the user. The historical validation below describes
C1 at delivery; C2.1 now removes runtime version, phase payload and diagnostic
header from HTTP responses. B-1 replaces identifier-only assertions with private
literal sentinels retained after actual compiled-JavaScript minification. Tests
assert their server presence, absence in every client JavaScript chunk and in
the tested loader data/HTTP responses, and detection of injected client leakage.
C2.1 also extends four-package pin checks and .server/negative build coverage.
New C2.1 CI remains pending authorization to publish. No Shopify integration or
PostgreSQL access is added; see [the C2 plan](shopify-c2-plan.md).

## Scope and provenance

Starts from ad8c42769f44f5b5d21d1c03e98662cfc6505490 on codex/shopify-spike. The
public GitHub API confirmed the exact approved official template commit
`48b841a7746e1b08d1e6d8793b1208f3096e41d0`, tree
`ef8f8afedc73cc52624d57d6bf2f28bafe50186b`. Its commit updates the API candidate
to 2026-10. Source was read by immutable SHA, not a moving branch, and no Git
history from the template was imported.

Sources inspected at that SHA:

| Upstream file               | Git blob                                 |
| --------------------------- | ---------------------------------------- |
| package.json                | 04cae87ee4c267fc4d7e6e3278b42838ac28a13a |
| app/root.tsx                | 743dd05eaa39069b89f6a1c05e5fb47e687e3cb6 |
| app/entry.server.tsx        | b9cf2263d704206d3010a18ac5527d7ed74cfc91 |
| app/routes.ts               | dc7d046f80e80d8581c68e830c7a083505a919c2 |
| app/routes/_index/route.tsx | 3ed06fa98db5456903192b4797b4766dd7c74858 |
| vite.config.ts              | a4684924cce73004b62c42b032c35c09290cba2a |
| tsconfig.json               | d97fa29dc4cc3bdb3abd87db37f4e81f686c2480 |
| LICENSE.md                  | 25d98b2ed3fd6b29369a6ab556e76528f8446d27 |

The license download's Git blob hash was verified before saving; repository
formatting only changes whitespace. Shopify copyright and permission notices are
preserved. The scaffold is an adaptation, not an unchanged checkout.

[Pinned official source](https://github.com/Shopify/shopify-app-template-react-router/tree/48b841a7746e1b08d1e6d8793b1208f3096e41d0)
and
[Shopify SDK documentation](https://shopify.dev/docs/api/shopify-app-react-router).

## Structure and differences

apps/shopify owns package.json, app-specific tsconfig.json, Vite and explicit
React Router config. Its app directory preserves the official root, streaming
server entry and flat route conventions. There is one diagnostic index route,
one server-only diagnostic module and a real unit test. The npm root owns the
only lockfile and orchestration; no nested workspaces, node_modules source,
secondary lockfile or independent compiler/linter stack is committed.

- Root layout retains document structure and React Router helpers. External
  Shopify fonts/CDN links are removed so C1 does not require external resources.
- The streaming entry retains React SSR and @react-router/node stream
  conversion. It uses onAllReady for this simple diagnostic, without isbot or
  Shopify header/session hooks. Timers are bounded/cleared; request errors have
  fixed diagnostics and the error UI does not render exception details.
- The index route is a development diagnostic, not the template login form. Its
  loader imports a server-only module; client compilation must erase that
  implementation. A synthetic marker checks server/client separation. It is
  intentionally not a credential; public response data is not treated as secret.
- Prisma, adapters/migrations, auth/app/webhook routes, product mutations,
  GraphQL codegen, App Bridge and Polaris UI/types are omitted. No fake session
  or pretend authenticated endpoint replaces them. Their URLs return 404.
- TypeScript inherits all shared strict settings, including skipLibCheck=false;
  TS5 config/baseUrl and the old ESLint8 setup are not copied. DOM/JSX/Bundler
  and generated route roots belong only to this application project.
- Vite has a local loopback dev host and explicit output manifest. Tunnel/HOST
  rewrites, remote HMR and tsconfig alias plugins are omitted. Explicit relative
  imports preserve current architecture rules. No Fastify or separate backend.
- Invalid/unlinked Shopify TOML placeholders and web commands that generate or
  migrate Prisma are omitted. No write scopes, subscriptions to missing
  handlers, login/link/deploy scripts or remote configuration are supplied.
- The qs override is declared at the npm root but is currently inert because qs
  is absent from the installed dependency graph. Unrelated old p-map overrides
  and Yarn/pnpm resolutions are not copied. See dependency rationale.

## Pins and executable controls

Node 24.14.1, TS 6.0.3, ESLint 10.12.0, Vite 7.3.7 and React/React DOM 18.3.1
are unchanged. Runtime, dev runner, fs-routes and node use 7.18.2. Inventory and
the trusted build runner compare manifest pins and actual module resolution
against the root CLI before typegen. The dev script uses that explicit local
runner, after inventory checks. There is no npx download or global CLI lookup.

SDK 3.0.2/CLI 4.9.3 registry engines/peers/integrity/provenance were inspected.
Their Node requirements fit the pinned runtime; the SDK's Router peer range
accepts 7.18.2. They are not installed or executed because this structural
diagnostic does not use them. No SDK/store compatibility success is claimed. API
2026-10 remains unexercised. See [dependencies](dependencies.md).

Browser-only .client modules and app/ui may not import Node builtins, server
modules, server-only package entries or @react-router/node. Existing layer,
manifest, dynamic-import and test-discovery controls remain in place. The
framework build independently rejects direct/transitive .server dependencies
used by browser components. Imports used only by a loader remain valid and are
checked through actual SSR/client output. This static policy/build check is not
a sandbox against hostile code, plugin behavior or all indirect dynamic access.

## Validation and remaining gates

Local tests exercise real type generation, strict typecheck, fresh complete
server/client output, compiled SSR over loopback without credentials, absent
auth/app/webhook URLs, no cookie/session fabrication, stripped server code,
positive/negative ESLint imports, direct/transitive forbidden browser builds and
rejected framework pin divergence. Existing foundation tests remain required.
Executed locally on Windows with Node 24.14.1:

| Check                             | Result                                                                                                                                                                                                        |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run verify`                  | Passed: real typegen, strict typecheck, lint with zero warnings, formatting, tests, build and secret scanner.                                                                                                 |
| Main test suites                  | 21 Vitest tests in two files and 36 Node tests in eight files: 57 passed, zero failed/skipped/TODO. The previous 52 remain; C1 adds four tooling tests and one application unit test.                         |
| Framework fixture                 | An additional Vitest fixture test executes inside the existing tooling suite; it is not counted twice among the 57 main tests.                                                                                |
| Fresh build and compiled HTTP SSR | Passed: new nonempty server/client outputs, HTTP 200 diagnostic, HTTP 404 for absent integration routes, no fabricated session cookie, server marker absent from client assets.                               |
| Browser boundaries                | Positive imports passed; ESLint negatives, direct/transitive forbidden framework builds and divergent runtime/tooling pins were rejected as expected.                                                         |
| Local React Router dev server     | HTTP 200 on loopback; the process tree started by the check was stopped. No Shopify commands were run.                                                                                                        |
| Clean source copy                 | `npm ci --ignore-scripts` followed by complete `npm run verify` passed without pre-existing dependencies, generated types or build output. Temporary source and Git metadata were removed in finally cleanup. |
| Dependency audit                  | `npm run audit`: zero vulnerabilities. Clean install audited 302 packages with zero vulnerabilities.                                                                                                          |
| Registry signatures               | `npm audit signatures`: 295 registry signatures and 112 provenance attestations verified. This does not imply every package has an attestation or guarantee package safety.                                   |
| Git whitespace                    | `git diff --check` passed.                                                                                                                                                                                    |

The main validation used npm 11.19.0. The clean-copy check used the installed
Node distribution's npm CLI 11.11.0; both meet the declared npm 11 range.
Dependency lifecycle scripts remained disabled during installation.

Observed validation failures were resolved without reducing controls: a lint
invocation concurrent with typegen encountered missing generated route types;
sequential validation passed. A timer declaration was corrected to satisfy
prefer-const. The first clean source copy omitted Git metadata, so the existing
Git-ignore security test failed even though installation and application checks
passed. The repeat initialized only a disposable local Git repository and the
complete suite passed. No project history or branch reference was changed.

Not executed or implemented: real SDK/authentication, installation/uninstall,
online/offline sessions, PostgreSQL/Drizzle, real HMAC/privacy webhooks, token
handling, Shopify Dashboard/store/CLI association, extensions packaging, browser
end-to-end tests in Shopify Admin, API 2026-10, production/deployment or
Linux/GitHub CI for this change. These require separately approved stages.

Follow-up status after the authorized local C2.1 increment:

- Node runtime version, phase payload and diagnostic header are removed locally.
- All four requested Router packages are checked, with declaration and resolved
  version rejection tests and legitimate fixture omissions.
- C1 Ubuntu/Windows CI passed; C2.1 requires a new authorized CI publication.
- C1 HTTP errors remain generic; fixture success/failure cleanup and private
  implementation isolation remain tested. Shopify error/log safety is still G1.
