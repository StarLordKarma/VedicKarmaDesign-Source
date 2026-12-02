# Dependency security update — 2 December 2026

The qs override now requires patched 6.16.1. MetaMask connect-tron is pinned to
0.3.1 and patched using pnpm patchedDependencies. Both published adapter entry
points imported chain-agnostic-permission solely for the protocol string
`tron_accountChanged_notifications`. The patch retains that exact value locally;
a scoped override removes the now-unused permission-controller dependency and
its vulnerable elliptic, bn.js and uuid tree. Signatures, transactions and
account-selection logic retain the upstream implementation. No audit findings
are ignored. The regression test exercises actual installed ESM/CommonJS session
requests, account notifications, listener removal and selected-address handling.

When updating the adapter, review upstream and remove the patch and scoped
override together only after checking protocol behavior and dependency safety.
The exact version pin prevents applying the patch to an unreviewed new release.
Original upstream: https://github.com/MetaMask/connect-tron, version 0.3.1.
The official permission package 1.7.0 defines the retained string in
`dist/scope/constants.mjs`. Published adapter types do not reference the removed
package. Source maps remain upstream originals; only executable imports change.

The full development audit required patched Vite 7, Tailwind 4, PostCSS 8,
jsdom 30 and Drizzle Kit 0.31. Vitest moves from 2 to patched 4.1.12, removing
obsolete vulnerable worker/mocker dependencies rather than overriding their APIs.
React and TypeScript retain their major versions. pnpm is pinned consistently to
10.34.5, with packageManager integrity from its official npm release.

Node is declared as ^22.22.2 or >=24.15.0 to match jsdom 30.1.3. Production Docker
and CI remain on the supported Node 22 major. The typography plugin's selector
parser is constrained to patched 6.1.5 within major 6. Drizzle's legacy loader
gets a scoped esbuild 0.25 override; configuration loading and schema generation
must be verified along with the full suite and build.

CI runs a full `pnpm audit` across production and development dependencies at
all severity levels. This strengthens the previous high-severity production gate.
Vitest migration reference: https://v4.vitest.dev/guide/migration.html

Babel 7 packages are pinned to a coherent published set through core 7.29.6.
During resolution, the newer core/template 7.29.17 metadata required an unavailable
code-frame 7.29.17 release. The pins keep the patched compiler usable and
reproducible without moving the application to Babel 8. Additional same-major
minimum overrides require patched Rollup 4.59.0, picomatch 4.0.4, Browserslist
4.28.7, baseline-browser-mapping 2.11.0 and source-map-js 1.2.2. Review these
constraints together with upstream release metadata on future compiler upgrades.

## Validation before committing

On official Node 22.23.5 with pnpm 10.34.5: frozen installation, 671 tests
(27 conditional skips), TypeScript, production build and Drizzle configuration
checks passed. The adapter regression covers both installed entry points.
Independent production and full dependency audits both reported zero findings.
The upstream adapter tarball and pnpm integrity were independently verified.
