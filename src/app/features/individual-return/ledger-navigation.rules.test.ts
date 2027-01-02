import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { ADVANCE_TAX_CATEGORIES, SOURCE_TAX_CATEGORIES, ledgerSourceCategory, matchesLedgerSection, scopeLedgerSectionRows } from './ledger-navigation.rules';
import { normalizeDraftLedgerRows, summarizeUnifiedLedger } from './payment-transaction-history.rules';
import type { UnifiedLedgerRow } from './payment-transaction-history.rules';
const base = {
  assessment: { tin:'123456789012', taxable:'Yes', heads:['employment','financialAssets','otherSources'] },
  entries: {
    employment:[ {type:'Government Pay Scale (Payment through iBAS++)', tds:10}, {type:'Government Pay Scale (Payment not through iBAS++)', tds:100} ],
    financialAssets:[ {type:'Interest/Profit (Bank/FI)', tds:20}, {type:'Dividend (Any kind)', tds:30, claim:{claimedAmount:30, documentAmount:30, reference:'DIV-30'}}, {type:'Interest From Sanchayapatra', tds:50} ],
    otherSources:[ {type:'Fees for Technical Services', tds:40, claim:{claimedAmount:40, documentAmount:40, reference:'SERVICE-40'}} ],
  },
  payment: {
    environmentalSurcharge:17, advanceTax:999, refundAdjustment:999,
    ledgerItems: [
      ['importSource',60], ['vehicleSource',70], ['otherSource',80], ['aitCar',11], ['ait154',12], ['aitImport',13],
      ['returnPayment',14], ['refund',15], ['carry',16], ['environment',99],
    ].map(([kind,amount])=>({kind,saved:{reference:'TEST-'+kind, date:'2026-06-30', amount, documentAmount:amount}})),
  },
};
const key='individual|2026-2027|ledger-a';
const rows=normalizeDraftLedgerRows(base,key,'2026-2027','ledger-a','Draft A');
describe('integrated ledger navigation uses canonical recognized credits', () => {
  it('maps all nine source tax categories without misclassifying non-iBAS government salary', () => {
    const expected=[10,100,20,30,40,50,60,70,80];
    for (const [i,category] of SOURCE_TAX_CATEGORIES.entries()) {
      const subset=rows.filter(r=>matchesLedgerSection(r,'source-tax',category.id));
      assert.equal(summarizeUnifiedLedger(subset).sourceTaxCredits,expected[i],category.id);
    }
    assert.equal(summarizeUnifiedLedger(rows.filter(r=>matchesLedgerSection(r,'source-tax'))).sourceTaxCredits,460);
    assert.equal(ledgerSourceCategory(rows.find(r=>r.item.includes('not through'))!), 'salary-other');
  });
  it('maps AIT sources, return paid, refund and carry with no double count', () => {
    const expected=[11,12,13,0];
    for(const [i,c] of ADVANCE_TAX_CATEGORIES.entries()) assert.equal(summarizeUnifiedLedger(rows.filter(r=>matchesLedgerSection(r,'advance-tax',c.id))).totalRecognizedCredits,expected[i]);
    for(const [section,total] of [['return-payment',14],['refund-adjustment',15],['carry-forward',16]] as const) {
      assert.equal(summarizeUnifiedLedger(rows.filter(r=>matchesLedgerSection(r,section))).totalRecognizedCredits,total);
    }
    assert.equal(summarizeUnifiedLedger(rows).totalRecognizedCredits,541);
  });
  it('keeps surcharge assessed as a liability and unverified surcharge payment out of credit', () => {
    const sum=summarizeUnifiedLedger(rows.filter(r=>matchesLedgerSection(r,'environmental-surcharge')));
    assert.equal(sum.liabilities,17);
    assert.equal(sum.totalRecognizedCredits,0);
  });
  it('does not mix active draft status with alternate draft, filed or historical return', () => {
    const submitted={...rows[0],origin:'submitted',draftId:'filed',readOnly:true} as const;
    const old={...rows[0],origin:'historical',assessmentYear:'2025-2026',readOnly:true} as const;
    const superseded={...submitted,isSuperseded:true} as const;
    const option={key,assessmentYear:'2026-2027',draftId:'ledger-a',label:'Draft A'};
    const mixed: UnifiedLedgerRow[]=[...rows,submitted,superseded,old];
    assert.deepEqual(scopeLedgerSectionRows(mixed,[option],'2026-2027','all'),rows);
    assert.deepEqual(scopeLedgerSectionRows(mixed,[],'2026-2027','all'),[submitted]);
    assert.deepEqual(scopeLedgerSectionRows(mixed,[],'2025-2026','all'),[old]);
    assert.deepEqual(scopeLedgerSectionRows(mixed,[option],'2026-2027','other-tin-key'),[]);
  });
});
