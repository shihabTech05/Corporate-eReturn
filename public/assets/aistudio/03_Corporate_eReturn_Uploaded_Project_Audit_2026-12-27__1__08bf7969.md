# Corporate eReturn — uploaded project ZIP4 audit

**Audit date:** 27 December 2026  
**Input:** user-uploaded `corporate-ereturn (4).zip`  
**Repository:** `shihabTech05/Corporate-eReturn`  
**Audit type:** source inventory and full included-file parity check, targeted static findings, repository/workflow state. No local test/build or browser journey was run.

## Executive result

ZIP4 is a near-exact snapshot of the tracked application source at current Main. Every one of the 260 project files included in ZIP4 outside the archive’s root `.aistudio/` directory matches the corresponding current Main Git blob exactly. There are zero modified project files and zero ZIP-only project candidate files. ZIP4 is not a complete repository snapshot because it omits two tracked Main files: `.env.example` and `bun.lock`. The root `.aistudio/` directory contains generated AI Studio artifacts/logs and is not current application source; do not commit or deploy it.

## Evidence and repository checkpoint

- Archive inventory: 514 entries, 433 files total.
- 173 files are under root `.aistudio/`; the remaining 260 are project files included in the parity comparison.
- Current Main: `09c21445c0cd1a2c6aa4b34a99bedadae7894cca`, commit `feat(state): add modal overlay support to panel state rules and service`, parent `d6a0445580987b0515eadb293d19bad79e0f6d37`.
- Main recursive tree: 262 tracked files. ZIP4 has 260 project files outside root `.aistudio/`. Main-only tracked files: `.env.example`, `bun.lock`.
- `bun.lock` on Main is 102,534 bytes; ZIP4 does not contain it. Workflow uses `bun install --frozen-lockfile`. Therefore the ZIP by itself is not an installable locked checkout; use current GitHub Main and its lockfile.
- GitHub repo is public, default branch `main`, and connected account has admin/push access.
- No open PRs observed.
- GitHub branch endpoint reports `main.protected=false`; refresh branch rules/settings before release. Do not change protection settings or bypass configured gates as part of this UI task.
- Pages workflow run `52141781729` (run 167), triggered by a push for exact Main SHA above, completed successfully.
- Live release marker `https://shihabtech05.github.io/Corporate-eReturn/release.json` was read in the browser and returned `{"commit":"09c21445c0cd1a2c6aa4b34a99bedadae7894cca"}`, matching Main exactly (`PASS`).
- ZIP SHA-256: `10df651e509b04a4a75e38f4c5cfeaa8aa1d0e09a24a0c44d361127f5fb4d3c0`.

## Corrected findings from the prior version audit

| Area | Prior claim | ZIP4 / current Main evidence | Current status |
|---|---|---|---|
| Lockfile | ZIP had an empty `bun.lock` | ZIP4 omits `bun.lock`; Main has a 102,534-byte tracked lock | Archive packaging difference. Main remains the correct runnable source. |
| Regular eReturn route | Dashboard helper/tests target Rev09 | ZIP4/Main route helper and tests target `corporate-ereturn-interactive-prototype-rev10.html#/regular` | Static route correction is present. Full context handoff and journey still need browser verification. |
| README | Stale AI Studio/npm/GEMINI_API_KEY instructions | README accurately states Angular 22 + Bootstrap 5.3.9, Bun workflow, localStorage-only prototype and no Gemini SDK/API/backend | Prior documentation defect is fixed. Keep the current boundary. |
| Capital Gain allocation | Developer-category wiring looked inconsistent | Field is in the non-cash developer-benefit schema; new entry defaults to `No`; changing type to this category fills `No` if empty. Signing Money has a separate prior-data display. | No static inconsistency found. Tax source ownership, legacy policy, validation and downstream review/computation remain unverified. |
| Panel overlays | Earlier baseline lacked the newest modal behavior | Main SHA adds `modal` overlay type and separates blocking modal behavior from docked editor behavior | Preserve and regression-check this newer behavior. |

## Current implementation/runtime acceptance still needed

This ZIP comparison is static source parity. A separate live smoke check verified the release marker and the dashboard-to-Regular-eReturn entry route; it does not prove the full journeys or visual references pass. Gemini should use current Main, inspect all individually supplied references, and verify at minimum:

1. Dashboard launch into the regular Rev10 assessment flow with business/year context handoff, all seven stages, review and refresh/resume behavior.
2. Corporate audited-account empty/start state through its distinct assessment, statement/computation and final auditor report views.
3. All Capital Gain categories, source-defined fields/options, conditional visibility, defaults, stored state, summaries and downstream calculation/review, without inventing tax logic.
4. Modal/editor/confirmation overlay behavior at desktop, tablet and mobile widths.
5. Earlier parity items: draft restoration and year isolation; truthful save feedback when storage fails; date derivation; accessible mobile Save Draft label; visual parity with approved screens.
6. Refresh current production route and `release.json` SHA against Main. At audit time the marker equaled Main, and dashboard → Regular eReturn opened Rev10 `#/regular` with the seven-stage navigation and Padma Textiles Ltd. / AY 2026–2027 context. Successful CI plus this smoke check still do not prove complete journeys.

## Stack and workflow

- `package.json`: Angular core packages `^22.3.4`, Angular CLI/build `^22.3.2`, TypeScript `~6.0.3`, Bootstrap `^5.3.9`.
- Workflow uses Node 22/Bun 1.5, frozen install, lint, regression tests, Pages build and browser acceptance.
- Official Angular docs show v22 Active and v22.3 as the November 2026 release line. Official Bootstrap versions show v5.3.9 as current stable v5 and v6.0.0-alpha.2 as prerelease. Verify current official stable compatibility before any dependency upgrade; do not use pre-release Bootstrap.

## Archive/reference boundary

ZIP4’s root `.aistudio/` directory is separate from tracked `public/assets/aistudio/` reference assets. Do not confuse these. The earlier Main inventory recorded 36 tracked reference items in `public/assets/aistudio/` (26 PNG, 6 TXT, 1 PDF, 1 extensionless item, 2 byte-identical V13 HTML exports); refresh and inspect that entire tracked folder in GitHub as directed by the master prompt. V13 exports are references, not the Angular runtime.

## Scope and acceptance boundaries

The UI work retains two separate user journeys: regular income tax assessment through Return view, and corporate audited account assessment through the final auditor’s report. Capital Gain provides reusable interaction patterns for similar declaration UI while preserving source-specific content. Deductions remain inline; corporate note nesting remains calculation → note → second-level → third-level. Use a fluid full-screen layout with shared gutter. Do not add backend/API/database/auth/security/payment/infra or new tax rules. Keep existing prototype simulation boundaries.

This audit does not claim 100% requirements coverage, browser accessibility, visual parity, or end-to-end journey completion. Those remain `UNVERIFIED`. Production SHA parity is `PASS` at the observed checkpoint only; recheck it before any later release claim. Since Gemini does not accept ZIP archives, Gemini must not claim direct inspection of ZIP4; use this report plus current GitHub Main and separately uploaded source/reference files.
