import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

function parseScssResolvedTokens(scss: string): Map<string, string> {
  const vars = new Map<string, string>();
  for (const match of scss.matchAll(/^\s*(\$er-[a-z0-9-]+)\s*:\s*([^;]+);/gim)) {
    vars.set(match[1].toLowerCase(), match[2].trim().toLowerCase());
  }

  const rootMatch = scss.match(/:root\s*\{([\s\S]*?)\r?\n\}/i);
  const resolved = new Map<string, string>();
  if (!rootMatch) {
    return resolved;
  }

  for (const match of rootMatch[1].matchAll(/(--er-[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    const token = match[1].toLowerCase();
    let value = match[2].trim().toLowerCase();
    const interp = value.match(/^#\{(\$er-[a-z0-9-]+)\}$/i);
    if (interp && vars.has(interp[1].toLowerCase())) {
      value = vars.get(interp[1].toLowerCase())!;
    }
    resolved.set(token, value);
  }
  return resolved;
}

function parseCssCustomProps(css: string): Map<string, string> {
  const resolved = new Map<string, string>();
  for (const match of css.matchAll(/(--er-[a-z0-9-]+)\s*:\s*([^;}]+)/gi)) {
    resolved.set(match[1].toLowerCase(), match[2].trim().toLowerCase());
  }
  return resolved;
}

function readText(relativePath: string): string {
  return readFileSync(relativePath, 'utf8');
}

function collectSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) {
      return collectSourceFiles(fullPath);
    }
    return /\.(ts|html|scss|css)$/.test(entry.name) && !entry.name.endsWith('.test.ts')
      ? [fullPath]
      : [];
  });
}

test('shared tokens CSS and Sass tokens define identical canonical colors and type scale', () => {
  const sharedCss = readText('public/assets/er-shared-tokens.css').toLowerCase();
  const tokensScss = readText('src/app/shared/styles/tokens.scss').toLowerCase();

  const requiredPairs: readonly [string, string][] = [
    ['--er-primary', '#145da0'],
    ['--er-primary-dark', '#0f487d'],
    ['--er-primary-active', '#0c3963'],
    ['--er-primary-disabled', '#8fb1d4'],
    ['--er-primary-soft', '#e8f1fa'],
    ['--er-primary-tint', '#d5e5f6'],
    ['--er-info-border', '#bfd4eb'],
    ['--er-ink', '#1e293b'],
    ['--er-ink-secondary', '#475569'],
    ['--er-ink-muted', '#606e80'],
    ['--er-bg-page', '#f5f7fb'],
    ['--er-bg-surface', '#ffffff'],
    ['--er-border', '#dfe5ee'],
    ['--er-success', '#166534'],
    ['--er-warning', '#92400e'],
    ['--er-danger', '#b42318'],
    ['--er-fs-sm', '0.875rem'],
    ['--er-fs-base', '1rem'],
    ['--er-fs-lg', '1.25rem'],
    ['--er-fs-xl', '1.5rem'],
    ['--er-fs-2xl', '2rem'],
    ['--er-fw-regular', '400'],
    ['--er-fw-medium', '500'],
    ['--er-fw-semibold', '600'],
  ];

  const sharedTokens = parseCssCustomProps(sharedCss);
  const scssTokens = parseScssResolvedTokens(tokensScss);

  for (const [token, value] of requiredPairs) {
    assert.equal(
      sharedTokens.get(token),
      value,
      `er-shared-tokens.css mismatch for ${token}: expected ${value}, got ${sharedTokens.get(token)}`,
    );
    assert.equal(
      scssTokens.get(token),
      value,
      `tokens.scss resolved mismatch for ${token}: expected ${value}, got ${scssTokens.get(token)}`,
    );
  }

  for (const source of [sharedCss, tokensScss]) {
    assert.equal(source.includes("'poppins'"), true);
    assert.equal(source.includes("'noto sans bengali'"), true);
    assert.equal(source.includes('rgba(20, 93, 160, 0.24)'), true);
  }
});

test('angular.json, index.html, and Rev10 load Poppins and Noto Sans Bengali weights 400, 500, and 600 only', () => {
  const angularJson = readText('angular.json');
  assert.equal(angularJson.includes('@fontsource/poppins/400.css'), true);
  assert.equal(angularJson.includes('@fontsource/poppins/500.css'), true);
  assert.equal(angularJson.includes('@fontsource/poppins/600.css'), true);
  assert.equal(angularJson.includes('@fontsource/poppins/700.css'), false);

  const indexHtml = readText('index.html');
  assert.equal(indexHtml.includes('Noto+Sans+Bengali:wght@400;500;600'), true);
  assert.equal(indexHtml.includes('Poppins:wght@400;500;600'), true);
  assert.equal(indexHtml.includes(';700'), false);

  const rev10 = readText('public/corporate-ereturn-interactive-prototype-rev10.html');
  assert.equal(rev10.includes('./assets/er-shared-tokens.css'), true);
  assert.equal(rev10.includes('Noto+Sans+Bengali:wght@400;500;600'), true);
  assert.equal(rev10.includes('font-weight:400;font-display:swap;src:url(data:font/woff2'), true);
  assert.equal(rev10.includes('font-weight:500;font-display:swap;src:url(data:font/woff2'), true);
  assert.equal(rev10.includes('font-weight:600;font-display:swap;src:url(data:font/woff2'), true);
  assert.equal(rev10.includes('font-weight:700;font-display:swap;src:url(data:font/woff2'), false);
});

