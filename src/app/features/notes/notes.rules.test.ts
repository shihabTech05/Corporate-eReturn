import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createAciNotesData } from './notes.mock-data';
import {
  buildNoteHierarchy,
  collectStandaloneNoteAssignments,
  compareNoteNumbers,
  filterNoteTree,
  calculateChildSummaryTotals,
  getEffectiveNoteAmounts,
  validateNoteDraft,
  wouldCreateNoteCycle,
} from './notes.rules';

describe('notes.rules', () => {
  it('sorts dotted and integer note numbers naturally', () => {
    const sorted = ['31', '1.3.1', '10', '1', '8', '1.2', '1.1', '1.3'].sort(compareNoteNumbers);
    assert.deepEqual(sorted, ['1', '1.1', '1.2', '1.3', '1.3.1', '8', '10', '31']);
  });

  it('builds ACI PLC 3-level hierarchy and filters while retaining parent chain', () => {
    const aci = createAciNotesData('biz-aci');
    const flat = aci.notes.map((n) => ({
      ...n,
      source: 'standalone' as const,
      sourceLabel: 'Disclosure',
      sourceGroupId: null,
      sourceGroupTitle: null,
      breakdownKind: 'general' as const,
      ppeRows: [],
    }));

    const tree = buildNoteHierarchy(flat);
    assert.equal(tree.length, 1);
    assert.equal(tree[0].noteNumber, '1');
    assert.equal(tree[0].children.length, 3);
    assert.equal(tree[0].children[2].children.length, 3);

    const filtered = filterNoteTree(tree, 'ACI Salt');
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].noteNumber, '1');
    assert.equal(filtered[0].children.length, 1);
    assert.equal(filtered[0].children[0].noteNumber, '1.3');
    assert.equal(filtered[0].children[0].children[0].title, 'ACI Salt Limited');
  });

  it('blocks parent cycles while allowing valid third-level nesting', () => {
    const notes = [
      { id: 'root', noteNumber: '1', title: 'Root', parentId: null, description: '', currentAmount: 0, priorAmount: 0, generalRows: [] },
      { id: 'second', noteNumber: '1.1', title: 'Second level', parentId: 'root', description: '', currentAmount: 0, priorAmount: 0, generalRows: [] },
      { id: 'third', noteNumber: '1.1.1', title: 'Third level', parentId: 'second', description: '', currentAmount: 0, priorAmount: 0, generalRows: [] },
    ];

    assert.equal(wouldCreateNoteCycle('root', 'third', notes), true);
    assert.equal(wouldCreateNoteCycle('second', 'third', notes), true);
    assert.equal(wouldCreateNoteCycle(null, 'second', notes), false);
    assert.equal(wouldCreateNoteCycle('third', 'root', notes), false);
  });

  it('rolls third-level signed note amounts into second-level and statement note summaries', () => {
    const flat = [
      { id: 'cash', noteNumber: '90', title: 'Cash in hand', parentId: null, source: 'balance-sheet' as const, sourceLabel: 'Balance Sheet', sourceGroupId: 'current-asset', sourceGroupTitle: 'Current Asset', description: '', currentAmount: 100, priorAmount: 80, breakdownKind: 'general' as const, generalRows: [], ppeRows: [] },
      { id: 'level2', noteNumber: '90.1', title: 'Cash reconciliation', parentId: 'cash', source: 'standalone' as const, sourceLabel: 'Disclosure', sourceGroupId: null, sourceGroupTitle: null, description: '', currentAmount: 0, priorAmount: 0, breakdownKind: 'general' as const, generalRows: [], ppeRows: [] },
      { id: 'level3a', noteNumber: '90.1.1', title: 'Cash ledger', parentId: 'level2', source: 'standalone' as const, sourceLabel: 'Disclosure', sourceGroupId: null, sourceGroupTitle: null, description: '', currentAmount: 17, priorAmount: -9, breakdownKind: 'general' as const, generalRows: [], ppeRows: [] },
      { id: 'level3b', noteNumber: '90.1.2', title: 'Cash on hand', parentId: 'level2', source: 'standalone' as const, sourceLabel: 'Disclosure', sourceGroupId: null, sourceGroupTitle: null, description: '', currentAmount: 23, priorAmount: 14, breakdownKind: 'general' as const, generalRows: [], ppeRows: [] },
    ];
    const tree = buildNoteHierarchy(flat);
    const level2 = tree[0].children[0];

    assert.deepEqual(getEffectiveNoteAmounts(level2), { current: 40, prior: 5 });
    assert.deepEqual(calculateChildSummaryTotals(level2), { current: 40, prior: 5 });
    assert.deepEqual(calculateChildSummaryTotals(tree[0]), { current: 40, prior: 5 });
  });

  it('blocks duplicate note numbers across standalone Notes and linked statements', () => {
    const aci = createAciNotesData('biz-aci');
    const allAssignments = [
      ...collectStandaloneNoteAssignments(aci.notes),
      {
        locationId: 'row-ppe',
        locationLabel: 'Property, Plant and Equipment (Non Current Asset)',
        noteNumber: '8',
      },
      {
        locationId: 'is-revenue',
        locationLabel: 'Revenue (Income Statement · Revenue & Cost of Sales)',
        noteNumber: '31',
      },
    ];

    const dupBs = validateNoteDraft('8', 'Duplicate PPE Note', 'new-note', allAssignments);
    assert.equal(dupBs.isValid, false);
    assert.match(dupBs.noteNumberError ?? '', /Property, Plant and Equipment/);

    const dupIs = validateNoteDraft('31', 'Duplicate Revenue Note', 'new-note', allAssignments);
    assert.equal(dupIs.isValid, false);
    assert.match(dupIs.noteNumberError ?? '', /Revenue/);

    const selfEdit = validateNoteDraft('1.1', 'Company profile', 'note-1-1', allAssignments);
    assert.equal(selfEdit.isValid, true);

    const fresh = validateNoteDraft('99', 'Contingencies', 'new-note', allAssignments);
    assert.equal(fresh.isValid, true);
  });
});
