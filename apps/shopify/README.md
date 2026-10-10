# Local Shopify scaffold — C1

Selective structural adaptation of the official Shopify React Router template at
`48b841a7746e1b08d1e6d8793b1208f3096e41d0`. See
[the C1 review record](../../docs/shopify-c1.md) for provenance and differences.
The upstream license is preserved in LICENSE.md.

From the monorepo root, using Node 24.14.1 and npm 11:

```sh
npm ci --ignore-scripts
npm run verify
npm run dev --workspace @flowpilot/shopify
```

The development server binds to 127.0.0.1. Open the local URL printed by React
Router. The command validates workspace/framework pins before starting the
pinned local runner. Stop it with Ctrl+C. No Shopify CLI, login, tunnel,
account, credentials or database is involved. npm run verify performs a real
compiled SSR HTTP test with an ephemeral loopback port and closes it
automatically.

Only `/` is implemented, as an unauthenticated development diagnostic. Supplying
a shop query parameter does not authenticate or redirect to Shopify. Auth,
merchant, and webhook routes are absent and return 404. No Shopify app is
registered, no sessions are fabricated and no API request is sent.

No shopify.app.toml or shopify.web.toml is supplied: a real valid Shopify config
depends on an approved external application, URLs and implemented routes. Do not
add blank identity placeholders, write scopes or subscriptions to missing
handlers. That requires a later authorized stage. Do not deploy this scaffold.
