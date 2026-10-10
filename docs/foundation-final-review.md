# Final foundation review: N1-N5

Prepared 2026-10-10 for ChatGPT, Cursor (Ask) and human review. The user
authorized the final local commit on codex/foundation with the message
`chore: finalize foundation quality gates`, subject to successful precommit
checks. No push, merge, deploy, GitHub change, global Git change, history
rewrite or Shopify installation is authorized. AGENTS.md remains unchanged and
its definitive approval is pending.

Base refs before the final commit: main
`9806d668da18e4aeaaee11a84539f5b5ac170f6b`, foundation
`4b3f61c6583d9ad29c64538012dd67368a291c80`. Older document refs were updated;
historical verification reports keep their original test counts and are labeled
historical. Pending corrections are not falsely included in either commit.

## Findings and evidence

| Item | Decision                                                                                                       | Real acceptance evidence                                                                                                                                                                                                                 |
| ---- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| N1   | Trusted compiler/copy runners, exact script contract, strict config/source coverage and fresh declared outputs | Reject fake/empty/masked scripts, excluded sources/tests, noEmit, wrong types and stale declared outputs; copy asset bytes with real syntax checks                                                                                       |
| N2   | Topological dependency emissions before consumer checks; no stale-dist reliance                                | Isolated offline npm install with no dist; direct consumer check fails before provider build; orchestrated check/build and ESM runtime import pass; cycles fail                                                                          |
| N3   | Layer/manifest dependency policy plus static AST boundaries                                                    | TSImportType, TSImportEqualsDeclaration, import.meta.resolve, resolver aliases/computed access, ESM/CommonJS/re-exports, missing declarations, deep/relative imports and core provider manifests rejected; permitted public imports pass |
| N4   | Root/workspace Node and Vitest discovery; per-file execution reports; strict TypeScript tooling                | Root and three workspace test groups execute; empty/skipped/TODO suites and unsupported suffixes fail; workspace TS tests cannot escape compiler coverage                                                                                |
| N5   | Proposed app-owned Shopify config, per-app compiler projects and asset-only registry                           | ADR 0004 revised with layout/config/contract/UI/integration boundaries; actual CLI/template/theme behavior awaits separately authorized spike                                                                                            |

## Execution record

`npm run verify` passed with exit code 0 on Windows/Node 24.14.1. Strict root
and workspace typechecks, lint with zero warnings, formatting, actual build and
secret scan passed. Vitest ran 20 tests in one file; complete Node discovery ran
24 tests in six files (2 compiled-export, 5 scanner, 17 tooling). All 44 passed;
none failed, were skipped/TODO/cancelled, empty or omitted. Tooling tests
include the isolated clean dependency installation and real ESM runtime import.

`npm run audit` passed with zero reported vulnerabilities. `git diff --check`
passed. Specialized typecheck, lint, tooling and scanner commands also passed.
No lifecycle scripts enabled and no third-party package/version added.

Initial failures: the Windows sandbox blocked npm workspace symlinks (EPERM);
the same real test passed using the normal approval mechanism. Strict checks
found enum normalization and closure narrowing/type-aware lint issues in the new
tooling; these were fixed without relaxing rules.

## Files in the complete pending foundation diff

Modified existing files (including earlier approved correction work):

```text
.github/workflows/quality.yml
.gitignore
.secretlintignore
README.md
docs/architecture.md
docs/changes.md
docs/decisions/README.md
docs/dependencies.md
docs/development.md
docs/foundation-review.md
docs/security.md
eslint.config.mjs
package-lock.json
package.json
packages/foundation/package.json
packages/foundation/tsconfig.build.json
packages/typescript-config/package.json
tests/security.test.mjs
tsconfig.json
vitest.config.ts
```

New files:

```text
.github/workflows/dependency-audit.yml
docs/agents-review.md
docs/audit-corrections.md
docs/decisions/0004-shopify-template-compatibility.md
docs/foundation-final-review.md
docs/shopify-compliance.md
docs/workspace-contracts.md
flowpilot.workspaces.json
packages/foundation/tsconfig.json
scripts/boundaries.mts
scripts/tests.mts
scripts/workspaces.mts
tests/boundaries.test.mjs
tests/discovery.test.mjs
tests/helpers.mjs
tests/ignore.test.mjs
tests/workspaces.test.mjs
```

The earlier uncommitted scripts/workspaces.mjs and scripts/boundaries.mjs were
replaced by typed .mts tooling; they were never committed. Generated dist,
node_modules and cache files remain ignored. No product source was added.

## Dependencies and review limitations

Foundation declares existing Vitest/Node types locally instead of relying on
root hoisting. Root registry versions remain unchanged; no new resolved package
is introduced. Dependency rationale is recorded in dependencies.md.

N1-N4 enforcement is tooling integrity, not proof of business/security
correctness. Passing assertions still require human relevance review. Static
boundaries do not sandbox hostile code or audit all transitive dependencies.
Asset contracts do not validate Shopify TOML, Liquid rendering or theme schema.
React Router needs an approved trusted framework build adapter; no copied
template is claimed to work under the compiler-only contract. No
database/RLS/widget/AI exists.

Linux/GitHub-hosted CI execution is pending an authorized push and review.
Mandatory visitor AI disclosure is documented, not implemented. The next gates
are final ChatGPT/Cursor review, AGENTS approval, N5/spike scope approval, and
explicit authorization before any push.
