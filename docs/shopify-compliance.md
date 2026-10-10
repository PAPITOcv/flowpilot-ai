# Shopify, privacy and abuse prerequisites

Status: design requirements only; no endpoints, widget, quotas or Shopify code
are implemented. Reviewed official sources on 2026-10-10; revalidate before
integration/release. This checklist does not replace legal or Shopify review.

## Privacy and distribution

Before an App Store submission, subscribe to and verify
`customers/data_request`, `customers/redact`, and `shop/redact`, even if no
personal data is collected. Verify raw-body HMAC before resolving trusted
installation/tenant context; invalid HMAC must return 401. Durably record valid
work, acknowledge promptly and process idempotently. The documented completion
window is 30 days; plan shorter internal deadlines and escalation. Legal
retention exceptions need explicit justification. Uninstall immediately revokes
access and AI admission; shop redaction later deletes tenant data without
requiring an active merchant session.

Deletion includes conversations, derived knowledge/embeddings, exports, queues,
provider-held data where applicable and backup-recovery deletion records. Data
exports require recipient authorization and must not leak other tenants. Keep
minimal audit evidence without retaining removed customer content.

Approval gates: distribution model, scopes/minimization, protected customer data
access where required, privacy policy, subprocessors and international
transfers, retention, data subject request process, merchant consent and review
evidence. Do not add optional analytics until its consent/storage design is
approved.

Sources:
[mandatory privacy webhooks](https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance),
[privacy requirements](https://shopify.dev/docs/apps/launch/privacy-requirements),
[protected customer data](https://shopify.dev/docs/apps/launch/protected-customer-data).

## Anti-bot and usage admission

Before a visitor sends a message, clearly disclose that the assistant uses AI.
Keep that disclosure accessible during the conversation, explain its limits and
offer human handoff. When a human takes over, communicate the change accurately.
Do not label the bot as a human or imply unsupported authority. Future
acceptance tests must cover the disclosure in every supported language,
keyboard/screen reader access, and the handoff transition. This is a product
requirement pending implementation, not a claim that a widget exists.

Public store identifiers and CORS are not visitor authentication. Future visitor
capabilities are scoped, expiring and revocable. Enforce body/message size,
token count, session issuance, concurrent conversation and request limits before
AI dispatch. Layer tenant/store/conversation/global limits with IP-based
friction; IP alone is neither identity nor a sufficient bot defense. Trusted
proxy setup must be explicit before honoring forwarded IP headers. Challenge
suspected bots without logging customer message contents; design a usable
fallback.

Atomically reserve bounded spend and concurrency in PostgreSQL before enqueueing
or dispatching calls, with per-tenant and global ceilings. Replays must not
reserve twice. Global/tenant kill switches block admission and workers;
dispatched calls may already be billable. Cap retries, duration and output,
reconcile uncertain calls conservatively, and alert before budget exhaustion.
Numeric limits and challenge provider remain proposed; approve them against
measured pilot usage.

Shopify API quotas vary by API/plan. Inspect live throttle information, bound
concurrency, retry with backoff/jitter and honor retry instructions. No
hard-coded quota or pricing claim is assumed current. Source:
[Shopify API limits](https://shopify.dev/docs/api/usage/limits).

## Future acceptance tests

Prove each privacy topic end-to-end with real subscriptions and invalid HMAC
rejection; duplicate delivery produces one job; redaction is tenant-isolated;
backup restore does not resurrect deleted data. Prove parallel admission never
overspends a ceiling, quota rejection makes zero AI calls, kill switches stop
queued work, spoofed headers do not bypass limits, and notifications reveal no
customer content. These tests belong to authorized product phases, not
foundation success metrics.
