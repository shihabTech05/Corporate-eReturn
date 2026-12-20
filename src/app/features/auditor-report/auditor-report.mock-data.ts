import {
  AuditorReportFormatting,
  AuditorReportRecord,
  AuditorReportSections,
  FullReportIndexItem,
} from './auditor-report.models';

export const DEFAULT_REPORT_FORMATTING: AuditorReportFormatting = {
  fontSize: '14px',
  textAlign: 'left',
  textColor: '#1f2937',
  highlightColor: 'transparent',
};

export const EMPTY_REPORT_SECTIONS: AuditorReportSections = {
  opinionIntro: '',
  opinionConclusion: '',
  basisForOpinion: '',
  keyAuditMatters: '',
  otherLegalAndRegulatory: '',
};

/**
 * Authoritative supplied Auditor's Report content for ACI PLC (consolidated),
 * preserved directly from screenshots "2. Auditor's Report.png",
 * "3. Auditor's Report-Modal.png", "10. Auditors Report Full View.png",
 * Edge Cases PDF (Page 2), and Corporate eReturn V13 HTML.
 *
 * Local UI mock state only — does not represent durable production persistence.
 */
export const ACI_SUPPLIED_AUDITOR_REPORT: AuditorReportRecord = {
  businessId: 'aci-plc',
  hasReport: true,
  isDraft: false,
  updatedAtLabel: 'Supplied screenshot dataset',
  formatting: { ...DEFAULT_REPORT_FORMATTING },
  sections: {
    opinionIntro:
      'We have audited the consolidated financial statements of Advanced Chemical Industries PLC and its subsidiaries (the "Group") as well as the separate financial statements of Advanced Chemical Industries PLC (the "Company"), which comprise the consolidated and separate statements of financial position as at 30 June 2025, and the consolidated and separate statements of profit or loss and other comprehensive income, consolidated and separate statements of changes in equity and consolidated and separate statements of cash flows for the year then ended, and notes to the consolidated and separate financial statements, including a summary of significant accounting policies.',
    opinionConclusion:
      'In our opinion, the accompanying consolidated and separate financial statements give a true and fair view of the consolidated financial position of the Group and the separate financial position of the Company as at 30 June 2025, and of its consolidated and separate financial performance and its consolidated and separate cash flows for the year then ended in accordance with International Financial Reporting Standards (IFRSs).',
    basisForOpinion:
      "We conducted our audit in accordance with International Standards on Auditing (ISAs). Our responsibilities under those standards are further described in the Auditor's Responsibilities for the Audit of the Consolidated and Separate Financial Statements section of our report. We are independent of the Group and the Company in accordance with the International Ethics Standards Board for Accountants' Code of Ethics for Professional Accountants (IESBA Code), and Bangladesh Securities and Exchange Commission (BSEC), and we have fulfilled our other ethical responsibilities in accordance with the IESBA Code and the Institute of Chartered Accountants of Bangladesh (ICAB) Bye Laws. We believe that the audit evidence we have obtained is sufficient and appropriate to provide a basis for our opinion.",
    keyAuditMatters: `Key audit matters are those matters that, in our professional judgment, were of most significance in our audit of the consolidated and separate financial statements of the current period. These matters were addressed in the context of our audit of the consolidated and separate financial statements as a whole, and in forming our opinion thereon, and we do not provide a separate opinion on these matters.

Key audit matters for the audit of consolidated and separate financial statements are as under:

1. Carrying value (CV) of Property, plant and equipment (PPE) and its impairment
Key Area / Carrying Value: PPE includes the Group's and the Company's long term assets, which flow economic benefits to the entities more than one year. PPE is measured at cost or revaluation less accumulated depreciation and accumulated impairment losses, if any. The items of PPE excluding leased assets and under-construction assets were revalued by the professional valuer in 2025 on the basis of applicable methods. The carrying value of PPE represents a significant portion of total assets, which is approximately amounting to Tk. 20,384 million and Tk. 37,761 million respectively for the Company and the Group.`,
    otherLegalAndRegulatory: `including any significant deficiencies in internal control that we identify during our audit.
We also provide those charged with governance with a statement that we have complied with relevant ethical requirements regarding independence, and to communicate with them all relationships and other matters that may reasonably be thought to bear on our independence, and where applicable, related safeguards.
From the matters communicated with those charged with governance, we determine those matters that were of most significance in the audit of the consolidated and separate financial statements of the current period and are therefore key audit matters. We describe these matters in our auditor's report unless law or regulation precludes public disclosure about the matter or when, in extremely rare circumstances, we determine that a matter should not be communicated in our report because the adverse consequences of doing so would reasonably be expected to outweigh the public interest benefits of such communication.

### Report on Other Legal and Regulatory Requirements
In accordance with the Companies Act, 1994 and the Securities and Exchange Rules, 2020 and relevant notifications issued by Bangladesh Securities and Exchange Commission, we also report that:

We have obtained all the information and explanations which to the best of our knowledge and belief were necessary for the purposes of our audit and made due verification thereof;
In our opinion, proper books of accounts as required by law have been kept by the Group and the Company so far as it appeared from our examination of these books;
The consolidated and separate statements of financial position and statements of profit or loss and other comprehensive income along with the annexed notes 1 to 45 dealt with by the report are in agreement with the books of account.`,
  },
  signatories: [
    {
      id: 'sig-aci-1',
      designation: 'Chartered Accountant',
      tin: '123123123123',
      name: 'Sk Md Tarikul Islam, FCA',
    },
  ],
};

