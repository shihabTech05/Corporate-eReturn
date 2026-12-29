import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  EventEmitter,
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

@Component({
  selector: 'er-portal-auth-view',
  standalone: true,
  imports: [FormsModule, AssessmentStepNavComponent],
  templateUrl: './portal-auth-view.component.html',
  styleUrl: './portal-auth-view.component.scss',
})
export class PortalAuthViewComponent implements OnInit, OnChanges, OnDestroy {
  private readonly cdr = inject(ChangeDetectorRef);
  private readonly ngZone = inject(NgZone);

  @ViewChild('completionModalDialog') private completionModalDialog?: ElementRef<HTMLElement>;

  @Input({ required: true }) language: PortalLanguage = 'en';
  @Input({ required: true }) authView: AuthView = 'signin';

  @Output() backPortal = new EventEmitter<void>();
  @Output() toggleLanguageRequested = new EventEmitter<void>();
  @Output() authViewSelected = new EventEmitter<AuthView>();
  @Output() helpRequested = new EventEmitter<void>();
  @Output() continueDashboard = new EventEmitter<void>();

  readonly slides: PortalSlide[] = [
    {
      image: 'assets/images/slide_file_returns_1798574293833.jpg',
      title: 'File Returns Online',
      bnTitle: 'অনলাইনে রিটার্ন দাখিল করুন',
      subtitle: 'Review and prepare your income tax return from one unified portal.',
      bnSubtitle: 'একটি পোর্টাল থেকেই আপনার আয়কর রিটার্ন প্রস্তুত ও পর্যালোচনা করুন।',
    },
    {
      image: 'assets/images/slide_tax_certificate_1798574292714.jpg',
      title: 'Instant Tax Certificate',
      bnTitle: 'তাৎক্ষণিক কর সনদপত্র',
      subtitle: 'Access acknowledgements and proof of submission after filing.',
      bnSubtitle: 'রিটার্ন দাখিলের পর প্রাপ্তি স্বীকার ও দাখিলের প্রমাণ দেখুন।',
    },
    {
      image: 'assets/images/slide_mobile_security_1798574293144.jpg',
      title: 'Verified Mobile Security',
      bnTitle: 'যাচাইকৃত মোবাইল নিরাপত্তা',
      subtitle: 'Use a registered mobile number for taxpayer account access.',
      bnSubtitle: 'করদাতা অ্যাকাউন্ট ব্যবহারে নিবন্ধিত মোবাইল নম্বর ব্যবহার করুন।',
    },
  ];

  readonly officeLoginImages: readonly string[] = [
    'assets/images/slide_file_returns_1798574293833.jpg',
    'assets/images/slide_tax_certificate_1798574292714.jpg',
    'assets/images/slide_mobile_security_1798574293144.jpg',
  ];

