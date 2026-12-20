import { NotesWorkspaceData } from './notes.models';

/**
 * Exact Manage Notes catalog from "9. Manage Notes.png".
 */
export const MANAGE_NOTES_CATALOG: readonly string[] = [
  'Authorized Capital',
  'Basis of measurement',
  'Basis of preparation',
  'Company Description',
  'Contingencies',
  'Corporate information',
  'Date of authorisation',
];

/**
 * Supplied ACI PLC (consolidated) standalone note hierarchy matching "8. Notes.png".
 */
export function createAciNotesData(businessId: string): NotesWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    lastSavedAt: null,
    notes: [
      {
        id: 'note-1',
        noteNumber: '1',
        title: 'Reporting entity',
        parentId: null,
        description:
          'General corporate profile, principal business activities, and subsidiary entities consolidated in the financial statements of ACI PLC.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
      {
        id: 'note-1-1',
        noteNumber: '1.1',
        title: 'Company profile',
        parentId: 'note-1',
        description:
          'Advanced Chemical Industries PLC (hereinafter referred to as "ACI PLC" / "the Company") was incorporated as a public limited company in Bangladesh on 24 January 1973 as ICI Bangladesh Manufacturers Limited under the Companies Act 1913. The company was renamed as Advanced Chemical Industries Limited (ACI) on 5 May 1992 and subsequently re-registered as Advanced Chemical Industries PLC under the Companies Act 1994 (as amended in 2020). Its shares are listed on both the Dhaka Stock Exchange PLC (DSE) and Chittagong Stock Exchange PLC (CSE).',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
      {
        id: 'note-1-2',
        noteNumber: '1.2',
        title: 'Nature of business',
        parentId: 'note-1',
        description:
          'The principal activities of the Company are manufacturing and marketing of pharmaceuticals, consumer brands, animal health products, crop care and public health products, seeds, and diversified agribusiness operations across Bangladesh.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
      {
        id: 'note-1-3',
        noteNumber: '1.3',
        title: 'Description of subsidiaries',
        parentId: 'note-1',
        description:
          'The consolidated financial statements include the financial statements of ACI PLC and its controlled subsidiaries operating across manufacturing, food processing, retail, and consumer products.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
      {
        id: 'note-1-3-1',
        noteNumber: '1.3.1',
        title: 'ACI Formulations PLC',
        parentId: 'note-1-3',
        description:
          'Incorporated in Bangladesh as a public limited company engaged in manufacturing and marketing of agrochemicals, coil, aerosol, paint, and home care products.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
      {
        id: 'note-1-3-2',
        noteNumber: '1.3.2',
        title: 'ACI Salt Limited',
        parentId: 'note-1-3',
        description:
          'Incorporated in Bangladesh as a private limited company engaged in manufacturing, refining, and marketing of vacuum-evaporated iodized edible salt.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
      {
        id: 'note-1-3-3',
        noteNumber: '1.3.3',
        title: 'ACI Foods Limited',
        parentId: 'note-1-3',
        description:
          'Incorporated in Bangladesh as a private limited company engaged in manufacturing, processing, and marketing of branded spices, snacks, and staple food products.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
    ],
  };
}

/**
 * V13 illustrative Notes workspace for Padma Textiles Ltd.
 * Starts with 1 Basis of preparation.
 */
export function createPadmaNotesData(businessId: string): NotesWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    lastSavedAt: null,
    notes: [
      {
        id: 'note-padma-1',
        noteNumber: '1',
        title: 'Basis of preparation',
        parentId: null,
        description:
          'These financial statements of Padma Textiles Ltd. have been prepared in accordance with International Financial Reporting Standards (IFRSs), the Companies Act, 1994, and applicable tax reporting guidelines in Bangladesh. The statements are presented in Bangladeshi Taka (BDT) and prepared under the historical cost convention.',
        currentAmount: 0,
        priorAmount: 0,
        generalRows: [],
      },
    ],
  };
}

/**
 * Clean blank Notes workspace for non-ACI businesses.
 */
export function createEmptyNotesData(businessId: string): NotesWorkspaceData {
  return {
    businessId,
    currentPeriodLabel: '30 JUN 2026',
    priorPeriodLabel: '01 JUL 2025',
    lastSavedAt: null,
    notes: [],
  };
}
