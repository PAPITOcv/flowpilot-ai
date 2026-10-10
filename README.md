# FlowPilot AI

FlowPilot AI is an international SaaS platform for AI-assisted customer support,
initially focused on small Shopify stores.

## Project status

The project is preparing its development foundation. The architecture is
approved for development, not for production. No customer-facing features are
implemented.

## Development responsibilities

- Codex is the only implementation agent.
- ChatGPT is the principal architect and auditor.
- Cursor is the independent technical reviewer in Ask mode.
- The user approves important changes and integration into `main`.

Do not push, merge, deploy, purchase services, or create cloud resources without
explicit user authorization. Never commit credentials or secrets.

## Local prerequisites

- Node.js 24.14.1 (the version pinned in `.node-version`).
- npm 11 and Git.

No database, Docker, cloud account, Shopify credentials, or AI API key is
required for this foundation. A real PostgreSQL environment will be needed for
future RLS work, which is not implemented or tested in this delivery.

## Getting started

From the repository root:

```sh
npm ci --ignore-scripts
npm run verify
```

Dependency lifecycle scripts are disabled by default. The committed lockfile and
exact direct dependency versions make installation reproducible. The npm cache
is local to `.cache/npm` and is not committed.

## Quality commands

| Command                    | Purpose                                                                       |
| -------------------------- | ----------------------------------------------------------------------------- |
| `npm run typecheck`        | Strict checks of source, tests, and Vitest configuration                      |
| `npm run lint`             | Type-aware TypeScript lint and JavaScript lint; warnings fail                 |
| `npm run format:check`     | Check formatting without changing files                                       |
| `npm test`                 | Execute runtime configuration unit tests                                      |
| `npm run build`            | Build every code workspace in dependency order                                |
| `npm run test:build`       | Import and test the actual compiled workspace                                 |
| `npm run secrets:check`    | Scan project files for supported secret patterns                              |
| `npm run test:security`    | Verify the scanner accepts a clean fixture and rejects a synthetic credential |
| `npm run test:tooling`     | Prove workspace coverage, architecture rejection and Git ignore behavior      |
| `npm run test:node`        | Discover every Node test in root/workspaces; reject empty or skipped suites   |
| `npm run workspaces:check` | Reject unregistered workspaces and missing quality contracts                  |
| `npm run verify`           | Run all offline quality checks, including build and scanner tests             |
| `npm run audit`            | Check the locked dependency tree against the npm registry; network required   |

`npm run test:build` requires a successful build. `npm run format` changes
formatting and `npm run test:watch` starts interactive unit testing.

## Implemented scope

- `packages/typescript-config`: shared strict TypeScript settings.
- `packages/foundation`: a provider-independent module for validating non-secret
  runtime settings. It does not read global environment state, start a server,
  or implement product behavior.
- Quality tooling and GitHub Actions for Ubuntu and Windows.

There is no running product application, authentication, database schema,
Shopify integration, or AI agent yet. Future product work requires separate
authorization.

## Documentation

- [Development workflow](docs/development.md)
- [Approved architectural direction and implementation status](docs/architecture.md)
- [Security rules and remaining risks](docs/security.md)
- [Dependency rationale](docs/dependencies.md)
- [Technical decisions](docs/decisions/README.md)
- [Foundation change record](docs/changes.md)
- [Executed checks and complete file inventory](docs/foundation-review.md)
- [Foundation audit corrections](docs/audit-corrections.md)
- [Existing AGENTS diff awaiting human approval](docs/agents-review.md)
- [Shopify compliance and abuse prerequisites](docs/shopify-compliance.md)
- [Trusted workspace contracts](docs/workspace-contracts.md)
- [Final foundation corrections and validation](docs/foundation-final-review.md)

The quality workflow does not deploy. Its execution on GitHub will remain
unverified until the user authorizes a push and the checks run there.
