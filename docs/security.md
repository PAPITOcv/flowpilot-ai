# Security rules and residual risks

## Current scope and trust boundary

This foundation has no authentication, customer data, database connections,
Shopify tokens, model keys, or public server. Development approval does not
authorize production use. All future security controls require implementation,
negative tests, and review before real customer data is processed.

The future Shopify privacy, anti-bot, quota and acceptance requirements are
recorded in [Shopify compliance prerequisites](shopify-compliance.md). They are
not implemented controls. Current scanner fixtures stay outside the repository
and use `finally` cleanup; production lint boundaries have negative tests.

## Repository hygiene

Secret scanning bypasses Git ignore rules. Build output, coverage and non-npm
caches are scanned too; only Git internals, installed dependencies and the npm
registry cache are excluded. A negative test proves those outputs cannot conceal
synthetic credentials. Sensitive local formats (including keystores and local
npm configuration) are Git-ignored but still scanner-visible. Example env files
must contain placeholders; their tracking exceptions do not exempt them from
scanning. No scanner can prove absence of every possible secret; review current
files and history separately before publication. Backup bundles with old private
email metadata remain outside the repository and must never be pushed.

- Never commit credentials, tokens, private keys, real customer data, or live
  environment files. Ignore rules are a convenience, not access control.
- Example environment files, if later introduced, contain fictitious values
  only.
- Do not store secrets in prompts, URLs, error output, screenshots, or logs.
- Keep runtime, migration, CI, and production credentials separate.
- Do not grant a development agent unattended production deployment credentials.

Secretlint scans project files using maintained rules and does not inherit Git
ignore rules, so ignoring a sensitive file cannot silently hide it from this
check. Generated output is excluded explicitly by `.secretlintignore`. A
separate behavioral test confirms that the configured scanner rejects a
deliberately synthetic credential. No scanner guarantees detection of every
secret. Secretlint scans current files, not Git history; if a real secret is
exposed, revoke it and review history with a dedicated incident procedure before
publication.

## Supply chain and CI

- Exact direct dependency versions and a committed lockfile are required.
- Install with lifecycle scripts disabled; review any exception explicitly.
- Runtime foundation code has no third-party runtime dependencies.
- Pin external Actions to full commit SHAs and grant only `contents: read`.
- Do not use `pull_request_target` to run untrusted contributor code with
  secrets.
- Dependabot proposals require review and checks; automatic merge is not
  enabled.
- Dependency audit fails at high or critical severity. Record lesser findings;
  do not claim an audit proves a dependency tree is harmless.
- CI must not push, merge, publish packages, provision cloud resources, or
  deploy.

GitHub protection features depend on the account plan. A workflow file is not a
production approval gate. Future releases require an explicit user-approved SHA;
if suitable GitHub controls are unavailable, the user publishes manually without
production credentials in CI.

## Runtime configuration implemented now

The foundation validates only `NODE_ENV` and `LOG_LEVEL`. Absent settings
default to `development` and `info`. Invalid, empty, padded, and incorrectly
cased settings are rejected. Errors contain the setting name, not the rejected
value.

The function accepts an injected environment record, never reads `process.env`,
does not log, and returns a frozen value. Unknown environment keys are not a
general allowlist or sanitizer and are not returned. Callers must validate their
own future sensitive configuration through a reviewed boundary.

## Mandatory controls for later product work

Before merchant or customer access:

- Resolve tenant and principal through verified sessions or limited
  capabilities.
- Enable and force RLS; separate ownership, runtime, resolver, and migration
  roles.
- Test all ingress paths, cross-tenant references, expired tokens, and reused
  pools.
- Reject inconsistent webhook identities and validate HMAC before acceptance.
- Use expiring Shopify offline tokens and reviewed refresh concurrency handling.
- Encrypt tokens with authenticated encryption and versioned keys outside the
  DB.
- Apply quotas atomically and preserve uncertain provider charges
  conservatively.
