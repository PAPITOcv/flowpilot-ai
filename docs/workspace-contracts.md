# Trusted workspace quality contracts

All apps/packages/extensions directories require a contract. npm workspaces own
package.json units; flowpilot.workspaces.json registers asset-only extensions
without package.json. Duplicate, unknown or unused registrations fail. Symlinks
in sources fail; npm dependency links are outside source traversal.

## TypeScript

In package.json, set private=true and flowpilot fields:

```json
{
  "kind": "typescript",
  "layer": "foundation",
  "outputs": ["dist/index.js", "dist/index.d.ts"]
}
```

The scripts must be exactly `tsc --project tsconfig.build.json` and
`tsc --project tsconfig.json --noEmit`. They document the contract; the root
runner executes its pinned compiler directly. Echo, exit 0, shell chaining,
masking errors and arbitrary success scripts fail inventory. Build configs must
emit to dist; noEmit, empty inputs, incremental/composite projects, weakened
strict options and excluded source/tests fail. Production JS also requires
allowJs and checkJs. Each literal declared output/export must be freshly emitted
and nonempty; stale files cannot satisfy this check. Export wildcards need a
reviewed policy.

Root tooling/tests have their own strict project. Apps choose module resolution
and target/lib/types to suit their runtime while retaining shared strict
options. ESLint uses project service to select the nearest project. New
framework-specific build adapters must validate actual framework output and
obtain review before expanding this contract; a tsc build is not claimed to
build a React Router app.

## Static assets without npm metadata

Example entry in the root registry (example only; no Shopify extension
installed):

```json
{
  "extensions/widget": {
    "name": "@flowpilot/widget",
    "private": true,
    "flowpilot": {
      "kind": "assets",
      "layer": "extension",
      "assets": {
        "dist/widget.js": "assets/widget.js",
        "dist/widget.liquid": "blocks/widget.liquid"
      }
    }
  }
}
```

This trusted mode checks JS syntax, parses JSON, rejects empty assets, and
copies specified source bytes into declared outputs. Inputs are limited to
nonhidden JS/MJS/CSS/Liquid/JSON under assets/blocks/snippets/locales; outputs
stay inside dist with supported extensions. TypeScript cannot masquerade as an
asset. Tests remain mandatory and are discovered independently of package.json.
It does not validate Shopify TOML, theme schema, CSS semantics or Liquid
rendering. Those require the real CLI/theme validation in the approved
integration spike.

## Dependencies, layers and tests

Manifest dependencies (runtime, dev, peer and optional) create graph edges and
must obey architecture layers. Core runtime providers are forbidden. Importing a
hoisted dependency without declaring it in the owning workspace fails lint.
Tests may cross layer direction but still need declarations and public entries.
Tooling dependencies are declared at the root that owns tooling.

Contracts contain browser-safe DTOs, not server modules. Domain uses contracts
and foundation; adapters use domain/contracts/foundation; UI and extensions use
contracts; the application composes adapters/domain/UI. Cross-workspace relative
paths, aliases not yet supported and deep imports are rejected.

Node and Vitest runners inspect per-file execution reports and reject missing,
empty, failed, skipped/TODO/cancelled files. This prevents empty/ignored checks;
it cannot prove that an arbitrary passing assertion meaningfully specifies the
product. Human test review remains required. Sources:
[Node test summaries](https://nodejs.org/docs/latest-v24.x/api/test.html#event-testsummary)
and
[Vitest JSON reporter](https://vitest.dev/guide/reporters.html#json-reporter).
