# 0001: Modular monolith and platform-neutral boundaries

Status: architectural direction approved for development; product implementation
not part of this foundation.

## Context

A solo founder needs a maintainable Shopify-focused MVP without duplicate
authentication, webhook ownership, or backend frameworks. Future WooCommerce and
independent-site support must not depend on rewriting domain behavior.

## Decision

Use one React Router application server plus a background worker. Do not add
Fastify. Put domain behavior behind provider-neutral interfaces, use neutral
stores and canonical product data, and keep the widget core independent of its
installation platform. Plan one PostgreSQL/Drizzle data-access stack.

## Alternatives and consequences

A second API backend increases deployment cost and overlapping trust boundaries.
Microservices add operational complexity before there is demonstrated scale.
Provider-neutral interfaces do not mean implementing future providers now.

## Validation and gates

ESLint restricts provider imports in the foundation workspace. Actual server,
session adapter, worker, RLS, and Shopify validation remain separately
authorized future work. An early real Shopify vertical slice must precede broad
product work.
