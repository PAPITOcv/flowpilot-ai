# Architecture and implementation status

## Approval boundary

The revised architecture was approved to begin development, not for production.
This delivery implements documentation, workspace tooling, a small runtime
configuration module and the C1 local React Router diagnostic scaffold.
Architectural controls described below are planned unless explicitly identified
as implemented. The scaffold does not prove Shopify integration or tenant
isolation.

## Product direction

FlowPilot AI is an international SaaS platform for customer support, initially
focused on small Shopify stores. The user approves important changes,
integration into `main`, and any eventual publication. Codex implements; ChatGPT
audits the architecture; Cursor independently reviews in Ask mode.

## Planned modular monolith

One React Router application will own the merchant interface, public widget
endpoints, Shopify authentication, and webhook entry points. There will be no
additional Fastify backend. A separate worker will execute background tasks
using the same domain modules. PostgreSQL will hold business data and the task
queue.

Domain modules will cover identity, tenancy, stores, approved knowledge,
catalog, conversations, usage, and audit. They will depend on explicit
interfaces rather than Shopify or model-provider SDKs. An AI adapter will
represent a domain use case, not copy the Responses API schema.

The Shopify template's default Prisma/SQLite session storage is not part of this
foundation. The proposed future implementation uses a tested Drizzle/PostgreSQL
session storage adapter and one data-access stack.

That adapter remains a proposal, not validated Shopify-template compatibility.
See
[the compatibility decision](decisions/0004-shopify-template-compatibility.md)
before authorizing the first integration slice.

## International and cross-platform design

Use `stores` with a platform and external identifier, separate from `tenants`.
The initial MVP permits one store per tenant and access by the verified store
owner. General membership administration and independent authentication are
deferred.

Canonical products retain variant, amount, currency, market context, source, and
freshness. Dates use UTC and user-facing formatting uses explicit locales. A
platform-independent widget core will have Shopify and future generic
installation adapters. WooCommerce may need PHP integration; URL ingestion needs
its own SSRF design. Neither integration is implemented now.

## Tenant resolution and authorization: planned, not implemented

Tenant identity must be resolved before querying protected business data.
Merchant sessions, opaque visitor capabilities, verified webhook events,
installation flows, and claimed worker jobs require separate trusted resolution
paths.

A minimal private routing registry and narrow database functions will return
only the required tenant, store, principal, conversation, and operation scope.
Caller provided tenant IDs or webhook headers alone do not establish identity.
Webhook payloads without sufficient store identity must be checked against their
trusted installation and current provider data before application.

Runtime roles will not own business tables, bypass RLS, or use migration
accounts. Business tables require both enabled and forced RLS. The proposal
includes a protected transaction binding so runtime code cannot switch tenant by
rewriting an unchecked session variable. This design needs PostgreSQL tests and
specialized review before it can be treated as a guarantee.

Worker tasks contain references rather than personal data. Each short database
transaction revalidates context; network calls do not hold database transactions
open. Queue access does not grant unrestricted access to business tables.

## Planned public widget

A public store identifier is routing information, not authentication. Opaque,
hashed, expiring, revocable tokens will authorize only one visitor conversation.
CORS and allowed domains do not replace authorization. The proposal uses memory
and session storage rather than permanent browser storage; merchant-site script
compromise remains a risk. App Proxy will be evaluated during the early Shopify
vertical slice, not assumed to solve visitor authentication.

## Planned AI safety and human continuation

The MVP will use approved knowledge and backend-rendered commercial facts.
Models may select intent and sources but may not invent or rewrite prices,
currencies, stock guarantees, delivery promises, or return eligibility.
Ambiguous, stale, or unsupported information produces clarification or human
handoff. Model output will be checked before presentation; unchecked streaming
is excluded.

Human handoff pauses automation, notifies the merchant, supports widget polling,
and offers an optional email continuation capability. A merchant takeover must
invalidate concurrent model results. No order changes, refunds, payments, or
autonomous business actions belong to the initial MVP.

## Planned cost, privacy, and operation controls

Admission reserves bounded AI cost atomically per tenant and globally. Expired
or uncertain calls do not silently release reservations or retry. Global and
tenant kill switches close admission; already dispatched calls may remain
billable.

Privacy starts in the schema: retention, deletion, uninstall behavior,
subprocessors, and restoring deletion records after backup recovery. Proposed
conversation retention is 30 days with a 7-day backup window, pending final
approval. Customer content is excluded from logs and minimized before provider
transmission.

The pilot targets a constrained monthly budget of EUR 30-100, with managed
hosting preferred near the upper end. Hosting, model, email, legal requirements,
and review costs need approval and current quotes. No cloud resources or
services are created by this delivery.

## Current foundation

Implemented:

- Three private npm workspaces: shared TypeScript configuration, foundation code
  and the local Shopify-shaped React Router scaffold.
- Diagnostic SSR, strict per-app Bundler/JSX configuration, flat route
  discovery, matched framework runners and tested server/browser build borders.
- Strict type checking and type-aware linting with provider import restrictions.
- Format checking, unit tests, compiled-artifact tests, and secret-scanner
  tests.
- A read-only quality workflow for Ubuntu and Windows, with pinned action SHAs.

Not implemented or validated:

- Merchant authentication, widget, or actual Shopify SDK/store integration.
- PostgreSQL roles, RLS, protected routing, session storage, or migrations.
- Agents, model calls, quotas, email delivery, deletion jobs, or production
  recovery.
- C2.2b checks in GitHub-hosted workflows; local execution here is Windows.

C1 and its Windows fixture correction were merged in PR #6 at
f3a41844de52337ef6f496ad7cbc127bb3063283. Ubuntu/Windows Quality and Dependency
audit succeeded as confirmed by the user. Those checks validate C1 only. C2.1
adds local diagnostic hygiene and framework/server-browser contracts; the
[C2 plan](shopify-c2-plan.md) retains pending G1-G6 and risks R1-R8.
Distribution, staff permissions, scopes, PostgreSQL and tenant isolation are not
approved/implemented by this compatibility increment.

C2.1 was merged in PR #7 at 96c2d86cdfeed5eeb3fbd4dcaaffc515031638ab; post-merge
Quality passed Ubuntu/Windows. C2.2a implemented exact workspace-relative
configuration paths and sensitive dependency imports through .server wrappers
used by server loaders/actions. Real Router builds test browser rejection and
safe SSR; no SDK/auth/DB is added. Independent audit and CI passed for C2.2a in
PR #8, merged at 3ebd0c3d9af938072a6c8570e5986d22328d0a73, with 67 tests per OS.
Only local C2.2b A/B/C closure is currently authorized. Every React Router
workspace source is runtime by default, with exact isolated test/tooling
exceptions and a reviewed browser-entry allowlist. External server modules use
.server markers, not a server/ folder name. New declared providers are not
automatically browser-safe. Independent C2.2b audit and authorized CI remain
gates before SDK installation; no SDK/auth/storage work or G1 is authorized by
boundary tests.

## Next authorized milestone

After independent review, propose the next narrow scope for approval. Actual
Shopify validation should occur early, but only after separately approving local
PostgreSQL, identity and tenant groundwork, and integration work. No foundation
success is evidence that tenant isolation or commercial AI safety already works.
