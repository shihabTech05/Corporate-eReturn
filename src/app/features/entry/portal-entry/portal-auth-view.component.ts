import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
  HostListener,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  OnInit,
  Output,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  AssessmentStepNavComponent,
  type AssessmentStepNavItem,
} from '../../../shared/components/assessment-step-nav/assessment-step-nav.component';
import { AppButtonComponent } from '../../../shared/components/app-button/app-button.component';
import { DigitBoxInputComponent } from '../../../shared/components/digit-box-input/digit-box-input.component';
import { handleFocusTrapKeydown } from '../../../shared/utils/focus-trap';
import {
  OTP_COUNTDOWN_SECONDS,
  formatOtpCountdown,
  getMaskedRegisteredPhone,
  isValidBdLocalMobile,
  validateMobileChange,
  validateOtpCode,
  validateSignUp,
  validateTinOnly,
  type AccountType,
  type AuthView,
} from './portal-auth.validation';
import {
  SIGN_IN_DEMO_ACCOUNTS,
  findDemoAccountByTin,
  resolveSignInAccountPayload,
  type SignInDemoAccount,
} from './portal-demo-accounts.rules';

type PortalLanguage = 'en' | 'bn';
type SignupStep = 1 | 2 | 3;
type ChangeMobileStep = 1 | 2;
type CompletionModalKind = 'signup' | 'change-mobile' | null;

interface PortalSlide {
  image: string;
  title: string;
  bnTitle: string;
  subtitle: string;
  bnSubtitle: string;
}

export interface AuthContinuePayload {
  readonly accountType: AccountType;
  readonly taxpayerTin?: string;
  readonly taxpayerName?: string;
  readonly companyTin?: string;
  readonly directorTin?: string;
  readonly companyId?: string;
}

