import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  hasBlockingOverlay,
  hasDockedEditorOverlay,
  hasModalOverlay,
  isTopOverlay,
  PanelOverlayEntry,
  pushOverlay,
  removeOverlay,
  resolveDockedPanelWidth,
  resolvePanelMode,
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
});