/**
 * Base section index matching screenshot "10. Auditors Report Full View.png".
 * Note entries are appended dynamically from the live note registry.
 */
export const FULL_REPORT_INDEX_ITEMS: readonly FullReportIndexItem[] = [
  {
    id: 'section-auditors-report',
    label: "Auditor's report",
    indentLevel: 0,
    availableInBatch: 'implemented',
  },
  {
    id: 'section-balance-sheet',
    label: 'Balance sheet',
    indentLevel: 0,
    availableInBatch: 'implemented',
  },
  {
    id: 'section-income-statement',
    label: 'Income statement',
    indentLevel: 0,
    availableInBatch: 'implemented',
  },
  {
    id: 'section-cashflow',
    label: 'Cashflow',
    indentLevel: 0,
    availableInBatch: 'implemented',
  },
  {
    id: 'section-changes-in-equity',
    label: 'Changes in equity',
    indentLevel: 0,
    availableInBatch: 'implemented',
  },
  {
    id: 'section-notes',
    label: 'Notes',
    indentLevel: 0,
    availableInBatch: 'implemented',
  },
];

export const SIMULATED_SIGNATORY_DIRECTORY = [
  {
    designation: 'Managing Director' as const,
    identifier: '100000000001',
    name: 'Nasim Rahman',
  },
  {
    designation: 'Signing Director' as const,
    identifier: '100000000002',
    name: 'Tania Alam',
  },
  {
    designation: 'Chartered Accountant' as const,
    identifier: 'DVC-1001',
    altIdentifier: '100000000003',
    name: 'Sadia Karim',
    isProvisional: true,
  },
];

export const PADMA_AUDITOR_REPORT: AuditorReportRecord = {
  businessId: 'biz-padma',
  hasReport: true,
  isDraft: true,
  updatedAtLabel: 'Illustrative seed draft',
  formatting: { ...DEFAULT_REPORT_FORMATTING },
  sections: {
    opinionIntro:
      'We have audited the financial statements of Padma Textiles Ltd. (the "Company"), which comprise the statement of financial position as at 30 June 2026, and the statement of profit or loss and other comprehensive income, statement of changes in equity and statement of cash flows for the year then ended, and notes to the financial statements, including a summary of significant accounting policies.',
    opinionConclusion:
      'In our opinion, the accompanying financial statements give a true and fair view of the financial position of the Company as at 30 June 2026, and of its financial performance and its cash flows for the year then ended in accordance with International Financial Reporting Standards (IFRSs).',
    basisForOpinion:
      "We conducted our audit in accordance with International Standards on Auditing (ISAs). We are independent of the Company in accordance with the IESBA Code of Ethics and ICAB Bye-Laws, and we believe that the audit evidence we have obtained is sufficient and appropriate to provide a basis for our opinion.",
    keyAuditMatters:
      '1. Carrying value of Property, Plant and Equipment (PPE)\nPPE represents a significant portion of total assets (BDT 12,000,000). We verified additions, disposals, and depreciation calculations against supporting invoices and the fixed asset register.',
    otherLegalAndRegulatory:
      'In accordance with the Companies Act, 1994, we report that proper books of account have been kept by the Company and the financial statements are in agreement with the books of account.',
  },
  signatories: [
    {
      id: 'sig-padma-ca',
      designation: 'Chartered Accountant',
      tin: 'DVC-1001',
      name: 'Sadia Karim',
    },
    {
      id: 'sig-padma-md',
      designation: 'Managing Director',
      tin: '100000000001',
      name: 'Nasim Rahman',
    },
  ],
  attachment: null,
};

export const INITIAL_AUDITOR_REPORTS: Readonly<Record<string, AuditorReportRecord>> = {
  'biz-padma': PADMA_AUDITOR_REPORT,
  'aci-plc': ACI_SUPPLIED_AUDITOR_REPORT,
};
