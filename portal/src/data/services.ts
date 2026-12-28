export type Language = 'en' | 'bn';

export type ServiceId =
  | 'etin'
  | 'ereturn'
  | 'psr'
  | 'trms'
  | 'etds'
  | 'etaxservice';

export interface NbrService {
  id: ServiceId;
  title: string;
  bnTitle: string;
  subtitle: string;
  bnSubtitle: string;
  href?: string;
  meta: string;
  bnMeta: string;
  bgClass: string;
  headingClass: string;
  subtitleClass: string;
  arrowClass: string;
  ringHoverClass: string;
  hoverBorderColor: string;
}

export const ERETURN_AUTH_URLS = {
  signIn: 'https://etaxnbr.gov.bd/#/auth/sign-in',
  signUp: 'https://etaxnbr.gov.bd/#/auth/sign-up',
  nrbInstructions: 'https://etaxnbr.gov.bd/#/special-registration/instructions',
  videoRegister: 'https://youtu.be/QlnXZugFAsw?si=0M6toLuJs8zs_BR2',
  videoFileReturn: 'https://youtu.be/y5k3bTqSCLo',
  videoCertificate: 'https://youtu.be/qw7lsDIklDM?si=B2Ri1hN_YBeq5QRr',
} as const;

export const NBR_SUPPORT_URL = 'https://ticket.etaxnbr.gov.bd/';

// Restrained theme-based surface tints derived directly from official NBR portals
export const NBR_SERVICES: NbrService[] = [
  {
    id: 'ereturn',
    title: 'eReturn',
    bnTitle: 'ই-রিটার্ন',
    subtitle: 'File your tax return',
    bnSubtitle: 'আয়কর রিটার্ন দাখিল করুন',
    meta: 'AY 2026–27 · Online Submission · Instant Acknowledgement',
    bnMeta: 'করবর্ষ ২০২৬–২৭ · অনলাইন দাখিল · তাৎক্ষণিক প্রাপ্তি স্বীকার',
    bgClass: 'bg-[#F1F6FC] border-[#D3E1F2]',
    headingClass: 'text-[#122D52]',
    subtitleClass: 'text-[#435E7E]',
    arrowClass: 'bg-white border border-[#CBDBEE] text-[#1A5FB4] group-hover:bg-[#1A5FB4] group-hover:border-[#1A5FB4] group-hover:text-white',
    ringHoverClass: 'focus-visible:ring-[#1A5FB4]',
    hoverBorderColor: 'rgba(26, 95, 180, 0.52)',
  },
  {
    id: 'psr',
    title: 'ReturnVerify / PSR',
    bnTitle: 'রিটার্ন যাচাই / পিএসআর',
    subtitle: 'Verify your return',
    bnSubtitle: 'রিটার্ন যাচাই করুন',
    href: 'https://etaxnbr.gov.bd/#/submission-verification',
    meta: 'Proof of Submission · Banks & Licensing',
    bnMeta: 'দাখিলের প্রমাণপত্র · ব্যাংক ও লাইসেন্স সেবা',
    bgClass: 'bg-[#F4F4FA] border-[#DCDDEC]',
    headingClass: 'text-[#212457]',
    subtitleClass: 'text-[#51557E]',
    arrowClass: 'bg-white border border-[#D4D6EA] text-[#3B4296] group-hover:bg-[#3B4296] group-hover:border-[#3B4296] group-hover:text-white',
    ringHoverClass: 'focus-visible:ring-[#3B4296]',
    hoverBorderColor: 'rgba(59, 66, 150, 0.5)',
  },
  {
    id: 'etin',
    title: 'eTIN',
    bnTitle: 'ই-টিআইএন',
    subtitle: 'Register as a taxpayer',
    bnSubtitle: 'করদাতা নিবন্ধন করুন',
    href: 'https://incometax.gov.bd/',
    meta: '12-Digit Taxpayer ID · NID Verified',
    bnMeta: '১২-ডিজিট করদাতা সনাক্তকরণ · এনআইডি যাচাইকৃত',
    bgClass: 'bg-[#F1F8F4] border-[#CFE3D7]',
    headingClass: 'text-[#0E3623]',
    subtitleClass: 'text-[#3F6351]',
    arrowClass: 'bg-white border border-[#C6DDD0] text-[#0E6B40] group-hover:bg-[#0E6B40] group-hover:border-[#0E6B40] group-hover:text-white',
    ringHoverClass: 'focus-visible:ring-[#0E6B40]',
    hoverBorderColor: 'rgba(14, 107, 64, 0.52)',
  },
  {
    id: 'trms',
    title: 'TRMS',
    bnTitle: 'টিআরএমএস',
    subtitle: 'Tax representatives',
    bnSubtitle: 'কর প্রতিনিধি ব্যবস্থাপনা',
    href: 'https://trms.nbr.gov.bd/',
    meta: 'ITP & CA Mandate · Representative Control',
    bnMeta: 'আইটিপি ও সিএ অনুমোদন · প্রতিনিধি নিয়ন্ত্রণ',
    bgClass: 'bg-[#F9F6F0] border-[#E4DDD0]',
    headingClass: 'text-[#3F2C0E]',
    subtitleClass: 'text-[#6B5A3F]',
    arrowClass: 'bg-white border border-[#DFD6C5] text-[#8C5A16] group-hover:bg-[#8C5A16] group-hover:border-[#8C5A16] group-hover:text-white',
    ringHoverClass: 'focus-visible:ring-[#8C5A16]',
    hoverBorderColor: 'rgba(140, 90, 22, 0.48)',
  },
  {
    id: 'etds',
    title: 'eTaxPayment (eTDS)',
    bnTitle: 'ই-ট্যাক্স পেমেন্ট (ই-টিডিএস)',
    subtitle: 'Manage source tax',
    bnSubtitle: 'উৎস কর পরিচালনা করুন',
    href: 'https://etds.gov.bd/login',
    meta: 'Automated Challan · Withholding Tax',
    bnMeta: 'স্বয়ংক্রিয় চালান · উৎসে কর কর্তন',
    bgClass: 'bg-[#F1F7F8] border-[#D2E3E6]',
    headingClass: 'text-[#113A42]',
    subtitleClass: 'text-[#43656C]',
    arrowClass: 'bg-white border border-[#C8DCE0] text-[#0D6472] group-hover:bg-[#0D6472] group-hover:border-[#0D6472] group-hover:text-white',
    ringHoverClass: 'focus-visible:ring-[#0D6472]',
    hoverBorderColor: 'rgba(13, 100, 114, 0.5)',
  },
  {
    id: 'etaxservice',
    title: 'eTaxService',
    bnTitle: 'ই-ট্যাক্স সার্ভিস',
    subtitle: 'Tax support team',
    bnSubtitle: 'কর সহায়তা দল',
    href: 'https://ticket.etaxnbr.gov.bd/',
    meta: 'NBR Help Desk · Circle & Zone Support',
    bnMeta: 'এনবিআর হেল্প ডেস্ক · সার্কেল ও জোন সহায়তা',
    bgClass: 'bg-[#F9F4F5] border-[#E5D8DB]',
    headingClass: 'text-[#431B26]',
    subtitleClass: 'text-[#6F4B55]',
    arrowClass: 'bg-white border border-[#E0CFD3] text-[#883047] group-hover:bg-[#883047] group-hover:border-[#883047] group-hover:text-white',
    ringHoverClass: 'focus-visible:ring-[#883047]',
    hoverBorderColor: 'rgba(136, 48, 71, 0.48)',
  },
];

