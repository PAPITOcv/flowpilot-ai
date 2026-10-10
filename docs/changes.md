# Foundation change record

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
