# Corporate eReturn taxpayer entry portal

This folder preserves the uploaded taxpayer services landing, login, and registration interface. It is built with React 19, Vite 8, Tailwind CSS 4, and Lucide, then deployed as a static entry page inside the Corporate eReturn GitHub Pages site.

## Run and build

From the repository root:

```bash
npm ci --prefix portal
npm run lint --prefix portal
npm test --prefix portal
npm run build --prefix portal
```

The build writes static files to `public/portal/`, which Angular then includes in the production bundle.

## Prototype boundary

Login and registration perform format checks only. The forms do not send or save personal data, verify a taxpayer or mobile number, send OTPs, or create accounts. Completing either route opens the existing Corporate eReturn dashboard prototype.
