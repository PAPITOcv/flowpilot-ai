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

The root TypeScript project includes source, unit tests, and Vitest
configuration. The workspace build project emits only source to
`packages/foundation/dist`. Exports point to compiled ESM and declaration files,
not raw TypeScript.

## Verification

```sh
npm run verify
npm run audit
```

`verify` performs type checking, lint, format checking, unit tests, compilation,
compiled-export tests, a current-file secret scan, and scanner behavioral tests.
It fails at the first failing command. Audit is separate because it needs
registry access; GitHub Actions runs both sets of checks.

The scanner tests write temporary synthetic fixtures in `.cache` and one
Git-ignored dotfile in the repository root. They check clean input, a supported
credential pattern, and the actual repository glob/ignore configuration. Known
fixture files are removed afterward. No real credentials are used.

Vitest fails if it finds no unit tests. ESLint warnings fail the lint command.
No lifecycle hooks are relied upon for compilation or verification.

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

## Future prerequisites

Local PostgreSQL or Docker and RLS tests require a separately approved scope.
There is no database substitute or fake tenant-isolation suite in this
foundation. Shopify, model-provider and email integrations are not installed or
exercised.
