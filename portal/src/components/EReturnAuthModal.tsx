import { useEffect } from 'react';
import { ArrowRight, X } from 'lucide-react';
import { Language } from '../data/services';

interface EReturnAuthModalProps {
  open: boolean;
  language: Language;
  onClose: () => void;
  onSelectSignIn: () => void;
  onSelectSignUp: () => void;
}

export function EReturnAuthModal({
  open,
  language,
  onClose,
  onSelectSignIn,
  onSelectSignUp,
}: EReturnAuthModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0E241B]/45 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ereturn-auth-title"
        className="w-full max-w-md bg-white border border-[#DCE5E0] rounded-2xl p-6 sm:p-7 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="ereturn-auth-title"
              className="font-display text-xl font-bold tracking-[-0.02em] text-[#0E241B]"
            >
              {language === 'bn'
                ? 'আপনি কি ই-রিটার্ন সিস্টেমে নিবন্ধিত?'
                : 'Are you registered in eReturn System?'}
            </h2>
            <p className="mt-1.5 text-sm text-[#4C6459]">
              {language === 'bn'
                ? 'এগিয়ে যেতে নিচের যেকোনো একটি বিকল্প নির্বাচন করুন।'
                : 'Please select an option below to proceed.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'bn' ? 'বন্ধ করুন' : 'Close dialog'}
            className="w-9 h-9 rounded-full border border-[#DCE5E0] text-[#4C6459] hover:text-[#0E241B] hover:border-[#1E56A0]/40 flex items-center justify-center shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E56A0]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectSignIn();
            }}
            className="w-full inline-flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#1E56A0] hover:bg-[#174683] text-white text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E56A0] focus-visible:ring-offset-2"
          >
            <span>
              {language === 'bn' ? 'আমি ইতিমধ্যে নিবন্ধিত' : 'I am already registered'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onSelectSignUp();
            }}
            className="w-full inline-flex items-center justify-between gap-3 px-4 py-3.5 rounded-xl bg-[#F4F7FC] hover:bg-[#E8EFF9] border border-[#CBD8EC] text-[#122D52] text-sm font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E56A0] focus-visible:ring-offset-2"
          >
            <span>
              {language === 'bn' ? 'আমি এখনো নিবন্ধিত নই' : 'I am not yet registered'}
            </span>
            <ArrowRight className="w-4 h-4 shrink-0 text-[#1E56A0]" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
