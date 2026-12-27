# Gemini upload instructions — Corporate eReturn (individual files only)

Gemini does not accept ZIP archives in this workflow. Do not upload a context-pack ZIP or project ZIP. Use the connected GitHub repository for code and attach each context/reference file separately.

## Upload sequence

1. Paste the complete `01_Corporate_eReturn_Gemini_Master_Prompt.txt` into Gemini as the task prompt.
2. Attach `02_Corporate_eReturn_Project_Context_2026-12-27.md` and `03_Corporate_eReturn_Uploaded_Project_Audit_2026-12-27.md`.
3. Attach `eReturn_Full_Field_Audit_2026-12-24.md`.
4. Attach the V9 reference HTML and `interface.pdf` separately.
5. Attach all 12 dated screenshots individually. Do not bundle the screenshots in an archive; Gemini cannot take ZIP files.
6. Connect/open `https://github.com/shihabTech05/Corporate-eReturn` so Gemini can inspect refreshed Main and the full source tree.
7. Provide the Capital Gain Figma link if Gemini can open it.

ZIP4 was audited in ChatGPT and compared file-by-file against Main. Its 260 included project files match Main exactly, but it omits Main’s `.env.example` and `bun.lock`; it also contains generated root `.aistudio/` artifacts/logs. The current individual audit report contains these exact findings. Do not ask Gemini to upload/open the raw ZIP and do not claim Gemini inspected it. Use current Main as code truth and its tracked lockfile for a frozen install.

## Links

- GitHub: https://github.com/shihabTech05/Corporate-eReturn
- Capital Gain Figma Make: https://www.figma.com/make/gjyjlVGw0kgPTLWJcxbWN3/Capital-gain-UI-Fix?t=v7jDuBvGjYw14KqB-20&fullscreen=1&code-node-id=0-9
- Production: https://shihabtech05.github.io/Corporate-eReturn/
- Release marker: https://shihabtech05.github.io/Corporate-eReturn/release.json

At the latest audit checkpoint, the production `release.json` matched Main SHA `09c21445c0cd1a2c6aa4b34a99bedadae7894cca`, and the dashboard Regular eReturn CTA opened Rev10 `#/regular`. Refresh these before execution; they do not prove complete journey acceptance.

## Screenshot reference set

Attach all 12 files from `source_material/` whose names begin `Screenshot 2026-12-27`. The older field audit records 11 screenshots; Gemini must reconcile the count in its source manifest.

## Start command after uploads

“Execute the complete master prompt now. Continue through implementation and evidence-based handoff; do not stop after audit or planning. Refresh Main, PRs, exact-head checks and production release marker first. Use Main’s current tracked lockfile. Preserve the Rev10 route and modal-overlay behavior unless runtime evidence proves a defect, then complete and verify both journeys against every supplied source.”
