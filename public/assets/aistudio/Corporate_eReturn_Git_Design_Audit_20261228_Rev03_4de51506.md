# Corporate eReturn: Git and reusable UI audit

Audit date: 28 December 2026, Bangladesh time.

## Scope and source

Compared the current repository's main branch with the preceding design-system prompt and the earlier reusable UI audit. The current main commit is [`43438991999d2f9b6f920f2dae72e209caa6cd51`](https://github.com/shihabTech05/Corporate-eReturn/commit/43438991999d2f9b6f920f2dae72e209caa6cd51), following the earlier inspected baseline `31f6f326003508ac4b0aba5c7ca3687b309a43d0`. Inspected the relevant source, token tests, shared controls, landing page, assessment panel and standalone prototype; compared the service card definitions across the two versions; inspected the live showcase and exercised selected keyboard interactions. This is a UI/design implementation audit, not a full tax-requirements acceptance audit.

The live [release marker](https://shihabtech05.github.io/Corporate-eReturn/release.json) reported the current commit above. GitHub Actions [run 52290117907](https://github.com/shihabTech05/Corporate-eReturn/actions/runs/52290117907) succeeded; its logs report lint, 114 tests, production/Pages build and browser acceptance passed. A passing workflow is useful evidence but does not prove that every previous prompt requirement was implemented or every journey was visually reviewed. The build reported Sass deprecation warnings and bundle/style budget warnings without failing. No new local full build or test run was performed for this audit.

## Assessment of the preceding prompt

| Area | Evidence | Assessment |
| --- | --- | --- |
| Primary color and shared tokens | Current Sass tokens and the standalone CSS identify `#145DA0`; the live showcase displays the shared system. | Implemented in the shared foundation. Application-wide computed-style verification remains incomplete. |
| Fonts and scale | Poppins and Noto Sans Bengali are configured; the shared scale contains 14/16/20/24/32px at a 16px root and weights 400/500/600. The showcase demonstrates them. | Foundation implemented. Portal phone-prefix and OTP styles still specify a monospace family, and source retains some nonstandard local sizes. Computed styles, wrapping and fallbacks are not fully verified. |
| Special landing treatments | The six card variants' 42 `--service-*` property values are unchanged from the prior baseline. The landing line-art component and portal template are also unchanged. | Source comparison supports preservation. This is not an exhaustive visual review at every width or state. |
| Showcase card swatches | The showcase records values for all six special cards that do not match the corresponding real `--service-*` definitions. | Confirmed defect in the documentation/showcase; do not recolor the real landing cards to match it. |
| Shared component adoption | `er-data-table`, `er-tab-nav` and `er-mobile-action-bar` have consumer instances in the showcase; source search did not identify other consumer templates. Application screens still use other implementations and financial statement primitives. | Library exists but the planned application-wide consolidation is incomplete. Existing financial layouts should be unified without losing their specialized behavior. |
| Overlay keyboard access | On the live landing page the registration-choice dialog opened while focus stayed on the background card; Tab moved to the background eTIN link. In the live showcase, Shift+Tab from the progress dialog moved focus to the background Save & Continue button. | Confirmed focus-management defects in blocking dialogs. Other panel configurations and devices need their own verification. |
| Input panel presentation | The shared assessment component still defaults to `presentation='modal'` and a current consumer does not override it; the standalone prototype still contains capital-gain modal presentation. | The approved right-side data-entry-panel pattern is not yet consistently applied. Public choice/informational dialogs can remain separate. |
| Form accessibility | Business-name input connects its error/hint with `aria-describedby`; the financial-year-end input exposes invalid state but has no corresponding description binding in that template. | An evidenced example of inconsistent hint/error association; review projected form controls across actual consumers. |
| Token verification | The parity test checks whether each token name and required value appear somewhere in the Sass file, not whether that specific Sass token resolves to the corresponding value. CSS and Sass are separately maintained. | A test can miss a mismatched mapping; improve it without removing valid existing coverage. |
| Auditor report | The source still contains the report editor's 12/14/16/18/24px options. | Options are present. Saved custom formatting, preview, and print were not independently exercised in this audit. |
| Language and responsive behavior | EN/BN controls and mobile layouts exist. | Full consistency, persisted language handoff, 320/390/768/1440 widths, zoom, and assistive behavior were not exhaustively verified. Preserve existing translations and flows. |

### Accurate landing-card color reference at the audited commit

These are real card property values, not a proposed replacement palette. The showcase should reflect the current source values; re-read the current project before changing them.

| Card | Accent | Background | Border |
| --- | --- | --- | --- |
| eReturn | `#1A5FB4` | `#F1F6FC` | `#D3E1F2` |
| eTIN | `#2B506E` | `#F2F5F8` | `#D3DCE5` |
| ReturnVerify / PSR | `#3B4296` | `#F4F4FA` | `#DCDDEC` |
| TRMS | `#8C5A16` | `#F9F6F0` | `#E4DDD0` |
| eTaxPayment (eTDS) | `#0D6472` | `#F1F7F8` | `#D2E3E6` |
| eTaxService | `#5C5349` | `#F5F3F0` | `#DDD8D1` |

## Important source references

- [Shared tokens](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/shared/styles/tokens.scss) and [token tests](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/shared/styles/design-tokens.test.ts).
- [Actual landing card styling](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/features/entry/portal-entry/portal-entry.component.scss) and [showcase color data](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/features/design-system/design-system-showcase.component.ts).
- [Shared drawer](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/shared/components/detail-drawer/detail-drawer.component.ts), [progress dialog](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/shared/components/progress-modal/progress-modal.component.ts), and [assessment component](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/shared/components/tax-assessment/tax-assessment.component.ts).
- [Design-system showcase](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/features/design-system/design-system-showcase.component.html), [business form](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/src/app/features/business/business-form/business-form.component.html), and [standalone Rev10](https://github.com/shihabTech05/Corporate-eReturn/blob/43438991999d2f9b6f920f2dae72e209caa6cd51/public/corporate-ereturn-interactive-prototype-rev10.html).

Open PR #47 existed at the time of inspection and was reported not mergeable; it was not modified or treated as the current main branch.

## Outcome

The previous work established a useful design-token foundation and is live at the audited commit, but the previous prompt cannot be signed off as fully implemented. The separate Gemini prompt covers the eight component families, fixes the evidenced shortcomings and protects the existing design, application behavior and special landing treatments. Live release status is current as observed during the audit and can change with a later deployment.
