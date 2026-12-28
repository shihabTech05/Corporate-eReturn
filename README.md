# Corporate eReturn — Unified Interactive UI Prototype

An Angular 22 and Bootstrap 5 frontend prototype for the National Board of Revenue taxpayer entry experience and Corporate eReturn.

## User journeys

- **Public entry**: Taxpayer services landing page → eReturn access choice → sign in or individual/company registration → existing eReturn dashboard.
- **Corporate audited accounts**: Three-step corporate assessment setup, review, supplied auditor's report, financial statements, nested notes (calculation → note → second-level → third-level), auditor's report full view, income computation sheet, and Appendix 10 certificate.
- **Regular income tax eReturn**: Dashboard CTA → assessment → all seven stages (Assessment, Income including 13 Capital Gain categories and inline source-tax claims, Rebate, Expenditure, Assets & Liabilities, Tax & Payment, and Return View).

## Unified frontend and prototype boundary

- The landing, sign-in, individual and company registration, and eReturn application now use one Angular 22 application, Bootstrap 5.3.9, Bootstrap Icons, TypeScript, and SCSS. There is no separate React/Vite/Tailwind runtime or build.
- Existing Angular routes and the corporate eReturn dashboard remain in the same application. The public entry route is `/`; successful format checks and the registration preview continue to `/home`.
- Sign-in, registration, OTP, biometric, password recovery, mobile change, and NRB flows are frontend prototypes. They validate formats only; they do not verify identity, transmit credentials, send OTPs, create accounts, or persist portal form inputs. The existing eReturn workflow keeps its established browser-local draft behavior.
- Links for other NBR services and support open the published official services.
- Reference material under `public/assets/aistudio/**` is excluded from production builds.

## Development and verification

Prerequisites: Node.js 22 and Bun 1.5.0.

```bash
bun install --frozen-lockfile
bun run dev
bun run lint
bun run test
bun run build
bun run build:gh-pages
CHROME_PATH=/path/to/chromium bun run test:browser
```

The GitHub Pages workflow runs type checking, unit tests, a production Angular build, and browser acceptance before publishing `dist/`.
