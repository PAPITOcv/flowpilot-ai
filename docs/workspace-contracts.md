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
obtain review before expanding this contract. The React Router contract below
has been added for the authorized Phase 2 A/B scope; tsc alone is not a
framework build.

## React Router application tooling

Only applications under apps/* may use kind `react-router` with layer
`application`. C1 now adds the diagnostic apps/shopify scaffold. The manifest
must declare React, React DOM, React Router, @react-router/dev, Vite and
TypeScript. Scripts must exactly equal `react-router build` and
`react-router typegen && tsc --project tsconfig.json --noEmit`. The root runner
invokes its pinned framework CLI/compiler directly instead of executing
arbitrary workspace shell scripts. Inventory and builds resolve the actual
application/runtime and root CLI versions, require exact matching declarations
for react-router and @react-router/dev and reject divergence before typegen.
Other framework dependencies still need engine/peer review.

Declare literal canonical outputs including `build/server/index.js` and
`build/client/.vite/manifest.json`, plus actual route type files under
`.react-router/types/` in `flowpilot.typeOutputs`. Require an explicit
app/entry.server file: the framework's fallback can otherwise edit a manifest
and install isbot. Enable Vite build.manifest=true. Keep the default app and
build directories/server filename in reviewed framework config for this
contract; custom layouts/server bundles need a further reviewed contract.

The application project retains every shared strict flag and adds ESNext,
Bundler, react-jsx, DOM/DOM.Iterable, noEmit and rootDirs for both the
application and generated types. Source/tests and every freshly generated
compiler input must be included. Do not exclude generated types from TypeScript.
ESLint and test discovery omit regenerable .react-router output, retaining
application sources and tests. The HTTP fixture helper alone uses a separate
strict project with DOM types; the shared foundation/root project remains
server-oriented. Both tooling projects are explicitly typechecked and linted.

Dependencies are built topologically before each consumer. The runner removes
only validated local generated type/build paths (rejecting symlink ancestors),
executes real typegen, checks fresh nonempty types and complete input coverage,
typechecks, then executes the real build. Declared outputs, all referenced
client chunks/assets and manifest entry references must exist and be nonempty.
Old files cannot satisfy a successful new build. Empty manifests, missing
server/client output and escaping paths fail. Compilation/output checks cannot
prove arbitrary application code correct; this is trusted repository code, not a
security sandbox for hostile Vite plugins or route modules.

The temporary fixture proves a build from no dependency dist or generated types,
imports a compiled internal package and serves an actual SSR response over
ephemeral-port loopback HTTP. It reuses explicitly linked installed
dependencies, does not install packages or contact external APIs, and cleans
temporary files/connections in finally blocks. The GET smoke helper is a test
adapter, not a production server. An isolated Shopify spike must still prove
real SDK/template/store/session/webhook compatibility after separate approval.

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
