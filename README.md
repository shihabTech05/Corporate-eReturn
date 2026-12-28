# Corporate eReturn — Interactive UI Prototype

An interactive Angular and Bootstrap 5 frontend prototype for **Corporate eReturn** covering two distinct user journeys:

1. **Corporate Audited Accounts & Tax Computation**: Three-step corporate assessment setup, review summary, empty/supplied Auditor's Report, Balance Sheet, Income Statement, Cash Flow Statement, Changes in Equity, nested Notes (calculation → note → second-level → third-level breakdowns), Auditor's Report Full View, Income Computation Sheet, and Appendix 10 Certificate.
2. **Regular Income Tax eReturn (Standalone Prototype)**: Launched via the dashboard **Regular eReturn** CTA with business and assessment-year context handoff (`corporate-ereturn-interactive-prototype-rev10.html#/regular`), covering all 7 stages (Assessment, Income including 13 Capital Gain categories and inline source-tax claims, Rebate, Expenditure, Asset & Liabilities, Tax & Payment, and Return View).

## Entry Flow & Persistence Boundary

- **Entry route**: `/` serves the uploaded National Board of Revenue taxpayer services portal. Its React/Vite source is in `portal/`; the GitHub Pages build emits its compiled assets into `public/portal/` before Angular builds the full site.
- **Journey**: Landing page → eReturn sign-in or individual/company registration → existing Corporate eReturn dashboard at `/home`. The dashboard and every existing route remain inside the existing Angular application shell.
- **Prototype boundary**: The portal validates input formats locally and hands off a fixed, non-personal message to Angular. It does not authenticate a taxpayer, send an OTP, perform biometric/identity checks, create an account, or send/save entered data. The dashboard keeps its existing browser-local prototype behavior.
- **Frontend-only prototype**: Existing system built with Angular (`22.x`), TypeScript, Bootstrap (`5.3.9`), Bootstrap Icons, and SCSS. The entry portal preserves the uploaded React 19, Vite 8, Tailwind 4, and Lucide UI.
- **Browser-local storage**: All drafts and edits persist in `localStorage` only, scoped by `businessId::assessmentYear`. There is **no** backend API, database, authentication, payment gateway, filing submission, or AI/Gemini SDK integration in this application.
- **Reference assets**: `public/assets/aistudio/**` holds screenshots, audits, and historical prototype exports and is excluded from production builds in `angular.json`.
- **Metadata capability note**: `metadata.json` retains AI Studio's platform capability descriptor; do not treat it as an application runtime requirement.

## Development & Verification (Bun)

Prerequisites: [Bun](https://bun.sh/) (`1.4+` / `1.5.0` in CI) and Node.js (`22.x`).

```bash
# Install locked dependencies
bun install --frozen-lockfile
npm ci --prefix portal

# Start local dev server on http://localhost:3000 (HMR disabled)
bun run dev

# Type check
bun run lint

# Run unit tests (node:test via tsx)
bun run test
npm test --prefix portal
npm run lint --prefix portal

# Build production bundle (standard or GitHub Pages base-href)
npm run build --prefix portal
bun run build
bun run build:gh-pages

# Run headless Chromium acceptance suite against dist/
CHROME_PATH=/path/to/chromium bun run test:browser
```