export interface TrsRepresentative {
  id: string;
  name: string;
  designation: string;
  licenseNo: string;
  zone: string;
  status: 'Active' | 'Pending Renewal';
}

export const DEMO_REPRESENTATIVES: TrsRepresentative[] = [
  {
    id: 'rep-1',
    name: 'Kamrul Hasan, ITP',
    designation: 'Income Tax Practitioner',
    licenseNo: 'NBR-ITP-2019-4410',
    zone: 'Dhaka Taxes Zone-02',
    status: 'Active',
  },
  {
    id: 'rep-2',
    name: 'Farhana Yasmin, FCA',
    designation: 'Fellow Chartered Accountant',
    licenseNo: 'ICAB-FCA-1182',
    zone: 'Dhaka Taxes Zone-06',
    status: 'Active',
  },
  {
    id: 'rep-3',
    name: 'Tanvir Ahmed, Advocate',
    designation: 'Tax Counsel',
    licenseNo: 'BAR-TAX-3094',
    zone: 'Chattogram Taxes Zone-01',
    status: 'Active',
  },
];

export const TDS_SECTION_RATES = [
  { code: 'Sec 86', label: 'Salaries & Allowances (Average Rate)', rate: 10 },
  { code: 'Sec 89', label: 'Contractors & Suppliers (Supply of Goods)', rate: 5 },
  { code: 'Sec 90', label: 'Professional & Technical Consultancy Fees', rate: 10 },
  { code: 'Sec 109', label: 'House Property Rent Deduction', rate: 5 },
  { code: 'Sec 102', label: 'Bank Interest & Savings Profit', rate: 10 },
];
