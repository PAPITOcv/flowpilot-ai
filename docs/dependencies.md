# Dependency rationale

All third-party direct dependencies are development-only, pinned exactly, and
resolved in `package-lock.json`. The foundation workspace has no third-party
runtime dependencies. No Shopify, UI, authentication, ORM, or AI SDK is
installed.

Versions were checked against official npm metadata during foundation
preparation. Use the lockfile rather than automatically selecting new releases.

| Dependency                                     | Version | Reason                                                       |
| ---------------------------------------------- | ------- | ------------------------------------------------------------ |
| `typescript`                                   | 6.0.3   | Strict type checking and actual ESM/declaration compilation  |
| `@types/node`                                  | 24.19.2 | Node 24 types for test and tooling configuration             |
| `eslint`                                       | 10.12.0 | Source and tooling lint; warnings treated as failures        |
| `@eslint/js`                                   | 10.0.1  | Maintained recommended JavaScript rules                      |
| `typescript-eslint`                            | 8.71.1  | Type-aware strict TypeScript rules                           |
| `prettier`                                     | 3.9.10  | Reproducible formatting of code, documentation, and YAML     |
| `vitest`                                       | 5.0.3   | Real unit tests on configuration behavior; no-test runs fail |
| `secretlint`                                   | 13.0.7  | Executable current-file secret scanner                       |
| `@secretlint/secretlint-rule-preset-recommend` | 13.0.7  | Maintained credential-detection rules for Secretlint         |

`typescript-eslint@8.71.1` declares TypeScript support `>=4.8.4 <6.1.0`.
Therefore TypeScript 6.0.3 is used instead of the registry's newer TypeScript 7
release. All selected tool engines accept the pinned Node 24 runtime.

Vite and native optional tooling can appear as Vitest transitive dependencies.
Their presence does not mean a frontend app is implemented. Installation with
scripts disabled must pass the actual local checks; an untested lifecycle-script
exception is not permitted.

The only workspace dependency is the local `@flowpilot/typescript-config`
package. It provides a shared strict compiler configuration, not a downloaded
runtime.

Audit corrections add no third-party dependencies and change no versions. The
foundation now consumes the shared package through
`extends: "@flowpilot/typescript-config/base.json"` in its build and typecheck
projects, resolving the previously unused workspace dependency. The root also
uses that export. The lockfile was refreshed offline with lifecycle scripts
disabled to register all three workspace globs; no registry package was added.

## CI actions

Checkout and setup-node use official repositories, pinned to the full SHAs
resolved from their `v6` refs during this task. Updating those SHAs requires
review. Dependabot is configured to propose npm and action updates without
automatic merging; no proposal is activated locally.

## Policy

Final N1-N4 corrections add no new registry package or version. Foundation now
declares its already-installed `vitest@5.0.3` and `@types/node@24.19.2`
development requirements locally, so tests and Node types do not rely on
accidental root hoisting. The shared compiler-config dependency remains consumed
by extends. Tooling moved to strict TypeScript; native Node 24 stripping avoids
a new runtime transpiler dependency. The lockfile records the declarations, not
an upgrade.

Add a dependency only when it removes a concrete maintenance burden or supports
an authorized requirement. Review its purpose, engines, scripts, license, and
security findings. Do not commit unreviewed `npm audit fix --force` changes or
weaken lint/type checks to accommodate an incompatible upgrade.
