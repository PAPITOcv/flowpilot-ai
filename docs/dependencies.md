# Dependency rationale

## C2.2c1: removal of the inert qs override

The historical C1/C2.1/C2.2a sections below describe the override before this
change. C2.2c1 removes the root `qs: 6.16.0` override and the now-empty
`overrides` property. No dependency, version, workspace, script or engine is
changed, and no dependency is installed or resolved again.

The override originated in the official Shopify React Router template to fix
CVE-2026-82562 and CVE-2026-82417 in the `@react-router/serve -> Express -> qs`
chain. See the
[upstream rationale](https://github.com/Shopify/shopify-app-template-react-router/pull/280).
That chain is not installed here. Before removal, `npm ls qs --all` returned
`(empty)` and the lockfile contained neither qs packages nor dependency edges to
qs. The override was inert and provided no current security protection; keeping
an exact global override could constrain future dependency resolution.

The lockfile remains byte-for-byte unchanged: SHA-256
`dbcd295ab63842ba879761759642db99fec0b0dfeb0d6ad26d25401fb44b400d`. Its 352
package records, resolved versions, transitive dependencies, integrity values
and workspace records are preserved. The root manifest requirements still match
the lockfile; no regeneration or installation is needed for this removal.
Reassess qs and any relevant advisory if future dependencies introduce it, using
the actual resolved graph. This removal does not prove the security of future
dependencies or compatibility with the Shopify SDK, which is not installed.

Node 24.14.1 remains unchanged and predates later security fixes in the Node 24
line. Reviewing the candidate Node 24.21.0 and approving a controlled runtime
update remain mandatory before executing G1; no candidate is installed or
validated by this change. N2, N4-N8, R1-R8 and G1-G6 remain pending.

All root third-party direct dependencies are development-only, pinned exactly,
and resolved in `package-lock.json`. The C1 application declares its required
React/React Router SSR runtime separately. The foundation workspace has no
third-party runtime dependencies. No Shopify, authentication, ORM, or AI SDK is
installed. React/React Router are development tooling for temporary
compatibility fixtures; no product application or admin UI has been implemented.

Versions were checked against official npm metadata during foundation
preparation and the Phase 2 A/B pin review. Use the lockfile rather than
automatically selecting new releases. The seven new direct dependencies in Phase
2 are @react-router/dev, react-router, react, react-dom, @types/react,
@types/react-dom and vite; the other direct tools were already in the
foundation.

| Dependency                                     | Version | Reason                                                       |
| ---------------------------------------------- | ------- | ------------------------------------------------------------ |
| `typescript`                                   | 6.0.3   | Strict type checking and actual ESM/declaration compilation  |
| `@types/node`                                  | 24.19.2 | Node 24 types for test and tooling configuration             |
| `eslint`                                       | 10.12.0 | Source and tooling lint; warnings treated as failures        |
| `@eslint/js`                                   | 10.0.1  | Maintained recommended JavaScript rules                      |
| `typescript-eslint`                            | 8.71.1  | Type-aware strict TypeScript rules                           |
| `prettier`                                     | 3.9.10  | Reproducible formatting of code, documentation, and YAML     |
| `vitest`                                       | 5.0.3   | Real unit tests on configuration behavior; no-test runs fail |
| `secretlint`                                   | 13.0.7  | Executable current-file secret scanner                       |
| `@secretlint/secretlint-rule-preset-recommend` | 13.0.7  | Maintained credential-detection rules for Secretlint         |
| `@react-router/dev`                            | 7.18.2  | Real framework type generation and SSR/client builds         |
| `react-router`                                 | 7.18.2  | Compiled fixture request handler and route types             |
| `react`                                        | 18.3.1  | Minimal SSR/JSX fixture runtime                              |
| `react-dom`                                    | 18.3.1  | Real fixture SSR renderer; matches React's version           |
| `@types/react`                                 | 18.3.25 | Strict JSX/React checking without skipLibCheck               |
| `@types/react-dom`                             | 18.3.7  | Strict types for the fixture SSR renderer                    |
| `vite`                                         | 7.3.7   | Explicit pinned bundler peer of the React Router runner      |

`typescript-eslint@8.71.1` declares TypeScript support `>=4.8.4 <6.1.0`.
Therefore TypeScript 6.0.3 is used instead of the registry's newer TypeScript 7
release. All selected tool engines accept the pinned Node 24 runtime.

Vite 7.3.7 is now an explicit direct development dependency. Vitest 5.0.3 and
its mocker use that deduplicated version instead of the foundation's previous
transitive Vite 8.3.4 resolution. Native optional tooling can still appear
transitively. These tooling dependencies do not mean a frontend app is
implemented. Installation with scripts disabled must pass the actual local
checks; an untested lifecycle-script exception is not permitted.

The only workspace dependency is the local `@flowpilot/typescript-config`
package. It provides a shared strict compiler configuration, not a downloaded
runtime.

## Phase 2 A/B pin review

Checked the public npm registry on 2026-10-10. React Router packages report the
official remix-run/react-router repository, Vite reports vitejs/vite, React and
React DOM report facebook/react, and React types report DefinitelyTyped. React
and React DOM share registry gitHead `a87edf62d7d69705ddbcec9a24f0780b3db7535f`.
The registry did not expose gitHead for these React Router/Vite/type releases;
do not invent source commit pins. Their versions and SHA-512 distribution
integrity values are in the lockfile.

React Router 7.18.2 requires Node >=20 and React >=18; React DOM 18.3.1 requires
React ^18.3.1. The framework tooling accepts TypeScript ^5.1 or ^6 and Vite
^5.1/^6/^7/^8. Vite 7.3.7 requires Node ^20.19 or >=22.12, and its optional Node
types peer accepts the pinned 24.19.2. React DOM types require React types ^18.
The chosen versions fit Node 24.14.1; no engine/peer error was reported by npm.
React types declare no Node engines. The actual strict build/typegen/SSR tests,
not just ranges, are the compatibility proof for this fixture.

`npm audit signatures` verified 291 registry signatures and 111 provenance
attestations in the installed dependency graph. Attestations are not present for
every package; registry signatures/integrity do not prove code is safe. React
Router and Vite publish SLSA provenance metadata. Installation used
`--ignore-scripts`; no lifecycle-script exception was required. A direct
@react-router/node declaration was removed because the custom fixture entry does
not use it; the framework tooling still has that transitive dependency.

The initial Vite 7.3.1/esbuild resolution reported one high and one low issue.
Vite was corrected to 7.3.7 and esbuild updated within Vite's allowed range to
0.28.2. The added direct packages report MIT licenses. No force upgrade or audit
threshold reduction was used. The resulting audit reported zero vulnerabilities.

Shopify CLI 4.9.3, @shopify/shopify-app-react-router 3.0.2, API 2026-10 and the
template SHA remain candidates for stage C. React Router 7.18.2 is exercised
here but its compatibility with that Shopify SDK/template remains unproven.
Before stage C, recheck the complete template dependency tree, source commit,
registry integrity/provenance, engines, peer ranges and audit results. These
tests do not authorize installing Shopify or using an external development
store.

The earlier foundation audit corrections added no third-party dependencies and
changed no versions; that historical statement does not describe Phase 2's seven
new direct dependencies or Vite resolution change. The foundation consumes the
shared package through `extends: "@flowpilot/typescript-config/base.json"` in
its build and typecheck projects, resolving the previously unused workspace
dependency. The root also uses that export. The lockfile was refreshed offline
with lifecycle scripts disabled to register all three workspace globs; no
registry package was added.

## Phase 2 C1 additions

apps/shopify declares @react-router/node 7.18.2 as a runtime dependency for the
adapted streaming SSR entry (previously already present transitively through the
root tooling), and @react-router/fs-routes 7.18.2 as a development dependency
for the official template's flatRoutes convention. Both declare Node >=20,
support TypeScript ^5.1/^6, use MIT licenses and publish SLSA provenance. The
application explicitly declares its React, React DOM, React Router, compiler,
Vite, types, Vitest and local compiler-config requirements instead of relying on
undeclared hoisting. All registry versions are exact. One root lockfile is
preserved; no dependency lifecycle script was enabled.

After installation, npm audit reported zero vulnerabilities and npm audit
signatures verified 295 registry signatures and 112 attestations. Runtime and
CLI resolution both use React Router 7.18.2; the inventory rejects differing
declared or installed versions. Vite remains 7.3.7 and TypeScript 6.0.3.

The approved Shopify SDK 3.0.2 metadata requires Node >=22 and React/React DOM
`>=18` with React Router ^7.6.2; CLI 4.9.3 requires Node >=22.12. The Node
24.14.1 pin satisfies those engines and React Router 7.18.2 satisfies the SDK
peer range. Both integrity values and SLSA provenance metadata were checked in
the registry. Neither package is installed or run: they are unnecessary for this
credential-free structural scaffold. Metadata compatibility is not proof of SDK,
login, session or real store compatibility. Those tests remain pending.

The template's qs security override is carried into the npm root as exact qs
6.16.0. qs is not currently in the installed graph; the override introduces no
package by itself. Yarn/pnpm duplicate resolutions are omitted because this
repository uses npm. The global p-map ^4 override is not copied: the pinned
framework tooling declares p-map ^7, so a major-version replacement across this
monorepo would violate its dependency contract. Current resolved dependencies
pass the security audit. No Prisma, ORM, App Bridge, Polaris, code generator,
Shopify CLI/SDK, serve/Express wrapper or tunnel package is added.

## Phase 2 C2.1: no dependency changes

No package version, manifest or lockfile is changed. The four Router packages
react-router, @react-router/dev, @react-router/node and @react-router/fs-routes
remain 7.18.2. Validation checks declared application/root requirements and
resolved runner/application packages; fixtures need not declare node/fs-routes
when their source does not use those packages.

The installed graph and root lockfile contain no qs package. The qs 6.16.0
override remains inert, adds no current protection and may impose a future
compatibility constraint. Propose removing it in a separately reviewed manifest
change, then comparing the resolved lockfile and repeating clean installation
and audit. Do not carry it forward as evidence of a security fix. It is not
removed in C2.1 because the current authorization asks for a proposal.

## C2.2a preflight: unchanged installed dependencies

No dependencies are installed, updated or removed; all framework pins and the
single lockfile remain unchanged. Provider manifests used in isolated lint
fixtures only test declarations and classification, not installed SDK behavior.
qs remains absent. Recommend removing its inert override before SDK installation
in a separately authorized manifest change with lockfile comparison, clean
installation and audit; this preflight does not remove it or authorize G1.

## CI action pins

Checkout and setup-node use official repositories, pinned to the full SHAs
resolved from their `v6` refs during this task. Updating those SHAs requires
review. Dependabot is configured to propose npm and action updates without
automatic merging; no proposal is activated locally.

## Policy

The previous phase's final N1-N4 corrections added no new registry package or
version. Foundation now declares its already-installed `vitest@5.0.3` and
`@types/node@24.19.2` development requirements locally, so tests and Node types
do not rely on accidental root hoisting. The shared compiler-config dependency
remains consumed by extends. Tooling moved to strict TypeScript; native Node 24
stripping avoids a new runtime transpiler dependency. The lockfile records the
declarations, not an upgrade.

Add a dependency only when it removes a concrete maintenance burden or supports
an authorized requirement. Review its purpose, engines, scripts, license, and
security findings. Do not commit unreviewed `npm audit fix --force` changes or
weaken lint/type checks to accommodate an incompatible upgrade.
