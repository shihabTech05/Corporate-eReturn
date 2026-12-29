import { ChangeDetectorRef, Component, ElementRef, NgZone, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { LanguageService } from '../../../core/state/language.service';
import { handleFocusTrapKeydown } from '../../../shared/utils/focus-trap';
import {
  getMaskedRegisteredPhone,
  isValidBdLocalMobile,
  validateMobileChange,
  validateOtpCode,
  validateSignUp,
  validateTinOnly,
  type AccountType,
  type AuthView,
} from './portal-auth.validation';
import { HERO_SLIDES, HERO_SLIDE_INTERVAL_MS, nextHeroSlideIndex, type HeroSlide } from './hero-slider';
import {
  isBottomRowService,
  orderServicesForLayout,
  type GridLayout,
  type PortalServiceId,
} from './portal-layout';
import { ServiceLineArtComponent } from './service-line-art.component';

type PortalLanguage = 'en' | 'bn';
type EntryPage = 'landing' | 'auth';
type DemoStep = 'form' | 'otp' | 'done';
type ServiceId = PortalServiceId;

interface PortalService {
  id: ServiceId;
  title: string;
  bnTitle: string;
  subtitle: string;
  bnSubtitle: string;
  href: string;
  tone: string;
  art: string;
}

interface PortalSlide {
  image: string;
  title: string;
  bnTitle: string;
  subtitle: string;
  bnSubtitle: string;
}

interface HelpEntry {
  en: string;
  bn: string;
  descriptionEn?: string;
  descriptionBn?: string;
  href?: string;
}

@Component({
  selector: 'er-portal-entry',
  standalone: true,
  imports: [FormsModule, ServiceLineArtComponent],
  templateUrl: './portal-entry.component.html',
  styleUrl: './portal-entry.component.scss',
})
export class PortalEntryComponent implements OnInit, OnDestroy {
  private readonly router = inject(Router);
  private readonly ngZone = inject(NgZone);
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly languageService = inject(LanguageService);

  @ViewChild('authChoiceDialog') private authChoiceDialog?: ElementRef<HTMLElement>;
  @ViewChild('biometricNoticeDialog') private biometricNoticeDialog?: ElementRef<HTMLElement>;
  @ViewChild('helpDrawer') private helpDrawer?: ElementRef<HTMLElement>;
  private lastDialogTrigger: HTMLElement | null = null;

  readonly services: PortalService[] = [
    {
      id: 'ereturn', title: 'eReturn', bnTitle: 'ই-রিটার্ন',
      subtitle: 'File your tax return', bnSubtitle: 'আয়কর রিটার্ন দাখিল করুন',
      href: '#', tone: 'blue', art: 'service-ereturn.svg',
    },
    {
      id: 'etin', title: 'eTIN', bnTitle: 'ই-টিআইএন',
      subtitle: 'Register as a taxpayer', bnSubtitle: 'করদাতা নিবন্ধন করুন',
      href: 'https://incometax.gov.bd/', tone: 'slate', art: 'service-etin.svg',
    },
    {
      id: 'psr', title: 'ReturnVerify / PSR', bnTitle: 'রিটার্ন যাচাই / পিএসআর',
      subtitle: 'Verify your return', bnSubtitle: 'রিটার্ন যাচাই করুন',
      href: 'https://etaxnbr.gov.bd/#/submission-verification',
      tone: 'violet', art: 'service-psr.svg',
    },
    {
      id: 'trms', title: 'TRMS', bnTitle: 'টিআরএমএস',
      subtitle: 'Tax representatives', bnSubtitle: 'কর প্রতিনিধি ব্যবস্থাপনা',
      href: 'https://trms.nbr.gov.bd/', tone: 'gold', art: 'service-trms.svg',
    },
    {
      id: 'etds', title: 'eTaxPayment (eTDS)', bnTitle: 'ই-ট্যাক্স পেমেন্ট (ই-টিডিএস)',
      subtitle: 'Manage source tax', bnSubtitle: 'উৎস কর পরিচালনা করুন',
      href: 'https://etds.gov.bd/login', tone: 'teal', art: 'service-etds.svg',
    },
    {
      id: 'etaxservice', title: 'eTaxService', bnTitle: 'ই-ট্যাক্স সার্ভিস',
      subtitle: 'Tax support team', bnSubtitle: 'কর সহায়তা দল',
      href: 'https://ticket.etaxnbr.gov.bd/', tone: 'taupe', art: 'service-support.svg',
    },
  ];

  readonly slides: PortalSlide[] = [
    {
      image: 'assets/images/slide_file_returns_1798484623815.jpg',
      title: 'File Returns Online', bnTitle: 'অনলাইনে রিটার্ন দাখিল করুন',
      subtitle: 'Review and prepare your income tax return from one unified portal.',
      bnSubtitle: 'একটি পোর্টাল থেকেই আপনার আয়কর রিটার্ন প্রস্তুত ও পর্যালোচনা করুন।',
    },
    {
      image: 'assets/images/slide_tax_certificate_1798484626109.jpg',
      title: 'Instant Tax Certificate', bnTitle: 'তাৎক্ষণিক কর সনদপত্র',
      subtitle: 'Access acknowledgements and proof of submission after filing.',
      bnSubtitle: 'রিটার্ন দাখিলের পর প্রাপ্তি স্বীকার ও দাখিলের প্রমাণ দেখুন।',
    },
    {
      image: 'assets/images/slide_mobile_security_1798484625683.jpg',
      title: 'Verified Mobile Security', bnTitle: 'যাচাইকৃত মোবাইল নিরাপত্তা',
      subtitle: 'Use a registered mobile number for taxpayer account access.',
      bnSubtitle: 'করদাতা অ্যাকাউন্ট ব্যবহারে নিবন্ধিত মোবাইল নম্বর ব্যবহার করুন।',
    },
  ];

  /** Unified editorial artwork for the sign-in carousel. */
  readonly officeLoginImages: readonly string[] = [
    'assets/images/slide_file_returns_1798484623815.jpg',
    'assets/images/slide_tax_certificate_1798484626109.jpg',
    'assets/images/slide_mobile_security_1798484625683.jpg',
  ];

  /** Context-specific banner illustrations for registration, mobile update, and recovery views. */
  readonly authPageBanners: Record<'individual' | 'company' | 'change-mobile' | 'forgot-password' | 'nrb', {
    image: string;
    titleEn: string;
    titleBn: string;
    subtitleEn: string;
    subtitleBn: string;
    points: readonly { icon: string; en: string; bn: string }[];
  }> = {
    individual: {
      image: 'assets/images/banner_register_individual_1798484625215.jpg',
      titleEn: 'Individual Account Setup',
      titleBn: 'ব্যক্তিগত অ্যাকাউন্ট নিবন্ধন',
      subtitleEn: 'Register securely using your 12-digit TIN and a biometric-verified mobile number.',
      subtitleBn: '১২ ডিজিটের টিআইএন ও বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর দিয়ে নিরাপদে নিবন্ধন করুন।',
      points: [
        { icon: 'bi-person-vcard', en: '12-digit eTIN verification', bn: '১২ ডিজিটের ই-টিআইএন যাচাই' },
        { icon: 'bi-shield-check', en: 'Biometric SIM & OTP activation', bn: 'বায়োমেট্রিক সিম ও ওটিপি যাচাই' },
      ],
    },
    company: {
      image: 'assets/images/banner_register_company_1798484628504.jpg',
      titleEn: 'Company Account Setup',
      titleBn: 'কোম্পানি অ্যাকাউন্ট নিবন্ধন',
      subtitleEn: "Verify your Company TIN alongside the authorized Director's TIN for unified corporate filing.",
      subtitleBn: 'কোম্পানি টিআইএন ও অনুমোদিত পরিচালকের টিআইএন দিয়ে কর্পোরেট অ্যাকাউন্ট চালু করুন।',
      points: [
        { icon: 'bi-building-check', en: 'Company & Director TIN check', bn: 'কোম্পানি ও পরিচালকের টিআইএন যাচাই' },
        { icon: 'bi-file-earmark-check', en: 'Unified corporate eReturn access', bn: 'একীভূত কর্পোরেট ই-রিটার্ন সেবা' },
      ],
    },
    'change-mobile': {
      image: 'assets/images/banner_change_mobile_1798484630211.jpg',
      titleEn: 'Update Your Mobile Number',
      titleBn: 'মোবাইল নম্বর হালনাগাদ করুন',
      subtitleEn: 'Switch to a new biometric-verified SIM securely with 6-digit OTP confirmation.',
      subtitleBn: '৬ ডিজিটের ওটিপি নিশ্চিতকরণের মাধ্যমে নতুন বায়োমেট্রিক যাচাইকৃত সিম যুক্ত করুন।',
      points: [
        { icon: 'bi-arrow-left-right', en: 'Seamless number transition', bn: 'সহজ ও নিরাপদ নম্বর পরিবর্তন' },
        { icon: 'bi-phone', en: 'Check SIM status via *16001#', bn: 'সিম যাচাই করতে *১৬০০১# ডায়াল করুন' },
      ],
    },
    'forgot-password': {
      image: 'assets/images/slide_mobile_security_1798484625683.jpg',
      titleEn: 'Recover Account Access',
      titleBn: 'অ্যাকাউন্ট প্রবেশাধিকার পুনরুদ্ধার',
      subtitleEn: 'Confirm your TIN and registered mobile number to reset your password safely.',
      subtitleBn: 'নিরাপদে পাসওয়ার্ড রিসেট করতে আপনার টিআইএন ও নিবন্ধিত মোবাইল নম্বর নিশ্চিত করুন।',
      points: [
        { icon: 'bi-key', en: 'OTP-verified recovery', bn: 'ওটিপি যাচাইকৃত পুনরুদ্ধার' },
        { icon: 'bi-shield-lock', en: 'Protected taxpayer credentials', bn: 'সুরক্ষিত করদাতা তথ্য' },
      ],
    },
    nrb: {
      image: 'assets/images/slide_file_returns_1798484623815.jpg',
      titleEn: 'Overseas Taxpayer Access',
      titleBn: 'প্রবাসী করদাতা সেবা',
      subtitleEn: 'Apply with email verification when a Bangladesh biometric SIM is unavailable abroad.',
      subtitleBn: 'বিদেশে বাংলাদেশি বায়োমেট্রিক সিম না থাকলে ইমেইল যাচাইয়ের মাধ্যমে আবেদন করুন।',
      points: [
        { icon: 'bi-envelope-check', en: 'Email-based verification', bn: 'ইমেইল ভিত্তিক যাচাইকরণ' },
        { icon: 'bi-globe2', en: 'Guided official NRB portal flow', bn: 'সরকারি এনআরবি পোর্টাল নির্দেশিকা' },
      ],
    },
  };

  readonly heroSlides: readonly HeroSlide[] = HERO_SLIDES;

  readonly helpResources: HelpEntry[] = [
    { en: 'FAQ', bn: 'প্রশ্নোত্তর (FAQ)', descriptionEn: 'Common questions and answers', descriptionBn: 'সাধারণ প্রশ্ন ও সমাধান', href: 'https://etaxnbr.gov.bd/#/faq' },
    { en: 'User Manual', bn: 'ইউজার ম্যানুয়াল', descriptionEn: 'Complete eReturn portal guide', descriptionBn: 'ই-রিটার্ন ব্যবহার নির্দেশিকা', href: 'https://etaxnbr.gov.bd/#/user-manual' },
    { en: 'Tax Certificate Manual', bn: 'কর সনদ ম্যানুয়াল', descriptionEn: 'Download verified certificates', descriptionBn: 'সনদ ডাউনলোড নিয়মাবলী', href: 'https://etaxnbr.gov.bd/#/tax-certificate-manual' },
    { en: 'Contact Us', bn: 'যোগাযোগ ও সহায়তা', descriptionEn: 'Support desk and helpline 16555', descriptionBn: 'সহায়তা ডেস্ক ও হেল্পলাইন ১৬৫৫৫', href: 'https://etaxnbr.gov.bd/#/auth/contact-us' },
    { en: 'NRB Registration Instructions', bn: 'এনআরবি বিশেষ নিবন্ধন নির্দেশিকা', descriptionEn: 'Email registration for NRBs', descriptionBn: 'প্রবাসীদের ইমেইল নিবন্ধন', href: 'https://etaxnbr.gov.bd/#/special-registration/instructions' },
    { en: 'NRB Password Reset Guide', bn: 'এনআরবি পাসওয়ার্ড রিসেট', descriptionEn: 'Recover access from abroad', descriptionBn: 'বিদেশ থেকে পাসওয়ার্ড উদ্ধার', href: 'https://etaxnbr.gov.bd/#/special-registration/password-reset-instructions' },
  ];

  readonly helpVideos: HelpEntry[] = [
    { en: 'How to Register', bn: 'কিভাবে নিবন্ধন করবেন', href: 'https://youtu.be/QlnXZugFAsw?si=0M6toLuJs8zs_BR2' },
    { en: 'How to File Tax Return', bn: 'রিটার্ন দাখিলের নিয়ম', href: 'https://youtu.be/y5k3bTqSCLo' },
    { en: 'How to Get Tax Certificate Online', bn: 'অনলাইনে কর সনদ সংগ্রহ', href: 'https://youtu.be/qw7lsDIklDM?si=B2Ri1hN_YBeq5QRr' },
  ];

  readonly helpFaqs = [
    { qEn: 'How do I check if my SIM is biometric verified?', aEn: 'Dial *16001# from your registered Bangladesh mobile number and follow the prompt to verify ownership against your NID.', qBn: 'আমার সিম বায়োমেট্রিক নিবন্ধিত কিনা কিভাবে জানব?', aBn: 'আপনার ফোন থেকে *16001# ডায়াল করে এনআইডির শেষ চারটি সংখ্যা দিয়ে যাচাই করুন।' },
    { qEn: 'Can I register without a Bangladesh mobile number?', aEn: 'Yes. Non-Resident Bangladeshis living abroad can apply via email using Special Registration for NRB.', qBn: 'বাংলাদেশি মোবাইল নম্বর ছাড়া কি নিবন্ধন করা যাবে?', aBn: 'হ্যাঁ, বিদেশে অবস্থানরত করদাতারা এনআরবি বিশেষ নিবন্ধনের মাধ্যমে ইমেইলে আবেদন করতে পারবেন।' },
    { qEn: 'What TIN format is accepted?', aEn: 'Enter your 12-digit eTIN number without spaces or hyphens.', qBn: 'কোন ফরম্যাটে টিআইএন নম্বর লিখতে হবে?', aBn: 'স্পেস বা হাইফেন ছাড়া আপনার ১২ ডিজিটের টিআইএন নম্বর লিখুন।' },
    { qEn: 'Who can I contact for technical support?', aEn: 'Call NBR Helpline 16555 or submit a request through eTaxService.', qBn: 'কারিগরি সহায়তার জন্য কোথায় যোগাযোগ করব?', aBn: 'এনবিআর হেল্পলাইন ১৬৫৫৫ নম্বরে কল করুন অথবা ই-ট্যাক্স সার্ভিসে অনুরোধ পাঠান।' },
  ];

  private readonly translations: Record<string, { en: string; bn: string }> = {
    taxpayerServices: { en: 'Taxpayer Services', bn: 'অনলাইন কর সেবা' },
    serviceCards: { en: 'NBR Taxpayer Service Portals', bn: 'এনবিআর অনলাইন কর সেবা পোর্টাল' },
    taxSupport: { en: 'Contact tax support', bn: 'কর সহায়তায় যোগাযোগ করুন' },
    helpLine: { en: 'Helpline 16555', bn: 'হেল্পলাইন ১৬৫৫৫' },
    registeredPrompt: { en: 'Are you registered in eReturn System?', bn: 'আপনি কি ই-রিটার্ন সিস্টেমে নিবন্ধিত?' },
    choosePath: { en: 'Please select an option below to proceed.', bn: 'এগিয়ে যেতে নিচের একটি বিকল্প নির্বাচন করুন।' },
    alreadyRegistered: { en: 'I am already registered', bn: 'আমি ইতিমধ্যে নিবন্ধিত' },
    notRegistered: { en: 'I am not yet registered', bn: 'আমি এখনো নিবন্ধিত নই' },
    close: { en: 'Close dialog', bn: 'ডায়ালগ বন্ধ করুন' },
    backPortal: { en: 'Back to Taxpayer Services', bn: 'কর সেবা পোর্টালে ফিরে যান' },
    signIn: { en: 'Sign in', bn: 'সাইন ইন করুন' },
    signInTitle: { en: 'Sign in to eReturn', bn: 'ই-রিটার্নে সাইন ইন করুন' },
    signInSub: { en: 'Sign in with your 12-digit TIN and password.', bn: 'আপনার ১২ ডিজিটের টিআইএন ও পাসওয়ার্ড দিয়ে সাইন ইন করুন।' },
    tinLabel: { en: "Taxpayer's Identification Number (TIN)", bn: 'করদাতা সনাক্তকরণ নম্বর (TIN)' },
    tinPlaceholder: { en: 'e.g. 160583923490', bn: '১২ ডিজিটের টিআইএন' },
    password: { en: 'Password', bn: 'পাসওয়ার্ড' },
    remember: { en: 'Remember me', bn: 'মনে রাখুন' },
    forgotPassword: { en: 'Forgot password?', bn: 'পাসওয়ার্ড ভুলে গেছেন?' },
    showPassword: { en: 'Show password', bn: 'পাসওয়ার্ড দেখুন' },
    hidePassword: { en: 'Hide password', bn: 'পাসওয়ার্ড লুকান' },
    noAccount: { en: "Don't have an account?", bn: 'অ্যাকাউন্ট নেই?' },
    register: { en: 'Register', bn: 'নিবন্ধন করুন' },
    changeMobile: { en: 'Change mobile number', bn: 'মোবাইল নম্বর পরিবর্তন করুন' },
    helpGuide: { en: 'Help & Guide', bn: 'সহায়তা ও নির্দেশিকা' },
    helpTitle: { en: 'Help & User Guide', bn: 'সহায়তা ও ব্যবহার নির্দেশিকা' },
    helpDescription: { en: 'Official tutorials and taxpayer assistance resources.', bn: 'সরকারি টিউটোরিয়াল ও করদাতা সহায়তার লিংক।' },
    helpRegister: { en: 'How to Register (Video)', bn: 'কীভাবে নিবন্ধন করবেন (ভিডিও)' },
    helpReturn: { en: 'How to File Tax Return (Video)', bn: 'কীভাবে আয়কর রিটার্ন দাখিল করবেন (ভিডিও)' },
    helpCertificate: { en: 'How to Get Tax Certificate Online (Video)', bn: 'অনলাইনে কর সনদ কীভাবে পাবেন (ভিডিও)' },
    helpNrb: { en: 'Special Registration for NRB', bn: 'প্রবাসীদের বিশেষ নিবন্ধন' },
    helpSupport: { en: 'FAQ & Contact Tax Support (16555)', bn: 'প্রশ্নোত্তর ও কর সহায়তা (১৬৫৫৫)' },
    forgotTitle: { en: 'Reset Password', bn: 'পাসওয়ার্ড রিসেট' },
    forgotTinDescription: { en: 'Enter your TIN to locate your registered phone.', bn: 'নিবন্ধিত ফোন খুঁজতে আপনার টিআইএন লিখুন।' },
    forgotMobileDescription: { en: 'Confirm your registered mobile number to send OTP.', bn: 'ওটিপি পাঠাতে নিবন্ধিত মোবাইল নম্বর নিশ্চিত করুন।' },
    forgotOtpDescription: { en: 'Enter the 6-digit OTP code sent to your phone.', bn: 'ফোনে পাঠানো ৬ ডিজিটের ওটিপি কোড লিখুন।' },
    resetNrb: { en: 'Reset Password for NRB', bn: 'প্রবাসীদের পাসওয়ার্ড রিসেট' },
    registeredMobile: { en: 'Registered Mobile Number', bn: 'নিবন্ধিত মোবাইল নম্বর' },
    sendOtp: { en: 'Send OTP', bn: 'ওটিপি পাঠান' },
    verifyOtp: { en: 'Verify OTP', bn: 'ওটিপি যাচাই করুন' },
    backSignIn: { en: 'Back to Sign in', bn: 'সাইন ইনে ফিরে যান' },
    signUpTitle: { en: 'Create an eReturn account', bn: 'ই-রিটার্ন অ্যাকাউন্ট তৈরি করুন' },
    signUpDescription: { en: 'Enter your TIN and biometric-verified mobile number.', bn: 'আপনার টিআইএন ও বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর দিন।' },
    accountType: { en: 'Account type', bn: 'অ্যাকাউন্টের ধরন' },
    individual: { en: 'Individual', bn: 'ব্যক্তিগত' },
    company: { en: 'Company', bn: 'কোম্পানি' },
    companyTin: { en: 'Company TIN', bn: 'কোম্পানি টিআইএন' },
    directorTin: { en: "Director's TIN", bn: 'পরিচালকের টিআইএন' },
    mobileNumber: { en: 'Mobile Number', bn: 'মোবাইল নম্বর' },
    registeredMobilePlaceholder: { en: 'e.g. 1712345678', bn: 'যেমন: ১৭১২৩৪৫৬৭৮' },
    verify: { en: 'Verify', bn: 'যাচাই করুন' },
    prototypeOtp: { en: 'Enter any 6-digit verification code to continue.', bn: 'এগিয়ে যেতে যেকোনো ৬ ডিজিটের যাচাইকরণ কোড লিখুন।' },
    confirmRegistration: { en: 'Confirm Registration', bn: 'নিবন্ধন নিশ্চিত করুন' },
    registrationDone: { en: 'Registration complete', bn: 'নিবন্ধন সম্পন্ন' },
    noAccountCreated: { en: 'Continue to the eReturn dashboard to begin preparing your return.', bn: 'আপনার রিটার্ন প্রস্তুত শুরু করতে ই-রিটার্ন ড্যাশবোর্ডে যান।' },
    continueDashboard: { en: 'Continue to dashboard', bn: 'ড্যাশবোর্ডে যান' },
    alreadyAccount: { en: 'Already registered?', bn: 'ইতিমধ্যে নিবন্ধিত?' },
    changeTitle: { en: 'Change Mobile Number', bn: 'মোবাইল নম্বর পরিবর্তন' },
    changeDescription: { en: 'Update your account with a new registered mobile number.', bn: 'নতুন নিবন্ধিত মোবাইল নম্বর দিয়ে আপনার অ্যাকাউন্ট আপডেট করুন।' },
    newMobile: { en: 'New Mobile Number', bn: 'নতুন মোবাইল নম্বর' },
    confirmNewMobile: { en: 'Confirm New Number', bn: 'নতুন নম্বর নিশ্চিত করুন' },
    noAccountChanged: { en: 'Your mobile number update has been recorded.', bn: 'আপনার মোবাইল নম্বর পরিবর্তনের অনুরোধ সম্পন্ন হয়েছে।' },
    nrbTitle: { en: 'Special Registration for NRB', bn: 'প্রবাসীদের বিশেষ নিবন্ধন' },
    nrbDescription: { en: 'For Non-Resident Bangladeshis without a local biometric SIM card.', bn: 'বাংলাদেশি বায়োমেট্রিক সিম ব্যবহার করতে অক্ষম প্রবাসী করদাতাদের জন্য।' },
    email: { en: 'Email Address', bn: 'ইমেইল ঠিকানা' },
    continueEmail: { en: 'Continue with Email Verification', bn: 'ইমেইল যাচাই চালিয়ে যান' },
    nrbReady: { en: 'Ready for Official NRB Application', bn: 'সরকারি প্রবাসী আবেদনের জন্য প্রস্তুত' },
    openOfficial: { en: 'Open Official NRB Portal', bn: 'সরকারি প্রবাসী পোর্টাল খুলুন' },
    officialInstructions: { en: 'Official instructions', bn: 'সরকারি নির্দেশিকা' },
    nrbCallout: { en: 'Apply using your email if you live abroad and cannot use a Bangladesh-registered mobile number.', bn: 'বিদেশে থাকলে এবং বাংলাদেশি নিবন্ধিত মোবাইল নম্বর ব্যবহার করতে না পারলে ইমেইলের মাধ্যমে আবেদন করুন।' },
    nrbButton: { en: 'Special Registration for NRB', bn: 'প্রবাসীদের বিশেষ নিবন্ধন' },
    noticeTitle: { en: 'Biometric SIM Verification Required', bn: 'বায়োমেট্রিক সিম যাচাই প্রয়োজন' },
    noticeIntro: { en: 'Before registration, check that your mobile number is biometrically verified.', bn: 'নিবন্ধনের আগে মোবাইল নম্বরটি বায়োমেট্রিকভাবে যাচাইকৃত কিনা পরীক্ষা করুন।' },
    noticeDial: { en: 'Dial *16001# from your phone to check the biometric registration status.', bn: 'বায়োমেট্রিক নিবন্ধনের অবস্থা জানতে ফোন থেকে *১৬০০১# ডায়াল করুন।' },
    faq: { en: 'FAQ & Support', bn: 'প্রশ্নোত্তর ও সহায়তা' },
    ok: { en: 'OK', bn: 'ঠিক আছে' },
    errorTin: { en: 'Enter a valid 12-digit TIN.', bn: 'সঠিক ১২ ডিজিটের টিআইএন লিখুন।' },
    errorPassword: { en: 'Enter a password with at least 6 characters.', bn: 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড লিখুন।' },
    errorMobile: { en: 'Enter a valid Bangladeshi mobile number (e.g. 1712345678).', bn: 'সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন 1712345678)।' },
    errorOtp: { en: 'Enter the 6-digit verification code.', bn: '৬ ডিজিটের যাচাইকরণ কোড লিখুন।' },
    errorEmail: { en: 'Enter a valid email address.', bn: 'সঠিক ইমেইল ঠিকানা লিখুন।' },
  };

  page: EntryPage = 'landing';
  language: PortalLanguage = this.languageService.lang();
  gridLayout: GridLayout = this.language === 'bn' ? 'equal' : 'bento';
  authView: AuthView = 'signin';
  authChoiceOpen = false;
  biometricNoticeOpen = false;
  helpOpen = false;
  showPassword = false;
  rememberMe = true;
  accountType: AccountType = 'individual';
  signupStep: DemoStep = 'form';
  changeStep: DemoStep = 'form';
  forgotStep: 1 | 2 | 3 = 1;
  carouselIndex = 0;
  carouselPlaying = true;
  readonly heroSlideIndex = signal(0);
  nrbSubmitted = false;
  helpSearch = '';
  helpOpenSection = 'workflow';

  signInTin = '';
  signInPassword = '';
  signUpTin = '';
  companyTinValue = '';
  directorTinValue = '';
  signUpMobile = '';
  forgotTin = '';
  forgotMobile = '';
  changeTin = '';
  changeMobileValue = '';
  nrbTin = '';
  nrbEmail = '';
  otpInput = '';
  errors: Record<string, string> = {};

  private carouselTimer?: number;
  private heroSliderTimer?: number;
  private readonly onHashChange = (): void => this.syncFromHash();

  ngOnInit(): void {
    this.language = this.languageService.lang();
    this.gridLayout = this.language === 'bn' ? 'equal' : 'bento';
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = this.language;
    }
    this.syncFromHash();
    this.startCarousel();
    this.startHeroSlider();
    window.addEventListener('hashchange', this.onHashChange);
  }

  ngOnDestroy(): void {
    window.removeEventListener('hashchange', this.onHashChange);
    if (this.carouselTimer !== undefined) window.clearInterval(this.carouselTimer);
    if (this.heroSliderTimer !== undefined) window.clearInterval(this.heroSliderTimer);
  }

  t(key: string): string {
    const item = this.translations[key];
    return item?.[this.language] ?? key;
  }

  visibleServices(): PortalService[] {
    return orderServicesForLayout(this.services, this.gridLayout);
  }

  serviceCardClass(service: PortalService): string {
    const base = `tp-service tp-service--${service.tone} tp-service--${service.id}`;
    if (this.gridLayout === 'equal') return `${base} tp-service--equal`;
    if (service.id === 'ereturn') return `${base} tp-service--lead`;
    if (
      this.gridLayout === 'stacked'
      || service.id === 'etin'
      || service.id === 'etds'
      || service.id === 'etaxservice'
    ) {
      const bottom = isBottomRowService(service.id, this.gridLayout) ? ' tp-service--bottom' : '';
      return `${base} tp-service--wide${bottom}`;
    }
    return `${base} tp-service--square`;
  }

  serviceArtClass(service: PortalService): string {
    if (this.gridLayout === 'equal') {
      const ereturnEqual = service.id === 'ereturn' ? ' tp-service-art--ereturn-equal' : '';
      return `tp-service-art tp-service-art--equal${ereturnEqual}`;
    }
    if (service.id === 'ereturn') return 'tp-service-art tp-service-art--lead';
    return `tp-service-art tp-service-art--${service.id}`;
  }

  serviceTitle(service: PortalService): string {
    return this.language === 'bn' ? service.bnTitle : service.title;
  }

  serviceSubtitle(service: PortalService): string {
    return this.language === 'bn' ? service.bnSubtitle : service.subtitle;
  }

  slideTitle(): string {
    const slide = this.slides[this.carouselIndex];
    return this.language === 'bn' ? slide.bnTitle : slide.title;
  }

  slideSubtitle(): string {
    const slide = this.slides[this.carouselIndex];
    return this.language === 'bn' ? slide.bnSubtitle : slide.subtitle;
  }

  activePageBanner() {
    if (this.authView === 'signup') {
      return this.authPageBanners[this.accountType];
    }
    if (this.authView === 'change-mobile') {
      return this.authPageBanners['change-mobile'];
    }
    if (this.authView === 'forgot-password') {
      return this.authPageBanners['forgot-password'];
    }
    return this.authPageBanners['nrb'];
  }

  activeBannerImage(): string {
    return this.activePageBanner().image;
  }

  activeBannerTitle(): string {
    const banner = this.activePageBanner();
    return this.language === 'bn' ? banner.titleBn : banner.titleEn;
  }

  activeBannerSubtitle(): string {
    const banner = this.activePageBanner();
    return this.language === 'bn' ? banner.subtitleBn : banner.subtitleEn;
  }

  activeBannerPoints(): readonly { icon: string; en: string; bn: string }[] {
    return this.activePageBanner().points;
  }

  toggleLanguage(): void {
    this.language = this.language === 'en' ? 'bn' : 'en';
    this.gridLayout = this.language === 'bn' ? 'equal' : 'bento';
    this.languageService.setLanguage(this.language);
  }

  activateStackedLayout(): void {
    this.gridLayout = 'stacked';
  }

  resetToDefaultLayout(event?: Event): void {
    event?.preventDefault();
    this.language = 'en';
    this.gridLayout = 'bento';
    this.languageService.setLanguage('en');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  activateService(event: MouseEvent, service: PortalService): void {
    if (service.id === 'ereturn') {
      event.preventDefault();
      this.rememberTrigger();
      this.authChoiceOpen = true;
      this.focusOverlay(() => this.authChoiceDialog?.nativeElement);
    }
  }

  chooseAuth(view: AuthView): void {
    this.authChoiceOpen = false;
    this.lastDialogTrigger = null;
    this.openAuth(view, false);
  }

  openAuth(view: AuthView, captureTrigger = true): void {
    this.authView = view;
    this.page = 'auth';
    this.errors = {};
    this.otpInput = '';
    this.nrbSubmitted = false;
    if (view === 'signup') {
      this.signupStep = 'form';
      if (captureTrigger) {
        this.rememberTrigger();
      } else {
        this.lastDialogTrigger = null;
      }
      this.biometricNoticeOpen = true;
      this.focusOverlay(() => this.biometricNoticeDialog?.nativeElement);
    }
    if (view === 'change-mobile') this.changeStep = 'form';
    if (view === 'forgot-password') this.forgotStep = 1;
    this.writeHash(view);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  backToPortal(): void {
    this.page = 'landing';
    this.authChoiceOpen = false;
    this.biometricNoticeOpen = false;
    this.helpOpen = false;
    this.lastDialogTrigger = null;
    if (window.location.hash) window.location.hash = '#/';
  }

  openBiometricNotice(): void {
    this.rememberTrigger();
    this.biometricNoticeOpen = true;
    this.focusOverlay(() => this.biometricNoticeDialog?.nativeElement);
  }

  closeNotice(): void {
    this.biometricNoticeOpen = false;
    this.restoreTriggerFocus();
  }

  closeHelp(): void {
    this.helpOpen = false;
    this.restoreTriggerFocus();
  }

  openHelp(): void {
    this.rememberTrigger();
    this.helpSearch = '';
    this.helpOpenSection = this.authView === 'signup' ? 'videos' : 'workflow';
    this.helpOpen = true;
    this.focusOverlay(() => this.helpDrawer?.nativeElement);
  }

  helpLabel(entry: HelpEntry): string {
    return this.language === 'bn' ? entry.bn : entry.en;
  }

  filteredHelp(entries: HelpEntry[]): HelpEntry[] {
    const query = this.helpSearch.trim().toLocaleLowerCase();
    if (!query) return entries;
    return entries.filter((entry) =>
      [entry.en, entry.bn, entry.descriptionEn ?? '', entry.descriptionBn ?? '']
        .some((value) => value.toLocaleLowerCase().includes(query)),
    );
  }

  filteredHelpFaqs(): typeof this.helpFaqs {
    const query = this.helpSearch.trim().toLocaleLowerCase();
    if (!query) return this.helpFaqs;
    return this.helpFaqs.filter((item) =>
      [item.qEn, item.aEn, item.qBn, item.aBn].some((value) => value.toLocaleLowerCase().includes(query)),
    );
  }

  helpPageLabel(): string {
    const labels: Record<AuthView, { en: string; bn: string }> = {
      signin: { en: 'Sign In', bn: 'সাইন ইন' },
      signup: { en: 'Sign Up', bn: 'নিবন্ধন' },
      'forgot-password': { en: 'Password Reset', bn: 'পাসওয়ার্ড রিসেট' },
      'change-mobile': { en: 'Change Mobile', bn: 'মোবাইল পরিবর্তন' },
      nrb: { en: 'NRB Access', bn: 'এনআরবি নিবন্ধন' },
    };
    return labels[this.authView][this.language];
  }

  helpSummary(): string {
    const guide: Record<AuthView, { en: string; bn: string }> = {
      signin: { en: 'Sign in with your 12-digit TIN and password to continue to the eReturn dashboard.', bn: 'ড্যাশবোর্ডে যেতে ১২ ডিজিটের টিআইএন ও পাসওয়ার্ড দিয়ে সাইন ইন করুন।' },
      signup: { en: 'Register as an individual or company with the required TIN and a biometric-verified mobile number.', bn: 'প্রয়োজনীয় টিআইএন ও বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর দিয়ে ব্যক্তি বা কোম্পানি হিসেবে নিবন্ধন করুন।' },
      'forgot-password': { en: 'Verify your TIN and registered mobile number, then enter the OTP to return to Sign in.', bn: 'টিআইএন ও নিবন্ধিত মোবাইল নম্বর যাচাই করে ওটিপি দিন, তারপর সাইন ইনে ফিরুন।' },
      'change-mobile': { en: 'Enter your TIN and new biometric-verified mobile number, then confirm the OTP.', bn: 'টিআইএন ও নতুন বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর লিখে ওটিপি নিশ্চিত করুন।' },
      nrb: { en: 'Non-Resident Bangladeshis can use email and the official NRB instructions to continue.', bn: 'প্রবাসী বাংলাদেশিরা ইমেইল ও সরকারি এনআরবি নির্দেশিকা ব্যবহার করে এগোতে পারেন।' },
    };
    return guide[this.authView][this.language];
  }

  helpSteps(): string[] {
    const guides: Record<AuthView, { en: string[]; bn: string[] }> = {
      signin: { en: ['Enter your 12-digit TIN and password.', 'Use Forgot password or Change mobile if you need account recovery.', 'Submit to continue to the existing eReturn dashboard.'], bn: ['১২ ডিজিটের টিআইএন ও পাসওয়ার্ড লিখুন।', 'অ্যাকাউন্ট পুনরুদ্ধারে পাসওয়ার্ড ভুলে গেলে বা মোবাইল পরিবর্তন বেছে নিন।', 'বিদ্যমান ই-রিটার্ন ড্যাশবোর্ডে যেতে জমা দিন।'] },
      signup: { en: ['Choose Individual or Company.', 'Enter the applicable TIN details and a registered mobile number.', 'Complete the verification steps shown on screen.'], bn: ['ব্যক্তিগত বা কোম্পানি নির্বাচন করুন।', 'প্রযোজ্য টিআইএন তথ্য ও নিবন্ধিত মোবাইল নম্বর লিখুন।', 'পর্দায় দেখানো যাচাই ধাপগুলো সম্পন্ন করুন।'] },
      'forgot-password': { en: ['Enter your TIN to locate the registered number.', 'Confirm the registered mobile number.', 'Enter the six-digit OTP and return to Sign in.'], bn: ['নিবন্ধিত নম্বর খুঁজতে টিআইএন লিখুন।', 'নিবন্ধিত মোবাইল নম্বর নিশ্চিত করুন।', 'ছয় ডিজিটের ওটিপি দিয়ে সাইন ইনে ফিরুন।'] },
      'change-mobile': { en: ['Check that the new SIM is biometric verified.', 'Enter your TIN and new mobile number.', 'Confirm the OTP for the new number.'], bn: ['নতুন সিম বায়োমেট্রিক যাচাইকৃত কিনা দেখুন।', 'টিআইএন ও নতুন মোবাইল নম্বর লিখুন।', 'নতুন নম্বরের ওটিপি নিশ্চিত করুন।'] },
      nrb: { en: ['Provide a valid TIN and active email address.', 'Continue to the official NRB registration instructions.', 'Follow the instructions on the official portal.'], bn: ['সঠিক টিআইএন ও সক্রিয় ইমেইল ঠিকানা দিন।', 'সরকারি এনআরবি নিবন্ধন নির্দেশিকায় এগিয়ে যান।', 'সরকারি পোর্টালের নির্দেশনা অনুসরণ করুন।'] },
    };
    return guides[this.authView][this.language];
  }

  closeAuthChoice(): void {
    this.authChoiceOpen = false;
    this.restoreTriggerFocus();
  }

  clearError(field: string): void {
    if (this.errors[field]) {
      const next = { ...this.errors };
      delete next[field];
      this.errors = next;
    }
  }

  submitSignIn(): void {
    this.errors = {};
    void this.router.navigateByUrl('/home');
  }

  continueToDashboard(): void {
    void this.router.navigateByUrl('/home');
  }

  submitSignUp(): void {
    if (this.signupStep === 'form') {
      const result = validateSignUp({
        accountType: this.accountType,
        tin: this.signUpTin,
        companyTin: this.companyTinValue,
        directorTin: this.directorTinValue,
        mobile: this.signUpMobile,
      });
      if (!result.valid) {
        this.errors = this.localizeErrors(result.errors);
        return;
      }
      this.errors = {};
      this.otpInput = '';
      this.signupStep = 'otp';
      return;
    }
    if (this.signupStep === 'otp') {
      const result = validateOtpCode(this.otpInput);
      if (!result.valid) {
        this.errors = this.localizeErrors(result.errors);
        return;
      }
      this.errors = {};
      this.signupStep = 'done';
    }
  }

  submitForgotPassword(): void {
    if (this.forgotStep === 1) {
      const result = validateTinOnly(this.forgotTin);
      if (!result.valid) {
        this.errors = this.localizeErrors(result.errors);
        return;
      }
      this.errors = {};
      this.forgotStep = 2;
      return;
    }
    if (this.forgotStep === 2) {
      if (!isValidBdLocalMobile(this.forgotMobile)) {
        this.errors = { mobile: this.t('errorMobile') };
        return;
      }
      this.errors = {};
      this.otpInput = '';
      this.forgotStep = 3;
      return;
    }
    const result = validateOtpCode(this.otpInput);
    if (!result.valid) {
      this.errors = this.localizeErrors(result.errors);
      return;
    }
    this.errors = {};
    this.openAuth('signin');
  }

  submitChangeMobile(): void {
    if (this.changeStep === 'form') {
      const result = validateMobileChange(this.changeTin, this.changeMobileValue);
      if (!result.valid) {
        this.errors = this.localizeErrors(result.errors);
        return;
      }
      this.errors = {};
      this.otpInput = '';
      this.changeStep = 'otp';
      return;
    }
    if (this.changeStep === 'otp') {
      const result = validateOtpCode(this.otpInput);
      if (!result.valid) {
        this.errors = this.localizeErrors(result.errors);
        return;
      }
      this.errors = {};
      this.changeStep = 'done';
    }
  }

  submitNrb(): void {
    const nextErrors: Record<string, string> = {};
    if (!validateTinOnly(this.nrbTin).valid) nextErrors['tin'] = this.t('errorTin');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.nrbEmail.trim())) {
      nextErrors['email'] = this.t('errorEmail');
    }
    this.errors = nextErrors;
    if (Object.keys(nextErrors).length === 0) this.nrbSubmitted = true;
  }

  maskedPhone(): string {
    return getMaskedRegisteredPhone(this.forgotTin);
  }

  setAccountType(type: AccountType): void {
    this.accountType = type;
    this.errors = {};
  }

  advanceSlide(direction: number): void {
    this.carouselIndex = (this.carouselIndex + direction + this.slides.length) % this.slides.length;
  }

  selectSlide(index: number): void {
    if (index >= 0 && index < this.slides.length) this.carouselIndex = index;
  }

  toggleCarousel(): void {
    this.carouselPlaying = !this.carouselPlaying;
    if (this.carouselPlaying) this.startCarousel();
    else if (this.carouselTimer !== undefined) window.clearInterval(this.carouselTimer);
  }

  closeOnEscape(event: KeyboardEvent): void {
    const activeDialog = this.getActiveOverlayElement();
    if (!activeDialog) return;

    if (event.key === 'Tab') {
      handleFocusTrapKeydown(event, activeDialog);
      return;
    }

    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (this.helpOpen) this.closeHelp();
    else if (this.biometricNoticeOpen) this.closeNotice();
    else if (this.authChoiceOpen) this.closeAuthChoice();
  }

  private getActiveOverlayElement(): HTMLElement | null {
    if (this.helpOpen) return this.helpDrawer?.nativeElement ?? null;
    if (this.biometricNoticeOpen) return this.biometricNoticeDialog?.nativeElement ?? null;
    if (this.authChoiceOpen) return this.authChoiceDialog?.nativeElement ?? null;
    return null;
  }

  private rememberTrigger(): void {
    this.lastDialogTrigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
  }

  private focusOverlay(getEl: () => HTMLElement | undefined): void {
    window.setTimeout(() => {
      this.cdr.detectChanges();
      getEl()?.focus();
    }, 0);
  }

  private restoreTriggerFocus(): void {
    const target = this.lastDialogTrigger;
    this.lastDialogTrigger = null;
    window.setTimeout(() => {
      if (target?.isConnected && !this.getActiveOverlayElement()) {
        target.focus();
        return;
      }
      this.focusAuthFallback();
    }, 0);
  }

  private focusAuthFallback(): void {
    if (this.page !== 'auth') {
      const lead = document.querySelector<HTMLElement>('button.tp-service--lead, a.tp-service--lead');
      lead?.focus();
      return;
    }
    const preferredIds =
      this.authView === 'signup'
        ? this.signupStep === 'otp'
          ? ['signup-otp']
          : this.accountType === 'company'
            ? ['signup-company-tin', 'signup-director-tin', 'signup-mobile']
            : ['signup-tin', 'signup-mobile']
        : this.authView === 'change-mobile'
          ? ['change-tin', 'change-otp']
          : this.authView === 'forgot-password'
            ? ['forgot-tin', 'forgot-mobile', 'forgot-otp']
            : this.authView === 'nrb'
              ? ['nrb-tin', 'nrb-email']
              : ['signin-tin', 'signin-password'];
    for (const id of preferredIds) {
      const el = document.getElementById(id);
      if (el instanceof HTMLElement && el.offsetParent !== null) {
        el.focus();
        return;
      }
    }
    const firstControl = document.querySelector<HTMLElement>(
      '.tp-auth-card input:not([disabled]), .tp-auth-card button:not([disabled]), .tp-auth-card a[href]',
    );
    firstControl?.focus();
  }

  private localizeErrors(errors: Record<string, string>): Record<string, string> {
    if (this.language === 'en') return errors;
    const translated: Record<string, string> = {};
    for (const key of Object.keys(errors)) {
      translated[key] = key === 'password' ? this.t('errorPassword')
        : key === 'mobile' ? this.t('errorMobile')
          : key === 'otp' ? this.t('errorOtp')
            : key === 'email' ? this.t('errorEmail') : this.t('errorTin');
    }
    return translated;
  }

  private startCarousel(): void {
    if (this.carouselTimer !== undefined) window.clearInterval(this.carouselTimer);
    this.carouselTimer = window.setInterval(() => {
      if (this.carouselPlaying) this.advanceSlide(1);
    }, 5500);
  }

  private startHeroSlider(): void {
    if (this.heroSliderTimer !== undefined) window.clearInterval(this.heroSliderTimer);
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    this.heroSliderTimer = window.setInterval(() => {
      if (this.page === 'landing') {
        this.ngZone.run(() => {
          this.heroSlideIndex.update((index) => nextHeroSlideIndex(index, this.heroSlides.length));
          this.cdr.detectChanges();
        });
      }
    }, HERO_SLIDE_INTERVAL_MS);
  }

  private writeHash(view: AuthView): void {
    const route: Record<AuthView, string> = {
      signin: 'sign-in', signup: 'sign-up', 'forgot-password': 'forgot-password',
      'change-mobile': 'change-mobile', nrb: 'nrb',
    };
    if (window.location.hash !== '#/' + route[view]) window.location.hash = '#/' + route[view];
  }

  private syncFromHash(): void {
    const route: Record<string, AuthView> = {
      '#/sign-in': 'signin', '#/sign-up': 'signup', '#/forgot-password': 'forgot-password',
      '#/change-mobile': 'change-mobile', '#/nrb': 'nrb',
    };
    const view = route[window.location.hash];
    if (view) {
      this.page = 'auth';
      this.authView = view;
      this.authChoiceOpen = false;
      if (view === 'signup') {
        this.lastDialogTrigger = null;
        this.biometricNoticeOpen = true;
        this.focusOverlay(() => this.biometricNoticeDialog?.nativeElement);
      }
    } else {
      this.page = 'landing';
    }
  }
}
