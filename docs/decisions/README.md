# Technical decision records

Records distinguish approval of architectural direction from validation of an
implementation. New business scope still requires user approval.

| Record                                     | Status                                              | Topic                                                |
| ------------------------------------------ | --------------------------------------------------- | ---------------------------------------------------- |
| [0001](0001-modular-monolith.md)           | Direction approved; product implementation deferred | One application server and neutral domain boundaries |
| [0002](0002-foundation-tooling.md)         | Implemented for review                              | Workspaces, strict compiler, quality tooling and CI  |
| [0003](0003-security-and-release-gates.md) | Foundation gates implemented; product gates planned | Secrets, negative tests and human release approval   |

For future decisions, record context, chosen option, alternatives, consequences,
validation, and remaining approval gates. Avoid treating a design-only control
as tested product behavior.

- [0004: Shopify template compatibility](0004-shopify-template-compatibility.md)
  is proposed, pending integration approval and a real compatibility spike.