  readonly authPageBanners: Record<'individual' | 'company' | 'change-mobile' | 'forgot-password' | 'nrb', {
    image: string;
    titleEn: string;
    titleBn: string;
    subtitleEn: string;
    subtitleBn: string;
    points: readonly { icon: string; en: string; bn: string }[];
  }> = {
    individual: {
      image: 'assets/images/banner_register_individual_1798574294357.jpg',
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
      image: 'assets/images/banner_register_company_1798574294158.jpg',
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
      image: 'assets/images/banner_change_mobile_1798574295552.jpg',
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
      image: 'assets/images/slide_mobile_security_1798574293144.jpg',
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
      image: 'assets/images/slide_tax_certificate_1798574292714.jpg',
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

  private readonly translations: Record<string, { en: string; bn: string }> = {
    backPortal: { en: 'Back', bn: 'ফিরে যান' },
    signIn: { en: 'Sign in', bn: 'সাইন ইন করুন' },
    signInTitle: { en: 'Sign in to eReturn', bn: 'ই-রিটার্নে সাইন ইন করুন' },
    tinLabel: { en: "Taxpayer's Identification Number (TIN)", bn: 'করদাতা সনাক্তকরণ নম্বর (TIN)' },
    tinPlaceholder: { en: 'Enter your 12-digit TIN', bn: '১২ ডিজিটের টিআইএন লিখুন' },
    password: { en: 'Password', bn: 'পাসওয়ার্ড' },
    remember: { en: 'Remember me', bn: 'মনে রাখুন' },
    forgotPassword: { en: 'Forgot password?', bn: 'পাসওয়ার্ড ভুলে গেছেন?' },
    showPassword: { en: 'Show password', bn: 'পাসওয়ার্ড দেখুন' },
    hidePassword: { en: 'Hide password', bn: 'পাসওয়ার্ড লুকান' },
    noAccount: { en: "Don't have an account?", bn: 'অ্যাকাউন্ট নেই?' },
    register: { en: 'Register', bn: 'নিবন্ধন করুন' },
    changeMobile: { en: 'Change mobile number', bn: 'মোবাইল নম্বর পরিবর্তন করুন' },
    helpGuide: { en: 'Help & Guide', bn: 'সহায়তা ও নির্দেশিকা' },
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
    signUpStep1Sub: { en: 'Select how you want to register.', bn: 'আপনি কীভাবে নিবন্ধন করতে চান তা নির্বাচন করুন।' },
    signUpStep2Sub: { en: 'Enter your TIN and biometric-verified mobile number.', bn: 'আপনার টিআইএন ও বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর দিন।' },
    signUpStep3Sub: { en: 'Enter the 6-digit OTP sent to your mobile number.', bn: 'আপনার মোবাইল নম্বরে পাঠানো ৬ ডিজিটের ওটিপি কোড দিন।' },
    signupHowPrompt: { en: 'How would you like to create your account?', bn: 'আপনি কীভাবে অ্যাকাউন্ট তৈরি করতে চান?' },
    individualDesc: { en: 'Personal 12-digit eTIN & mobile number', bn: 'ব্যক্তিগত ১২ ডিজিটের ই-টিআইএন ও মোবাইল' },
    companyDesc: { en: 'Company TIN & authorized Director TIN', bn: 'কোম্পানি টিআইএন ও পরিচালকের টিআইএন' },
    selectedSummaryIndividual: { en: 'Required: 12-digit eTIN + biometric-verified BD mobile', bn: 'প্রয়োজন: ১২ ডিজিটের ই-টিআইএন ও বায়োমেট্রিক মোবাইল' },
    selectedSummaryCompany: { en: 'Required: Company TIN + Director TIN + corporate mobile', bn: 'প্রয়োজন: কোম্পানি টিআইএন + পরিচালকের টিআইএন + মোবাইল' },
    changeType: { en: 'Change', bn: 'পরিবর্তন' },
    accountType: { en: 'Account type', bn: 'অ্যাকাউন্টের ধরন' },
    individual: { en: 'Individual', bn: 'ব্যক্তিগত' },
    company: { en: 'Company', bn: 'কোম্পানি' },
    companyTin: { en: 'Company TIN', bn: 'কোম্পানি টিআইএন' },
    directorTin: { en: "Director's TIN", bn: 'পরিচালকের টিআইএন' },
    mobileNumber: { en: 'Mobile Number', bn: 'মোবাইল নম্বর' },
    registeredMobilePlaceholder: { en: 'e.g. 1712345678', bn: 'যেমন: ১৭১২৩৪৫৬৭৮' },
    verify: { en: 'Verify', bn: 'যাচাই করুন' },
    continueBtn: { en: 'Continue', bn: 'পরবর্তী' },
    prototypeOtp: { en: 'Enter any 6-digit verification code to continue.', bn: 'এগিয়ে যেতে যেকোনো ৬ ডিজিটের যাচাইকরণ কোড লিখুন।' },
    otpTimerWait: { en: 'Resend OTP in', bn: 'পুনরায় ওটিপি পাঠানো যাবে' },
    otpExpiredPrompt: { en: "Didn't receive the code?", bn: 'কোড পাননি?' },
    resendOtp: { en: 'Resend OTP', bn: 'পুনরায় ওটিপি পাঠান' },
    otpResentMsg: { en: 'A new 6-digit verification code has been sent.', bn: 'নতুন ৬ ডিজিটের যাচাইকরণ কোড পাঠানো হয়েছে।' },
    confirmRegistration: { en: 'Confirm Registration', bn: 'নিবন্ধন নিশ্চিত করুন' },
    registrationDone: { en: 'Registration complete', bn: 'নিবন্ধন সম্পন্ন' },
    noAccountCreated: { en: 'Continue to the eReturn dashboard to begin preparing your return.', bn: 'আপনার রিটার্ন প্রস্তুত শুরু করতে ই-রিটার্ন ড্যাশবোর্ডে যান।' },
    continueDashboard: { en: 'Continue to dashboard', bn: 'ড্যাশবোর্ডে যান' },
    alreadyAccount: { en: 'Already registered?', bn: 'ইতিমধ্যে নিবন্ধিত?' },
    changeTitle: { en: 'Change Mobile Number', bn: 'মোবাইল নম্বর পরিবর্তন' },
    changeDescription: { en: 'Update your account with a new registered mobile number.', bn: 'নতুন নিবন্ধিত মোবাইল নম্বর দিয়ে আপনার অ্যাকাউন্ট আপডেট করুন।' },
    changeOtpDescription: { en: 'Confirm the 6-digit OTP sent to your new mobile number.', bn: 'আপনার নতুন মোবাইল নম্বরে পাঠানো ৬ ডিজিটের ওটিপি কোড দিন।' },
    newMobile: { en: 'New Mobile Number', bn: 'নতুন মোবাইল নম্বর' },
    confirmNewMobile: { en: 'Confirm New Number', bn: 'নতুন নম্বর নিশ্চিত করুন' },
    mobileUpdatedTitle: { en: 'Mobile number updated', bn: 'মোবাইল নম্বর হালনাগাদ সম্পন্ন' },
    noAccountChanged: { en: 'Your account has been updated with your new registered mobile number.', bn: 'আপনার অ্যাকাউন্টে নতুন নিবন্ধিত মোবাইল নম্বর হালনাগাদ হয়েছে।' },
    nrbTitle: { en: 'Special Registration for NRB', bn: 'প্রবাসীদের বিশেষ নিবন্ধন' },
    nrbDescription: { en: 'For Non-Resident Bangladeshis without a local biometric SIM card.', bn: 'বাংলাদেশি বায়োমেট্রিক সিম ব্যবহার করতে অক্ষম প্রবাসী করদাতাদের জন্য।' },
    email: { en: 'Email Address', bn: 'ইমেইল ঠিকানা' },
    continueEmail: { en: 'Continue with Email Verification', bn: 'ইমেইল যাচাই চালিয়ে যান' },
    nrbReady: { en: 'Ready for Official NRB Application', bn: 'সরকারি প্রবাসী আবেদনের জন্য প্রস্তুত' },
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

  showPassword = false;
  rememberMe = true;
  accountType: AccountType = 'individual';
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
        { step: 1, label: 'ধরন' },
        { step: 2, label: 'তথ্য' },
        { step: 3, label: 'ওটিপি যাচাই' },
      ];
    }
    return [
      { step: 1, label: 'Type' },
      { step: 2, label: 'Details' },
      { step: 3, label: 'Verify OTP' },
    ];
  }

