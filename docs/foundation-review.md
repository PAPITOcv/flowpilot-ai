# Foundation review report

Historical report of the original foundation validation. Later corrections and
current results are recorded in [the final review](foundation-final-review.md).

Date: 2026-10-10. Prepared for ChatGPT (architect/auditor), Cursor (Ask-mode
independent reviewer), and final user approval.

## Outcome and scope

The development foundation is implemented on `codex/foundation`. The only
approved initial commit on `main` is `9806d66`,
`chore: initialize FlowPilot AI repository`. The foundation is recorded
separately from the bootstrap; use `git log --oneline` to inspect the local
commits. There has been no push, merge, deployment, service purchase, or cloud
provisioning.

No authentication, Shopify integration, AI agent, database schema, RLS policy,
or business functionality is implemented. The small foundation module validates
non-secret runtime settings and is independent of product frameworks.

## Executed checks

Environment: Windows, Node.js 24.14.1, npm 11.19.0.

| Check                                          | Actual result                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------ |
| `npm ci --ignore-scripts --offline --no-audit` | Passed; installed 218 packages from the local cache                            |
| `npm run typecheck`                            | Passed with strict compiler options                                            |
| `npm run lint`                                 | Passed; no errors or warnings                                                  |
| `npm run format:check`                         | Passed                                                                         |
| `npm test`                                     | 20 passed, none failed or skipped                                              |
| `npm run build`                                | Passed; emitted ESM, declarations, and maps                                    |
| `npm run test:build`                           | 2 passed; tested actual compiled workspace exports                             |
| `npm run secrets:check`                        | Passed; no supported secret patterns detected                                  |
| `npm run test:security`                        | 3 passed; clean input, synthetic credential, and ignored-dotfile scan verified |
| `npm run verify`                               | Entire command passed with exit code 0 after corrections                       |
| `npm audit --audit-level=high`                 | Passed; 0 vulnerabilities reported                                             |
| `git diff --check`                             | Passed before the review document was added; repeated at staging               |

There are 25 executed behavioral tests in total. They validate configuration,
compiled exports, and scanner behavior. They are not tests of the future SaaS.

## Initial failures and corrections

- Registry DNS resolution was blocked inside the sandbox. The authorized
  dependency metadata/installation and audit requests succeeded outside that
  restriction.
- Reinstallation inside the sandbox could not create npm workspace links
  (`EPERM`). Repeating the same offline installation outside the sandbox
  succeeded. No system privilege or global configuration was changed.
- ESLint initially rejected the implicit `URL` global in a Node test. An
  explicit `node:url` import fixed the error.
- The positive scanner fixture was initially skipped because Secretlint 13
  respects Git ignore rules. The scanner now disables Git ignore inheritance,
  and the test explicitly scans the fixture with an empty ignore file. The
  positive test now proves the GitHub rule actually reports the synthetic
  pattern.
- Bootstrap Git reported LF/CRLF conversion warnings. `.gitattributes` and
  EditorConfig now establish LF without modifying global Git configuration.

No final local check has an unresolved error or warning.

## Remaining validation and risks

- GitHub Actions is configured, not executed: a push is still unauthorized.
- The Ubuntu matrix job is not locally validated in this Windows-only execution.
- No PostgreSQL environment or RLS isolation test exists yet; do not treat the
  documented transaction-binding design as implemented.
- Secretlint scans current files, not Git history, and cannot detect every
  secret.
- Lifecycle scripts are disabled; any future dependency requiring them needs
  review.
- Product integration, specialized security review, privacy/legal approval, and
  production recovery gates remain future work.

## Complete source/configuration/documentation inventory

These 37 files are intended for version control. The first three were created in
the approved bootstrap; README and AGENTS were expanded on the foundation
branch.

```text
README.md
AGENTS.md
.gitignore
.editorconfig
.gitattributes
.node-version
.npmrc
.prettierignore
.secretlintignore
.secretlintrc.json
package.json
package-lock.json
tsconfig.json
eslint.config.mjs
prettier.config.mjs
vitest.config.ts
.github/dependabot.yml
.github/workflows/quality.yml
docs/architecture.md
docs/security.md
docs/development.md
docs/dependencies.md
docs/changes.md
docs/foundation-review.md
docs/decisions/README.md
docs/decisions/0001-modular-monolith.md
docs/decisions/0002-foundation-tooling.md
docs/decisions/0003-security-and-release-gates.md
packages/typescript-config/package.json
packages/typescript-config/base.json
packages/foundation/package.json
packages/foundation/tsconfig.build.json
packages/foundation/src/index.ts
packages/foundation/src/runtime-config.ts
packages/foundation/tests/runtime-config.test.ts
tests/build.test.mjs
tests/security.test.mjs
```

Generated, ignored output: `node_modules/`, `.cache/`, and
`packages/foundation/dist/`. The build generates `index.js`, `index.js.map`,
`index.d.ts`, `index.d.ts.map`, `runtime-config.js`, `runtime-config.js.map`,
`runtime-config.d.ts`, and `runtime-config.d.ts.map`. Scanner fixtures are
temporary and were removed. Dependency/cache files are not repository
deliverables.

## Review focus

- Confirm the foundation-only scope and approval boundaries in AGENTS.
- Review strict compiler options, provider import boundaries, and dependency
  rationale.
- Check runtime configuration error handling and compiled package exports.
- Inspect scanner behavior, ignore rules, and read-only workflow permissions.
- Confirm the architecture/security documents distinguish plans from implemented
  controls before approving a subsequent milestone.
