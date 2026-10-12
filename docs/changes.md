# Foundation change record

## C2.2c1: local removal of the inert qs override

Starts from main/origin/main at cb81483c577ed38133bb11ec7ec50d5d0cfaed54 on the
new local branch codex/shopify-qs-cleanup. Previous branches and their commits
are preserved. AGENTS changes only the authorized scope and working branch,
retaining human approval requirements and the prohibition of commits or
publication without new authorization. This task does not authorize dependency
installation, Node updates, G1 or later integration work.

Removed only the root qs 6.16.0 override and its empty parent property. The
override came from the Shopify template's serve/Express/qs security chain, which
is absent here; see the
[dependency rationale](dependencies.md#c22c1-removal-of-the-inert-qs-override).
Initial npm inventory and lock inspection confirm qs is absent. Removing the
inert override avoids imposing that version on a future graph without review.
Future introduction of qs requires a fresh graph/advisory review; removal is not
proof of future dependency safety.

The lockfile is unchanged byte-for-byte (SHA-256
dbcd295ab63842ba879761759642db99fec0b0dfeb0d6ad26d25401fb44b400d), preserving
all 352 package records, versions, transitives, integrity values and workspace
metadata. No resolution, installation, manifest pin, runtime or CI change is
made. Local Windows validation passed npm run verify: strict typecheck, ESLint,
formatting, real builds and HTTP SSR, secret scanning, 21 Vitest and 54 Node
tests (75 total, zero failures/skips). B-1, N1/N3 and A/B/C/B1/B2 regressions
remain passing, including artificial client contamination after minification.
npm run audit reported zero vulnerabilities; npm ls qs --all remains empty. The
final separate scanner, formatting and git diff --check results are reported
with this task. No remote CI was run; these local results do not establish Linux
execution or Shopify SDK compatibility.

Node security remediation remains mandatory before G1, with Node 24.21.0 only a
candidate for separate review. N2, N4-N8, R1-R8 and G1-G6 remain pending; SDK
installation, token exchange, refresh, authentication and credential
coordination are not performed or validated. No PostgreSQL access, Shopify CLI
operation, external resource, commit, push, PR, merge or deploy belongs to this
task.

## C2.2b audit correction: B1/B2 (local only)

The independent audit found relative destination bypasses through case variants
and fragments. Before edits, real repository ESLint accepted all nine reported
imports with zero boundary diagnostics: ../../Tests/helper,
../../TESTS/diagnostics.test, ../../VITE.CONFIG, ../Routes, ../../vite.config#x,
../../vite.config.ts#x, ../../react-router.config#x, ../routes#x and
../../tests#x. New B1/B2 regressions failed against the old rule; the installed
Vite resolver fixture passed and confirmed query/fragment semantics.

React Router relative paths now lose Vite query/fragment postfixes before
resolution. Only the destination security comparison folds case; source roles,
physical spelling and Linux filesystem identity remain unchanged. All nine
reported imports now produce the expected runtime/test/tooling diagnostic. Tests
cover explicit/extensionless paths, six import forms, query/fragment
combinations and permitted relative destinations. Three new tests supplement the
72 previous tests without changing their assertions. The ADR's historical
section 12d link is repaired. AGENTS, manifests, lockfile and dependencies are
unchanged by this intervention.

All seven static A/B/C and B1/B2 tests passed. npm run verify passed strict
TypeScript, lint, formatting, real builds, secret scanning and 75 tests (21
Vitest and 54 Node), with no failures or skips. All 72 previous tests, real
positive/negative builds, loader/action, SSR and minified contamination controls
remain intact. npm run audit found zero vulnerabilities; git diff --check
passed. Linux runtime and remote CI remain pending. import.meta.glob, indirect
resolution, symlinks, future loader/action serialization and actual SDK/config
compatibility require later review; ESLint is not a sandbox. No commit,
publication, installation, SDK/DB/G1 or external operation is authorized.

## C2.2b: local closure of A/B/C

Started clean on codex/shopify-sdk-preflight, fetched only main and confirmed
3ebd0c3d9af938072a6c8570e5986d22328d0a73. Fast-forwarded main and created
codex/shopify-boundary-closure; previous branches remain unchanged. C2.2a PR #8
and post-merge Quality passed Ubuntu/Windows with 67 tests each. AGENTS only
changes the authorized scope and work branch, retaining every approval/install
restriction. No commit or publication is authorized here.

Before rule changes, actual lint returned no boundary error for a test-named
route reading environment/importing node:crypto and for lib/db importing
node:crypto. Three new regression tests failed on A, B and C; C was separately
reproduced with declared postgres in a mixed route. All provider declarations
remain in isolated fixtures, without installing or executing SDK/DB packages.

Runtime now includes every React Router workspace source unless an exact tests/
or tooling location is recognized. Suffix test/spec alone grants no exemption.
Runtime cannot import the tests directory or tooling entries, with extensionless
config imports covered. The first post-fix B regression identified that
extensionless config edge; it was closed rather than weakening the test. Normal
lib/server/src modules must use .server markers for server dependencies. Known
server diagnostics remain, but mixed modules now accept only exact reviewed
external browser entries, so newly declared providers fail closed. Public
workspace contracts/declarations/layer rules, framework pins and test discovery
are preserved. This is not full data-flow analysis or a sandbox.

Five new tests cover real ESLint/project-service TSX, declarations, dialect/case
paths and real Router flatRoutes/build/minification/SSR. flatRoutes really
registers test/spec entries. Direct, barrel, clientLoader and dynamic
clientAction uses of an external .server wrapper fail real builds; loader/action
succeeds with a safe DTO and private literal retained only on tested server
output. Existing B-1 contamination assertions are unchanged. No
manifest/lock/pin or qs override changes. N2/N4-N8, R1-R8 and G1-G6 remain
pending; A/B/C local closure still requires independent audit and authorized CI
before any SDK proposal.

Before the B1/B2 audit correction, npm run verify passed strict typecheck, lint,
formatting, real builds and secret scanning, with 21 Vitest tests and 51 Node
tests (72 total, no failures, skips or TODOs). The 67 previous tests remain. The
targeted A/B/C suite passed five tests. npm run audit reported zero
vulnerabilities; git diff --check passed. Windows local runtime and lexical
Windows/Linux tests do not validate Linux execution or remote C2.2b CI, which
remain pending. No SDK, Shopify CLI, PostgreSQL access, auth, SessionStorage or
coordinator is introduced.

## C2.2a: local SDK preflight for N1/N3

Started clean on codex/shopify-auth-spike. Fetched only origin/main, confirmed
96c2d86cdfeed5eeb3fbd4dcaaffc515031638ab, fast-forwarded local main and created
codex/shopify-sdk-preflight. Previous branches remain unchanged. AGENTS changes
only the authorized scope/branch: N1/N3, tests and docs, no SDK/DB/G1 or
commits.

Configuration exemptions now use exact paths relative to the workspace root.
Route and nested lookalikes fail; dialect tests cover Windows/Linux paths and
actual ESLint tests preserve root tooling without granting Vite environment
access. Mixed application modules require server wrappers for sensitive imports,
including SDK adapters; browser `/react` remains declaration-gated. Helpers
marked .server are permitted, including in route directories. Framework builds
reject browser/clientLoader/clientAction/reexport uses while legitimate server
loader/action wrappers work through a barrel, node:crypto and minified SSR.
Private literal sentinels survive server minification and are absent from client
chunks, tested loader/action data and SSR; B-1 contamination tests remain
intact.

Initial new tests exposed two harness errors: assuming Vite had an environment
exemption and reusing ESLint's resolved language object as flat-config input.
Corrected the test expectation and preserved the effective language options and
rules without weakening production policy. No dependency/manifest/lock changes.
qs removal is a future separately approved proposal. N2/N4-N8, R1-R8 and G1-G6
remain pending; N1/N3 still require independent review before SDK/pg
installation. No commit, push, external Shopify operation or PostgreSQL access
is performed.

Final local validation: npm run verify passed strict typecheck, lint,
formatting, real client/server build, secret scanning, 21 Vitest tests and 46
Node tests (67 total, zero failures/skips). All previous 63 tests remain; four
new tests cover N1/N3. npm run audit reported zero vulnerabilities. git diff
--check passed. Local Windows execution and Windows/Linux path-dialect tests do
not replace a Linux run or remote CI, which remain pending. No real Shopify SDK,
authentication or PostgreSQL compatibility is claimed by these tests.

## Phase 2 C2.1: local compatibility and security

Starts on codex/shopify-auth-spike at the PR #6 merge
f3a41844de52337ef6f496ad7cbc127bb3063283. C1 CI Quality Ubuntu/Windows and
Dependency audit passed as confirmed by the user. Only C2.1 is authorized;
AGENTS changes its scope and branch references and explicitly forbids commits in
this task, preserving future-file-edit and human approval requirements.

Removed Node runtime version, phase payload and X-FlowPilot-Diagnostic header.
The initial private implementation-name assertion was insufficient after
minification; the B-1 correction below supersedes it. Four-package pin checks
reject declared root/app and resolved runner/ application divergences; fixtures
can omit unused node/fs-routes dependencies. Tests add .server
direct/barrel/dynamic browser rejections and safe loader SSR. Explicit
TypeScript include patterns prevent .server files being silently excluded.
Scoped ESLint guards server dependencies and direct environment reads, without
global exceptions or claims of a security sandbox.

No dependency/manifest/lock changes. qs is absent; removing its inert override
is proposed in dependencies.md, not performed. The C2 plan fixes the Node engine
Markdown, records R1-R8 with their original numbering and keeps every risk and
G1-G6 pending. Distribution/staff/scopes/DB/keys are not newly approved.

Initial local tests under the sandbox hit EPERM creating junctions and EACCES on
loopback. Re-execution with the appropriate local permissions preserved real
builds. It exposed two harness issues: implicit TS globs omit .server, and a
negative pin test restored an optional fixture dependency that was never linked.
Explicit includes and restoring the original declaration fix those issues
without relaxing strictness or assertions. Final npm run verify passed 21 Vitest
and 41 Node tests (62 total), no failures/skips; the previous 58 remain. The
15-test Router/C1 suite passed, as did the four-test boundaries suite including
declared adapters in browser-only modules. Audit reported zero vulnerabilities.
An isolated clean snapshot passed npm ci --ignore-scripts --offline, strict
typegen/typecheck, build and loopback SSR; both lockfiles remained identical and
the snapshot was cleaned. npm only emitted an available update notice, which was
not acted on. C2.1 Ubuntu/Linux CI remains pending. No commit, publication,
deploy or PostgreSQL access occurs.

### C2.1 audit correction B-1

Private non-secret literal sentinels replace function-name detection in the
diagnostic and safe .server loader fixture. Real compiled server/client chunks
are minified using the already installed Vite transformer; the server sentinel
must survive while every client JavaScript chunk, actual loader return and SSR
HTTP body/headers must exclude it. The public loader label remains
safe-public-label. A new regression injects a literal into a real compiled
client chunk, minifies it, requires scanner rejection, restores the bytes in
finally, and verifies isolation again. Forbidden-import builds remain unchanged.

No dependency, manifest, lockfile or additional AGENTS.md changes. N1–N8 remain
pending separately from the earlier R1–R8; N1/N3 must be reassessed before
SDK/pg. Tests demonstrate these finite probes, not a sandbox or complete
data-flow protection. B-1 local validation passed: eight specific C1/boundary
tests and npm run verify with 21 Vitest + 42 Node tests (63 total), zero
failures or skips. This preserves the previous 62 tests and adds one regression.
Strict typecheck, lint, formatting, real builds, minified SSR/loader checks,
negative builds, secret scanner and git diff --check passed. npm run audit
reported zero vulnerabilities. C2.1 CI remains pending an authorized
publication; local tests do not establish CI results. N6–N8 are retained as
pending entries awaiting the original audit text. No commit or push was
performed.

## PR 6: Windows temporary fixture path correction

The Windows CI failed two React Router fixture tests while the real C1
application build and HTTP smoke test passed. A local controlled reproduction
set TEMP/TMP only in a child Node process to an actual Windows 8.3 alias. Before
the correction, mkdtemp retained that alias; realpathSync.native expanded it.
The client build succeeded but SSR failed with the same server-manifest "Chunk
not found" error as CI, and watchFiles used the expanded physical path. The
installed React Router runner resolves client manifest entries using paths
relative to its root; separator normalization alone does not expand aliases.

The fixture now canonicalizes its temporary parent before mkdtemp and the
created directory before writing config, creating dependency junctions or
running tooling. Cleanup is limited to the exact named mkdtemp child, with an
explicit parent/child containment check. No production code, framework settings,
dependencies, versions, assertions or required gates are relaxed.

One regression executes a real build and HTTP smoke through an alternative
temporary root, using an actual 8.3 name on Windows when available and a
junction/symlink alias otherwise. It asserts canonical application paths and
checks cleanup on both success and a deliberate callback failure, preservation
of a parent sentinel and preservation of the real dependency manifest. No test
is skipped when the filesystem does not provide 8.3 names.

The initial regression command incorrectly escaped cmd quotes; literal Windows
argument handling fixed that test harness error. Lint also rejected throwing
directly in finally; guarded cleanup functions retain the path checks without
disabling the rule. The subsequent specific suite passed all 11 tests with no
failures/skips, including both previously failing tests and direct/transitive
server/browser negative builds. The prior 57 main tests remain; this regression
adds one. Final full validation is reported with the task. Only another Windows
CI execution can confirm the correction on the GitHub runner; no commit, push,
workflow rerun or merge is included here.

## Phase 2 C1: selective local template structure

Added apps/shopify from the approved official template's structure at
48b841a7746e1b08d1e6d8793b1208f3096e41d0, preserving upstream license notices.
The minimal local scaffold has an actual streaming SSR entry, root document,
flat route discovery and an unauthenticated diagnostic. No SDK, session,
database, webhook, merchant panel or product mutation is substituted or faked.
AGENTS changes only its authorized-current-scope paragraph; all approval rules
remain intact. main/codex/foundation refs and Git identity/history are
preserved.

Added explicit application dependencies, one shared root lockfile, the template
qs override and actual framework-version resolution checks. The qs override is
declared but currently inert: qs is absent from the installed dependency graph.
Browser-only import rules and actual framework builds have positive/negative
coverage. An HTTP test checks compiled diagnostics, disabled routes and server
code's absence from client bundles. Strict checks are preserved; lint needed
freshly generated route types and a const timer correction, without disabling
rules. No commit, push, PR, merge, deploy, account, tunnel or cloud resource is
created. Full provenance, deviations, dependency rationale and validation gates
are in [the C1 record](shopify-c1.md).

The final C1 documentation review corrects the React/React DOM `>=18` range
formatting and clarifies the inert qs override. Future-stage risks remain:
remove the exact Node version and diagnostic header before external
availability, strengthen checks for all declared/resolved React Router versions,
validate Linux/Windows CI, and review HTTP error handling and fixture cleanup.
No functional code or tests are changed by this documentation review.

## Phase 2 stages A/B: instructions and React Router tooling

Work starts from approved merge 49f899aa84dc0de0aaccb9ec658b31cd0e03b0dd on
codex/shopify-spike. AGENTS now names that branch, treats RTK as optional,
preserves the reviewer roles and requires separate authorization for stage C,
publication, services and external resources.

A scoped React Router contract supplements rather than replaces TypeScript and
asset contracts. Its trusted runner generates real route types, preserves strict
source/test coverage, builds dependencies before consumers and validates fresh,
nonempty server/client output and referenced manifest assets. An explicit SSR
entry avoids the CLI's fallback package auto-installation. A separate strict
tooling project adds DOM types only to the fixture HTTP helper. Six new tests
cover real SSR/typegen/build, a consumer importing an internal package from no
dist, fake commands, missing dependencies, weakened compiler flags, excluded
source/generated types, stale output, missing manifests/chunks, empty output and
invalid paths. Temporary fixtures contain no Shopify calls or credentials and
are cleaned even on failure. The real Vitest runner also executes the temporary
application's TypeScript test and verifies its per-file execution report.

New dependencies are development-only React Router/React/Vite tooling and React
types, with rationale and registry checks in dependencies.md. Initial checks
caught a Windows sandbox junction permission failure, a missing fixture SSR
entry, scoped DOM type requirements, lint errors and an unsafe initial
Vite/esbuild resolution. The fixture entry and scoped project were corrected,
lint issues fixed, and compatible patched dependency versions selected; no rules
were disabled. Tests run with the required local sandbox permission for
temporary junctions and native framework processes. No dependency lifecycle
scripts were enabled. Local verification results are reported with the task;
Linux/GitHub Actions execution remains pending a separately authorized push.

No template, real app/UI, authentication, Shopify SDK, session/database,
webhook, AI, account/store/tunnel or cloud resource was implemented. No commit,
push, PR, merge, deploy, Git identity change or history rewrite belongs to this
task. main and codex/foundation must retain their existing refs.

## Final N3 boundary correction

On codex/foundation, the exact audit probes in .cjs and .jsx and
`const key = "resolve"; import.meta[key]("openai");` produced no diagnostics
before correction. After correction, all three produce architecture/boundaries
errors using the real repository ESLint configuration, without creating probe
files. The selector now covers JSX/CommonJS and the parser accepts JSX syntax.

Computed member access on import.meta is conservatively rejected, including
identifier, literal, concatenated, template and optional-chain forms. Use direct
metadata properties such as import.meta.url and direct resolve calls with
permitted literal imports. This static rule is not a sandbox and does not claim
to prevent every possible dynamic execution mechanism.

Known limitation: indirect or destructured references to import.meta may escape
static analysis, for example `const { resolve: resolver } = import.meta`
followed by a call through resolver. The ESLint rules are not a security
sandbox; human review of dynamic loading remains necessary.

Two added regression tests exercise the real ESLint configuration, asserting
boundary diagnostics rather than parser failures. Permitted builtin/local
imports, JSX syntax, CommonJS, direct metadata and resolve calls still pass.
Existing ESM/TypeScript import/dependency cases remain covered. No dependencies,
AGENTS.md, Git identity or history were changed; no commit or publication is
included in this correction task.

Validation on Windows: the four boundary tests passed. Full npm run verify
passed with 20 Vitest and 26 Node tests (46 total), no failures or skips;
typecheck, lint, formatting, build and secret scan passed. npm run audit
reported zero vulnerabilities and git diff --check passed. Permitted regression
probes returned zero ESLint diagnostics. Linux/GitHub CI execution remains
pending.

## Final foundation corrections (N1-N5)

Trusted workspace contracts reject arbitrary success scripts, require strict
compiler input coverage and freshly emitted declared outputs, and support
registered static assets without package.json. Builds prepare dependency exports
before dependent typechecks. Import boundaries cover TypeScript import types,
import-equals and import.meta.resolve, and require per-workspace declarations.
All root/workspace test files are discovered and checked for actual execution
with no skipped/TODO/empty suites. Tooling implementation is now strict
TypeScript executed with Node's native type stripping. See
[the final review](foundation-final-review.md) for executed checks and
limitations. No commit was created by this task.

## Foundation audit corrections

M1-M4 and B1-B2 were addressed in workspace coverage, static architecture
boundaries, CI separation and isolated security fixtures. No third-party
dependency was added or upgraded. M7 has a proposed compatibility ADR; M8 has
Shopify/privacy/abuse prerequisites with official sources. M5's existing AGENTS
diff is preserved for explicit human review; AGENTS was not modified again.
Author/committer metadata was inspected without changing Git configuration or
history. Details, changed files and current verification are in
[the correction report](audit-corrections.md). The original report below
describes the earlier foundation commit rather than these corrections.

## Authorized bootstrap

The user approved `README.md`, `AGENTS.md`, and `.gitignore` and the initial
local commit on `main`: `chore: initialize FlowPilot AI repository` (`9806d66`).
The branch `codex/foundation` was then created for development work.

## Foundation changes

- Expanded README and permanent agent rules with executable setup, quality
  commands, review boundaries, and implementation status.
- Added EditorConfig, Git attributes, and Prettier configuration for LF
  formatting across Windows and Linux without changing global Git settings.
- Added a private npm workspace root, lockfile, pinned Node version, and safe
  npm configuration. Tooling is installed locally only.
- Added a shared strict TypeScript configuration and a provider-neutral
  foundation module for validating non-secret runtime settings.
- Added unit tests for valid/invalid settings, value-safe errors, input
  preservation, and immutable configuration; added tests of actual compiled
  workspace exports.
- Added type-aware lint and initial provider import restrictions.
- Added maintained secret scanning and clean/positive behavioral scanner tests.
- Added read-only Windows/Ubuntu quality CI with pinned Actions, plus reviewed
  dependency-update proposals. No deployment or repository-writing workflow
  exists.
- Added architecture, security, development, dependency rationale, and three
  technical decision records.

## Scope not implemented

No product server, authentication, Shopify integration, database/RLS, agents,
provider calls, cloud resources, or deployments were added. The future
architectural and security requirements are documentation, not claims of
completed controls.

## Verification record

Local check results, initial failures and corrections, and the complete file
inventory are recorded in [the foundation review report](foundation-review.md).
All 25 behavioral tests and the full local verification passed. The dependency
audit reported zero vulnerabilities. GitHub Actions remains unexecuted until a
separately authorized push. No dependency lifecycle scripts were enabled to
bypass a failing check.