  changeStepItems(): readonly AssessmentStepNavItem[] {
    if (this.language === 'bn') {
      return [
        { step: 1, label: 'নতুন তথ্য' },
        { step: 2, label: 'ওটিপি যাচাই' },
      ];
    }
    return [
      { step: 1, label: 'Details' },
      { step: 2, label: 'Verify OTP' },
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
    if (this.authView === 'signin') return null;
    if (this.authView === 'signup') {
      if (this.signupStep === 1) return this.t('signUpStep1Sub');
      if (this.signupStep === 2) return this.t('signUpStep2Sub');
      return this.t('signUpStep3Sub');
    }
    if (this.authView === 'change-mobile') {
      return this.changeStep === 1 ? this.t('changeDescription') : this.t('changeOtpDescription');
    }
    if (this.authView === 'forgot-password') {
      if (this.forgotStep === 1) return this.t('forgotTinDescription');
      if (this.forgotStep === 2) return this.t('forgotMobileDescription');
      return this.t('forgotOtpDescription');
    }
    return this.t('nrbDescription');
  }

  cardBackLabel(): string {
    if (this.authView === 'signin') {
      return this.language === 'bn' ? 'কর সেবা পোর্টালে ফিরে যান' : 'Back to Taxpayer Services';
    }
    if (this.authView === 'signup') {
      if (this.signupStep === 3) return this.language === 'bn' ? 'তথ্য ধাপে ফিরে যান' : 'Back to details';
      if (this.signupStep === 2) return this.language === 'bn' ? 'অ্যাকাউন্টের ধরনে ফিরে যান' : 'Back to account type';
      return this.t('backSignIn');
    }
    if (this.authView === 'change-mobile') {
      if (this.changeStep === 2) return this.language === 'bn' ? 'তথ্য ধাপে ফিরে যান' : 'Back to details';
      return this.t('backSignIn');
    }
    if (this.authView === 'forgot-password') {
      if (this.forgotStep > 1) return this.language === 'bn' ? 'আগের ধাপে ফিরে যান' : 'Back to previous step';
      return this.t('backSignIn');
    }
    if (this.nrbSubmitted) {
      return this.language === 'bn' ? 'আগের ধাপে ফিরে যান' : 'Back to NRB form';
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

  activeBannerPoints(): readonly { icon: string; en: string; bn: string }[] {
    return this.activePageBanner().points;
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
    this.continueDashboard.emit();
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
