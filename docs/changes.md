# Foundation change record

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
