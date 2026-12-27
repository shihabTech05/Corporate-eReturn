# Corporate eReturn — current Gemini project context

**Prepared:** 27 December 2026  
**Audit input:** user-uploaded `corporate-ereturn (5).zip`  
**Purpose:** pair this compact context note with the master prompt, version-specific audit, canonical field audit and individual source/reference files. Gemini cannot accept ZIP archives; use connected GitHub for the source tree.

## Current repository and release checkpoint

- Repository: https://github.com/shihabTech05/Corporate-eReturn
- Latest observed Main: `202dc7cad08bb4d932c16c24da373b6f3a35b45a` (parent `5bab06e6d48f4d9040c349efc30783fbb5807672`).
- No open PRs observed at that checkpoint.
- GitHub Pages workflow `52122332000` (run 165) for the Main push completed successfully.
- Current production release marker was not independently checked in this audit. Gemini must read `https://shihabtech05.github.io/Corporate-eReturn/release.json` and compare it with refreshed Main before claiming LIVE.
- Repository deployment URL: https://shihabtech05.github.io/Corporate-eReturn/

## Uploaded ZIP audit findings

The user-supplied ZIP was audited in ChatGPT and contained 429 archive entries / 349 files. It appears closely related to latest Main: sampled source blobs for the assessment panel, service context, package manifest and Rev09 HTML matched Main. It is not 1:1: its `bun.lock` is zero bytes, while Main’s lock is 102,534 bytes. Gemini cannot accept ZIP archives. Use this audit note for the archive findings and refreshed GitHub Main as the source tree. Do not claim direct ZIP inspection, replace Main wholesale, or use an empty lock for `bun install --frozen-lockfile`.

- Package manifest: Angular core `^22.3.4`; Angular CLI/build `^22.3.2`; TypeScript `~6.0.3`; Bootstrap `^5.3.9`; Bun scripts.
- Official Angular release docs identify v22 as active and v22.3 as current for this date. Bootstrap v5.3.9 is the latest v5 patch; Bootstrap 6 is alpha. Keep stable Bootstrap 5.3.9 and verify compatible Angular patches before any upgrade.
- Workflow runs `bun install --frozen-lockfile`, lint, unit-style Node tests, GitHub Pages build and browser acceptance.
- Existing README is stale AI Studio boilerplate (`npm install`, `GEMINI_API_KEY`). The inspected app has no Gemini SDK/API; keep this a UI prototype and correct documentation only.
- Dashboard Regular eReturn CTA stores business/year context then routes through a helper pinned to Rev09. Rev10 is newer and has a full-width fluid gutter/assessment layout. Reconcile one canonical journey and handoff, update tests and browser acceptance together.
- Rev10 Capital Gains includes 13 category options. The three-years tax allocation control/default have inconsistent developer-type wiring; verify against source screenshots/field audit before correcting.
- Earlier parity items (draft restore/year isolation, truthful save feedback, date derivation, accessible mobile save label, visual parity) have static-code indications of fixes but remain runtime-unverified.

## User’s product goals and constraints

Two separate end-to-end journeys:

1. Regular income tax: assessment → Income → Rebate → Expenditure → Asset & liabilities → Tax & payment → Return view.
2. Corporate audited account: empty/start state → corporate assessment (three screenshot-aligned steps) → statements/computation → final auditor’s report.

Reusable Capital Gain interaction patterns should inform similar income UI, while each category keeps its own source-defined labels, fields, options, dependencies and rules. Deductions stay inline on the declaration page; no separate ledger. Corporate notes retain calculation → note → second-level note → third-level note. Use full-screen fluid layout with shared gutter, not a fixed-width whole-page container.

Preserve approved eReturn design, content, tax terms, forms, English/Bengali behavior, existing formulas and solved features. This is a UI prototype: no new DB, API, auth/security, payment, infrastructure or tax/business rules. Never treat a prototype calculation or save as certified filing or server persistence.

## Preserve completed baseline work

- PRs #41–#43 are recorded completed. Preserve the shared `AssessmentFieldsetComponent`, shared `AssessmentStepNavComponent`, aligned option lists (including distinct taxable-income order), active `AssessmentPanelComponent`, and `ShellStateService` draft key `businessId::assessmentYear`.
- `AssessmentWizardComponent` is separate legacy code; verify actual usage before editing/removal.
- Reuse components only where interactions and behavior match. Keep regular and corporate assessment layouts distinct where the screenshots show differences.

## Source pack contents and source access

Upload the master prompt, this context, version-specific audit, canonical field audit, V9 HTML, interface PDF and 12 dated screenshots individually. Do not upload ZIP archives. The old `code(1).zip` and the new project ZIP are not attached to Gemini; use refreshed GitHub Main for code and mark direct archive inspection `UNVERIFIED`. Also inspect all distinct `public/assets/aistudio/` files in current GitHub, staging/live and the supplied Capital Gain Figma if access is available. The older field audit recorded 11 screenshots while the current reference set has 12; reconcile explicitly. Record exact inaccessible sources; mark affected requirements `UNVERIFIED`.

Figma: https://www.figma.com/make/gjyjlVGw0kgPTLWJcxbWN3/Capital-gain-UI-Fix?t=v7jDuBvGjYw14KqB-20&fullscreen=1&code-node-id=0-9

## Acceptance discipline

Use a deduplicated traceability matrix with an explicit denominator and one row per screen, field, option, action, condition, validation, calculation, state, navigation edge and final-view destination. Mark each `PASS`, `FAIL` or `UNVERIFIED` with exact evidence. Do not claim 100% while source, runtime, accessibility, regression or release checks are missing. The current successful workflow is Main-only evidence, not proof for the uploaded ZIP.
