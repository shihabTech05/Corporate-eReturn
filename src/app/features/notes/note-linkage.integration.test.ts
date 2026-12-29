import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateBalanceSheetTotals,
  getBalanceSheetCashTotal,
  getEffectiveRowAmounts,
} from '../balance-sheet/balance-sheet.rules';
import { BalanceSheetGroup } from '../balance-sheet/balance-sheet.models';
import {
  calculateCashFlowTotals,
  getEffectiveCashFlowRowAmounts,
} from '../cash-flow/cash-flow.rules';
import { CashFlowGroup } from '../cash-flow/cash-flow.models';
import { calculateIncomeComputationTotals } from '../income-computation/income-computation.rules';
import {
  calculateIncomeStatementTotals,
  getEffectiveIncomeRowAmounts,
  resolveLiveTurnover,
} from '../income-statement/income-statement.rules';
import { IncomeStatementBlock } from '../income-statement/income-statement.models';
import { StandaloneNoteItem, UnifiedNoteNode } from './notes.models';
import {
  buildNestedStandaloneChildTotals,
  buildNoteHierarchy,
  calculateChildSummaryTotals,
  getEffectiveNoteAmounts,
} from './notes.rules';

test('statement row -> Level 1 note -> Level 2 note -> Level 3 note signed roll-up reconciles with zero double counting across BS, IS, CF, computation, and report tree', () => {
  const bsGroups: BalanceSheetGroup[] = [
    {
      id: 'non-current-asset',
      title: 'Non-Current Assets',
      section: 'assets',
      totalLabel: 'Total Non-Current Assets',
      usesAggregateSummary: false,
      aggregateCurrent: 0,
      aggregatePrior: 0,
      rows: [
        {
          id: 'bs-intangible',
          label: 'Intangible Assets',
          noteNumber: '11',
          noteName: 'Intangible Assets',
          noteDescription: '',
          // Stale parent scalar MUST be ignored once children exist (zero double counting)
          currentAmount: 999999,
          priorAmount: 888888,
          breakdownKind: 'general',
          calculationEnabled: false,
          generalRows: [],
          ppeRows: [],
        },
      ],
    },
    {
      id: 'current-asset',
      title: 'Current Assets',
      section: 'assets',
      totalLabel: 'Total Current Assets',
      usesAggregateSummary: false,
      aggregateCurrent: 0,
      aggregatePrior: 0,
      rows: [
        {
          id: 'bs-cash',
          label: 'Cash and cash equivalents',
          noteNumber: '12',
          noteName: 'Cash and cash equivalents',
          noteDescription: '',
          currentAmount: 50000,
          priorAmount: 40000,
          breakdownKind: 'general',
          calculationEnabled: false,
          generalRows: [],
          ppeRows: [],
        },
      ],
    },
  ];

  const isBlocks: IncomeStatementBlock[] = [
    {
      id: 'revenue-cogs',
      title: 'Revenue & Cost',
      subtotalLabel: 'Gross Profit',
      rows: [
        {
          id: 'is-revenue',
          label: 'Revenue',
          noteNumber: '20',
          noteName: 'Revenue',
          noteDescription: '',
          // Stale scalar MUST be ignored when nested notes exist
          currentAmount: 555555,
          priorAmount: 444444,
          defaultSign: '+',
          calculationEnabled: false,
          generalRows: [],
        },
        {
          id: 'is-cogs',
          label: 'Cost of Sales',
          noteNumber: '',
          noteName: 'Cost of Sales',
          noteDescription: '',
          currentAmount: -20000,
          priorAmount: -15000,
          defaultSign: '-',
          calculationEnabled: false,
          generalRows: [],
        },
      ],
    },
  ];

  const cfGroups: CashFlowGroup[] = [
    {
      id: 'operating',
      code: 'A',
      title: 'Operating Activities',
      totalLabel: 'Net cash from operating',
      usesAggregateSummary: false,
      aggregateCurrent: 0,
      aggregatePrior: 0,
      rows: [
        {
          id: 'cf-receipts',
          label: 'Cash receipts',
          noteNumber: '30',
          noteName: 'Cash receipts',
          noteDescription: '',
          currentAmount: 777777,
          priorAmount: 666666,
          defaultSign: '+',
          calculationEnabled: false,
          generalRows: [],
        },
      ],
    },
  ];

  const standaloneNotes: StandaloneNoteItem[] = [
    // Level 2 under bs-intangible (stale scalar 500000/300000 MUST be ignored because Level 3 children exist)
    {
      id: 'n-11-1',
      noteNumber: '11.1',
      title: 'Software Licenses',
      parentId: 'bs-intangible',
      description: '',
      currentAmount: 500000,
      priorAmount: 300000,
      generalRows: [],
    },
    // Level 3 under n-11-1 (positive + negative)
    {
      id: 'n-11-1-1',
      noteNumber: '11.1.1',
      title: 'Core Platform Cost',
      parentId: 'n-11-1',
      description: '',
      currentAmount: 150000,
      priorAmount: 120000,
      generalRows: [],
    },
    {
      id: 'n-11-1-2',
      noteNumber: '11.1.2',
      title: 'Accumulated Amortization',
      parentId: 'n-11-1',
      description: '',
      currentAmount: -30000,
      priorAmount: -20000,
      generalRows: [],
    },
    // Level 2 leaf directly under bs-intangible
    {
      id: 'n-11-2',
      noteNumber: '11.2',
      title: 'Trademarks',
      parentId: 'bs-intangible',
      description: '',
      currentAmount: 25000,
      priorAmount: 15000,
      generalRows: [],
    },
    // Level 2 + Level 3 under bs-cash (net 12000 - 2000 = 10000; prior 9000 - 1500 = 7500)
    {
      id: 'n-12-1',
      noteNumber: '12.1',
      title: 'Bank Accounts',
      parentId: 'bs-cash',
      description: '',
      currentAmount: 99999,
      priorAmount: 99999,
      generalRows: [],
    },
    {
      id: 'n-12-1-1',
      noteNumber: '12.1.1',
      title: 'Operating Account',
      parentId: 'n-12-1',
      description: '',
      currentAmount: 12000,
      priorAmount: 9000,
      generalRows: [],
    },
    {
      id: 'n-12-1-2',
      noteNumber: '12.1.2',
      title: 'Bank Overdraft Adjustment',
      parentId: 'n-12-1',
      description: '',
      currentAmount: -2000,
      priorAmount: -1500,
      generalRows: [],
    },
    // Level 2 + Level 3 under is-revenue (net 100000 - 5000 = 95000; prior 80000 - 4000 = 76000)
    {
      id: 'n-20-1',
      noteNumber: '20.1',
      title: 'Gross Revenue Group',
      parentId: 'is-revenue',
      description: '',
      currentAmount: 999999,
      priorAmount: 999999,
      generalRows: [],
    },
    {
      id: 'n-20-1-1',
      noteNumber: '20.1.1',
      title: 'Product Sales',
      parentId: 'n-20-1',
      description: '',
      currentAmount: 100000,
      priorAmount: 80000,
      generalRows: [],
    },
    {
      id: 'n-20-1-2',
      noteNumber: '20.1.2',
      title: 'Sales Returns',
      parentId: 'n-20-1',
      description: '',
      currentAmount: -5000,
      priorAmount: -4000,
      generalRows: [],
    },
    // Level 2 + Level 3 under cf-receipts (net 18000 - 3000 = 15000; prior 14000 - 2500 = 11500)
    {
      id: 'n-30-1',
      noteNumber: '30.1',
      title: 'Customer Collections',
      parentId: 'cf-receipts',
      description: '',
      currentAmount: 333333,
      priorAmount: 222222,
      generalRows: [],
    },
    {
      id: 'n-30-1-1',
      noteNumber: '30.1.1',
      title: 'Gross Collections',
      parentId: 'n-30-1',
      description: '',
      currentAmount: 18000,
      priorAmount: 14000,
      generalRows: [],
    },
    {
      id: 'n-30-1-2',
      noteNumber: '30.1.2',
      title: 'Refunded Receipts',
      parentId: 'n-30-1',
      description: '',
      currentAmount: -3000,
      priorAmount: -2500,
      generalRows: [],
    },
  ];

  const nestedTotals = buildNestedStandaloneChildTotals(standaloneNotes);

  // 1. Balance Sheet row & totals (150000 - 30000 + 25000 = 145000; prior 120000 - 20000 + 15000 = 115000)
  const intangibleAmounts = getEffectiveRowAmounts(bsGroups[0].rows[0], nestedTotals);
  assert.deepEqual(intangibleAmounts, { current: 145000, prior: 115000 });

  const bsTotals = calculateBalanceSheetTotals(bsGroups, nestedTotals);
  assert.deepEqual(bsTotals.groupTotals['non-current-asset'], { current: 145000, prior: 115000 });
  assert.deepEqual(bsTotals.groupTotals['current-asset'], { current: 10000, prior: 7500 });
  assert.equal(bsTotals.totalAssetsCurrent, 155000);
  assert.equal(bsTotals.totalAssetsPrior, 122500);
  assert.deepEqual(getBalanceSheetCashTotal(bsGroups, nestedTotals), {
    current: 10000,
    prior: 7500,
    hasCashLine: true,
  });

  // 2. Income Statement row, turnover, and cumulative profit before tax
  assert.deepEqual(getEffectiveIncomeRowAmounts(isBlocks[0].rows[0], nestedTotals), {
    current: 95000,
    prior: 76000,
  });
  assert.equal(resolveLiveTurnover(isBlocks, nestedTotals), 95000);
  const isTotals = calculateIncomeStatementTotals(isBlocks, nestedTotals);
  assert.deepEqual(isTotals.grossProfit, { current: 75000, prior: 61000 });
  assert.deepEqual(isTotals.profitBeforeTax, { current: 75000, prior: 61000 });

  // 3. Income Computation uses live IS profit before tax (75000) without double counting
  const compTotals = calculateIncomeComputationTotals({
    netProfitBeforeTax: isTotals.profitBeforeTax.current,
    allowableEntertainment: 1000,
    groups: [
      {
        id: 'separate-income',
        title: 'Separate Income',
        operation: 'subtract',
        subtotalLabel: 'Subtotal',
        rows: [{ id: 'si-1', label: 'Dividend', amount: 5000, defaultSign: '+', hasSignToggle: true }],
      },
    ],
  });
  assert.equal(compTotals.incomeBeforeEntertainment, 70000);
  assert.equal(compTotals.incomeFromBusiness, 69000);

  // 4. Cash Flow row & closing cash
  assert.deepEqual(getEffectiveCashFlowRowAmounts(cfGroups[0].rows[0], nestedTotals), {
    current: 15000,
    prior: 11500,
  });
  const cfTotals = calculateCashFlowTotals(cfGroups, nestedTotals);
  assert.deepEqual(cfTotals.closingCashG, { current: 15000, prior: 11500 });

  // 5. Unified Notes tree & Auditor Report Full View helpers agree 100%
  const flatNotes: Omit<UnifiedNoteNode, 'children'>[] = [
    ...standaloneNotes.map((n) => ({
      id: n.id,
      noteNumber: n.noteNumber,
      title: n.title,
      parentId: n.parentId,
      source: 'standalone' as const,
      sourceLabel: 'Disclosure',
      sourceGroupId: null,
      sourceGroupTitle: null,
      description: n.description,
      currentAmount: n.currentAmount,
      priorAmount: n.priorAmount,
      breakdownKind: 'general' as const,
      generalRows: [],
      ppeRows: [],
    })),
    {
      id: 'bs-intangible',
      noteNumber: '11',
      title: 'Intangible Assets',
      parentId: null,
      source: 'balance-sheet',
      sourceLabel: 'Balance Sheet',
      sourceGroupId: 'non-current-asset',
      sourceGroupTitle: 'Non-Current Assets',
      description: '',
      currentAmount: 999999,
      priorAmount: 888888,
      breakdownKind: 'general',
      generalRows: [],
      ppeRows: [],
    },
  ];
  const tree = buildNoteHierarchy(flatNotes);
  const note11 = tree.find((n) => n.id === 'bs-intangible');
  assert.ok(note11);
  assert.deepEqual(getEffectiveNoteAmounts(note11), { current: 145000, prior: 115000 });
  assert.deepEqual(calculateChildSummaryTotals(note11), { current: 145000, prior: 115000 });
});

test('buildNestedStandaloneChildTotals guards against cyclic parentId chains', () => {
  const cyclic: StandaloneNoteItem[] = [
    { id: 'a', noteNumber: '1', title: 'A', parentId: 'b', description: '', currentAmount: 100, priorAmount: 50, generalRows: [] },
    { id: 'b', noteNumber: '2', title: 'B', parentId: 'a', description: '', currentAmount: 200, priorAmount: 75, generalRows: [] },
  ];
  const totals = buildNestedStandaloneChildTotals(cyclic);
  assert.deepEqual(totals.get('a'), { current: 0, prior: 0 });
  assert.deepEqual(totals.get('b'), { current: 0, prior: 0 });
});
