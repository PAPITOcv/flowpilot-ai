# Foundation audit correction report

Date: 2026-10-10. Scope: authorized corrections on `codex/foundation` only. This
working diff awaits ChatGPT, Cursor (Ask) and human review. No new commit, push,
merge, deploy, cloud resource or business implementation is part of this
correction delivery. After the authorized metadata correction and before the
final foundation commit, main was `9806d668da18e4aeaaee11a84539f5b5ac170f6b` and
foundation HEAD was `4b3f61c6583d9ad29c64538012dd67368a291c80`. This is the
historical M/B report; subsequent N1-N5 work is recorded in
[the final review](foundation-final-review.md).

## Traceability

| Item            | Correction                                                                                                                               | Validation                                                                                                                                          | Status                                              |
| --------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| M1              | Three workspace roots; mandatory quality contract; root compiler/test globs; builds ordered by dependencies                              | Real temporary workspaces compiled in all roots; missing scripts/tests fail; injected type errors fail; real Vitest discovery/execution; cycle test | Implemented for review                              |
| M2              | Layer metadata and public package boundaries; deny provider subpaths, relative escapes, deep imports, unknown aliases and computed loads | 15 negative and 6 positive import cases; actual repository ESLint activation test                                                                   | Implemented for review                              |
| M3              | PR/main/manual quality triggers; Linux-only deterministic checks; single separate dependency audit on manifest changes, weekly/manual    | Local commands; workflow inspection and YAML formatting; GitHub execution pending                                                                   | Configured, unexecuted on GitHub                    |
| M4              | OS-temp scanner fixtures; no root credential file; finally cleanup                                                                       | Clean/positive/glob tests and simulated failure cleanup                                                                                             | Implemented; Windows tested                         |
| B1              | Shopify/React Router caches and test reports ignored; source/TOML/Liquid retained                                                        | Real git check-ignore on generated and source paths                                                                                                 | Implemented for review                              |
| B2              | Consume shared TS config package via its export in build/typecheck                                                                       | Strict compiler and actual build resolve package export                                                                                             | Implemented, dependency retained and used           |
| M5              | Present existing AGENTS diff; no further modification                                                                                    | docs/agents-review.md; working diff for AGENTS is empty                                                                                             | Human approval pending                              |
| M7              | Proposed Shopify template/session-storage compatibility ADR                                                                              | Future real-store spike acceptance criteria; no app installed                                                                                       | Decision pending                                    |
| M8              | Privacy topics, HMAC, deletion, protected data, abuse admission, quotas and kill switches documented                                     | Official sources reviewed; future product acceptance tests listed                                                                                   | Documentation complete; product validation deferred |
| Author metadata | Guilherme Fortes retained; both commits now use the authorized GitHub noreply                                                            | Authorized reconstruction, atomic refs, identical trees/files, recovery-tested backup                                                               | Complete; no further rewrite authorized             |

## Verification

`npm run verify` completed with exit code 0 on Windows: strict root/workspace
typecheck, lint with zero warnings, formatting, build and secret scan passed.
All 39 tests passed: 20 unit, 2 compiled export, 4 scanner and 13 tooling tests;
none failed, were cancelled or skipped. `npm run audit` completed with exit code
0 and reported zero vulnerabilities. `git diff --check` also passed.

The tooling tests intentionally inject compiler errors and failing Vitest
sentinels, then assert their rejection; those child-process failures are
successful negative tests, not ignored production errors.

Initial failures found during correction work: TypeScript 6 required an explicit
fixture rootDir; ESLint fixtures outside its cwd were ignored; a tooling URL
needed an explicit node:url import. These were corrected without weakening
compiler, lint or security policy. No unresolved local error or warning remains;
hosted CI and Linux execution remain unvalidated.

## Changed-file inventory

Modified existing files:

```text
.github/workflows/quality.yml
.gitignore
README.md
docs/architecture.md
docs/changes.md
docs/decisions/README.md
docs/dependencies.md
docs/development.md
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
docs/shopify-compliance.md
packages/foundation/tsconfig.json
scripts/boundaries.mjs
scripts/workspaces.mjs
tests/boundaries.test.mjs
tests/ignore.test.mjs
tests/workspaces.test.mjs
```

No dependency version changes; lockfile update contains the additional workspace
globs. AGENTS.md is deliberately absent from this change list.

## Limitations and approvals

- Windows execution does not prove Linux or hosted GitHub Actions execution; the
  same lockfile and scripts must pass the configured Ubuntu jobs after an
  authorized push. No deployment is included.
- Static lint is not a runtime sandbox, a full transitive dependency review or a
  proof that hostile code cannot bypass it. Internal aliases and alternative
  extension toolchains need explicit reviewed support, not silent exclusions.
- Fixture cleanup covers exceptions/timeouts when JavaScript regains control;
  forced OS process termination can leave OS-temp files, never root fixtures.
- Source-free configuration is the only approved quality-contract exemption. A
  non-TypeScript Shopify extension needs a new reviewed contract.
- Accept/revise the existing AGENTS diff, the proposed template/session adapter
  decision, distribution/scopes/privacy details and numeric abuse/spend ceilings
  before their relevant implementation phases.
- The authorized repository-local email is
  `265792898+ftzGHOSTexe@users.noreply.github.com`. Author/committer metadata
  was corrected in a separately authorized task; global Git stayed unchanged.
  See
  [GitHub email reference](https://docs.github.com/en/account-and-profile/reference/email-addresses-reference).
- The full 8-medium/11-low audit text was not supplied with this correction
  request. This report maps only the listed findings; it does not declare the
  unlisted findings resolved.
