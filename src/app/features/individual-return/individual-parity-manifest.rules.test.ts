import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';

import {
  INDIVIDUAL_PARITY_MANIFEST,
  summarizeParityManifest,
} from './individual-parity-manifest.rules';

test('ER5-F001..ER5-F168 Parity Manifest matches Section K exactly (163 functional groups + 5 evidence boundaries)', () => {
  const summary = summarizeParityManifest(INDIVIDUAL_PARITY_MANIFEST);
  assert.equal(summary.totalItems, 168);
  assert.equal(summary.hasExactF001ToF168, true);
  assert.equal(summary.excludedSimulationCount, 0);
  assert.equal(summary.excludedUnverifiedCount, 5); // ER5-F164..ER5-F168
  assert.equal(summary.inScopeTotal, 163);
  assert.equal(summary.implementedCount, 163);
  assert.equal(summary.inScopeCoveragePercent, 100);

  const byId = new Map(INDIVIDUAL_PARITY_MANIFEST.map((i) => [i.id, i]));
  assert.equal(byId.get('ER5-F018')?.title, 'Employment Type');
  assert.equal(byId.get('ER5-F021')?.title, 'Exempt employment amount');
  assert.equal(byId.get('ER5-F024')?.title, 'Financial Assets Type');
  assert.equal(byId.get('ER5-F033')?.title, 'Property Type');
  assert.equal(byId.get('ER5-F042')?.title, 'Agriculture Type');
  assert.equal(byId.get('ER5-F052')?.title, 'Business Income Type');
  assert.equal(byId.get('ER5-F065')?.title, 'Capital Gain Type / Category');
  assert.equal(byId.get('ER5-F072')?.title, 'Other Source Category');
  assert.equal(byId.get('ER5-F081')?.section, 'Income — Firm');
  assert.equal(byId.get('ER5-F084')?.section, 'Income — AoP');
  assert.equal(byId.get('ER5-F155')?.title, 'Pay Now amount');
  assert.equal(byId.get('ER5-F156')?.title, 'Payment method — Internet Banking');
  assert.equal(byId.get('ER5-F157')?.title, 'Payment method — Card');
  assert.equal(byId.get('ER5-F158')?.title, 'Payment method — Mobile Banking');
  assert.equal(byId.get('ER5-F159')?.title, 'Save Draft');
  assert.equal(byId.get('ER5-F163')?.title, 'Sync from Income');
  assert.equal(byId.get('ER5-F164')?.status, 'excluded-unverified-rule');
  assert.equal(byId.get('ER5-F168')?.status, 'excluded-unverified-rule');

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
