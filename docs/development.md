# Development workflow

## Setup

Use Node.js 24.14.1 and npm 11. Install only the repository-local dependencies:

```sh
npm ci --ignore-scripts
```

The checked-in `.npmrc` disables lifecycle scripts, pins new direct
dependencies, checks engines, and keeps npm's cache under `.cache/npm`. Do not
put tokens or registry credentials in this file. No global package installation
is necessary.

On this Windows development host, agent shell commands use RTK, for example
`rtk proxy npm.cmd run verify`. Project scripts and CI use plain npm and do not
require RTK.

## Workspaces

`@flowpilot/typescript-config` exports the shared compiler settings.
`@flowpilot/foundation` contains provider-independent runtime configuration
code. Both are private, versioned `0.0.0`, and linked by npm workspaces.

The root compiler checks tooling and root TypeScript tests. Each workspace owns
its compiler configuration, including its TypeScript tests, and inherits the
shared strict policy. Applications may choose bundler module resolution without
weakening strict checks. The workspace inventory rejects excluded source/test
files, empty projects, incremental builds and weakened shared options.

Workspaces declare `flowpilot.kind`, layer and real outputs. TypeScript
workspaces must use the exact compiler scripts, but the root runner invokes its
known local compiler directly, never arbitrary workspace shell scripts. Each
output must be freshly emitted, nonempty, inside dist and include exported
paths. Dependencies are compiled in topological order before consumer
compilation/typechecking. Standalone typecheck also prepares exports, so it
works without old dist files.

Liquid/JavaScript assets without package.json can register an explicit trusted
copy contract in `flowpilot.workspaces.json`. JavaScript syntax, JSON parsing,
nonempty assets and byte-identical outputs are checked. This is asset integrity,
not Shopify build, theme validation or Liquid rendering. See
[workspace contracts](workspace-contracts.md) for the schema and constraints.

Production imports use declared dependencies and public package entries. Core
layers are provider-independent; UI/extensions depend on shared contracts, not
backend domain modules. TypeScript import types, import-equals, static/dynamic
imports, re-exports, require and import.meta.resolve are checked. Detached or
computed resolvers, deep imports and relative escapes are rejected. Tests can
exercise other layers but must still declare dependencies and obey path rules.
This is static enforcement, not a runtime sandbox or transitive dependency
audit.

## Verification

```sh
npm run verify
npm run audit
```

`verify` performs type checking, lint, format checking, Vitest tests,
compilation, a current-file secret scan, and every discovered Node test
(compiled exports, scanner, tooling and future root/workspace tests). It fails
at the first failing command. Audit is separate because it needs registry
access; GitHub Actions runs both sets of checks.

Scanner tests create isolated directories under the operating system temporary
directory. They exercise clean input, a synthetic credential, and Git-ignored
dotfiles with the production Secretlint config and ignore rules. No credential
fixture is written in the project root. Each fixture is cleaned in `finally`,
including simulated failure; process termination by the OS cannot run cleanup,
but any residual fixture is outside the repository. No real credentials are
used.

Vitest owns `*.test/spec.ts/tsx/mts/cts/js/jsx`; Node owns
`*.test/spec.mjs/cjs`. Both search the root and future workspaces. Runner
reports must prove that every discovered file executed tests, all passed, and
none were skipped/TODO/cancelled. Empty files cannot satisfy the contract.
Specialized test commands remain useful, but verify/CI uses complete Node
discovery, so new files need no script edit. Tooling implementation uses strict
`.mts` files, type-aware lint and behavioral tests; Node 24 executes them via
native type stripping. ESLint warnings fail. No lifecycle hooks are relied upon
for compilation or verification.

## Runtime settings

`readRuntimeConfig(environment)` accepts an injected string/undefined record.
`NODE_ENV` accepts `development`, `test`, or `production` and defaults to
`development`. `LOG_LEVEL` accepts `debug`, `info`, `warn`, or `error` and
defaults to `info`. Empty or malformed values are rejected, not converted to
defaults.

No server reads these settings yet. This is foundation behavior, not an
authentication or deployment configuration subsystem.

## Editing and review

- Use LF, UTF-8, and the repository formatting configuration.
- Run `npm run format` when intentional formatting changes are needed.
- Justify dependencies in `docs/dependencies.md` and decisions in
  `docs/decisions`.
- Keep all current work on `codex/foundation`; the approved bootstrap is on
  `main`.
- Before reporting completion, inspect the diff and Git status and disclose
  every failed or unexecuted check.
- Do not push, merge, deploy, create cloud resources, or purchase services
  without explicit user authorization.

## CI behavior

The quality workflow targets Windows and Ubuntu using the same lockfile and npm
commands. It has no secrets, write permissions, publication, or deployment
steps. GitHub Actions runs only after GitHub receives the workflow through an
authorized push. Local Windows checks do not prove the Ubuntu job has run.

Quality runs on pull requests, pushes to main, and manual dispatch, avoiding the
duplicate feature-branch push plus pull-request execution. Ubuntu runs all
gates; Windows repeats compilation and behavior checks, not deterministic
formatting, lint, or the full file scan. Scanner negative tests still run on
both systems. Dependency audit is a separate single-Ubuntu workflow for
manifest/lockfile changes, weekly vulnerability discovery, and manual dispatch.
It retains the high-severity threshold and fails on registry errors; it is never
masked by `continue-on-error`. Branch protection must require the applicable
quality/audit checks when GitHub configuration is separately authorized.

## Future prerequisites

Local PostgreSQL or Docker and RLS tests require a separately approved scope.
There is no database substitute or fake tenant-isolation suite in this
foundation. Shopify, model-provider and email integrations are not installed or
exercised.
