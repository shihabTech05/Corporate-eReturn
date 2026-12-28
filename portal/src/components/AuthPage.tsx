import { FormEvent, useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Pause,
  Play,
  ShieldCheck,
  Smartphone,
  Video,
  X,
} from 'lucide-react';
import { NbrSeal } from './NbrEmblem';
import filingSlide from '../assets/images/auth_slide_filing_1798398227720.jpg';
import certificateSlide from '../assets/images/auth_slide_certificate_1798398228973.jpg';
import otpSlide from '../assets/images/auth_slide_otp_1798398230428.jpg';
import { ERETURN_AUTH_URLS, Language, NBR_SUPPORT_URL } from '../data/services';
import {
  AccountType,
  AuthView,
  getMaskedRegisteredPhone,
  validateMobileChange,
  validateOtpCode,
  validateSignIn,
  validateSignUp,
  validateTinOnly,
  isValidBdLocalMobile,
} from '../utils/authValidation';
import { normalizeTin } from '../utils/taxPortalLogic';

interface AuthPageProps {
  initialView: AuthView;
  language: Language;
  onToggleLanguage: () => void;
  onBackToPortal: () => void;
  onComplete: () => void;
}

const SLIDES = [
  {
    id: 'filing',
    image: filingSlide,
    titleEn: 'File Returns Online',
    titleBn: 'অনলাইনে রিটার্ন দাখিল করুন',
    subtitleEn:
      'Submit and review your income tax return records securely from one unified portal.',
    subtitleBn:
      'একটি নিরাপদ পোর্টাল থেকে সহজেই আপনার আয়কর রিটার্ন দাখিল ও সংরক্ষণ করুন।',
  },
  {
    id: 'certificate',
    image: certificateSlide,
    titleEn: 'Instant Tax Certificate',
    titleBn: 'তাৎক্ষণিক কর সনদপত্র',
    subtitleEn:
      'Download verified acknowledgements and proof of submission right after filing.',
    subtitleBn:
      'রিটার্ন দাখিলের সাথে সাথেই যাচাইকৃত প্রাপ্তি স্বীকার ও কর সনদ ডাউনলোড করুন।',
  },
  {
    id: 'otp',
    image: otpSlide,
    titleEn: 'Verified Mobile Security',
    titleBn: 'বায়োমেট্রিক মোবাইল নিরাপত্তা',
    subtitleEn:
      'Protect your taxpayer account with biometric SIM verification and instant OTP codes.',
    subtitleBn:
      'বায়োমেট্রিক সিম যাচাই ও তাৎক্ষণিক ওটিপি কোডের মাধ্যমে আপনার অ্যাকাউন্ট সুরক্ষিত রাখুন।',
  },
] as const;

