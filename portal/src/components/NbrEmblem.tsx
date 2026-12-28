import React from 'react';

export function NbrSeal({ className = 'w-14 h-14' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Outer ring */}
      <circle cx="40" cy="40" r="37" fill="#FFFFFF" stroke="#006A4E" strokeWidth="2.8" />
      <circle cx="40" cy="40" r="29.5" stroke="#006A4E" strokeWidth="1.2" opacity="0.55" />
      {/* Micro-text emblem dots representing official bilingual seal border */}
      <circle
        cx="40"
        cy="40"
        r="33.2"
        stroke="#006A4E"
        strokeWidth="1.8"
        strokeDasharray="1.8 3.2"
        opacity="0.72"
      />
      {/* Four small crimson stars along outer band */}
      <circle cx="40" cy="7.2" r="1.4" fill="#D11C2E" />
      <circle cx="40" cy="72.8" r="1.4" fill="#D11C2E" />
      <circle cx="7.2" cy="40" r="1.4" fill="#D11C2E" />
      <circle cx="72.8" cy="40" r="1.4" fill="#D11C2E" />
      {/* Central crimson sun disc */}
      <circle cx="40" cy="40" r="25.5" fill="#DF1E26" />
      {/* Subtle golden map silhouette */}
      <path
        d="M38.9 22.8C36.6 23.9 34.7 26.2 34.5 28.8C34.3 30.6 32.8 31.8 32.4 33.6C31.9 35.7 33.7 37.8 33.4 40.1C33.1 42.7 30.9 44.5 31.9 47.2C32.6 49.1 34.9 50.1 35.7 52C36.2 53.3 35.8 55.2 37.1 56C38.6 56.9 40.3 55.2 41.3 54C42.4 52.6 42.3 50.6 43.6 49.4C45.1 48 47.5 47.8 47.8 45.4C48.1 43.2 46.2 41.6 46.4 39.4C46.5 37 48.6 35.3 48 32.9C47.4 30.9 45.5 29.8 44.7 27.9C43.8 25.8 44.1 23.2 41.7 22.4C40.7 22.1 39.7 22.4 38.9 22.8Z"
        fill="#F4D03F"
      />
    </svg>
  );
}

export function EReturnMark({
  size = 'banner',
}: {
  size?: 'banner' | 'compact';
}) {
  const isBanner = size === 'banner';
  return (
    <div
      className="inline-flex flex-col items-end select-none whitespace-nowrap shrink-0"
      aria-label="eReturn"
    >
      <div
        className={`font-display font-bold tracking-[-0.03em] leading-none flex items-baseline ${
          isBanner ? 'text-[38px] sm:text-[46px]' : 'text-2xl'
        }`}
      >
        <span className="text-[#196738]">e</span>
        <span className="relative inline-block text-[#196738] ml-[0.04em]">
          R
          <span
            className={`absolute rounded-full bg-[#DF1E26] ${
              isBanner
                ? 'top-[9px] sm:top-[11px] left-[11px] sm:left-[13px] w-[7.5px] sm:w-[8.5px] h-[7.5px] sm:h-[8.5px]'
                : 'top-[4.5px] left-[6px] w-[4px] h-[4px]'
            }`}
            aria-hidden="true"
          />
        </span>
        <span className="text-[#2E7D32]">eturn</span>
      </div>
      {/* Signature tapered green stroke underline */}
      <svg
        viewBox="0 0 180 8"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={isBanner ? 'w-[138px] sm:w-[164px] h-[6px] mt-1' : 'w-[80px] h-[4px] mt-0.5'}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ereturn-bar" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#196738" stopOpacity="0.1" />
            <stop offset="28%" stopColor="#196738" stopOpacity="0.95" />
            <stop offset="72%" stopColor="#66A62F" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#A5CC47" stopOpacity="0.25" />
          </linearGradient>
        </defs>
        <path d="M0 4 Q90 0.8 180 4 Q90 7.2 0 4 Z" fill="url(#ereturn-bar)" />
      </svg>
    </div>
  );
}
