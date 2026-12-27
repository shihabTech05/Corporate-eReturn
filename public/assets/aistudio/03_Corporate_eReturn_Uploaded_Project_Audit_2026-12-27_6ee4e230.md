# Corporate eReturn — uploaded project version audit

**Audit date:** 27 December 2026  
**Target:** `corporate-ereturn (5).zip` supplied in this chat  
**Repository:** `shihabTech05/Corporate-eReturn`  
**Scope:** source inventory, selected Main parity, release/tooling, route and prototype behavior. This is a targeted static audit; it is not a complete field-by-field/runtime acceptance.

## Evidence checked

- Extracted and inventoried the ZIP: 429 archive entries, 349 non-directory files; 169 files under `src/app`; 36 items under `public/assets/aistudio`.
- Read the package manifest, GitHub Pages workflow, routes, regular-return URL rule and dashboard launch method.
- Compared local Git object hashes with GitHub blobs for the assessment-panel source, service-context source, `package.json` and Rev09 prototype; these samples matched Main.
- Checked the static Rev10 capital-gain category list and developer allocation control wiring.
- Compared latest observed GitHub checkpoint: Main `202dc7cad08bb4d932c16c24da373b6f3a35b45a`; no open PRs observed; Pages workflow run `52122332000` completed successfully for the Main push.
- No local test/build/browser run or current live `release.json` read was performed in this audit.

## Findings

| Priority | Finding | Evidence | Status / action |
|---|---|---|---|
| P0 | Uploaded ZIP has an empty Bun lockfile | `bun.lock` is 0 bytes. CI runs `bun install --frozen-lockfile`; observed Main lockfile is 102,534 bytes. | Blocker for reproducible install/release from ZIP. Restore/regenerate a valid lock from refreshed Main and prove the workflow. Do not replace Main with ZIP. |
| P1 | Regular eReturn dashboard launch is pinned to Rev09 | `service-selection.component.ts` writes a business/year context handoff then assigns `buildRegularReturnPrototypeUrl`; URL helper and tests target `corporate-full-flow-prototype-rev09.html#/regular`. Rev10 is a distinct newer prototype. | Reconcile one canonical user journey. Preserve handoff and seven stages; update route, asset and tests together only after full content comparison. |
| P1 | Three-year capital-gain allocation has inconsistent wiring | Rev10 includes the allocation control in developer-related field branches while `rCreateGainEntry` seeds a “No” default for the non-cash developer benefit category. | Verify category ownership, visibility, default and downstream behavior from approved source. Do not invent tax math. |
| P2 | Root README is stale | It describes AI Studio, `npm install`, and `GEMINI_API_KEY`; manifest/workflow use Bun, and inspected application dependencies/source show no Gemini SDK/API. | Replace misleading setup instructions with the actual UI-only Bun workflow; do not add API/security infrastructure to satisfy boilerplate. |
| P2 | Current stable dependency verification needs precision | Angular core packages are `^22.3.4`, CLI/build `^22.3.2`, TypeScript `~6.0.3`, Bootstrap `^5.3.9`. Official Angular docs list v22 active; Bootstrap v5.3.9 is latest v5 patch, while v6 is alpha. | Keep stable Bootstrap 5.3.9. Verify compatible Angular patch at execution; align toolchain as needed and rerun gates. |
| P2 | Prototype parity is not proved by the successful Main CI alone | Upload and Main have sampled matching blobs but lockfile differs. Browser tests were not run in this audit. | Re-run source-specific journeys after lock repair and route reconciliation. |
| P2 | Live release marker not read | Main workflow success is recorded; no direct production `release.json` observation in this audit. | Compare served release marker with refreshed Main and exercise the live changed journey before saying LIVE. |

## Current project shape

- Angular standalone app with `home`, `businesses`, `audited-accounts`, `income-computation`, `regular-return`, `revised-return`, `tax-record` and design-system routes.
- `public/` contains Rev08, Rev09 and Rev10 interactive prototype HTML files. The tested dashboard launch rule currently chooses Rev09.
- `public/assets/aistudio/` has reference and audit assets, including two byte-identical V13 HTML exports; confirm the Angular asset exclusion before any packaging or deployment. They are not a substitute runtime for the Angular app.
- Workflow uses Node 22/Bun 1.5, frozen install, `lint`, Node test script, Pages build and browser acceptance.

## Important preserved requirements

1. Regular eReturn must support the full seven-step flow: Assessment, Income, Rebate, Expenditure, Asset & liabilities, Tax & payment, Return view.
2. Corporate audited accounts are a distinct journey: start/empty → three screenshot-aligned assessment steps → financial statements/computation → final auditor report.
3. Capital Gain UX provides reusable interaction patterns for similar income sections; preserve source-specific field sets/options/conditions. The Rev10 option list has 13 named categories and is enumerated in the master prompt.
4. Keep deductions inline at the source declaration, no separate ledger module; preserve nested corporate notes: calculation → note → second-level → third-level.
5. Use fluid full-screen layout and a consistent gutter. Preserve established design, copy, English/Bengali, formulas, current state behavior, and solved work.
6. No new DB/API/auth/security/payment/infra or tax rules; keep the UI prototype’s existing simulation boundary.

## Status boundary

This audit identifies source-level blockers and drift. It does not claim full requirement coverage, successful execution of the uploaded ZIP, visual parity, end-to-end journey completion, or current production deployment parity. Those remain `UNVERIFIED` until the listed acceptance evidence exists.
