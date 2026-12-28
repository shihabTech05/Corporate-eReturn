import type { CSSProperties } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Language, NBR_SERVICES, NbrService, ServiceId } from '../data/services';
import {
  EReturnLineArt,
  ETdsLineArt,
  ETinLineArt,
  PsrVerifyLineArt,
  SupportLineArt,
  TrmsLineArt,
} from './ServiceLineArt';

interface BentoGridProps {
  language: Language;
  onOpenEReturn: () => void;
}

export function BentoGrid({ language, onOpenEReturn }: BentoGridProps) {
  const getService = (id: ServiceId): NbrService =>
    NBR_SERVICES.find((s) => s.id === id) ?? NBR_SERVICES[0];

  const ereturn = getService('ereturn');
  const psr = getService('psr');
  const etin = getService('etin');
  const trms = getService('trms');
  const etds = getService('etds');
  const etaxservice = getService('etaxservice');

  const copy = (s: NbrService) => ({
    title: language === 'bn' ? s.bnTitle : s.title,
    subtitle: language === 'bn' ? s.bnSubtitle : s.subtitle,
  });

  const ereturnText = copy(ereturn);
  const psrText = copy(psr);
  const etinText = copy(etin);
  const trmsText = copy(trms);
  const etdsText = copy(etds);
  const supportText = copy(etaxservice);

  const borderVar = (s: NbrService): CSSProperties =>
    ({ '--hover-border': s.hoverBorderColor }) as CSSProperties;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
      {/* 1. Primary Bento Tile (2×2 on desktop, full-width lead card on mobile): eReturn */}
      <button
        type="button"
        onClick={onOpenEReturn}
        style={borderVar(ereturn)}
        className={`bento-tile group col-span-2 lg:col-span-2 lg:row-span-2 rounded-2xl p-5 sm:p-6 lg:p-7 min-h-[168px] sm:min-h-[212px] lg:min-h-[304px] text-left flex flex-row lg:flex-col items-end lg:items-stretch justify-between gap-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${ereturn.ringHoverClass} ${ereturn.bgClass}`}
      >
        <div className="relative z-10 self-start pr-9 lg:pr-12">
          <h2
            className={`font-display text-[25px] sm:text-[28px] lg:text-[32px] font-bold tracking-[-0.028em] leading-[1.08] ${ereturn.headingClass}`}
          >
            {ereturnText.title}
          </h2>
          <p className={`mt-1.5 sm:mt-2 text-[13.5px] sm:text-[15px] leading-relaxed ${ereturn.subtitleClass}`}>
            {ereturnText.subtitle}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`absolute top-4 right-4 sm:top-5 sm:right-5 z-20 w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${ereturn.arrowClass}`}
        >
          <ArrowUpRight className="w-4 h-4" strokeWidth={1.75} />
        </span>

        {/* Scaled-down monoline editorial mark (transitions to filled on hover without movement) */}
        <div
          aria-hidden="true"
          className="relative shrink-0 lg:mt-4 lg:self-end pointer-events-none select-none"
        >
          <EReturnLineArt className="w-[116px] sm:w-[152px] lg:w-[182px] h-auto" />
        </div>
      </button>

      {/* 2. Top-Right Wide Tile (2×1): ReturnVerify / PSR */}
      <a
        href={psr.href}
        target="_blank"
        rel="noopener noreferrer"
        style={borderVar(psr)}
        className={`bento-tile group col-span-2 lg:col-span-2 rounded-2xl p-5 sm:p-6 min-h-[118px] sm:min-h-[144px] text-left flex items-end justify-between gap-3 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 ${psr.ringHoverClass} ${psr.bgClass}`}
      >
        <div className="relative z-10 self-start pr-8">
          <h2
            className={`font-display text-[18px] sm:text-[20px] lg:text-[21px] font-bold tracking-[-0.02em] leading-tight ${psr.headingClass}`}
          >
            {psrText.title}
          </h2>
          <p className={`mt-1 sm:mt-1.5 text-[13px] sm:text-[13.5px] ${psr.subtitleClass}`}>
            {psrText.subtitle}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`absolute top-4 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${psr.arrowClass}`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </span>

        <div
          aria-hidden="true"
          className="relative shrink-0 pointer-events-none select-none"
        >
          <PsrVerifyLineArt className="w-[82px] sm:w-[98px] lg:w-[104px] h-auto" />
        </div>
      </a>

      {/* 3. Utility Square (1×1 on mobile & desktop!): eTIN */}
      <a
        href={etin.href}
        target="_blank"
        rel="noopener noreferrer"
        style={borderVar(etin)}
        className={`bento-tile group col-span-1 rounded-2xl p-4 sm:p-5 min-h-[140px] sm:min-h-[144px] text-left flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 ${etin.ringHoverClass} ${etin.bgClass}`}
      >
        <div className="relative z-10 pr-6 sm:pr-8">
          <h2
            className={`font-display text-[17px] sm:text-[19px] font-bold tracking-[-0.02em] leading-tight ${etin.headingClass}`}
          >
            {etinText.title}
          </h2>
          <p className={`mt-1 text-[11.5px] sm:text-[12.5px] leading-snug ${etin.subtitleClass}`}>
            {etinText.subtitle}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${etin.arrowClass}`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </span>

        <div
          aria-hidden="true"
          className="relative mt-2 self-end pointer-events-none select-none"
        >
          <ETinLineArt className="w-[66px] sm:w-[82px] h-auto" />
        </div>
      </a>

      {/* 4. Utility Square (1×1 on mobile & desktop!): TRMS */}
      <a
        href={trms.href}
        target="_blank"
        rel="noopener noreferrer"
        style={borderVar(trms)}
        className={`bento-tile group col-span-1 rounded-2xl p-4 sm:p-5 min-h-[140px] sm:min-h-[144px] text-left flex flex-col justify-between focus-visible:outline-none focus-visible:ring-2 ${trms.ringHoverClass} ${trms.bgClass}`}
      >
        <div className="relative z-10 pr-6 sm:pr-8">
          <h2
            className={`font-display text-[17px] sm:text-[19px] font-bold tracking-[-0.02em] leading-tight ${trms.headingClass}`}
          >
            {trmsText.title}
          </h2>
          <p className={`mt-1 text-[11.5px] sm:text-[12.5px] leading-snug ${trms.subtitleClass}`}>
            {trmsText.subtitle}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${trms.arrowClass}`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </span>

        <div
          aria-hidden="true"
          className="relative mt-2 self-end pointer-events-none select-none"
        >
          <TrmsLineArt className="w-[66px] sm:w-[82px] h-auto" />
        </div>
      </a>

      {/* 5. Bottom-Left Wide Tile (2×1): eTaxPayment (eTDS) */}
      <a
        href={etds.href}
        target="_blank"
        rel="noopener noreferrer"
        style={borderVar(etds)}
        className={`bento-tile group col-span-2 lg:col-span-2 rounded-2xl p-5 sm:p-6 min-h-[118px] sm:min-h-[138px] text-left flex items-end justify-between gap-3 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 ${etds.ringHoverClass} ${etds.bgClass}`}
      >
        <div className="relative z-10 self-start pr-8">
          <h2
            className={`font-display text-[18px] sm:text-[20px] lg:text-[21px] font-bold tracking-[-0.02em] leading-tight ${etds.headingClass}`}
          >
            {etdsText.title}
          </h2>
          <p className={`mt-1 sm:mt-1.5 text-[13px] sm:text-[13.5px] ${etds.subtitleClass}`}>
            {etdsText.subtitle}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`absolute top-4 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${etds.arrowClass}`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </span>

        <div
          aria-hidden="true"
          className="relative shrink-0 pointer-events-none select-none"
        >
          <ETdsLineArt className="w-[86px] sm:w-[106px] lg:w-[114px] h-auto" />
        </div>
      </a>

      {/* 6. Bottom-Right Wide Tile (2×1): eTaxService */}
      <a
        href={etaxservice.href}
        target="_blank"
        rel="noopener noreferrer"
        style={borderVar(etaxservice)}
        className={`bento-tile group col-span-2 lg:col-span-2 rounded-2xl p-5 sm:p-6 min-h-[118px] sm:min-h-[138px] text-left flex items-end justify-between gap-3 sm:gap-4 focus-visible:outline-none focus-visible:ring-2 ${etaxservice.ringHoverClass} ${etaxservice.bgClass}`}
      >
        <div className="relative z-10 self-start pr-8">
          <h2
            className={`font-display text-[18px] sm:text-[20px] lg:text-[21px] font-bold tracking-[-0.02em] leading-tight ${etaxservice.headingClass}`}
          >
            {supportText.title}
          </h2>
          <p className={`mt-1 sm:mt-1.5 text-[13px] sm:text-[13.5px] ${etaxservice.subtitleClass}`}>
            {supportText.subtitle}
          </p>
        </div>

        <span
          aria-hidden="true"
          className={`absolute top-4 right-4 z-20 w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors duration-200 ${etaxservice.arrowClass}`}
        >
          <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={1.75} />
        </span>

        <div
          aria-hidden="true"
          className="relative shrink-0 pointer-events-none select-none"
        >
          <SupportLineArt className="w-[86px] sm:w-[106px] lg:w-[114px] h-auto" />
        </div>
      </a>
    </div>
  );
}