- Present commercial facts through approved, deterministic backend rendering.
- Reject arbitrary HTML and unsafe links; treat store content as potentially
  hostile.
- Include retention, deletion, backup recovery, and uninstall behavior from the
  first persistent schema.

## Known risks and gates

C2.1 removes runtime-version/diagnostic-header disclosure. Sensitive application
modules must use `*.server.ts` or `app/.server/`. TypeScript explicitly includes
the dot directory; a directory named server/ alone is not a framework boundary.
Direct environment access is confined to the owning workspace's exact
`app/config.server.{ts,mts,cts,js,mjs,cjs}` or
`app/.server/config.{ts,mts,cts,js,mjs,cjs}` files. C2.2a compares paths
relative to that workspace, not an arbitrary `app/` fragment; nested and route
lookalikes are rejected. Root tooling remains outside the application policy;
application Vite config can build normally but gains no environment exemption.
This is a scoped static policy, not full data-flow tracking or a sandbox:
indirect aliases/reflection and serialization in loaders require review. Browser
components cannot import SDK, ORM, pg, Node builtins or server workspace layers.
Mixed routes and shared application modules must import these dependencies
through dedicated `*.server.*` or `.server/` modules; `entry.server` also
follows that convention. Loaders/actions can use those modules, including via
barrels, while the real Router build rejects their use in browser components,
clientLoader/clientAction and client-side reexports. Server helpers may reside
under routes too; registered route entries themselves cannot be `.server`. The
Shopify React Router `/react` entry is browser-eligible when declared; the
package root and other subpaths (including `/adapters/node`) require server
modules. Provider declaration/classification tests do not install or execute
Shopify/pg/Drizzle. Actual SDK exports and behavior still require later review.
Real negative builds and a positive safe loader test exercise the SSR/browser
boundary. B-1 uses non-secret literal sentinels in private records retained by
minification. Tests minify the actual compiled server and client JavaScript with
the installed Vite minifier, assert sentinel presence on the server and absence
in every emitted client JavaScript chunk, inspect loader return data and HTTP
SSR body/headers, and detect an injected sentinel in a minified compiled client
chunk. These probes cover the tested records and routes, not arbitrary sensitive
data flows.

N1/N3 C2.2a was audited and merged in PR #8 at
3ebd0c3d9af938072a6c8570e5986d22328d0a73; post-merge Quality passed
Ubuntu/Windows with 67 tests each. C2.2b locally closes the identified A/B/C
paths, subject to independent audit and future authorized CI. Review remains
mandatory before installing the Shopify SDK or pg. N2/N4–N8 remain pending,
including aliases, indirect environment reads, loader data flow, 404 disclosure
and naming. B-1 is preserved; ESLint is not a sandbox. Path-dialect tests cover
Windows/Linux lexical classification, not symlink resolution or a Linux runtime
execution. Future custom app-directory conventions need explicit policy review
rather than a silent exemption.

C1 and C2.1 CI passed on Ubuntu/Windows; C2.1 was merged in PR #7 at
96c2d86cdfeed5eeb3fbd4dcaaffc515031638ab. C2.2b has no remote CI authorization.
The [C2 plan](shopify-c2-plan.md) records all R1-R8 as pending, including SDK
JWT logging, token-source parity, decipher failure, G1-dependent schema, stable
AAD and owner authorization. No SDK, credential storage, PostgreSQL access or
RLS was introduced here.

| Risk                        | Current status                    | Required gate                                           |
| --------------------------- | --------------------------------- | ------------------------------------------------------- |
| Tenant bootstrap and RLS    | Design only                       | Real PostgreSQL negative tests and review               |
| Widget capabilities and XSS | Design only                       | Session and hostile-content tests                       |
| Unsupported AI claims       | No AI implemented                 | Deterministic renderer and adversarial evaluations      |
| Keys, refresh and rotation  | No credentials stored             | Rotation, tampering and refresh tests                   |
| Quotas and kill switches    | No provider calls                 | Race, outage and cancellation tests                     |
| Privacy and deletion        | No customer data                  | Approved data map, contracts and deletion tests         |
| Production recovery         | No deployed services              | Demonstrated backup restore and RPO/RTO                 |
| GitHub quality runs         | Through C2.2a passed; C2.2b local | Authorized C2.2b publication and actual Actions results |

