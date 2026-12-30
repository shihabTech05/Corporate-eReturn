import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  clampDrawerWidth,
  DRAWER_MIN_WIDTH,
  hasBlockingOverlay,
  hasDockedEditorOverlay,
  hasModalOverlay,
  isTopOverlay,
  normalizePresentation,
  PanelOverlayEntry,
  pushOverlay,
  removeOverlay,
  resolveDockedPanelWidth,
  resolveDrawerContentWidth,
  resolveDrawerMaxWidth,
  resolveDrawerResizeWidth,
  resolveOverlayKind,
  resolvePanelMode,
  resolveWorkspacePushWidth,
} from './panel-state.rules';

describe('panel-state.rules: right-side panel mode and stack', () => {
  it('resolves docked, tablet, and mobile modes at exact breakpoints', () => {
    assert.equal(resolvePanelMode(1440), 'docked');
    assert.equal(resolvePanelMode(1024), 'docked');
    assert.equal(resolvePanelMode(1023), 'tablet');
    assert.equal(resolvePanelMode(768), 'tablet');
    assert.equal(resolvePanelMode(761), 'tablet');
    assert.equal(resolvePanelMode(760), 'mobile');
    assert.equal(resolvePanelMode(390), 'mobile');
    assert.equal(resolvePanelMode(320), 'mobile');
  });

  it('normalizes presentation modes cleanly for drawer and modal inputs', () => {
    assert.equal(normalizePresentation('modal'), 'modal');
    assert.equal(normalizePresentation('drawer'), 'drawer');
    assert.equal(normalizePresentation('panel'), 'drawer');
    assert.equal(normalizePresentation(undefined), 'drawer');
    assert.equal(resolveOverlayKind('modal'), 'modal');
    assert.equal(resolveOverlayKind('drawer'), 'editor');
    assert.equal(resolveOverlayKind('panel'), 'editor');
  });

  it('tracks Escape ownership strictly to the top-most panel or confirmation', () => {
    let stack: readonly PanelOverlayEntry[] = [];
    stack = pushOverlay(stack, { id: 'editor-1', kind: 'editor' });
    assert.equal(isTopOverlay(stack, 'editor-1'), true);

    stack = pushOverlay(stack, { id: 'confirm-1', kind: 'confirm' });
    assert.equal(isTopOverlay(stack, 'editor-1'), false);
    assert.equal(isTopOverlay(stack, 'confirm-1'), true);

    stack = removeOverlay(stack, 'confirm-1');
    assert.equal(isTopOverlay(stack, 'editor-1'), true);
    assert.equal(isTopOverlay(stack, 'confirm-1'), false);
  });

  it('marks desktop docked panels non-blocking, centered modals always blocking, and narrow panels blocking', () => {
    const editorStack: readonly PanelOverlayEntry[] = [{ id: 'editor-1', kind: 'editor' }];
    assert.equal(hasBlockingOverlay(editorStack, 'docked'), false);
    assert.equal(hasDockedEditorOverlay(editorStack, 'docked'), true);
    assert.equal(hasBlockingOverlay(editorStack, 'tablet'), true);
    assert.equal(hasBlockingOverlay(editorStack, 'mobile'), true);
    assert.equal(hasBlockingOverlay([], 'mobile'), false);

    const modalStack: readonly PanelOverlayEntry[] = [
      { id: 'modal-1', kind: 'modal' },
      { id: 'confirm-1', kind: 'confirm' },
    ];
    assert.equal(hasModalOverlay(modalStack), true);
    assert.equal(hasBlockingOverlay(modalStack, 'docked'), true);
    assert.equal(hasDockedEditorOverlay(modalStack, 'docked'), false);
  });

  it('clamps docked desktop panel width to roughly 35-40% (max 680px)', () => {
    assert.equal(resolveDockedPanelWidth(1440), 562);
    assert.equal(resolveDockedPanelWidth(1920), 680);
    assert.equal(resolveDockedPanelWidth(1024), 440);
  });

  it('computes content-aware default drawer widths and respects viewport ceiling', () => {
    // Compact auto drawer shrinks/fits to content width
    assert.equal(resolveDrawerContentWidth({ viewportWidth: 1440, size: 'auto', contentWidth: 460 }), 460);
    // Medium drawer widens when table content is wider (e.g. bank table ~860px)
    assert.equal(resolveDrawerContentWidth({ viewportWidth: 1440, size: 'md', contentWidth: 860 }), 860);
    // Very wide content (e.g. PPE schedule ~1280px) caps default at 86% of 1440 = 1238px
    assert.equal(resolveDrawerContentWidth({ viewportWidth: 1440, size: 'xxl', contentWidth: 1400 }), 1238);
    // User override takes precedence when clamped inside viewport bounds
    assert.equal(
      resolveDrawerContentWidth({ viewportWidth: 1440, size: 'xxl', contentWidth: 1200, userOverrideWidth: 740 }),
      740,
    );
    // Mobile always uses full viewport width
    assert.equal(resolveDrawerContentWidth({ viewportWidth: 390, size: 'xl', contentWidth: 920 }), 390);
  });

  it('resizes drawer smoothly by dragging left edge and clamps to min/max bounds', () => {
    // Drag left 120px -> grows by 120px
    assert.equal(resolveDrawerResizeWidth(540, 900, 780, 1440), 660);
    // Drag right 300px -> clamps at DRAWER_MIN_WIDTH
    assert.equal(resolveDrawerResizeWidth(540, 900, 1200, 1440), DRAWER_MIN_WIDTH);
    // Drag way past left edge -> clamps at max drawer width
    assert.equal(resolveDrawerResizeWidth(800, 640, -200, 1440), resolveDrawerMaxWidth(1440));
    assert.equal(clampDrawerWidth(100, 1440), DRAWER_MIN_WIDTH);
  });

  it('pushes workspace only when comfortable side-by-side width remains, otherwise floats', () => {
    // 1440 - 252 - 540 - 18 = 630 >= 520 -> split layout
    assert.equal(resolveWorkspacePushWidth(540, 1440, 252), 558);
    // 1440 - 252 - 960 - 18 = 210 < 520 -> float over workspace (no crush)
    assert.equal(resolveWorkspacePushWidth(960, 1440, 252), 0);
    // Tablet/mobile never push
    assert.equal(resolveWorkspacePushWidth(500, 900, 0), 0);
  });
});

