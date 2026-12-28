import { useState } from 'react';
import { ArrowUpRight, Globe } from 'lucide-react';
import { EReturnMark, NbrSeal } from './components/NbrEmblem';
import { BentoGrid } from './components/BentoGrid';
import { EReturnAuthModal } from './components/EReturnAuthModal';
import { AuthPage } from './components/AuthPage';
import parliamentBanner from './assets/images/parliament_hero_banner_1798392643278.jpg';
import { Language, NBR_SUPPORT_URL } from './data/services';
import type { AuthView } from './utils/authValidation';

export default function App() {
  const [language, setLanguage] = useState<Language>('en');
  const [eReturnModalOpen, setEReturnModalOpen] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activePage, setActivePage] = useState<'portal' | 'auth'>('portal');
  const [authInitialView, setAuthInitialView] = useState<AuthView>('signin');

  const toggleLanguage = () => {
    setLanguage((prev) => (prev === 'en' ? 'bn' : 'en'));
  };

  const openAuth = (mode: AuthView) => {
    setAuthInitialView(mode);
    setActivePage('auth');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const continueToDashboard = () => {
    window.parent.postMessage({ type: 'corporate-ereturn-entry-complete' }, '*');
  };

  if (activePage === 'auth') {
    return (
      <AuthPage
        initialView={authInitialView}
        language={language}
        onToggleLanguage={toggleLanguage}
        onBackToPortal={() => setActivePage('portal')}
        onComplete={continueToDashboard}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F9FBFA] text-[#0E241B] overflow-x-clip">
      {/* Minimal 1-row Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#E4ECE8]">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-4">
          <a
            href="#top"
            className="inline-flex items-center gap-2.5 sm:gap-3 whitespace-nowrap shrink-0 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006B47]"
            aria-label="National Board of Revenue eReturn Home"
          >
            <NbrSeal className="w-8 h-8 sm:w-9 sm:h-9 shrink-0" />
            <EReturnMark size="compact" />
          </a>

          <button
            type="button"
            onClick={toggleLanguage}
            aria-label={language === 'en' ? 'Switch language to Bengali' : 'Switch language to English'}
            className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-1.5 text-xs font-semibold text-[#1F3A2E] bg-white border border-[#D4DFD9] hover:border-[#006B47]/45 hover:bg-[#F3F8F5] rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006B47]"
          >
            <Globe className="w-3.5 h-3.5 text-[#006B47]" aria-hidden="true" />
            <span>{language === 'en' ? 'বাংলা' : 'English'}</span>
          </button>
        </div>
      </header>

      <main id="top" className="flex-1 flex flex-col">
        {/* Serene Mint Hero Band with Jatiya Sangsad Bhaban Illustration (visible on mobile & desktop) */}
        <section className="nbr-hero-band relative overflow-hidden border-b border-[#D7E6DF]">
          <div className="max-w-[1040px] mx-auto px-4 sm:px-8 relative min-h-[168px] sm:min-h-[256px] lg:min-h-[296px] flex items-center">
            <div className="relative z-10 py-10 sm:py-16 pb-14 sm:pb-24 max-w-[240px] sm:max-w-lg">
              <h1
                className="font-display font-bold tracking-[-0.03em] leading-[1.08] text-[#0E241B]"
                style={{ fontSize: 'clamp(1.9rem, 4.4vw, 3.1rem)', textWrap: 'balance' }}
              >
                {language === 'bn' ? (
                  <>
                    করদাতা <span className="text-[#006B47]">সেবাসমূহ</span>
                  </>
                ) : (
                  <>
                    Taxpayer <span className="text-[#006B47]">Services</span>
                  </>
                )}
              </h1>
            </div>

            {!heroImgFailed && (
              <div
                aria-hidden="true"
                className="pointer-events-none select-none absolute -right-12 sm:-right-10 lg:-right-16 bottom-0 top-0 w-[68%] sm:w-[62%] max-w-[660px] flex items-end opacity-60 sm:opacity-100"
              >
                <img
                  src={parliamentBanner}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover object-[center_58%] nbr-hero-illustration-mask"
                />
              </div>
            )}
          </div>
        </section>

        {/* Overlapping Architectural 6-Box Bento Grid */}
        <section
          aria-label={language === 'bn' ? 'এনবিআর করদাতা সেবা কার্ডসমূহ' : 'NBR Taxpayer Service Portals'}
          className="relative z-20 max-w-[1040px] w-full mx-auto px-4 sm:px-8 -mt-7 sm:-mt-10 lg:-mt-12 pb-8 sm:pb-10"
        >
          <BentoGrid
            language={language}
            onOpenEReturn={() => setEReturnModalOpen(true)}
          />
        </section>
      </main>

      {/* Quiet Official Footer */}
      <footer className="mt-auto pt-2 pb-6">
        <div className="max-w-[1040px] mx-auto px-4 sm:px-8 border-t border-[#E2EAE6] pt-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 text-xs text-[#546B60]">
          <p className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2.5 gap-y-1 text-center sm:text-left">
            <span>
              {language === 'bn'
                ? '© ২০২৬ জাতীয় রাজস্ব বোর্ড, বাংলাদেশ'
                : '© 2026 National Board of Revenue, Bangladesh'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {language === 'bn' ? 'হেল্পলাইন ১৬৫৫৫' : 'Helpline 16555'}
            </span>
          </p>

          <a
            href={NBR_SUPPORT_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-semibold text-[#006B47] hover:text-[#004D32] hover:underline underline-offset-4 whitespace-nowrap rounded px-1 py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#006B47]"
          >
            <span>{language === 'bn' ? 'কর সহায়তায় যোগাযোগ করুন' : 'Contact tax support'}</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
        <p className="max-w-[1040px] mx-auto px-4 sm:px-8 mt-3 text-center sm:text-left text-[11px] leading-relaxed text-[#64748B]">
          {language === 'bn'
            ? 'ইন্টারঅ্যাকটিভ প্রোটোটাইপ: ফরম্যাট ও নমুনা ইনপুট শুধু এই ব্রাউজারে যাচাই হয়; কোনো তথ্য পাঠানো বা সংরক্ষণ করা হয় না। লাইভ সেবার জন্য সরকারি NBR লিংক ব্যবহার করুন।'
            : 'Interactive prototype: formats and sample inputs are checked in this browser only; no information is sent or saved. Use the official NBR links for live services.'}
        </p>
      </footer>

      <EReturnAuthModal
        open={eReturnModalOpen}
        language={language}
        onClose={() => setEReturnModalOpen(false)}
        onSelectSignIn={() => openAuth('signin')}
        onSelectSignUp={() => openAuth('signup')}
      />
    </div>
  );
}