test('Rev10 prototype stays aligned to canonical shared tokens without legacy brand blues in CSS rules', () => {
  const rev10 = readText('public/corporate-ereturn-interactive-prototype-rev10.html');
  const styleBlockText = rev10
    .split('\n')
    .slice(0, 358)
    .filter((line) => !line.includes('base64'))
    .join('\n')
    .toLowerCase();

  assert.equal(styleBlockText.includes('--er-primary,#145da0'), true);
  assert.equal(styleBlockText.includes('--er-primary-dark,#0f487d'), true);
  assert.equal(styleBlockText.includes('--er-primary-soft,#e8f1fa'), true);
  assert.equal(styleBlockText.includes('--er-focus-ring'), true);

  for (const legacyBlue of ['#285da8', '#194b91', '#3781c1', '#4a8bd6', 'font-weight:700', 'font-weight:650', 'font-weight:750']) {
    assert.equal(styleBlockText.includes(legacyBlue), false, `Rev10 styles still contain ${legacyBlue}`);
  }
});

test('intentionally preserved special treatments remain intact', () => {
  const portalScss = readText('src/app/features/entry/portal-entry/portal-entry.component.scss');
  const showcaseTs = readText('src/app/features/design-system/design-system-showcase.component.ts');
  for (const variant of [
    '.tp-service--blue',
    '.tp-service--violet',
    '.tp-service--slate',
    '.tp-service--gold',
    '.tp-service--teal',
    '.tp-service--taupe',
  ]) {
    const escaped = variant.replace('.', '\\.');
    const blockMatch = portalScss.match(new RegExp(`${escaped}\\s*\\{([\\s\\S]*?)\\}`, 'i'));
    assert.ok(blockMatch, `Missing preserved landing card variant ${variant}`);
    const block = blockMatch[1].toLowerCase();
    const bg = block.match(/--service-bg:\s*(#[0-9a-f]{6})/i)?.[1];
    const border = block.match(/--service-border:\s*(#[0-9a-f]{6})/i)?.[1];
    const accent = block.match(/--service-accent:\s*(#[0-9a-f]{6})/i)?.[1];
    assert.ok(bg && border && accent, `Missing --service-* hex tokens in ${variant}`);

    const showcaseLine = showcaseTs
      .split('\n')
      .find((line) => line.includes(`className: '${variant}'`))
      ?.toLowerCase();
    assert.ok(showcaseLine, `Showcase missing swatch entry for ${variant}`);
    assert.equal(showcaseLine.includes(`hex: '${accent}'`), true, `Showcase accent mismatch for ${variant}: expected ${accent}`);
    assert.equal(showcaseLine.includes(`bg: '${bg}'`), true, `Showcase bg mismatch for ${variant}: expected ${bg}`);
    assert.equal(showcaseLine.includes(`border: '${border}'`), true, `Showcase border mismatch for ${variant}: expected ${border}`);
  }

  // Verify shared portal assets resolve on disk
  for (const assetPath of [
    'public/assets/er-shared-tokens.css',
    'src/assets/images/nbr-logo.svg',
    'public/assets/aistudio/eReturn_logo_png_3233d580.png',
  ]) {
    assert.equal(existsSync(assetPath), true, `Missing referenced asset: ${assetPath}`);
  }

  // Verify portal phone prefix and OTP inputs no longer force monospace font
  const phoneSpanBlock = portalScss.match(/\.tp-phone-input span\s*\{([\s\S]*?)\}/i)?.[1] ?? '';
  const otpBlock = portalScss.match(/\.tp-otp-input\s*\{([\s\S]*?)\}/i)?.[1] ?? '';
  assert.equal(phoneSpanBlock.includes('monospace'), false, '.tp-phone-input span should use shared UI font');
  assert.equal(otpBlock.includes('monospace'), false, '.tp-otp-input should use shared UI font');

  const editorTs = readText(
    'src/app/features/auditor-report/auditor-report-editor/auditor-report-editor-modal.component.ts'
  );
  for (const size of ["'12px'", "'14px'", "'16px'", "'18px'", "'24px'"]) {
    assert.equal(editorTs.includes(size), true, `Auditor report editor missing preserved prose font size ${size}`);
  }

  const sourceFiles = collectSourceFiles('src');
  for (const file of sourceFiles) {
    const content = readText(file).toLowerCase();
    for (const legacyHex of ['#285da8', '#1f4c8d', '#183d73', '#1e56a0', '#174683']) {
      assert.equal(content.includes(legacyHex), false, `${file} still contains legacy brand blue ${legacyHex}`);
    }
  }
});
