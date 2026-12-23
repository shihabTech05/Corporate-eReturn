import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { getJourneyPosition, isJourneyPosition, JOURNEY_STEPS, journeyStep } from './journey-position.rules';

describe('return journey positions', () => {
  it('orders assessment through Appendix 10 in ten steps', () => {
    assert.equal(JOURNEY_STEPS.length, 10);
    assert.equal(journeyStep('assessment'), 1);
    assert.equal(journeyStep('auditor-report'), 2);
    assert.equal(journeyStep('computation'), 9);
    assert.equal(journeyStep('appendix-10'), 10);
  });

  it('resumes the exact business and year and preserves legacy audited positions', () => {
    const positions = {
      'padma::2026-2027': 'appendix-10',
      'padma::2025-2026': 'computation',
      'shapla::2026-2027': 'notes',
    };
    assert.equal(getJourneyPosition(positions, 'padma::2026-2027', 'notes'), 'appendix-10');
    assert.equal(getJourneyPosition(positions, 'padma::2025-2026', 'notes'), 'computation');
    assert.equal(getJourneyPosition(positions, 'shapla::2026-2027', 'auditor-report'), 'notes');
    assert.equal(getJourneyPosition(positions, 'other::2026-2027', 'balance-sheet'), 'balance-sheet');
    assert.equal(getJourneyPosition({ bad: 'unknown' }, 'bad', 'unknown'), 'auditor-report');
    assert.equal(isJourneyPosition('unknown'), false);
  });
});
