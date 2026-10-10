# 0002: Strict, executable development foundation

Status: implemented for ChatGPT and Cursor review; not a production approval.

## Context

The repository started with no commits or application files. Quality commands
must exercise actual source, tests, and compiled output rather than report empty
success.

## Decision

Use npm workspaces with two private packages, Node 24, TypeScript in strict
mode, type-aware ESLint, Prettier, and Vitest. Compile a small runtime-settings
module and test its exported ESM output using Node's test runner. Verify secret
scanning with clean and synthetic-positive fixtures. Disable dependency
lifecycle scripts.

Use npm instead of introducing pnpm because npm is available and meets this
scope. Pin direct dependencies and commit the lockfile. Use TypeScript 6.0.3
because the selected typed lint tool does not support TypeScript 7.

## Alternatives and consequences

Placeholder applications and empty tests would not validate a real build.
Installing React Router, Shopify, ORM, or AI dependencies now would exceed
authorized scope. The non-secret configuration module is useful foundation
behavior with no server, provider calls, or global environment access.

## Validation and gates

Run the complete local verification and dependency audit. GitHub Actions targets
Windows and Ubuntu but cannot be reported as executed before an authorized push.
Successful local checks do not validate the later product security architecture.
