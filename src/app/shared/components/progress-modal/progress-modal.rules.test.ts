import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  clampProgressPercent,
  resolveBackdropClass,
  resolveModalSizeClass,
  resolveProgressPercent,
} from './progress-modal.rules';

describe('progress-modal.rules', () => {
  it('clamps explicit percentages cleanly within 0..100', () => {
    assert.equal(clampProgressPercent(-15), 0);
    assert.equal(clampProgressPercent(33.4), 33);
    assert.equal(clampProgressPercent(66.7), 67);
    assert.equal(clampProgressPercent(145), 100);
    assert.equal(clampProgressPercent(Number.NaN), 0);
  });

  it('derives progress percent from currentStep and totalSteps when explicit percent is omitted', () => {
    assert.equal(resolveProgressPercent({ progressPercent: null, currentStep: 1, totalSteps: 3 }), 33);
    assert.equal(resolveProgressPercent({ progressPercent: null, currentStep: 2, totalSteps: 3 }), 67);
    assert.equal(resolveProgressPercent({ progressPercent: null, currentStep: 3, totalSteps: 3 }), 100);
    assert.equal(resolveProgressPercent({ progressPercent: null, currentStep: 2, totalSteps: 0 }), 0);
  });

  it('prefers explicit progressPercent when supplied', () => {
    assert.equal(resolveProgressPercent({ progressPercent: 80, currentStep: 1, totalSteps: 3 }), 80);
  });

  it('maps modal sizes to CSS modifier classes', () => {
    assert.equal(resolveModalSizeClass('md'), 'er-pm-dialog--md');
    assert.equal(resolveModalSizeClass('lg'), 'er-pm-dialog--lg');
    assert.equal(resolveModalSizeClass('xl'), 'er-pm-dialog--xl');
  });

  it('maps backdrop mode to CSS modifier classes', () => {
    assert.equal(resolveBackdropClass('scrim'), '');
    assert.equal(resolveBackdropClass('neutral'), 'er-pm-backdrop--neutral');
  });
});
