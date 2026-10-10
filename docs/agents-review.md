# AGENTS human review

Status: pending explicit human approval. AGENTS.md has not been changed during
this correction task. The diff below is the existing foundation change relative
to main, captured before correction work. It adds branch, installation,
validation, scope and recording rules; other hunks wrap lines without changing
policy.

Approval requested: accept or revise the existing diff. No new AGENTS edits,
author identity changes or history rewriting will happen without authorization.

```diff
diff --git a/AGENTS.md b/AGENTS.md
index 3d67448..e915954 100644
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -4,17 +4,19 @@

 - Codex is the only agent authorized to implement code.
 - ChatGPT is the principal architect and auditor.
-- Cursor is an independent technical reviewer in Ask mode; it does not implement.
+- Cursor is an independent technical reviewer in Ask mode; it does not
+  implement.
 - The user approves important changes and integration into `main`.
 - Do not push, merge, deploy, buy services, or create cloud resources without
   explicit user authorization.
-- Never commit credentials, tokens, private keys, real customer data, or secrets.
+- Never commit credentials, tokens, private keys, real customer data, or
+  secrets.

 ## Current scope

-Implement the technical foundation only. Do not implement business functionality,
-authentication, Shopify integration, or AI agents until separately authorized.
-Development approval is not production approval.
+Implement the technical foundation only. Do not implement business
+functionality, authentication, Shopify integration, or AI agents until
+separately authorized. Development approval is not production approval.

 ## Engineering rules

@@ -23,8 +25,28 @@ Development approval is not production approval.
 - Keep domain code independent of external providers.
 - Justify new dependencies and record technical decisions and material changes.
 - Run real type checking, lint, formatting checks, tests, and builds.
-- Report failures and limitations; do not add fake success checks or empty tests.
+- Report failures and limitations; do not add fake success checks or empty
+  tests.
 - Do not expose environment variable values or credentials in logs or errors.
 - Follow the architecture and security documents when they are available.
 - For agent shell commands in the current development environment, use `rtk` as
-  the command prefix. CI and project scripts must work without a global RTK install.
+  the command prefix. CI and project scripts must work without a global RTK
+  install.
+
+## Working in this repository
+
+- Use `codex/foundation` for the current work. Do not integrate into `main`
+  without user approval.
+- Install from the lockfile with `npm ci --ignore-scripts`; do not enable
+  dependency lifecycle scripts without explaining and reviewing the need.
+- Run `npm run verify` before reporting the foundation as validated. Run
+  `npm run audit` separately when registry access is available.
+- Tests must prove behavior: empty suites, unconditional success scripts, and
+  skipped required checks are not accepted.
+- Foundation source must not import Shopify, AI, authentication, or UI
+  providers. The ESLint boundary rule enforces the initial restriction.
+- Generated dependencies, caches, build output, test fixtures, and coverage are
+  not source changes and must remain ignored.
+- Record material changes in `docs/changes.md`, dependency rationale in
+  `docs/dependencies.md`, and decisions in `docs/decisions/`.
+- Preserve LF line endings and do not alter global Git or system configuration.
```
