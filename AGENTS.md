# Development instructions

## Responsibilities and authorization

- Codex is the only agent authorized to implement code.
- ChatGPT is the principal architect and auditor.
- Cursor is an independent technical reviewer in Ask mode; it does not
  implement.
- The user approves important changes and integration into `main`.
- Any future change to AGENTS.md requires specific user authorization.
- Do not push, merge, deploy, install services, buy services, or create external
  resources without explicit user authorization.
- Never commit credentials, tokens, private keys, real customer data, or
  secrets.

## Current scope

Phase 2 currently authorizes local C2.2c1 only: removal of the inert qs
override, associated validation and documentation in docs/dependencies.md and
docs/changes.md. Do not install dependencies or update Node.js. Do not install
Shopify SDK/CLI, PostgreSQL, pg or Drizzle. Do not run Shopify CLI or external
operations. This preparation does not authorize dependency installation or G1.
Do not start the remaining C2.2-C2.6 work without new explicit authorization. Do
not implement a credential coordinator, authentication, session storage,
webhooks, an admin panel, business functionality or AI agents. Do not run
Shopify login, app linking, tunnel, remote configuration or deployment commands,
or create external resources. Later stages require separate explicit
authorization. Development approval is not production approval. Do not create
commits or publish this preparation without new authorization.

## Engineering rules

- Keep TypeScript strict and do not weaken checks to make a build pass.
- Use npm workspaces and commit the npm lockfile.
- Keep domain code independent of external providers.
- Justify new dependencies and record technical decisions and material changes.
- Run real type checking, lint, formatting checks, tests, and builds.
- Report failures and limitations; do not add fake success checks or empty
  tests.
- Do not expose environment variable values or credentials in logs or errors.
- Follow the architecture and security documents when they are available.
- RTK is optional: use it when available, but do not require its installation.
  CI and project scripts must work without a global RTK install.

## Working in this repository

- Use `codex/shopify-qs-cleanup` for the current work. Preserve
  `codex/shopify-boundary-closure`, `codex/shopify-sdk-preflight`,
  `codex/shopify-auth-spike`, `codex/shopify-spike`, `codex/foundation` and
  `main`. Do not integrate into `main` without user approval.
- Install from the lockfile with `npm ci --ignore-scripts`; do not enable
  dependency lifecycle scripts without explaining and reviewing the need.
- Run `npm run verify` before reporting the foundation as validated. Run
  `npm run audit` separately when registry access is available.
- Tests must prove behavior: empty suites, unconditional success scripts, and
  skipped required checks are not accepted.
- Foundation source must not import Shopify, AI, authentication, or UI
  providers. The ESLint boundary rule enforces the initial restriction.
- Generated dependencies, caches, build output, test fixtures, and coverage are
  not source changes and must remain ignored.
- Record material changes in `docs/changes.md`, dependency rationale in
  `docs/dependencies.md`, and decisions in `docs/decisions/`.
- Preserve LF line endings and do not alter global Git or system configuration.

## Phase 2 tooling gates

- Keep Shopify CLI 4.9.3, Shopify React Router SDK 3.0.2, React Router 7.18.2,
  API 2026-10 and the proposed template SHA as candidates until stage C review.
- Review provenance, integrity, engines and compatibility before stage C.
- Exercise real type generation, builds and loopback HTTP in local fixtures; do
  not replace compiler or framework runners with unconditional success.
- Preserve strict compiler flags, dependency/import boundaries, test discovery
  and secret scanning. A framework contract is not a global exemption.
- Do not install Shopify dependencies, PostgreSQL or Drizzle, create accounts,
  dev stores or tunnels, or call external APIs from test fixtures.
- Static import analysis can miss indirect or destructured import.meta
  references; ESLint is not a security sandbox.
