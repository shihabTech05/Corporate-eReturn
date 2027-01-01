import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

import {
  INDIVIDUAL_PARITY_MANIFEST,
  summarizeParityManifest,
} from './individual-parity-manifest.rules';

test('ER5-F001..ER5-F168 Parity Manifest is complete, non-duplicated, and 100% of in-scope items are implemented', () => {
  const summary = summarizeParityManifest(INDIVIDUAL_PARITY_MANIFEST);
  assert.equal(summary.totalItems, 168);
  assert.equal(summary.hasExactF001ToF168, true);
  assert.equal(summary.excludedSimulationCount, 4); // ER5-F155..ER5-F158
  assert.equal(summary.excludedUnverifiedCount, 5); // ER5-F164..ER5-F168
  assert.equal(summary.inScopeTotal, 159);
  assert.equal(summary.implementedCount, 159);
  assert.equal(summary.inScopeCoveragePercent, 100);

  const seenIds = new Set<string>();
  const referencedPaths = new Set<string>();
  for (const item of INDIVIDUAL_PARITY_MANIFEST) {
    assert.equal(seenIds.has(item.id), false, `Duplicate manifest ID ${item.id}`);
    seenIds.add(item.id);
    assert.ok(item.title.trim().length > 0, `Blank title for ${item.id}`);
    assert.ok(item.componentPaths.length > 0, `Missing componentPaths for ${item.id}`);
    assert.ok(item.testIds.length > 0, `Missing testIds for ${item.id}`);
    for (const p of item.componentPaths) {
      referencedPaths.add(p);
    }
  }

  for (const path of referencedPaths) {
    assert.equal(existsSync(path), true, `Referenced source file does not exist: ${path}`);
  }
});
