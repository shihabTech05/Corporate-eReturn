import { AccountType, normalizeTin } from './portal-auth.validation';

export interface SignInDemoAccount {
  readonly id: AccountType;
  readonly accountType: AccountType;
  readonly labelEn: string;
  readonly labelBn: string;
  readonly displayName: string;
  readonly subtitleEn: string;
  readonly subtitleBn: string;
  readonly tin: string;
  readonly formattedTin: string;
  readonly directorTin?: string;
  readonly companyId?: string;
  readonly demoPassword: string;
}

export interface ResolvedSignInAccountPayload {
  readonly accountType: AccountType;
  readonly taxpayerTin?: string;
  readonly taxpayerName?: string;
  readonly companyTin?: string;
  readonly directorTin?: string;
  readonly companyId?: string;
}

export const SIGN_IN_DEMO_ACCOUNTS: readonly SignInDemoAccount[] = [
  {
    id: 'individual',
    accountType: 'individual',
    labelEn: 'Individual',
    labelBn: 'ব্যক্তিগত',
    displayName: 'Nasim Rahman',
    subtitleEn: 'Personal eReturn, Ledger & Revised Return',
    subtitleBn: 'ব্যক্তিগত ই-রিটার্ন, লেজার ও সংশোধিত রিটার্ন',
    tin: '482910374652',
    formattedTin: '4829 1037 4652',
    demoPassword: 'demo-individual',
  },
  {
    id: 'company',
    accountType: 'company',
    labelEn: 'Company',
    labelBn: 'কোম্পানি',
    displayName: 'Padma Textiles Ltd.',
    subtitleEn: 'Audited Accounts & Corporate Return',
    subtitleBn: 'নিরীক্ষিত হিসাব ও কোম্পানি রিটার্ন',
    tin: '819203746512',
    formattedTin: '8192 0374 6512',
    directorTin: '482910374652',
    companyId: 'biz-padma',
    demoPassword: 'demo-company',
  },
];

export function findDemoAccountByTin(rawTin: string): SignInDemoAccount | null {
  const digits = normalizeTin(rawTin).replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  return SIGN_IN_DEMO_ACCOUNTS.find((account) => account.tin === digits) ?? null;
}

export function resolveSignInAccountPayload(
  rawTin: string,
  selectedDemoAccountId: AccountType | null = null,
): ResolvedSignInAccountPayload {
  const cleanTin = normalizeTin(rawTin).replace(/\D/g, '');
  const matchedByTin = findDemoAccountByTin(cleanTin);
  if (matchedByTin) {
    if (matchedByTin.accountType === 'company') {
      return {
        accountType: 'company',
        taxpayerName: matchedByTin.displayName,
        companyTin: matchedByTin.tin,
        directorTin: matchedByTin.directorTin,
        companyId: matchedByTin.companyId,
      };
    }
    return {
      accountType: 'individual',
      taxpayerTin: matchedByTin.tin,
      taxpayerName: matchedByTin.displayName,
    };
  }

  if (selectedDemoAccountId === 'company') {
    return {
      accountType: 'company',
      companyTin: cleanTin || undefined,
    };
  }

  return {
    accountType: 'individual',
    taxpayerTin: cleanTin || undefined,
  };
}
