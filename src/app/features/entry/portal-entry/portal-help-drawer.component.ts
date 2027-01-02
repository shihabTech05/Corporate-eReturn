import { Component, ElementRef, EventEmitter, Input, OnChanges, Output, SimpleChanges, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import type { AuthView } from './portal-auth.validation';

type PortalLanguage = 'en' | 'bn';

interface HelpEntry {
  en: string;
  bn: string;
  descriptionEn?: string;
  descriptionBn?: string;
  href?: string;
}

@Component({
  selector: 'er-portal-help-drawer',
  standalone: true,
  imports: [FormsModule],
  template: `
    <div class="tp-help-backdrop" (click)="closed.emit()">
      <aside #helpDrawer tabindex="-1" class="tp-help-drawer" role="dialog" aria-modal="true" aria-labelledby="help-modal-title" (click)="$event.stopPropagation()">
        <div class="tp-help-drawer-head">
          <div class="tp-help-drawer-title">
            <span><i class="fi fi-rr-book-open-cover" aria-hidden="true"></i></span>
            <div>
              <h2 id="help-modal-title">{{ language === 'bn' ? 'সহায়তা ও ব্যবহার নির্দেশিকা' : 'Help & User Guide' }}</h2>
              <p>{{ helpPageLabel() }}</p>
            </div>
          </div>
          <button
            type="button"
            class="tp-modal-close"
            [attr.aria-label]="language === 'bn' ? 'ডায়ালগ বন্ধ করুন' : 'Close dialog'"
            (click)="closed.emit()"
          >
            <i class="fi fi-rr-cross-small" aria-hidden="true"></i>
          </button>
        </div>
        <label class="tp-help-search">
          <i class="fi fi-rr-search" aria-hidden="true"></i>
          <span class="visually-hidden">{{ language === 'en' ? 'Search help' : 'সহায়তা খুঁজুন' }}</span>
          <input
            type="search"
            [(ngModel)]="helpSearch"
            [placeholder]="language === 'en' ? 'Search documentation...' : 'নির্দেশিকা খুঁজুন...'"
            name="helpSearch"
          >
        </label>
        <div class="tp-help-drawer-content">
          <section class="tp-help-section">
            <h3><i class="fi fi-rr-play-circle" aria-hidden="true"></i>{{ language === 'en' ? 'Official Resources' : 'অফিসিয়াল রিসোর্স' }}</h3>
            <div class="tp-help-resource-list">
              @for (item of filteredHelp(helpResources); track item.href) {
                <a [href]="item.href" target="_blank" rel="noopener noreferrer">
                  <span class="tp-help-resource-icon"><i class="fi fi-rr-document" aria-hidden="true"></i></span>
                  <span><strong>{{ helpLabel(item) }}</strong><small>{{ language === 'bn' ? item.descriptionBn : item.descriptionEn }}</small></span>
                  <i class="fi fi-rr-arrow-up-right tp-help-outbound" aria-hidden="true"></i>
                </a>
              }
            </div>
          </section>
          <section class="tp-help-section tp-help-current">
            <h3><i class="fi fi-rr-info" aria-hidden="true"></i>{{ language === 'en' ? 'Current Page Guide' : 'বর্তমান পেজ নির্দেশিকা' }}<span>{{ helpPageLabel() }}</span></h3>
            <p>{{ helpSummary() }}</p>
            <div class="tp-help-accordion">
              <button type="button" (click)="helpOpenSection = helpOpenSection === 'workflow' ? '' : 'workflow'" [attr.aria-expanded]="helpOpenSection === 'workflow'">
                <span>{{ language === 'en' ? 'Step-by-Step Workflow' : 'ধাপে ধাপে নির্দেশনা' }}</span>
                <i class="fi" [class.fi-rr-angle-down]="helpOpenSection !== 'workflow'" [class.fi-rr-angle-up]="helpOpenSection === 'workflow'" aria-hidden="true"></i>
              </button>
              @if (helpOpenSection === 'workflow') {
                <ol>@for (step of helpSteps(); track $index) { <li><span>{{ $index + 1 }}</span>{{ step }}</li> }</ol>
              }
            </div>
            <div class="tp-help-accordion">
              <button type="button" (click)="helpOpenSection = helpOpenSection === 'videos' ? '' : 'videos'" [attr.aria-expanded]="helpOpenSection === 'videos'">
                <span><i class="fi fi-rr-video-camera-alt" aria-hidden="true"></i> {{ language === 'en' ? 'Video Guides' : 'ভিডিও নির্দেশিকা' }} ({{ filteredHelp(helpVideos).length }})</span>
                <i class="fi" [class.fi-rr-angle-down]="helpOpenSection !== 'videos'" [class.fi-rr-angle-up]="helpOpenSection === 'videos'" aria-hidden="true"></i>
              </button>
              @if (helpOpenSection === 'videos') {
                <div class="tp-help-video-list">
                  @for (item of filteredHelp(helpVideos); track item.href) {
                    <a [href]="item.href" target="_blank" rel="noopener noreferrer">{{ helpLabel(item) }} <i class="fi fi-rr-arrow-up-right" aria-hidden="true"></i></a>
                  }
                </div>
              }
            </div>
            @if (authView === 'signup' || authView === 'change-mobile') {
              <button type="button" class="tp-help-biometric" (click)="biometricRequested.emit()">
                <i class="fi fi-rr-shield-check" aria-hidden="true"></i>
                {{ language === 'en' ? 'Check biometric SIM (*16001#)' : 'বায়োমেট্রিক সিম যাচাই (*16001#)' }}
                <i class="fi fi-rr-arrow-up-right" aria-hidden="true"></i>
              </button>
            }
            <div class="tp-help-accordion">
              <button type="button" (click)="helpOpenSection = helpOpenSection === 'faqs' ? '' : 'faqs'" [attr.aria-expanded]="helpOpenSection === 'faqs'">
                <span>{{ language === 'en' ? 'FAQs' : 'সাধারণ প্রশ্ন' }} ({{ filteredHelpFaqs().length }})</span>
                <i class="fi" [class.fi-rr-angle-down]="helpOpenSection !== 'faqs'" [class.fi-rr-angle-up]="helpOpenSection === 'faqs'" aria-hidden="true"></i>
              </button>
              @if (helpOpenSection === 'faqs') {
                <div class="tp-help-faq-list">
                  @for (item of filteredHelpFaqs(); track item.qEn) {
                    <article>
                      <h4>{{ language === 'bn' ? item.qBn : item.qEn }}</h4>
                      <p>{{ language === 'bn' ? item.aBn : item.aEn }}</p>
                    </article>
                  }
                </div>
              }
            </div>
          </section>
          @if (!filteredHelp(helpResources).length && !filteredHelp(helpVideos).length && !filteredHelpFaqs().length) {
            <p class="tp-help-empty">{{ language === 'en' ? 'No help content matches this search.' : 'এই খোঁজের সঙ্গে মিলেছে এমন সহায়তা নেই।' }}</p>
          }
        </div>
      </aside>
    </div>
  `,
  styleUrl: './portal-help-drawer.component.scss',
})
export class PortalHelpDrawerComponent implements OnChanges {
  @Input({ required: true }) language: PortalLanguage = 'en';
  @Input({ required: true }) authView: AuthView = 'signin';
  @Output() closed = new EventEmitter<void>();
  @Output() biometricRequested = new EventEmitter<void>();

  @ViewChild('helpDrawer') private helpDrawer?: ElementRef<HTMLElement>;

  helpSearch = '';
  helpOpenSection = 'workflow';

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

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['authView']) {
      this.helpSearch = '';
      this.helpOpenSection = this.authView === 'signup' ? 'videos' : 'workflow';
    }
  }

  getDrawerElement(): HTMLElement | null {
    return this.helpDrawer?.nativeElement ?? null;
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
      signin: { en: 'Login', bn: 'লগইন' },
      signup: { en: 'Sign Up', bn: 'নিবন্ধন' },
      'forgot-password': { en: 'Password Reset', bn: 'পাসওয়ার্ড রিসেট' },
      'change-mobile': { en: 'Change Mobile', bn: 'মোবাইল পরিবর্তন' },
      nrb: { en: 'NRB Access', bn: 'এনআরবি নিবন্ধন' },
    };
    return labels[this.authView][this.language];
  }

  helpSummary(): string {
    const guide: Record<AuthView, { en: string; bn: string }> = {
      signin: { en: 'Login with your 12-digit TIN and password to continue to the eReturn dashboard.', bn: 'ড্যাশবোর্ডে যেতে ১২ ডিজিটের টিআইএন ও পাসওয়ার্ড দিয়ে লগইন করুন।' },
      signup: { en: 'Register as an individual or company with the required TIN and a biometric-verified mobile number.', bn: 'প্রয়োজনীয় টিআইএন ও বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর দিয়ে ব্যক্তি বা কোম্পানি হিসেবে নিবন্ধন করুন।' },
      'forgot-password': { en: 'Verify your TIN and registered mobile number, then enter the OTP to return to Login.', bn: 'টিআইএন ও নিবন্ধিত মোবাইল নম্বর যাচাই করে ওটিপি দিন, তারপর লগইনে ফিরুন।' },
      'change-mobile': { en: 'Enter your TIN and new biometric-verified mobile number, then confirm the OTP.', bn: 'টিআইএন ও নতুন বায়োমেট্রিক যাচাইকৃত মোবাইল নম্বর লিখে ওটিপি নিশ্চিত করুন।' },
      nrb: { en: 'Non-Resident Bangladeshis can use email and the official NRB instructions to continue.', bn: 'প্রবাসী বাংলাদেশিরা ইমেইল ও সরকারি এনআরবি নির্দেশিকা ব্যবহার করে এগোতে পারেন।' },
    };
    return guide[this.authView][this.language];
  }

  helpSteps(): string[] {
    const guides: Record<AuthView, { en: string[]; bn: string[] }> = {
      signin: { en: ['Enter your 12-digit TIN and password.', 'Use Forgot password or Change mobile if you need account recovery.', 'Submit to continue to the existing eReturn dashboard.'], bn: ['১২ ডিজিটের টিআইএন ও পাসওয়ার্ড লিখুন।', 'অ্যাকাউন্ট পুনরুদ্ধারে পাসওয়ার্ড ভুলে গেলে বা মোবাইল পরিবর্তন বেছে নিন।', 'বিদ্যমান ই-রিটার্ন ড্যাশবোর্ডে যেতে জমা দিন।'] },
      signup: { en: ['Choose Individual or Company.', 'Enter the applicable TIN details and a registered mobile number.', 'Complete the verification steps shown on screen.'], bn: ['ব্যক্তিগত বা কোম্পানি নির্বাচন করুন।', 'প্রযোজ্য টিআইএন তথ্য ও নিবন্ধিত মোবাইল নম্বর লিখুন।', 'পর্দায় দেখানো যাচাই ধাপগুলো সম্পন্ন করুন।'] },
      'forgot-password': { en: ['Enter your TIN to locate the registered number.', 'Confirm the registered mobile number.', 'Enter the six-digit OTP and return to Login.'], bn: ['নিবন্ধিত নম্বর খুঁজতে টিআইএন লিখুন।', 'নিবন্ধিত মোবাইল নম্বর নিশ্চিত করুন।', 'ছয় ডিজিটের ওটিপি দিয়ে লগইনে ফিরুন।'] },
      'change-mobile': { en: ['Check that the new SIM is biometric verified.', 'Enter your TIN and new mobile number.', 'Confirm the OTP for the new number.'], bn: ['নতুন সিম বায়োমেট্রিক যাচাইকৃত কিনা দেখুন।', 'টিআইএন ও নতুন মোবাইল নম্বর লিখুন।', 'নতুন নম্বরের ওটিপি নিশ্চিত করুন।'] },
      nrb: { en: ['Provide a valid TIN and active email address.', 'Continue to the official NRB registration instructions.', 'Follow the instructions on the official portal.'], bn: ['সঠিক টিআইএন ও সক্রিয় ইমেইল ঠিকানা দিন।', 'সরকারি এনআরবি নিবন্ধন নির্দেশিকায় এগিয়ে যান।', 'সরকারি পোর্টালের নির্দেশনা অনুসরণ করুন।'] },
    };
    return guides[this.authView][this.language];
  }
}