export function AuthPage({
  initialView,
  language,
  onToggleLanguage,
  onBackToPortal,
  onComplete,
}: AuthPageProps) {
  const bn = language === 'bn';

  const [view, setView] = useState<AuthView>(initialView);
  const [slideIndex, setSlideIndex] = useState(0);
  const [carouselPlaying, setCarouselPlaying] = useState(true);

  // Modals
  const [showBiometricModal, setShowBiometricModal] = useState(initialView === 'signup');
  const [showHelpModal, setShowHelpModal] = useState(false);

  // Sign In state
  const [signInTin, setSignInTin] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Sign Up state
  const [accountType, setAccountType] = useState<AccountType>('individual');
  const [signUpTin, setSignUpTin] = useState('');
  const [companyTin, setCompanyTin] = useState('');
  const [directorTin, setDirectorTin] = useState('');
  const [signUpMobile, setSignUpMobile] = useState('');
  const [signUpStep, setSignUpStep] = useState<'form' | 'otp' | 'done'>('form');

  // Forgot Password state
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3>(1);
  const [forgotTin, setForgotTin] = useState('');
  const [forgotMobile, setForgotMobile] = useState('');

  // Change Mobile state
  const [changeTin, setChangeTin] = useState('');
  const [changeNewMobile, setChangeNewMobile] = useState('');
  const [changeStep, setChangeStep] = useState<'form' | 'otp' | 'done'>('form');

  // Shared OTP input for recovery/signup/mobile change
  const [otpInput, setOtpInput] = useState('');

  // NRB Special Registration state
  const [nrbEmail, setNrbEmail] = useState('');
  const [nrbTin, setNrbTin] = useState('');
  const [nrbSubmitted, setNrbSubmitted] = useState(false);

  // Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setView(initialView);
    setShowBiometricModal(initialView === 'signup');
    setErrors({});
  }, [initialView]);

  useEffect(() => {
    if (!carouselPlaying) return;
    const timer = window.setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % SLIDES.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [carouselPlaying]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showHelpModal) setShowHelpModal(false);
        else if (showBiometricModal) setShowBiometricModal(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showHelpModal, showBiometricModal]);

  const navigateView = (next: AuthView) => {
    setErrors({});
    setOtpInput('');
    setNrbSubmitted(false);
    if (next === 'forgot-password') setForgotStep(1);
    if (next === 'signup') {
      setSignUpStep('form');
      setShowBiometricModal(true);
    }
    if (next === 'change-mobile') setChangeStep('form');
    setView(next);
  };

  const handleSignInSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = validateSignIn(signInTin, signInPassword);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    onComplete();
  };

  const handleForgotSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (forgotStep === 1) {
      const res = validateTinOnly(forgotTin);
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setForgotStep(2);
      return;
    }

    if (forgotStep === 2) {
      if (!isValidBdLocalMobile(forgotMobile)) {
        setErrors({
          mobile: bn
            ? 'সঠিক নিবন্ধিত মোবাইল নম্বর লিখুন (যেমন 1712345678)।'
            : 'Enter a valid registered mobile number (e.g. 1712345678).',
        });
        return;
      }
      setErrors({});
      setOtpInput('');
      setForgotStep(3);
      return;
    }

    const res = validateOtpCode(otpInput);
    if (!res.valid) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    navigateView('signin');
  };

  const handleSignUpSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (signUpStep === 'form') {
      const res = validateSignUp({
        accountType,
        tin: signUpTin,
        companyTin,
        directorTin,
        mobile: signUpMobile,
      });
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setOtpInput('');
      setSignUpStep('otp');
      return;
    }

    if (signUpStep === 'otp') {
      const res = validateOtpCode(otpInput);
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setSignUpStep('done');
    }
  };

  const handleChangeMobileSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (changeStep === 'form') {
      const res = validateMobileChange(changeTin, changeNewMobile);
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setOtpInput('');
      setChangeStep('otp');
      return;
    }

    if (changeStep === 'otp') {
      const res = validateOtpCode(otpInput);
      if (!res.valid) {
        setErrors(res.errors);
        return;
      }
      setErrors({});
      setChangeStep('done');
    }
  };

  const handleNrbSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};
    if (!validateTinOnly(nrbTin).valid) {
      nextErrors.tin = bn ? '১২ ডিজিটের সঠিক টিআইএন লিখুন।' : 'Enter a valid 12-digit TIN.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(nrbEmail.trim())) {
      nextErrors.email = bn ? 'সঠিক ইমেইল ঠিকানা লিখুন।' : 'Enter a valid email address.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setNrbSubmitted(true);
  };

  const activeSlide = SLIDES[slideIndex];
  const maskedPhone = getMaskedRegisteredPhone(forgotTin);

  const inputBase =
    'w-full h-11 px-3.5 rounded-lg border border-[#D4DCE8] bg-white text-[14px] text-[#0F2340] placeholder:text-[#7A8AA0] transition-colors focus:outline-none focus:border-[#1E56A0] focus:ring-2 focus:ring-[#1E56A0]/15';

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-[#0F2340] flex flex-col">
      {/* Main centered split shell matching reference layout */}
      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-6 sm:py-10">
        <div className="w-full max-w-[960px] grid grid-cols-1 lg:grid-cols-[430px_1fr] gap-6 lg:gap-10 items-center">
          {/* LEFT: Deep cobalt institutional showcase card (desktop split panel) */}
          <aside className="hidden lg:flex flex-col justify-between rounded-[22px] bg-[#1E56A0] text-white p-6 min-h-[540px] shadow-[0_24px_50px_-28px_rgba(16,45,92,0.45)]">
            <div>
              <div className="relative rounded-2xl overflow-hidden bg-[#F6F0E6] aspect-[4/3] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.2)]">
                {SLIDES.map((slide, idx) => (
                  <img
                    key={slide.id}
                    src={slide.image}
                    alt={bn ? slide.titleBn : slide.titleEn}
                    referrerPolicy="no-referrer"
                    className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
                      idx === slideIndex ? 'opacity-100' : 'opacity-0 pointer-events-none'
                    }`}
                  />
                ))}
              </div>

              <div className="mt-6 px-1">
                <h2 className="font-display text-[26px] font-bold tracking-[-0.025em] leading-tight text-white">
                  {bn ? activeSlide.titleBn : activeSlide.titleEn}
                </h2>
                <p className="mt-2.5 text-[14px] leading-relaxed text-white/85 max-w-[34ch]">
                  {bn ? activeSlide.subtitleBn : activeSlide.subtitleEn}
                </p>
              </div>
            </div>

            {/* Carousel pagination indicators + Pause/Play */}
            <div className="mt-6 flex items-center justify-center gap-2.5">
              {SLIDES.map((slide, idx) => {
                const isActive = idx === slideIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={() => setSlideIndex(idx)}
                    aria-label={
                      bn
                        ? `স্লাইড ${idx + 1}: ${slide.titleBn}`
                        : `Show slide ${idx + 1}: ${slide.titleEn}`
                    }
                    className={`h-1.5 rounded-full transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 ${
                      isActive ? 'w-6 bg-white' : 'w-1.5 bg-white/40 hover:bg-white/65'
                    }`}
                  />
                );
              })}

              <button
                type="button"
                onClick={() => setCarouselPlaying((p) => !p)}
                aria-label={
                  carouselPlaying
                    ? bn
                      ? 'স্লাইড বিরতি দিন'
                      : 'Pause slideshow'
                    : bn
                      ? 'স্লাইড চালু করুন'
                      : 'Play slideshow'
                }
                className="ml-1 w-7 h-7 rounded-full border border-white/40 bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              >
                {carouselPlaying ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3 ml-0.5" />
                )}
              </button>
            </div>
          </aside>

          {/* RIGHT: Brand header + Auth Card + NRB Callout */}
          <div className="w-full max-w-[440px] mx-auto">
            {/* Compact Brand Header */}
            <div className="flex items-center justify-between gap-3 mb-4 px-0.5">
              <div className="min-w-0">
                <button
                  type="button"
                  onClick={onBackToPortal}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E56A0] hover:text-[#153E75] mb-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E56A0] rounded"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{bn ? 'সব সেবায় ফিরে যান' : 'Back to Services'}</span>
                </button>
                <div className="font-display text-[20px] font-bold tracking-[-0.025em] leading-none text-[#0F2340]">
                  {bn ? 'ই-রিটার্ন' : 'eReturn'}
                </div>
                <p className="mt-1 text-[11.5px] text-[#5B6E87] truncate">
                  {bn
                    ? 'জাতীয় রাজস্ব বোর্ড, বাংলাদেশ'
                    : 'National Board of Revenue, Bangladesh'}
                </p>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={onToggleLanguage}
                  aria-label={bn ? 'Switch to English' : 'বাংলায় পরিবর্তন করুন'}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11.5px] font-semibold text-[#1E3554] bg-white border border-[#D4DCE8] hover:border-[#1E56A0]/50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Globe className="w-3 h-3 text-[#1E56A0]" aria-hidden="true" />
                  <span>{bn ? 'English' : 'বাংলা'}</span>
                </button>
                <NbrSeal className="w-9 h-9 shrink-0" />
              </div>
            </div>

            {/* White Rounded Form Card */}
            <div className="bg-white border border-[#DCE4EE] rounded-2xl p-6 sm:p-7 shadow-[0_14px_34px_-22px_rgba(16,45,92,0.18)]">
              <div
                role="note"
                className="mb-5 rounded-lg border border-[#C8D9EF] bg-[#F1F6FC] px-3 py-2.5 text-[12px] leading-relaxed text-[#24456D]"
              >
                {bn
                  ? 'প্রোটোটাইপ: এখানে শুধু ফরম্যাট যাচাই হয়। কোনো তথ্য পাঠানো বা সংরক্ষণ, পরিচয় যাচাই, OTP পাঠানো বা অ্যাকাউন্ট তৈরি করা হয় না।'
                  : 'Prototype only: this checks input formats. It does not send or save data, verify identity, send OTPs, or create accounts.'}
              </div>

              {/* -------- SIGN IN -------- */}
              {view === 'signin' && (
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[#0F2340]">
                      {bn ? 'স্বাগতম' : 'Welcome back'}
                    </h1>
                    <button
                      type="button"
                      onClick={() => setShowHelpModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DCE8] bg-white hover:bg-[#F4F7FC] hover:border-[#1E56A0]/45 text-[11.5px] font-semibold text-[#233956] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5 text-[#1E56A0]" aria-hidden="true" />
                      <span>{bn ? 'সহায়তা' : 'Help & Guide'}</span>
                    </button>
                  </div>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-[#5B6E87]">
                    {bn
                      ? 'আপনার ১২ ডিজিটের টিআইএন এবং পাসওয়ার্ড দিন।'
                      : 'Sign in with your 12-digit TIN and password.'}
                  </p>

                  <form onSubmit={handleSignInSubmit} className="mt-5 space-y-4" noValidate>
                    <div>
                      <label
                        htmlFor="signin-tin"
                        className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                      >
                        {bn
                          ? 'করদাতা সনাক্তকরণ নম্বর (TIN)'
                          : "Taxpayer's Identification Number (TIN)"}
                      </label>
                      <input
                        id="signin-tin"
                        type="text"
                        inputMode="numeric"
                        value={signInTin}
                        onChange={(e) => setSignInTin(e.target.value)}
                        placeholder={bn ? '১২ ডিজিটের টিআইএন' : 'e.g. 160583923490'}
                        className={`${inputBase} font-mono`}
                      />
                      {errors.tin && (
                        <p className="mt-1 text-[12px] font-medium text-[#B42318]">{errors.tin}</p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="signin-password"
                        className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                      >
                        {bn ? 'পাসওয়ার্ড' : 'Password'}
                      </label>
                      <div className="relative">
                        <input
                          id="signin-password"
                          type={showPassword ? 'text' : 'password'}
                          value={signInPassword}
                          onChange={(e) => setSignInPassword(e.target.value)}
                          placeholder="••••••••"
                          className={`${inputBase} pr-10`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((p) => !p)}
                          aria-label={
                            showPassword
                              ? bn
                                ? 'পাসওয়ার্ড লুকান'
                                : 'Hide password'
                              : bn
                                ? 'পাসওয়ার্ড দেখুন'
                                : 'Show password'
                          }
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-md flex items-center justify-center text-[#64748B] hover:text-[#1E56A0] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                      {errors.password && (
                        <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                          {errors.password}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="inline-flex items-center gap-2 text-[12.5px] text-[#3F536C] cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={rememberMe}
                          onChange={(e) => setRememberMe(e.target.checked)}
                          className="w-4 h-4 rounded border-[#CBD5E1] accent-[#1E56A0] cursor-pointer"
                        />
                        <span>{bn ? 'মনে রাখুন' : 'Remember me'}</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => navigateView('forgot-password')}
                        className="text-[12.5px] font-semibold text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {bn ? 'পাসওয়ার্ড ভুলে গেছেন?' : 'Forgot password?'}
                      </button>
                    </div>

                    <button
                      type="submit"
                      className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E56A0] focus-visible:ring-offset-2"
                    >
                      {bn ? 'সাইন ইন করুন' : 'Sign in'}
                    </button>
                  </form>

                  <div className="mt-5 pt-4 border-t border-[#E6ECF4] flex flex-col items-center gap-2 text-[12.5px] text-[#5B6E87]">
                    <p>
                      {bn ? 'অ্যাকাউন্ট নেই? ' : "Don't have an account? "}
                      <button
                        type="button"
                        onClick={() => navigateView('signup')}
                        className="font-semibold text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {bn ? 'নিবন্ধন করুন' : 'Register'}
                      </button>
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateView('change-mobile')}
                      className="text-[#4B617C] hover:text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                    >
                      {bn ? 'মোবাইল নম্বর পরিবর্তন করুন' : 'Change mobile number'}
                    </button>
                  </div>
                </div>
              )}


              {/* -------- FORGOT PASSWORD (2-STEP + OTP) -------- */}
              {view === 'forgot-password' && (
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="font-display text-[21px] font-bold tracking-[-0.02em] text-[#0F2340]">
                        {bn ? 'পাসওয়ার্ড রিসেট' : 'Reset Password'}
                      </h1>
                      <p className="mt-1 text-[13px] text-[#5B6E87]">
                        {forgotStep === 1
                          ? bn
                            ? 'এগিয়ে যেতে আপনার টিআইএন নম্বর দিন।'
                            : 'Enter your TIN to locate your registered phone.'
                          : forgotStep === 2
                            ? bn
                              ? 'নিবন্ধিত মোবাইল নম্বর নিশ্চিত করে ওটিপি পাঠান।'
                              : 'Confirm your registered mobile number to send OTP.'
                            : bn
                              ? 'আপনার ফোনে পাঠানো ৬ ডিজিটের ওটিপি কোড লিখুন।'
                              : 'Enter the 6-digit OTP code sent to your phone.'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigateView('nrb')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#CBD8EC] bg-[#F4F7FC] hover:bg-[#E7EFFA] text-[12px] font-semibold text-[#1E56A0] transition-colors cursor-pointer"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{bn ? 'এনআরবি পাসওয়ার্ড রিসেট' : 'Reset Password for NRB'}</span>
                    </button>
                  </div>

                  <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4" noValidate>
                    {forgotStep === 1 && (
                      <div>
                        <label
                          htmlFor="forgot-tin"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn
                            ? 'করদাতা সনাক্তকরণ নম্বর (TIN)'
                            : "Taxpayer's Identification Number (TIN)"}
                        </label>
                        <input
                          id="forgot-tin"
                          type="text"
                          inputMode="numeric"
                          value={forgotTin}
                          onChange={(e) => setForgotTin(e.target.value)}
                          placeholder={bn ? '১২ ডিজিটের টিআইএন লিখুন' : 'Enter your 12-digit TIN'}
                          className={`${inputBase} font-mono`}
                        />
                        {errors.tin && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.tin}
                          </p>
                        )}
                      </div>
                    )}

                    {forgotStep === 2 && (
                      <>
                        <div>
                          <label className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5">
                            {bn
                              ? 'করদাতা সনাক্তকরণ নম্বর (TIN)'
                              : "Taxpayer's Identification Number (TIN)"}
                          </label>
                          <div className="h-11 px-3.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[14px] text-[#334155] flex items-center justify-between">
                            <span>{normalizeTin(forgotTin)}</span>
                            <button
                              type="button"
                              onClick={() => setForgotStep(1)}
                              className="text-[12px] font-sans font-semibold text-[#1E56A0] hover:underline cursor-pointer"
                            >
                              {bn ? 'পরিবর্তন' : 'Edit'}
                            </button>
                          </div>
                        </div>

                        <label className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg border border-[#CBD8EC] bg-[#F4F7FC] text-[13px] text-[#1E3554]">
                          <input
                            type="radio"
                            checked
                            readOnly
                            className="w-4 h-4 accent-[#1E56A0]"
                          />
                          <span className="font-medium">
                            {bn ? 'নিবন্ধিত ফোন : ' : 'Registered Phone : '}
                            <strong className="font-mono">{maskedPhone}</strong>
                          </span>
                        </label>

                        <div>
                          <label
                            htmlFor="forgot-mobile"
                            className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                          >
                            {bn ? 'মোবাইল নম্বর' : 'Mobile Number'}
                          </label>
                          <div className="flex rounded-lg border border-[#D4DCE8] overflow-hidden focus-within:border-[#1E56A0] focus-within:ring-2 focus-within:ring-[#1E56A0]/15 bg-white">
                            <span className="inline-flex items-center px-3 bg-[#F1F5F9] border-r border-[#D4DCE8] font-mono text-[13px] font-medium text-[#334155]">
                              +880
                            </span>
                            <input
                              id="forgot-mobile"
                              type="tel"
                              inputMode="numeric"
                              value={forgotMobile}
                              onChange={(e) => setForgotMobile(e.target.value)}
                              placeholder={bn ? 'মোবাইল নম্বর লিখুন' : 'Enter mobile number'}
                              className="flex-1 h-11 px-3 text-[14px] text-[#0F2340] placeholder:text-[#7A8AA0] focus:outline-none font-mono"
                            />
                          </div>
                          {errors.mobile && (
                            <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                              {errors.mobile}
                            </p>
                          )}
                        </div>
                      </>
                    )}

                    {forgotStep === 3 && (
                      <div>
                        <div className="mb-3 rounded-lg bg-[#EBF7F1] border border-[#C6E5D4] px-3 py-2.5 text-[12.5px] text-[#0E5132]">
                          {bn
                            ? 'এটি প্রোটোটাইপ—কোনো OTP পাঠানো হয়নি। এগোতে যেকোনো ৬টি সংখ্যা লিখুন।'
                            : 'Prototype only: no OTP was sent. Enter any 6 digits to continue.'}
                        </div>
                        <label
                          htmlFor="forgot-otp"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn ? 'ওটিপি কোড' : 'Verification Code (OTP)'}
                        </label>
                        <input
                          id="forgot-otp"
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={otpInput}
                          onChange={(e) => setOtpInput(e.target.value)}
                          placeholder="••••••"
                          className={`${inputBase} font-mono tracking-[0.28em] text-center text-[16px]`}
                        />
                        {errors.otp && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.otp}
                          </p>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                    >
                      {forgotStep === 1
                        ? bn
                          ? 'পরবর্তী'
                          : 'Next'
                        : forgotStep === 2
                          ? bn
                            ? 'প্রোটোটাইপে এগিয়ে যান'
                            : 'Continue (prototype)'
                          : bn
                            ? 'যাচাই করে সাইন ইনে ফিরুন'
                            : 'Verify & Return to Sign in'}
                    </button>
                  </form>

                  <div className="mt-5 pt-4 border-t border-[#E6ECF4] flex flex-col items-center gap-2 text-[12.5px]">
                    {forgotStep === 2 && (
                      <button
                        type="button"
                        onClick={() => navigateView('change-mobile')}
                        className="font-medium text-[#4B617C] hover:text-[#1E56A0] hover:underline cursor-pointer"
                      >
                        {bn ? 'মোবাইল নম্বর পরিবর্তন করুন' : 'Change mobile number'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigateView('signin')}
                      className="font-semibold text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                    >
                      {bn ? 'সাইন ইনে ফিরে যান' : 'Back to Sign in'}
                    </button>
                  </div>
                </div>
              )}

              {/* -------- SIGN UP (INDIVIDUAL & COMPANY) -------- */}
              {view === 'signup' && (
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h1 className="font-display text-[22px] font-bold tracking-[-0.02em] text-[#0F2340]">
                        {bn ? 'নিবন্ধন করুন' : 'Sign Up'}
                      </h1>
                      <p className="mt-1 text-[13px] text-[#5B6E87]">
                        {bn
                          ? 'নতুন অ্যাকাউন্ট খুলতে নিচের তথ্য দিন।'
                          : 'Enter your information below to register.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowHelpModal(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D4DCE8] bg-white hover:bg-[#F4F7FC] text-[11.5px] font-semibold text-[#233956] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Video className="w-3.5 h-3.5 text-[#1E56A0]" aria-hidden="true" />
                      <span>{bn ? 'ভিডিও গাইড' : 'Guides'}</span>
                    </button>
                  </div>

                  {signUpStep === 'form' && (
                    <form onSubmit={handleSignUpSubmit} className="mt-5 space-y-4" noValidate>
                      {/* Individual | Company Segmented Toggle */}
                      <div
                        role="tablist"
                        aria-label={bn ? 'অ্যাকাউন্টের ধরন' : 'Account type'}
                        className="grid grid-cols-2 p-1 rounded-xl bg-[#EEF3F9] border border-[#DCE5F0]"
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={accountType === 'individual'}
                          onClick={() => {
                            setAccountType('individual');
                            setErrors({});
                          }}
                          className={`h-9 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                            accountType === 'individual'
                              ? 'bg-[#1E56A0] text-white shadow-sm'
                              : 'text-[#3F536C] hover:text-[#0F2340]'
                          }`}
                        >
                          {bn ? 'ব্যক্তিগত' : 'Individual'}
                        </button>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={accountType === 'company'}
                          onClick={() => {
                            setAccountType('company');
                            setErrors({});
                          }}
                          className={`h-9 rounded-lg text-[13px] font-semibold transition-colors cursor-pointer ${
                            accountType === 'company'
                              ? 'bg-[#1E56A0] text-white shadow-sm'
                              : 'text-[#3F536C] hover:text-[#0F2340]'
                          }`}
                        >
                          {bn ? 'কোম্পানি' : 'Company'}
                        </button>
                      </div>

                      {accountType === 'individual' ? (
                        <div>
                          <label
                            htmlFor="signup-tin"
                            className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                          >
                            {bn
                              ? 'করদাতা সনাক্তকরণ নম্বর (TIN)'
                              : "Taxpayer's Identification Number (TIN)"}
                          </label>
                          <input
                            id="signup-tin"
                            type="text"
                            inputMode="numeric"
                            value={signUpTin}
                            onChange={(e) => setSignUpTin(e.target.value)}
                            placeholder={bn ? '১২ ডিজিটের টিআইএন লিখুন' : 'Enter your TIN'}
                            className={`${inputBase} font-mono`}
                          />
                          {errors.tin && (
                            <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                              {errors.tin}
                            </p>
                          )}
                        </div>
                      ) : (
                        <>
                          <div>
                            <label
                              htmlFor="signup-company-tin"
                              className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                            >
                              {bn ? 'কোম্পানি টিআইএন' : 'Company TIN'}
                            </label>
                            <input
                              id="signup-company-tin"
                              type="text"
                              inputMode="numeric"
                              value={companyTin}
                              onChange={(e) => setCompanyTin(e.target.value)}
                              placeholder={bn ? 'কোম্পানি টিআইএন লিখুন' : 'Enter company TIN'}
                              className={`${inputBase} font-mono`}
                            />
                            {errors.companyTin && (
                              <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                                {errors.companyTin}
                              </p>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="signup-director-tin"
                              className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                            >
                              {bn ? 'পরিচালকের টিআইএন' : "Director's TIN"}
                            </label>
                            <input
                              id="signup-director-tin"
                              type="text"
                              inputMode="numeric"
                              value={directorTin}
                              onChange={(e) => setDirectorTin(e.target.value)}
                              placeholder={
                                bn ? 'পরিচালকের টিআইএন লিখুন' : "Enter director's TIN"
                              }
                              className={`${inputBase} font-mono`}
                            />
                            {errors.directorTin && (
                              <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                                {errors.directorTin}
                              </p>
                            )}
                          </div>
                        </>
                      )}

                      <div>
                        <label
                          htmlFor="signup-mobile"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn ? 'নিবন্ধিত মোবাইল নম্বর' : 'Mobile Number'}
                        </label>
                        <div className="flex rounded-lg border border-[#D4DCE8] overflow-hidden focus-within:border-[#1E56A0] focus-within:ring-2 focus-within:ring-[#1E56A0]/15 bg-white">
                          <span className="inline-flex items-center px-3 bg-[#F1F5F9] border-r border-[#D4DCE8] font-mono text-[13px] font-medium text-[#334155]">
                            +880
                          </span>
                          <input
                            id="signup-mobile"
                            type="tel"
                            inputMode="numeric"
                            value={signUpMobile}
                            onChange={(e) => setSignUpMobile(e.target.value)}
                            placeholder={
                              bn ? 'বায়োমেট্রিক নিবন্ধিত নম্বর' : 'Enter your registered mobile no'
                            }
                            className="flex-1 h-11 px-3 text-[14px] text-[#0F2340] placeholder:text-[#7A8AA0] focus:outline-none font-mono"
                          />
                        </div>
                        {errors.mobile && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.mobile}
                          </p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => setShowBiometricModal(true)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#1E56A0] hover:underline cursor-pointer"
                      >
                        <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {bn
                            ? 'বায়োমেট্রিক সিম যাচাই নির্দেশিকা দেখুন'
                            : 'Check biometric SIM requirement (*16001#)'}
                        </span>
                      </button>

                      <button
                        type="submit"
                        className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                      >
                        {bn ? 'যাচাই করুন' : 'Verify'}
                      </button>
                    </form>
                  )}

                  {signUpStep === 'otp' && (
                    <form onSubmit={handleSignUpSubmit} className="mt-5 space-y-4" noValidate>
                      <div className="rounded-lg bg-[#EBF7F1] border border-[#C6E5D4] px-3 py-2.5 text-[12.5px] text-[#0E5132]">
                        {bn
                          ? 'এটি প্রোটোটাইপ—কোনো OTP পাঠানো হয়নি। এগোতে যেকোনো ৬টি সংখ্যা লিখুন।'
                          : 'Prototype only: no OTP was sent. Enter any 6 digits to continue.'}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="••••••"
                        className={`${inputBase} font-mono tracking-[0.28em] text-center text-[16px]`}
                      />
                      {errors.otp && (
                        <p className="text-[12px] font-medium text-[#B42318]">{errors.otp}</p>
                      )}
                      <button
                        type="submit"
                        className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                      >
                        {bn ? 'নিবন্ধন সম্পন্ন করুন' : 'Confirm Registration'}
                      </button>
                    </form>
                  )}

                  {signUpStep === 'done' && (
                    <div className="mt-5 text-center py-2">
                      <div className="mx-auto w-12 h-12 rounded-full bg-[#E8F5EE] text-[#0E6B40] flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <p className="mt-3 font-semibold text-[#0F2340]">
                        {bn ? 'প্রোটোটাইপ ধাপ সম্পন্ন' : 'Prototype steps complete'}
                      </p>
                      <p className="mt-1 text-[12.5px] text-[#5B6E87]">
                        {bn
                          ? 'এই প্রিভিউ কোনো অ্যাকাউন্ট তৈরি করেনি। আপনি এখন বিদ্যমান eReturn ড্যাশবোর্ডের প্রোটোটাইপে যেতে পারেন।'
                          : 'This preview did not create an account. Continue to the existing eReturn dashboard prototype.'}
                      </p>
                      <button
                        type="button"
                        onClick={onComplete}
                        className="mt-4 w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[13.5px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                      >
                        <span>{bn ? 'ড্যাশবোর্ড প্রোটোটাইপে যান' : 'Continue to dashboard prototype'}</span>
                        <ArrowUpRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div className="mt-5 pt-4 border-t border-[#E6ECF4] flex flex-col items-center gap-2 text-[12.5px] text-[#5B6E87]">
                    <p>
                      {bn ? 'ইতিমধ্যে নিবন্ধিত? ' : 'Already registered? '}
                      <button
                        type="button"
                        onClick={() => navigateView('signin')}
                        className="font-semibold text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                      >
                        {bn ? 'সাইন ইন করুন' : 'Sign in'}
                      </button>
                    </p>
                    <button
                      type="button"
                      onClick={() => navigateView('change-mobile')}
                      className="text-[#4B617C] hover:text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                    >
                      {bn ? 'মোবাইল নম্বর পরিবর্তন করুন' : 'Change mobile number'}
                    </button>
                  </div>
                </div>
              )}

              {/* -------- CHANGE MOBILE NUMBER -------- */}
              {view === 'change-mobile' && (
                <div>
                  <h1 className="font-display text-[21px] font-bold tracking-[-0.02em] text-[#0F2340]">
                    {bn ? 'মোবাইল নম্বর পরিবর্তন' : 'Change Mobile Number'}
                  </h1>
                  <p className="mt-1 text-[13px] text-[#5B6E87]">
                    {bn
                      ? 'নতুন বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর আপডেট করুন।'
                      : 'Update your account with a new biometric-verified mobile number.'}
                  </p>

                  {changeStep === 'form' && (
                    <form
                      onSubmit={handleChangeMobileSubmit}
                      className="mt-5 space-y-4"
                      noValidate
                    >
                      <div>
                        <label
                          htmlFor="change-tin"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn
                            ? 'করদাতা সনাক্তকরণ নম্বর (TIN)'
                            : "Taxpayer's Identification Number (TIN)"}
                        </label>
                        <input
                          id="change-tin"
                          type="text"
                          inputMode="numeric"
                          value={changeTin}
                          onChange={(e) => setChangeTin(e.target.value)}
                          placeholder={bn ? '১২ ডিজিটের টিআইএন লিখুন' : 'Enter your TIN'}
                          className={`${inputBase} font-mono`}
                        />
                        {errors.tin && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.tin}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="change-mobile"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn ? 'নতুন মোবাইল নম্বর' : 'New Mobile Number'}
                        </label>
                        <div className="flex rounded-lg border border-[#D4DCE8] overflow-hidden focus-within:border-[#1E56A0] focus-within:ring-2 focus-within:ring-[#1E56A0]/15 bg-white">
                          <span className="inline-flex items-center px-3 bg-[#F1F5F9] border-r border-[#D4DCE8] font-mono text-[13px] font-medium text-[#334155]">
                            +880
                          </span>
                          <input
                            id="change-mobile"
                            type="tel"
                            inputMode="numeric"
                            value={changeNewMobile}
                            onChange={(e) => setChangeNewMobile(e.target.value)}
                            placeholder={bn ? 'নতুন মোবাইল নম্বর' : 'Enter new mobile no'}
                            className="flex-1 h-11 px-3 text-[14px] text-[#0F2340] placeholder:text-[#7A8AA0] focus:outline-none font-mono"
                          />
                        </div>
                        {errors.mobile && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.mobile}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                      >
                        {bn ? 'যাচাই করুন' : 'Verify'}
                      </button>
                    </form>
                  )}

                  {changeStep === 'otp' && (
                    <form
                      onSubmit={handleChangeMobileSubmit}
                      className="mt-5 space-y-4"
                      noValidate
                    >
                      <div className="rounded-lg bg-[#EBF7F1] border border-[#C6E5D4] px-3 py-2.5 text-[12.5px] text-[#0E5132]">
                        {bn
                          ? 'এটি প্রোটোটাইপ—কোনো OTP পাঠানো হয়নি। এগোতে যেকোনো ৬টি সংখ্যা লিখুন।'
                          : 'Prototype only: no OTP was sent. Enter any 6 digits to continue.'}
                      </div>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="••••••"
                        className={`${inputBase} font-mono tracking-[0.28em] text-center text-[16px]`}
                      />
                      {errors.otp && (
                        <p className="text-[12px] font-medium text-[#B42318]">{errors.otp}</p>
                      )}
                      <button
                        type="submit"
                        className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                      >
                        {bn ? 'নিশ্চিত করুন' : 'Confirm New Number'}
                      </button>
                    </form>
                  )}

                  {changeStep === 'done' && (
                    <div className="mt-5 text-center py-2">
                      <div className="mx-auto w-12 h-12 rounded-full bg-[#E8F5EE] text-[#0E6B40] flex items-center justify-center">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <p className="mt-3 font-semibold text-[#0F2340]">
                        {bn ? 'প্রোটোটাইপ ধাপ সম্পন্ন' : 'Prototype steps complete'}
                      </p>
                      <p className="mt-1 text-[12.5px] text-[#5B6E87]">
                        {bn
                          ? 'কোনো অ্যাকাউন্টের তথ্য পরিবর্তন বা সংরক্ষণ করা হয়নি।'
                          : 'No account information was changed or saved.'}
                      </p>
                    </div>
                  )}

                  <div className="mt-5 pt-4 border-t border-[#E6ECF4] text-center">
                    <button
                      type="button"
                      onClick={() => navigateView('signin')}
                      className="text-[12.5px] font-semibold text-[#1E56A0] hover:underline underline-offset-2 cursor-pointer"
                    >
                      {bn ? 'সাইন ইনে ফিরে যান' : 'Back to Sign in'}
                    </button>
                  </div>
                </div>
              )}

              {/* -------- SPECIAL REGISTRATION FOR NRB -------- */}
              {view === 'nrb' && (
                <div>
                  <h1 className="font-display text-[21px] font-bold tracking-[-0.02em] text-[#0F2340]">
                    {bn ? 'এনআরবি বিশেষ নিবন্ধন' : 'Special Registration for NRB'}
                  </h1>
                  <p className="mt-1 text-[13px] leading-relaxed text-[#5B6E87]">
                    {bn
                      ? 'বিদেশে বসবাসকারী করদাতাদের জন্য ইমেইল ভিত্তিক নিবন্ধন ও পাসওয়ার্ড রিসেট।'
                      : 'For Non-Resident Bangladeshis without a local biometric SIM card.'}
                  </p>

                  {!nrbSubmitted ? (
                    <form onSubmit={handleNrbSubmit} className="mt-5 space-y-4" noValidate>
                      <div>
                        <label
                          htmlFor="nrb-tin"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn ? 'টিআইএন নম্বর (TIN)' : "Taxpayer's Identification Number (TIN)"}
                        </label>
                        <input
                          id="nrb-tin"
                          type="text"
                          inputMode="numeric"
                          value={nrbTin}
                          onChange={(e) => setNrbTin(e.target.value)}
                          placeholder="e.g. 160583923490"
                          className={`${inputBase} font-mono`}
                        />
                        {errors.tin && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.tin}
                          </p>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="nrb-email"
                          className="block text-[12.5px] font-semibold text-[#1E3554] mb-1.5"
                        >
                          {bn ? 'ইমেইল ঠিকানা' : 'Email Address'}
                        </label>
                        <input
                          id="nrb-email"
                          type="email"
                          value={nrbEmail}
                          onChange={(e) => setNrbEmail(e.target.value)}
                          placeholder="name@example.com"
                          className={inputBase}
                        />
                        {errors.email && (
                          <p className="mt-1 text-[12px] font-medium text-[#B42318]">
                            {errors.email}
                          </p>
                        )}
                      </div>

                      <button
                        type="submit"
                        className="w-full h-11 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[14px] font-semibold transition-colors cursor-pointer"
                      >
                        {bn ? 'নির্দেশিকা ও আবেদন শুরু করুন' : 'Continue with Email Verification'}
                      </button>
                    </form>
                  ) : (
                    <div className="mt-5 rounded-xl bg-[#EBF7F1] border border-[#C6E5D4] p-4 text-center">
                      <CheckCircle2 className="w-6 h-6 text-[#0E6B40] mx-auto" />
                      <p className="mt-2 text-[13px] font-semibold text-[#0F2340]">
                        {bn ? 'আবেদন তথ্য প্রস্তুত' : 'Ready for Official NRB Application'}
                      </p>
                      <a
                        href={ERETURN_AUTH_URLS.nrbInstructions}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 w-full h-10 rounded-lg bg-[#1E56A0] hover:bg-[#174683] text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <span>
                          {bn ? 'অফিসিয়াল এনআরবি নির্দেশিকা' : 'Open Official NRB Portal'}
                        </span>
                        <ArrowUpRight className="w-4 h-4" />
                      </a>
                    </div>
                  )}

                  <div className="mt-5 pt-4 border-t border-[#E6ECF4] flex items-center justify-between text-[12.5px]">
                    <a
                      href={ERETURN_AUTH_URLS.nrbInstructions}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#4B617C] hover:text-[#1E56A0] hover:underline"
                    >
                      <span>{bn ? 'সরকারি নির্দেশিকা' : 'Official instructions'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    <button
                      type="button"
                      onClick={() => navigateView('signin')}
                      className="font-semibold text-[#1E56A0] hover:underline cursor-pointer"
                    >
                      {bn ? 'সাইন ইনে ফিরুন' : 'Back to Sign in'}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Below Card NRB Callout matching reference layout */}
            <div className="mt-5 text-center">
              <p className="text-[11.5px] leading-relaxed text-[#64748B] px-2">
                {bn
                  ? 'বিদেশে বসবাস করলে এবং বাংলাদেশি নিবন্ধিত মোবাইল নম্বর ব্যবহার করতে না পারলে ইমেইলের মাধ্যমে আবেদন করুন।'
                  : 'Apply using your email if you live abroad and cannot use a Bangladesh-registered mobile number.'}
              </p>
              <button
                type="button"
                onClick={() => navigateView('nrb')}
                className="mt-2.5 w-full h-11 rounded-xl border border-[#CBD8EC] bg-white hover:bg-[#EDF3FB] hover:border-[#1E56A0]/50 text-[#1E56A0] text-[13px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Globe className="w-4 h-4" aria-hidden="true" />
                <span>
                  {bn ? 'প্রবাসীদের (NRB) বিশেষ নিবন্ধন' : 'Special Registration for NRB'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Registration guidance modal from the uploaded portal prototype. */}
      {showBiometricModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2340]/45 backdrop-blur-[2px]"
          onClick={() => setShowBiometricModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="biometric-modal-title"
            className="w-full max-w-[440px] bg-white border border-[#DCE4EE] rounded-2xl p-6 shadow-xl text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex justify-end -mt-1 -mr-1">
              <button
                type="button"
                onClick={() => setShowBiometricModal(false)}
                aria-label={bn ? 'বন্ধ করুন' : 'Close notice'}
                className="w-8 h-8 rounded-full border border-[#DCE4EE] text-[#5B6E87] hover:text-[#0F2340] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mx-auto -mt-2 w-12 h-12 rounded-full bg-[#EBF7F1] text-[#0E6B40] flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <h2
              id="biometric-modal-title"
              className="mt-4 font-display text-[17px] font-bold text-[#0F2340] leading-snug"
            >
              {bn
                ? 'প্রোটোটাইপ নোটিশ: এখানে বায়োমেট্রিক যাচাই হয় না'
                : 'Prototype notice: no biometric verification is performed here'}
            </h2>
            <p className="mt-2 text-[13.5px] text-[#334155] leading-relaxed">
              রেজিস্ট্রেশন করার পূর্বে আপনার মোবাইল নাম্বারটি বায়োমেট্রিক ভেরিফাইড কিনা চেক করুন
            </p>
            <p className="mt-3 text-[12px] leading-relaxed text-[#5B6E87]">
              এই প্রোটোটাইপ কোনো পরিচয় বা বায়োমেট্রিক যাচাই করে না এবং তথ্য সংরক্ষণ করে না।
            </p>
            <p className="mt-2.5 px-3 py-2 rounded-lg bg-[#F4F7FC] border border-[#DCE4EE] text-[13px] font-semibold text-[#0F2340]">
              আপনার ফোন থেকে <span className="font-mono text-[#1E56A0]">*১৬০০১#</span> নম্বরে ডায়াল
              করে নাম্বারটি বায়োমেট্রিক ভেরিফাইড কিনা জেনে নিন
            </p>

            <p className="mt-3 text-[12.5px] text-[#5B6E87]">
              For further information, please visit our{' '}
              <a
                href={NBR_SUPPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#1E56A0] underline underline-offset-2"
              >
                FAQ &amp; Support
              </a>
            </p>

            <button
              type="button"
              onClick={() => setShowBiometricModal(false)}
              className="mt-5 px-8 h-10 rounded-lg bg-[#0E6B40] hover:bg-[#0B5734] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}

      {/* Help & Video User Guide Modal */}
      {showHelpModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2340]/45 backdrop-blur-[2px]"
          onClick={() => setShowHelpModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="help-modal-title"
            className="w-full max-w-md bg-white border border-[#DCE4EE] rounded-2xl p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="help-modal-title"
                  className="font-display text-[18px] font-bold text-[#0F2340] flex items-center gap-2"
                >
                  <HelpCircle className="w-5 h-5 text-[#1E56A0]" />
                  <span>{bn ? 'সহায়তা ও ভিডিও নির্দেশিকা' : 'Help & User Guide'}</span>
                </h2>
                <p className="mt-1 text-[12.5px] text-[#5B6E87]">
                  {bn
                    ? 'অফিসিয়াল টিউটোরিয়াল ও সহায়তার লিংকসমূহ।'
                    : 'Official tutorials and taxpayer assistance resources.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowHelpModal(false)}
                aria-label={bn ? 'বন্ধ করুন' : 'Close help dialog'}
                className="w-8 h-8 rounded-full border border-[#DCE4EE] text-[#5B6E87] hover:text-[#0F2340] flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {[
                {
                  label: bn ? 'কিভাবে নিবন্ধন করবেন (ভিডিও)' : 'How to Register (Video)',
                  href: ERETURN_AUTH_URLS.videoRegister,
                },
                {
                  label: bn
                    ? 'কিভাবে আয়কর রিটার্ন দাখিল করবেন (ভিডিও)'
                    : 'How to File Tax Return (Video)',
                  href: ERETURN_AUTH_URLS.videoFileReturn,
                },
                {
                  label: bn
                    ? 'অনলাইনে কর সনদ সংগ্রহ (ভিডিও)'
                    : 'How to Get Tax Certificate Online (Video)',
                  href: ERETURN_AUTH_URLS.videoCertificate,
                },
                {
                  label: bn
                    ? 'এনআরবি বিশেষ নিবন্ধন নির্দেশিকা'
                    : 'Special Registration for NRB',
                  href: ERETURN_AUTH_URLS.nrbInstructions,
                },
                {
                  label: bn ? 'FAQ ও কর সহায়তা কেন্দ্র' : 'FAQ & Contact Tax Support (16555)',
                  href: NBR_SUPPORT_URL,
                },
              ].map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] hover:border-[#1E56A0]/45 hover:bg-[#F4F7FC] text-[13px] font-medium text-[#1E3554] transition-colors"
                >
                  <span>{item.label}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#1E56A0] shrink-0" />
                </a>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