### C2.2b runtime and dependency policy

For React Router workspaces, every source module is runtime by default,
including lib/, server/, src/, App/ and APP/. A test/spec filename grants no
exemption. Only the exact tests/ subtree is isolated test code; runtime imports
back into that subtree (including directory imports) are rejected. Test
discovery is unchanged: executable files with test names still have to satisfy
the real test runner as well as runtime boundaries. Root repository tooling
stays unaffected.

Tooling exceptions are exact root vite/vitest/react-router.config files and
app/routes.ts, with dedicated reviewed imports for each configuration. They do
not gain an environment exemption and runtime cannot import those entries. The
B1/B2 correction compares relative destinations conservatively without case
distinctions, preventing Windows case aliases from reopening test/tooling
imports. It does not rename files, change source roles or treat Linux file
identity as case-insensitive. For React Router workspaces, relative query and
fragment postfixes are removed before path resolution, matching the installed
Vite resolver. Regression tests cover extensionless/explicit imports, literal
dynamic imports, reexports, require/require.resolve and combined postfixes;
positive runtime imports remain permitted. An isolated real Vite resolver test
confirms the underlying file and retained postfix. These local checks do not
cover all resolver behavior, including import.meta.glob, symlinks or indirect
resolution; authorized Linux/Windows CI and later loader/action serialization
review remain required. Nested lookalikes receive runtime restrictions. A folder
called server/ alone has no special trust. Dedicated .server files/directories
may live outside app/; the installed Router's resolver rejects their presence in
the client graph too. Whole-workspace lint and compiler coverage remain
mandatory: a route's relative import of lib/db is not itself forbidden, but
lib/db cannot import server dependencies unless it uses the framework's .server
convention.

A denylist alone allowed newly declared providers. C2.2b retains known-server
diagnostics and adds an exact browser-entry allowlist: react, react/jsx-runtime,
react/jsx-dev-runtime, react-dom, react-dom/client, react-router,
react-router/dom and the previously proposed Shopify SDK /react entry (only when
explicitly declared). Unknown external entries in mixed modules fail closed. New
entries require source/exports review and tests; approving a package name does
not approve all its subpaths. Server wrappers still require workspace
declarations. Known server examples include postgres, pg-native, pg-boss,
@neondatabase/serverless, @shopify/admin-api-client and openai. Synthetic
manifests prove classification only; these packages are not installed or
executed.

Tests use the actual ESLint configuration (including TSX project service), path
dialects, flatRoutes, real builds and minified SSR. Browser component,
clientLoader/clientAction and transitive barrel failures remain real framework
errors; private strings stay in tested server output and outside
client/data/HTTP. There is no arbitrary dynamic-resolution, symlink,
alias/data-flow or dependency implementation guarantee. Unknown aliases/computed
imports fail static checks; indirect resolver references remain a known limit.
Public workspace exports, future tool configs, app-directory changes and client
plugins require review. This policy is not a sandbox or authorization to install
SDK/pg or start G1.

Before a real pilot, commission the proposed external review of
security-sensitive code or explicitly reassess the gate with the user. AI-only
review is not a substitute for specialized human review.

## Incident response direction

If a secret or personal-data exposure is suspected: stop the affected operation,
close model admission if relevant, revoke credentials, preserve restricted
evidence, assess scope, and contact the user. Do not paste exposed secrets into
reports or commit a history rewrite without approval. Controller and processor
notification obligations differ and need a reviewed legal response procedure.

Future pilot targets are RPO up to 24 hours and RTO up to 8 hours, subject to a
successful restoration exercise. They are not achieved by this local foundation.
