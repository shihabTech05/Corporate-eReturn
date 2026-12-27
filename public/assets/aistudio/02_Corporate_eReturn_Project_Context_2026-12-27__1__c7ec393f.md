# Corporate eReturn — current Gemini project context

**Prepared:** 27 December 2026  
**Audit input:** user-uploaded `corporate-ereturn (4).zip`  
**Purpose:** pair this compact context note with the master prompt, current version audit, canonical field audit and individual source/reference files. Gemini cannot accept ZIP archives; use connected GitHub for the source tree.

## Current repository and release checkpoint

- Repository: https://github.com/shihabTech05/Corporate-eReturn
- Latest observed Main: `09c21445c0cd1a2c6aa4b34a99bedadae7894cca` (`feat(state): add modal overlay support to panel state rules and service`), parent `d6a0445580987b0515eadb293d19bad79e0f6d37`.
- No open PRs observed at this checkpoint.
- GitHub branch endpoint reports `main.protected=false`; refresh rules/settings before a release. Do not change protection settings or bypass configured gates as part of this UI task.
- GitHub Pages workflow `52141781729` (run 167) for the Main push completed successfully.
- Live `release.json` returned `{"commit":"09c21445c0cd1a2c6aa4b34a99bedadae7894cca"}`, matching Main at this checkpoint (`PASS`). Refresh Main and the marker before relying on this evidence.
- Production URL: https://shihabtech05.github.io/Corporate-eReturn/

## ZIP4 audit and exact comparison

ChatGPT compared every project file included in ZIP4 outside the archive’s root `.aistudio/` directory with current Main using Git blob hashes:

- ZIP4: 514 archive entries, 433 files; 173 root `.aistudio/` generated/export/log files; 260 project files outside that directory.
- All 260 included project files match current Main exactly. Zero modified files and zero ZIP-only candidate project files.
- Main has 262 tracked files. The only Main files absent from ZIP4 are `.env.example` and `bun.lock` (102,534 bytes on Main).
- ZIP4 cannot be treated as a complete repo checkout because it omits the lockfile. Gemini should use refreshed GitHub Main for all runnable code and lockfile work. Do not commit or deploy the root `.aistudio/` generated exports/logs.
- Gemini cannot accept ZIP archives, so use this note and the separate current audit report; Gemini must not claim it opened the raw archive.

## Corrected current findings

- The Regular eReturn dashboard route is already updated to `corporate-ereturn-interactive-prototype-rev10.html#/regular` in ZIP4/Main and matching tests. Earlier Rev09 route drift is fixed statically. Still verify launch context and complete browser flow.
- README is now aligned with Angular 22, Bootstrap 5.3.9, Bun, localStorage-only prototype behavior and no API/database/auth/payment/Gemini SDK. `metadata.json` retains a platform descriptor that is not an application runtime requirement.
- Capital Gain Rev10 contains 13 categories. The three-year allocation field/default/type-switch behavior is internally aligned for the non-cash developer benefit type. A signing-money legacy display may show previously stored preference. Verify source rule ownership and downstream review/computation; no tax allocation formula is established by this static audit.
- Main adds a distinct modal overlay state, including blocking modal behavior separated from docked editor panels. Preserve and regression-check it.
- Live browser smoke check: dashboard → Regular eReturn button → Rev10 `#/regular`; the seven-stage bar and Padma Textiles Ltd. / AY 2026–2027 context were visible. This route and marker check pass, but complete journeys, local build/tests, accessibility, persistence/recovery and visual parity were not verified; keep those requirements `UNVERIFIED`.

## Stack checkpoint

- Angular core packages: `^22.3.4`; CLI/build: `^22.3.2`; TypeScript: `~6.0.3`; Bootstrap: `^5.3.9`.
- GitHub Pages workflow uses Bun 1.5, `bun install --frozen-lockfile`, lint, regression tests, Pages build and browser acceptance.
- Official Angular documentation lists v22 as active and v22.3 as the current release line for November 2026. Bootstrap’s official versions page lists v5.3.9 as current stable v5 and v6.0.0-alpha.2 as a prerelease. Confirm current compatible stable versions before changing dependencies; do not use an alpha.

## User’s product goals and constraints

Two distinct end-to-end journeys:

1. Regular income tax: assessment → Income → Rebate → Expenditure → Asset & liabilities → Tax & payment → Return view.
2. Corporate audited account: empty/start state → corporate assessment (three screenshot-aligned steps) → statements/computation → final auditor’s report.

Use Capital Gain’s approved interaction pattern as reusable UX for similar income/declaration screens, while retaining category-specific fields, options and conditions. Deductions stay inline on the source declaration page; no separate ledger module. Corporate notes preserve calculation → note → second-level note → third-level note. Use full-screen fluid layout with a unified page gutter, not a fixed-width whole-page container.

Preserve approved eReturn design, tax terms, fields, formulas, EN/BN behavior and solved features. UI prototype only: no new DB, API, authentication/security, payment, infrastructure or tax/business rules. Do not describe local simulation as certified filing or server persistence.

## Preserve completed baseline work

- PRs #41–#43 are recorded completed. Preserve shared `AssessmentFieldsetComponent`, `AssessmentStepNavComponent`, source-aligned option lists (including distinct taxable-income ordering), active `AssessmentPanelComponent`, and `ShellStateService` draft key `businessId::assessmentYear`.
- `AssessmentWizardComponent` is distinct legacy code; verify current usage before editing/removing.
- Preserve Main’s new `modal` overlay state and blocking behavior. Keep regular and corporate assessment layouts distinct where the references differ; share only genuinely matching interactions.

## Source pack for Gemini — upload files individually

Upload the master prompt, this context, the current ZIP4 audit report, canonical field audit, V9 reference HTML, interface PDF and all 12 dated screenshots individually. Do not upload ZIP archives. The old `code(1).zip` and ZIP4 are not available to Gemini; use refreshed Main for the source tree. The older field audit’s 11 screenshot count and the current 12-file screenshot set must be reconciled in the source manifest. Inspect all distinct tracked `public/assets/aistudio/` reference items in current GitHub, staging/live and Capital Gain Figma if accessible; do not confuse that tracked reference folder with ZIP4’s separate root `.aistudio/` exports/logs.

Figma: https://www.figma.com/make/gjyjlVGw0kgPTLWJcxbWN3/Capital-gain-UI-Fix?t=v7jDuBvGjYw14KqB-20&fullscreen=1&code-node-id=0-9

## Acceptance discipline

Use a deduplicated traceability matrix with an explicit denominator and one row per screen, field, option, action, condition, validation, calculation, state, navigation edge and final-view destination. Mark each `PASS`, `FAIL` or `UNVERIFIED` with exact evidence. The successful workflow is exact-Main-SHA evidence only, not proof of all source content, runtime behavior or production SHA parity.