@Component({
  selector: 'er-portal-auth-view',
  standalone: true,
  imports: [FormsModule, AppButtonComponent, AssessmentStepNavComponent, DigitBoxInputComponent],
  templateUrl: './portal-auth-view.component.html',
  styleUrl: './portal-auth-view.component.scss',
})
export class PortalAuthViewComponent implements OnInit, OnChanges, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);

  @ViewChild('completionModalDialog') private completionModalDialog?: ElementRef<HTMLElement>;
  @ViewChild('signInTinPicker') private signInTinPicker?: ElementRef<HTMLElement>;

  @Input({ required: true }) language: PortalLanguage = 'en';
  @Input({ required: true }) authView: AuthView = 'signin';

  @Output() backPortal = new EventEmitter<void>();
  @Output() toggleLanguageRequested = new EventEmitter<void>();
  @Output() authViewSelected = new EventEmitter<AuthView>();
  @Output() helpRequested = new EventEmitter<void>();
  @Output() continueDashboard = new EventEmitter<AuthContinuePayload>();

  readonly slides: PortalSlide[] = [
    {
      image: 'assets/images/slide_file_returns_1798595192140.jpg',
      title: 'File Returns Online',
      bnTitle: 'অনলাইনে রিটার্ন দাখিল করুন',
      subtitle: 'Prepare and submit your income tax return from one portal.',
      bnSubtitle: 'একটি পোর্টাল থেকেই আপনার আয়কর রিটার্ন প্রস্তুত ও দাখিল করুন।',
    },
    {
      image: 'assets/images/slide_tax_certificate_1798595192864.jpg',
      title: 'Instant Tax Certificate',
      bnTitle: 'তাৎক্ষণিক কর সনদপত্র',
      subtitle: 'Download acknowledgements and proof of submission anytime.',
      bnSubtitle: 'রিটার্ন দাখিলের পর প্রাপ্তি স্বীকার ও সনদপত্র ডাউনলোড করুন।',
    },
    {
      image: 'assets/images/slide_mobile_security_1798595193108.jpg',
      title: 'Verified Mobile Security',
      bnTitle: 'যাচাইকৃত মোবাইল নিরাপত্তা',
      subtitle: 'Protect taxpayer access with a biometric-verified SIM.',
      bnSubtitle: 'বায়োমেট্রিক যাচাইকৃত সিমের মাধ্যমে আপনার অ্যাকাউন্ট সুরক্ষিত রাখুন।',
    },
  ];

  readonly officeLoginImages: readonly string[] = [
    'assets/images/slide_file_returns_1798595192140.jpg',
    'assets/images/slide_tax_certificate_1798595192864.jpg',
    'assets/images/slide_mobile_security_1798595193108.jpg',
  ];

  readonly authPageBanners: Record<'individual' | 'company' | 'change-mobile' | 'forgot-password' | 'nrb', {
    image: string;
    titleEn: string;
    titleBn: string;
    subtitleEn: string;
    subtitleBn: string;
  }> = {
    individual: {
      image: 'assets/images/banner_register_individual_1798595194407.jpg',
      titleEn: 'Individual Account Setup',
      titleBn: 'ব্যক্তিগত অ্যাকাউন্ট নিবন্ধন',
      subtitleEn: 'Register with your 12-digit eTIN and verified local SIM.',
      subtitleBn: '১২ ডিজিটের ই-টিআইএন ও যাচাইকৃত মোবাইল নম্বর দিয়ে নিবন্ধন করুন।',
    },
    company: {
      image: 'assets/images/banner_register_company_1798595193673.jpg',
      titleEn: 'Company Account Setup',
      titleBn: 'কোম্পানি অ্যাকাউন্ট নিবন্ধন',
      subtitleEn: "Verify Company TIN and authorized Director's TIN together.",
      subtitleBn: 'কোম্পানি টিআইএন ও পরিচালকের টিআইএন দিয়ে কর্পোরেট নিবন্ধন করুন।',
    },
    'change-mobile': {
      image: 'assets/images/banner_change_mobile_1798595195148.jpg',
      titleEn: 'Update Mobile Number',
      titleBn: 'মোবাইল নম্বর হালনাগাদ',
      subtitleEn: 'Switch to a new biometric SIM via 6-digit OTP.',
      subtitleBn: '৬ ডিজিটের ওটিপি নিশ্চিত করে নতুন মোবাইল নম্বর যুক্ত করুন।',
    },
    'forgot-password': {
      image: 'assets/images/slide_mobile_security_1798595193108.jpg',
      titleEn: 'Recover Account Access',
      titleBn: 'পাসওয়ার্ড পুনরুদ্ধার',
      subtitleEn: 'Reset credentials safely with TIN and mobile verification.',
      subtitleBn: 'টিআইএন ও মোবাইল নম্বর যাচাই করে পাসওয়ার্ড রিসেট করুন।',
    },
    nrb: {
      image: 'assets/images/slide_tax_certificate_1798595192864.jpg',
      titleEn: 'Overseas Taxpayer Access',
      titleBn: 'প্রবাসী করদাতা সেবা',
      subtitleEn: 'Apply via email verification when residing abroad.',
      subtitleBn: 'বিদেশে থাকলে ইমেইল যাচাইয়ের মাধ্যমে আবেদন করুন।',
    },
  };

  private readonly translations: Record<string, { en: string; bn: string }> = {
    backPortal: { en: 'Back', bn: 'ফিরে যান' },
    signIn: { en: 'Login', bn: 'লগইন' },
    signInTitle: { en: 'Login to eReturn', bn: 'ই-রিটার্নে লগইন' },
    tinLabel: { en: "Taxpayer's Identification Number (TIN)", bn: 'টিআইএন নম্বর (TIN)' },
    selectAccountPrompt: { en: 'Select an account to login', bn: 'লগইন করতে অ্যাকাউন্ট নির্বাচন করুন' },
    password: { en: 'Password', bn: 'পাসওয়ার্ড' },
    remember: { en: 'Remember me', bn: 'মনে রাখুন' },
    forgotPassword: { en: 'Forgot password?', bn: 'পাসওয়ার্ড ভুলে গেছেন?' },
    showPassword: { en: 'Show password', bn: 'পাসওয়ার্ড দেখুন' },
    hidePassword: { en: 'Hide password', bn: 'পাসওয়ার্ড লুকান' },
    noAccount: { en: "Don't have an account?", bn: 'অ্যাকাউন্ট নেই?' },
    register: { en: 'Register', bn: 'নিবন্ধন করুন' },
    changeMobile: { en: 'Change mobile number', bn: 'মোবাইল নম্বর পরিবর্তন' },
    helpGuide: { en: 'Help & Guide', bn: 'সহায়তা' },
    forgotTitle: { en: 'Reset Password', bn: 'পাসওয়ার্ড রিসেট' },
    forgotTinDescription: { en: 'Enter your 12-digit TIN.', bn: 'আপনার ১২ ডিজিটের টিআইএন লিখুন।' },
    forgotMobileDescription: { en: 'Confirm your registered mobile number.', bn: 'নিবন্ধিত মোবাইল নম্বর নিশ্চিত করুন।' },
    forgotOtpDescription: { en: 'Enter the 6-digit verification code.', bn: '৬ ডিজিটের যাচাইকরণ কোড লিখুন।' },
    resetNrb: { en: 'Reset Password for NRB', bn: 'প্রবাসীদের পাসওয়ার্ড রিসেট' },
    registeredMobile: { en: 'Registered Mobile Number', bn: 'নিবন্ধিত মোবাইল নম্বর' },
    sendOtp: { en: 'Send OTP', bn: 'ওটিপি পাঠান' },
    verifyOtp: { en: 'Verify OTP', bn: 'ওটিপি যাচাই' },
    backSignIn: { en: 'Back to Login', bn: 'লগইনে ফিরুন' },
    signUpTitle: { en: 'Create an eReturn account', bn: 'ই-রিটার্ন অ্যাকাউন্ট তৈরি করুন' },
    signupHowPrompt: { en: 'Account type', bn: 'অ্যাকাউন্টের ধরন' },
    individualDesc: { en: 'Personal eTIN', bn: 'ব্যক্তিগত ই-টিআইএন' },
    companyDesc: { en: 'Corporate eTIN', bn: 'কোম্পানি ও পরিচালক' },
    accountType: { en: 'Account type', bn: 'অ্যাকাউন্টের ধরন' },
    individual: { en: 'Individual', bn: 'ব্যক্তিগত' },
    company: { en: 'Company', bn: 'কোম্পানি' },
    companyTin: { en: 'Company TIN', bn: 'কোম্পানি টিআইএন' },
    directorTin: { en: "Director's TIN", bn: 'পরিচালকের টিআইএন' },
    mobileNumber: { en: 'Mobile Number', bn: 'মোবাইল নম্বর' },
    registeredMobilePlaceholder: { en: 'e.g. 1712345678', bn: 'যেমন: ১৭১২৩৪৫৬৭৮' },
    verify: { en: 'Verify', bn: 'যাচাই করুন' },
    continueBtn: { en: 'Continue', bn: 'পরবর্তী' },
    otpHint: { en: 'Enter the 6-digit code sent to your phone.', bn: 'ফোনে পাঠানো ৬ ডিজিটের কোডটি লিখুন।' },
    otpTimerWait: { en: 'Resend in', bn: 'পুনরায় পাঠান' },
    otpExpiredPrompt: { en: 'Code expired?', bn: 'কোড পাননি?' },
    resendOtp: { en: 'Resend OTP', bn: 'পুনরায় ওটিপি পাঠান' },
    otpResentMsg: { en: 'New verification code sent.', bn: 'নতুন কোড পাঠানো হয়েছে।' },
    confirmRegistration: { en: 'Confirm Registration', bn: 'নিবন্ধন নিশ্চিত করুন' },
    registrationDone: { en: 'Registration complete', bn: 'নিবন্ধন সম্পন্ন' },
    noAccountCreated: { en: 'Continue to the eReturn dashboard to begin preparing your return.', bn: 'রিটার্ন প্রস্তুত করতে ই-রিটার্ন ড্যাশবোর্ডে যান।' },
    continueDashboard: { en: 'Continue to dashboard', bn: 'ড্যাশবোর্ডে যান' },
    alreadyAccount: { en: 'Already registered?', bn: 'ইতিমধ্যে নিবন্ধিত?' },
    changeTitle: { en: 'Change Mobile Number', bn: 'মোবাইল নম্বর পরিবর্তন' },
    newMobile: { en: 'New Mobile Number', bn: 'নতুন মোবাইল নম্বর' },
    confirmNewMobile: { en: 'Confirm New Number', bn: 'নতুন নম্বর নিশ্চিত করুন' },
    mobileUpdatedTitle: { en: 'Mobile number updated', bn: 'মোবাইল নম্বর হালনাগাদ সম্পন্ন' },
    noAccountChanged: { en: 'Your account has been updated with the new mobile number.', bn: 'আপনার অ্যাকাউন্টে নতুন মোবাইল নম্বর যুক্ত হয়েছে।' },
    nrbTitle: { en: 'Special Registration for NRB', bn: 'প্রবাসীদের বিশেষ নিবন্ধন' },
    email: { en: 'Email Address', bn: 'ইমেইল ঠিকানা' },
    continueEmail: { en: 'Continue with Email', bn: 'ইমেইল দিয়ে এগিয়ে যান' },
    nrbReady: { en: 'Ready for NRB Application', bn: 'প্রবাসী আবেদনের জন্য প্রস্তুত' },
    openOfficial: { en: 'Open Official NRB Portal', bn: 'সরকারি প্রবাসী পোর্টাল খুলুন' },
    officialInstructions: { en: 'Official instructions', bn: 'সরকারি নির্দেশিকা' },
    nrbCallout: { en: 'Living abroad without a Bangladesh SIM?', bn: 'বিদেশে আছেন ও লোকাল সিম নেই?' },
    nrbButton: { en: 'Special Registration for NRB', bn: 'প্রবাসীদের বিশেষ নিবন্ধন' },
    errorTin: { en: 'Enter a valid 12-digit TIN.', bn: 'সঠিক ১২ ডিজিটের টিআইএন লিখুন।' },
    errorPassword: { en: 'Enter a password with at least 6 characters.', bn: 'কমপক্ষে ৬ অক্ষরের পাসওয়ার্ড লিখুন।' },
    errorMobile: { en: 'Enter a valid Bangladeshi mobile number (e.g. 1712345678).', bn: 'সঠিক বাংলাদেশি মোবাইল নম্বর লিখুন (যেমন 1712345678)।' },
    errorOtp: { en: 'Enter the 6-digit verification code.', bn: '৬ ডিজিটের যাচাইকরণ কোড লিখুন।' },
    errorEmail: { en: 'Enter a valid email address.', bn: 'সঠিক ইমেইল ঠিকানা লিখুন।' },
  };

  readonly demoAccounts: readonly SignInDemoAccount[] = SIGN_IN_DEMO_ACCOUNTS;

  showPassword = false;
  rememberMe = true;
  accountType: AccountType = 'individual';
  tinDropdownOpen = false;
  selectedDemoAccountId: AccountType | null = null;
  signupStep: SignupStep = 1;
  changeStep: ChangeMobileStep = 1;
  forgotStep: 1 | 2 | 3 = 1;
  carouselIndex = 0;
  carouselPlaying = true;
  nrbSubmitted = false;
  completionModal: CompletionModalKind = null;

  otpSecondsRemaining = OTP_COUNTDOWN_SECONDS;
  otpResentNotice = false;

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
  private otpTimer?: number;
  private lastModalTrigger: HTMLElement | null = null;

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.tinDropdownOpen) return;
    const target = event.target as Node | null;
    const picker = this.signInTinPicker?.nativeElement;
    if (target && picker && !picker.contains(target)) {
      this.tinDropdownOpen = false;
    }
  }

  ngOnInit(): void {
    this.startCarousel();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['authView']) {
      this.resetViewState();
    }
  }

  ngOnDestroy(): void {
    if (this.carouselTimer !== undefined) window.clearInterval(this.carouselTimer);
    this.stopOtpTimer();
  }

  resetViewState(): void {
    this.errors = {};
    this.otpInput = '';
    this.nrbSubmitted = false;
    this.completionModal = null;
    this.otpResentNotice = false;
    this.tinDropdownOpen = false;
    this.stopOtpTimer();
    if (this.authView === 'signup') this.signupStep = 1;
    if (this.authView === 'change-mobile') this.changeStep = 1;
    if (this.authView === 'forgot-password') this.forgotStep = 1;
  }

  t(key: string): string {
    const item = this.translations[key];
    return item?.[this.language] ?? key;
  }

  signupStepItems(): readonly AssessmentStepNavItem[] {
    if (this.language === 'bn') {
      return [
        { step: 1, label: 'ধরন', ariaLabel: 'ধাপ ১: ধরন' },
        { step: 2, label: 'তথ্য', ariaLabel: 'ধাপ ২: তথ্য' },
        { step: 3, label: 'যাচাই', ariaLabel: 'ধাপ ৩: যাচাই' },
      ];
    }
    return [
      { step: 1, label: 'Account', ariaLabel: 'Step 1: Account' },
      { step: 2, label: 'Details', ariaLabel: 'Step 2: Details' },
      { step: 3, label: 'Verify', ariaLabel: 'Step 3: Verify' },
    ];
  }

  changeStepItems(): readonly AssessmentStepNavItem[] {
    if (this.language === 'bn') {
      return [
        { step: 1, label: 'তথ্য', ariaLabel: 'ধাপ ১: তথ্য' },
        { step: 2, label: 'যাচাই', ariaLabel: 'ধাপ ২: যাচাই' },
      ];
    }
    return [
      { step: 1, label: 'Details', ariaLabel: 'Step 1: Details' },
      { step: 2, label: 'Verify', ariaLabel: 'Step 2: Verify' },
    ];
  }

  currentHeadingTitle(): string {
    switch (this.authView) {
      case 'signin':
        return this.t('signInTitle');
      case 'signup':
        return this.t('signUpTitle');
      case 'change-mobile':
        return this.t('changeTitle');
      case 'forgot-password':
        return this.t('forgotTitle');
      case 'nrb':
        return this.t('nrbTitle');
    }
  }

  currentHeadingSubtitle(): string | null {
    if (this.authView === 'forgot-password') {
      if (this.forgotStep === 1) return this.t('forgotTinDescription');
      if (this.forgotStep === 2) return this.t('forgotMobileDescription');
      return this.t('forgotOtpDescription');
    }
    return null;
  }

  cardBackLabel(): string {
    if (this.authView === 'signin') {
      return this.language === 'bn' ? 'পোর্টালে ফিরে যান' : 'Back to Portal';
    }
    if (this.authView === 'signup') {
      if (this.signupStep === 3) return this.language === 'bn' ? 'তথ্য ধাপে ফিরুন' : 'Back to details';
      if (this.signupStep === 2) return this.language === 'bn' ? 'আগের ধাপে ফিরুন' : 'Back to account type';
      return this.t('backSignIn');
    }
    if (this.authView === 'change-mobile') {
      if (this.changeStep === 2) return this.language === 'bn' ? 'তথ্য ধাপে ফিরুন' : 'Back to details';
      return this.t('backSignIn');
    }
    if (this.authView === 'forgot-password') {
      if (this.forgotStep > 1) return this.language === 'bn' ? 'আগের ধাপে ফিরুন' : 'Back to previous step';
      return this.t('backSignIn');
    }
    if (this.nrbSubmitted) {
      return this.language === 'bn' ? 'আগের ধাপে ফিরুন' : 'Back to NRB form';
    }
    return this.t('backSignIn');
  }

  handleCardBack(): void {
    this.errors = {};
    this.otpResentNotice = false;
    if (this.authView === 'signin') {
      this.backPortal.emit();
      return;
    }
    if (this.authView === 'signup') {
      this.stopOtpTimer();
      if (this.signupStep === 3) {
        this.signupStep = 2;
        return;
      }
      if (this.signupStep === 2) {
        this.signupStep = 1;
        return;
      }
      this.authViewSelected.emit('signin');
      return;
    }
    if (this.authView === 'change-mobile') {
      this.stopOtpTimer();
      if (this.changeStep === 2) {
        this.changeStep = 1;
        return;
      }
      this.authViewSelected.emit('signin');
      return;
    }
    if (this.authView === 'forgot-password') {
      this.stopOtpTimer();
      if (this.forgotStep === 3) {
        this.forgotStep = 2;
        return;
      }
      if (this.forgotStep === 2) {
        this.forgotStep = 1;
        return;
      }
      this.authViewSelected.emit('signin');
      return;
    }
    if (this.nrbSubmitted) {
      this.nrbSubmitted = false;
      return;
    }
    this.authViewSelected.emit('signin');
  }

  formattedOtpCountdown(): string {
    return formatOtpCountdown(this.otpSecondsRemaining);
  }

  selectSignupStep(step: number): void {
    if (step === this.signupStep) return;
    if (step === 1) {
      this.stopOtpTimer();
      this.errors = {};
      this.signupStep = 1;
      return;
    }
    if (step === 2) {
      this.stopOtpTimer();
      this.errors = {};
      this.signupStep = 2;
      return;
    }
    if (step === 3) {
      if (this.signupStep === 1) {
        this.errors = {};
        this.signupStep = 2;
        return;
      }
      this.submitSignUp();
    }
  }

  selectChangeStep(step: number): void {
    if (step === this.changeStep) return;
    if (step === 1) {
      this.stopOtpTimer();
      this.errors = {};
      this.changeStep = 1;
      return;
    }
    if (step === 2) {
      this.submitChangeMobile();
    }
  }

  advanceFromAccountType(): void {
    this.errors = {};
    this.signupStep = 2;
    this.cdr.detectChanges();
    window.setTimeout(() => {
      const targetId = this.accountType === 'company' ? 'signup-company-tin' : 'signup-tin';
      document.getElementById(targetId)?.focus();
    }, 0);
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
    if (this.authView === 'signup') return this.authPageBanners[this.accountType];
    if (this.authView === 'change-mobile') return this.authPageBanners['change-mobile'];
    if (this.authView === 'forgot-password') return this.authPageBanners['forgot-password'];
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

  onTinValueChange(
    field: 'signInTin' | 'signUpTin' | 'companyTinValue' | 'directorTinValue' | 'forgotTin' | 'changeTin' | 'nrbTin',
    errorKey: string,
    value: string,
  ): void {
    this[field] = value;
    this.clearError(errorKey);
  }

  clearError(field: string): void {
    if (this.errors[field]) {
      const next = { ...this.errors };
      delete next[field];
      this.errors = next;
    }
  }

  openTinDropdown(): void {
    if (this.authView !== 'signin') return;
    this.tinDropdownOpen = true;
  }

  selectDemoAccount(account: SignInDemoAccount): void {
    this.selectedDemoAccountId = account.id;
    this.accountType = account.accountType;
    this.signInTin = account.tin;
    this.signInPassword = account.demoPassword;
    this.errors = {};
    this.tinDropdownOpen = false;
    this.cdr.detectChanges();
  }

  onSignInTinChange(value: string): void {
    this.signInTin = value;
    this.clearError('tin');
    const matched = findDemoAccountByTin(value);
    if (matched) {
      this.selectedDemoAccountId = matched.id;
      this.accountType = matched.accountType;
    } else {
      this.selectedDemoAccountId = null;
      this.accountType = 'individual';
    }
    if (value.length > 0) {
      this.tinDropdownOpen = false;
    }
  }

  onTinPickerFocusOut(event: FocusEvent): void {
    const picker = this.signInTinPicker?.nativeElement;
    const nextTarget = event.relatedTarget as Node | null;
    if (picker && (!nextTarget || !picker.contains(nextTarget))) {
      this.tinDropdownOpen = false;
    }
  }

  onTinPickerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.tinDropdownOpen) {
      event.preventDefault();
      event.stopPropagation();
      this.tinDropdownOpen = false;
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const picker = this.signInTinPicker?.nativeElement;
      if (!picker) return;
      if (!this.tinDropdownOpen) {
        event.preventDefault();
        this.tinDropdownOpen = true;
        this.cdr.detectChanges();
        const firstOption = picker.querySelector<HTMLButtonElement>('.tp-tin-option');
        firstOption?.focus();
        return;
      }
      const options = Array.from(picker.querySelectorAll<HTMLButtonElement>('.tp-tin-option'));
      if (!options.length) return;
      const activeIdx = options.indexOf(document.activeElement as HTMLButtonElement);
      if (activeIdx >= 0 || event.key === 'ArrowDown') {
        event.preventDefault();
        const delta = event.key === 'ArrowDown' ? 1 : -1;
        const nextIdx = activeIdx < 0 ? 0 : (activeIdx + delta + options.length) % options.length;
        options[nextIdx].focus();
      }
    }
  }

  submitSignIn(): void {
    this.errors = {};
    this.tinDropdownOpen = false;
    const resolved = resolveSignInAccountPayload(this.signInTin, this.selectedDemoAccountId);
    this.continueDashboard.emit(resolved);
  }

  emitSignupContinue(): void {
    this.continueDashboard.emit({
      accountType: this.accountType,
      taxpayerTin: this.accountType === 'individual' ? this.signUpTin : undefined,
      companyTin: this.accountType === 'company' ? this.companyTinValue : undefined,
      directorTin: this.accountType === 'company' ? this.directorTinValue : undefined,
    });
  }

  submitSignUp(): void {
    if (this.signupStep === 1) {
      this.advanceFromAccountType();
      return;
    }
    if (this.signupStep === 2) {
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
      this.signupStep = 3;
      this.startOtpTimer();
      window.setTimeout(() => document.getElementById('signup-otp')?.focus(), 0);
      return;
    }
    const result = validateOtpCode(this.otpInput);
    if (!result.valid) {
      this.errors = this.localizeErrors(result.errors);
      return;
    }
    this.errors = {};
    this.stopOtpTimer();
    this.openCompletionModal('signup');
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
      this.startOtpTimer();
      return;
    }
    const result = validateOtpCode(this.otpInput);
    if (!result.valid) {
      this.errors = this.localizeErrors(result.errors);
      return;
    }
    this.errors = {};
    this.stopOtpTimer();
    this.authViewSelected.emit('signin');
  }

  submitChangeMobile(): void {
    if (this.changeStep === 1) {
      const result = validateMobileChange(this.changeTin, this.changeMobileValue);
      if (!result.valid) {
        this.errors = this.localizeErrors(result.errors);
        return;
      }
      this.errors = {};
      this.otpInput = '';
      this.changeStep = 2;
      this.startOtpTimer();
      window.setTimeout(() => document.getElementById('change-otp')?.focus(), 0);
      return;
    }
    const result = validateOtpCode(this.otpInput);
    if (!result.valid) {
      this.errors = this.localizeErrors(result.errors);
      return;
    }
    this.errors = {};
    this.stopOtpTimer();
    this.openCompletionModal('change-mobile');
  }

  resendOtp(): void {
    if (this.otpSecondsRemaining > 0) return;
    this.otpInput = '';
    this.clearError('otp');
    this.startOtpTimer();
    this.otpResentNotice = true;
    const otpFieldId = this.authView === 'change-mobile'
      ? 'change-otp'
      : this.authView === 'forgot-password'
        ? 'forgot-otp'
        : 'signup-otp';
    document.getElementById(otpFieldId)?.focus();
  }

  closeCompletionModal(navigateTarget?: 'signin'): void {
    const target = this.lastModalTrigger;
    this.lastModalTrigger = null;
    this.completionModal = null;
    if (navigateTarget === 'signin') {
      this.authViewSelected.emit('signin');
      return;
    }
    window.setTimeout(() => {
      if (target?.isConnected) target.focus();
    }, 0);
  }

  onCompletionModalKeydown(event: KeyboardEvent): void {
    const dialog = this.completionModalDialog?.nativeElement;
    if (!dialog) return;
    if (event.key === 'Tab') {
      handleFocusTrapKeydown(event, dialog);
      return;
    }
    if (event.key === 'Escape') {
      event.stopPropagation();
      this.closeCompletionModal();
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
    this.cdr.detectChanges();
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

  preferredFocusIds(): string[] {
    if (this.authView === 'signup') {
      if (this.signupStep === 1) return ['signup-type-individual', 'signup-type-company'];
      if (this.signupStep === 3) return ['signup-otp'];
      return this.accountType === 'company'
        ? ['signup-company-tin', 'signup-director-tin', 'signup-mobile']
        : ['signup-tin', 'signup-mobile'];
    }
    if (this.authView === 'change-mobile') {
      return this.changeStep === 2 ? ['change-otp'] : ['change-tin', 'change-mobile'];
    }
    if (this.authView === 'forgot-password') return ['forgot-tin', 'forgot-mobile', 'forgot-otp'];
    if (this.authView === 'nrb') return ['nrb-tin', 'nrb-email'];
    return ['signin-tin', 'signin-password'];
  }

  private openCompletionModal(kind: Exclude<CompletionModalKind, null>): void {
    this.lastModalTrigger = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.completionModal = kind;
    window.setTimeout(() => {
      this.cdr.detectChanges();
      this.completionModalDialog?.nativeElement.focus();
    }, 0);
  }

  private startOtpTimer(): void {
    this.stopOtpTimer();
    this.otpSecondsRemaining = OTP_COUNTDOWN_SECONDS;
    this.otpResentNotice = false;
    this.otpTimer = window.setInterval(() => {
      this.ngZone.run(() => {
        if (this.otpSecondsRemaining <= 1) {
          this.otpSecondsRemaining = 0;
          this.stopOtpTimer();
        } else {
          this.otpSecondsRemaining -= 1;
        }
        this.cdr.detectChanges();
      });
    }, 1000);
  }

  private stopOtpTimer(): void {
    if (this.otpTimer !== undefined) {
      window.clearInterval(this.otpTimer);
      this.otpTimer = undefined;
    }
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
}
