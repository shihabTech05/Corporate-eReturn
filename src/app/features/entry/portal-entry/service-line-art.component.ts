import { Component, Input } from '@angular/core';

export type LineArtServiceId = 'ereturn' | 'psr' | 'etin' | 'trms' | 'etds' | 'etaxservice';

@Component({
  selector: 'er-service-line-art',
  standalone: true,
  host: {
    '[class.tp-art-host--equal]': 'showEqualBackdrop',
  },
  template: `
    @if (showEqualBackdrop) {
      <svg class="tp-art-backdrop" viewBox="0 0 280 86" preserveAspectRatio="xMidYMid slice" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <linearGradient [attr.id]="'tp-bg-fade-' + serviceId" x1="0" y1="0" x2="280" y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stop-color="#fff" stop-opacity="0" />
            <stop offset="16%" stop-color="#fff" stop-opacity="1" />
            <stop offset="36%" stop-color="#fff" stop-opacity="0.72" />
            <stop offset="50%" stop-color="#fff" stop-opacity="0.18" />
            <stop offset="64%" stop-color="#fff" stop-opacity="0.72" />
            <stop offset="84%" stop-color="#fff" stop-opacity="1" />
            <stop offset="100%" stop-color="#fff" stop-opacity="0" />
          </linearGradient>
          <mask [attr.id]="'tp-bg-mask-' + serviceId" maskUnits="userSpaceOnUse" x="0" y="0" width="280" height="86">
            <rect x="0" y="0" width="280" height="86" [attr.fill]="'url(#tp-bg-fade-' + serviceId + ')'" />
          </mask>
        </defs>
        <g [attr.mask]="'url(#tp-bg-mask-' + serviceId + ')'" class="tp-art-backdrop-lines">
          <line x1="8" y1="73" x2="272" y2="73" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" stroke-linecap="round" />
          <line x1="20" y1="78" x2="260" y2="78" stroke="currentColor" stroke-width="0.9" stroke-opacity="0.1" stroke-dasharray="2 5" stroke-linecap="round" />
          @switch (serviceId) {
            @case ('etin') {
              <path d="M26 35V25H38" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.22" stroke-linecap="round" stroke-linejoin="round" />
              <line x1="40" y1="43" x2="62" y2="43" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" stroke-linecap="round" />
              <line x1="40" y1="51" x2="54" y2="51" stroke="currentColor" stroke-width="1" stroke-opacity="0.13" stroke-linecap="round" />
              <circle cx="67" cy="29" r="2.1" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
              <path d="M222 27L226.5 31.5L222 36L217.5 31.5Z" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" stroke-linejoin="round" />
              <line x1="202" y1="47" x2="226" y2="47" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" stroke-dasharray="3 4" stroke-linecap="round" />
              <path d="M238 59H250V48" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.22" stroke-linecap="round" stroke-linejoin="round" />
            }
            @case ('ereturn') {
              <path d="M32 25H48V35" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.2" stroke-linecap="round" stroke-linejoin="round" />
              <path d="M32 25V47" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.2" stroke-linecap="round" />
              <line x1="40" y1="55" x2="66" y2="55" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" stroke-linecap="round" />
              <line x1="46" y1="61" x2="64" y2="61" stroke="currentColor" stroke-width="1" stroke-opacity="0.12" stroke-linecap="round" />
              <path d="M226 27V33M223 30H229" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.22" stroke-linecap="round" />
              <path d="M204 58A24 24 0 0 1 232 42" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" stroke-dasharray="3 4" stroke-linecap="round" />
              <circle cx="242" cy="56" r="2.5" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
            }
            @case ('psr') {
              <path d="M36 58A24 24 0 0 1 60 28" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" stroke-dasharray="3 4" stroke-linecap="round" />
              <circle cx="32" cy="36" r="2.6" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
              <line x1="48" y1="53" x2="68" y2="53" stroke="currentColor" stroke-width="1" stroke-opacity="0.15" stroke-linecap="round" />
              <path d="M234 26H244V58H234" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.2" stroke-linecap="round" stroke-linejoin="round" />
              <line x1="204" y1="38" x2="224" y2="38" stroke="currentColor" stroke-width="1" stroke-opacity="0.17" stroke-linecap="round" />
              <line x1="204" y1="46" x2="218" y2="46" stroke="currentColor" stroke-width="1" stroke-opacity="0.13" stroke-linecap="round" />
            }
            @case ('trms') {
              <circle cx="34" cy="49" r="2.8" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
              <circle cx="62" cy="34" r="2.3" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" />
              <line x1="37" y1="47" x2="59" y2="36" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" stroke-dasharray="2.5 3.5" stroke-linecap="round" />
              <line x1="32" y1="60" x2="62" y2="60" stroke="currentColor" stroke-width="1" stroke-opacity="0.14" stroke-linecap="round" />
              <circle cx="218" cy="34" r="2.3" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" />
              <circle cx="244" cy="49" r="2.8" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
              <line x1="221" y1="36" x2="241" y2="47" stroke="currentColor" stroke-width="1" stroke-opacity="0.16" stroke-dasharray="2.5 3.5" stroke-linecap="round" />
              <line x1="214" y1="59" x2="236" y2="59" stroke="currentColor" stroke-width="1" stroke-opacity="0.14" stroke-linecap="round" />
            }
            @case ('etds') {
              <line x1="30" y1="35" x2="56" y2="35" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" stroke-linecap="round" />
              <line x1="36" y1="43" x2="64" y2="43" stroke="currentColor" stroke-width="1" stroke-opacity="0.15" stroke-linecap="round" />
              <line x1="30" y1="51" x2="52" y2="51" stroke="currentColor" stroke-width="1" stroke-opacity="0.12" stroke-linecap="round" />
              <circle cx="64" cy="27" r="2.2" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
              <path d="M232 25H244V37" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.2" stroke-linecap="round" stroke-linejoin="round" />
              <line x1="206" y1="47" x2="238" y2="47" stroke="currentColor" stroke-width="1" stroke-opacity="0.17" stroke-dasharray="3 4" stroke-linecap="round" />
              <line x1="212" y1="55" x2="232" y2="55" stroke="currentColor" stroke-width="1" stroke-opacity="0.13" stroke-linecap="round" />
            }
            @case ('etaxservice') {
              <path d="M32 52A18 18 0 0 1 50 34" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" stroke-linecap="round" />
              <path d="M40 56A13 13 0 0 1 54 42" stroke="currentColor" stroke-width="1" stroke-opacity="0.14" stroke-linecap="round" />
              <circle cx="65" cy="30" r="2.2" stroke="currentColor" stroke-width="1" stroke-opacity="0.2" />
              <path d="M222 28H244V44" stroke="currentColor" stroke-width="1.05" stroke-opacity="0.2" stroke-linecap="round" stroke-linejoin="round" />
              <circle cx="212" cy="54" r="1.5" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" />
              <circle cx="220" cy="54" r="1.5" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" />
              <circle cx="228" cy="54" r="1.5" stroke="currentColor" stroke-width="1" stroke-opacity="0.18" />
            }
          }
        </g>
      </svg>
    }
    @switch (serviceId) {
      @case ('ereturn') {
        <svg class="tp-art-svg tp-art-ereturn" viewBox="0 0 320 210" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="16" y1="190" x2="304" y2="190" stroke="#BFCFE0" stroke-width="1.2" stroke-linecap="round" />
          <line x1="40" y1="198" x2="280" y2="198" stroke="#D9E4F0" stroke-width="1" stroke-dasharray="3 5" stroke-linecap="round" />
          <g class="tp-art-sheet-back" transform="rotate(-7 132 108)">
            <rect class="tp-art-sheet-back-rect" x="64" y="34" width="120" height="148" rx="8" fill="#FFFFFF" stroke="#92A8C2" stroke-width="1.35" />
            <line x1="80" y1="56" x2="132" y2="56" stroke="#B9CBE0" stroke-width="1.35" stroke-linecap="round" />
            <rect x="80" y="72" width="88" height="44" rx="4" stroke="#C5D4E6" stroke-width="1.1" />
            <line x1="80" y1="86" x2="168" y2="86" stroke="#C5D4E6" stroke-width="1.1" />
            <line x1="80" y1="101" x2="168" y2="101" stroke="#C5D4E6" stroke-width="1.1" />
            <line x1="112" y1="72" x2="112" y2="116" stroke="#C5D4E6" stroke-width="1.1" />
            <line x1="140" y1="72" x2="140" y2="116" stroke="#C5D4E6" stroke-width="1.1" />
            <line x1="80" y1="134" x2="152" y2="134" stroke="#C5D4E6" stroke-width="1.2" stroke-linecap="round" />
            <line x1="80" y1="146" x2="136" y2="146" stroke="#C5D4E6" stroke-width="1.2" stroke-linecap="round" />
          </g>
          <rect x="108" y="20" width="132" height="162" rx="9" fill="#FFFFFF" stroke="#243B57" stroke-width="1.5" />
          <rect x="124" y="38" width="22" height="22" rx="5" fill="#F2F6FB" stroke="#1A5FB4" stroke-width="1.35" />
          <path d="M130 49.5L133.5 53L140 46" stroke="#1A5FB4" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" />
          <line x1="156" y1="44" x2="218" y2="44" stroke="#243B57" stroke-width="1.45" stroke-linecap="round" />
          <line x1="156" y1="53" x2="196" y2="53" stroke="#859BB5" stroke-width="1.2" stroke-linecap="round" />
          <line x1="124" y1="72" x2="224" y2="72" stroke="#D5E1EE" stroke-width="1.1" />
          <line x1="124" y1="88" x2="180" y2="88" stroke="#647B96" stroke-width="1.2" stroke-linecap="round" />
          <line x1="192" y1="88" x2="224" y2="88" stroke="#1A5FB4" stroke-width="1.4" stroke-linecap="round" />
          <line x1="124" y1="102" x2="170" y2="102" stroke="#96AAC0" stroke-width="1.2" stroke-linecap="round" />
          <line x1="192" y1="102" x2="224" y2="102" stroke="#647B96" stroke-width="1.2" stroke-linecap="round" />
          <line x1="124" y1="116" x2="184" y2="116" stroke="#96AAC0" stroke-width="1.2" stroke-linecap="round" />
          <line x1="192" y1="116" x2="224" y2="116" stroke="#647B96" stroke-width="1.2" stroke-linecap="round" />
          <rect class="tp-art-chart-box" x="124" y="132" width="100" height="34" rx="5" fill="#F4F8FC" stroke="#C5D5E6" stroke-width="1.1" />
          <line x1="134" y1="145" x2="162" y2="145" stroke="#5E7694" stroke-width="1.2" stroke-linecap="round" />
          <rect class="tp-art-bar tp-art-bar--1" x="176" y="152" width="6" height="8" rx="1" fill="transparent" stroke="#647B96" stroke-width="1.1" />
          <rect class="tp-art-bar tp-art-bar--2" x="186" y="146" width="6" height="14" rx="1" fill="transparent" stroke="#647B96" stroke-width="1.1" />
          <rect class="tp-art-bar tp-art-bar--3" x="196" y="142" width="6" height="18" rx="1" fill="transparent" stroke="#1A5FB4" stroke-width="1.2" />
          <rect class="tp-art-bar tp-art-bar--tall" x="206" y="138" width="6" height="22" rx="1" fill="transparent" stroke="#1A5FB4" stroke-width="1.2" />
          <g class="tp-art-stamp">
            <circle cx="104" cy="154" r="24" fill="#FFFFFF" stroke="#1A5FB4" stroke-width="1.4" />
            <circle cx="104" cy="154" r="18.5" stroke="#1A5FB4" stroke-width="1.1" stroke-dasharray="2.5 2.5" />
            <path d="M96 154.5L101.5 160L112.5 148.5" stroke="#1A5FB4" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g class="tp-art-pen" transform="rotate(14 268 118)">
            <rect x="261" y="54" width="13" height="96" rx="3" fill="#FFFFFF" stroke="#243B57" stroke-width="1.35" />
            <line x1="261" y1="74" x2="274" y2="74" stroke="#243B57" stroke-width="1.2" />
            <line x1="267.5" y1="74" x2="267.5" y2="108" stroke="#859BB5" stroke-width="1.1" stroke-linecap="round" />
            <path d="M261 150L267.5 170L274 150" fill="#F2F6FB" stroke="#243B57" stroke-width="1.35" stroke-linejoin="round" />
            <line x1="267.5" y1="158" x2="267.5" y2="170" stroke="#1A5FB4" stroke-width="1.3" />
          </g>
        </svg>
      }
      @case ('psr') {
        <svg class="tp-art-svg tp-art-psr" viewBox="0 0 180 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="12" y1="108" x2="168" y2="108" stroke="#C8C9E0" stroke-width="1.1" stroke-linecap="round" />
          <line x1="28" y1="114" x2="152" y2="114" stroke="#DFDFF0" stroke-width="1" stroke-dasharray="3 4" stroke-linecap="round" />
          <g class="tp-art-psr-back">
            <rect class="tp-art-psr-back-rect" x="20" y="24" width="102" height="72" rx="7" fill="#FFFFFF" stroke="#9A9DB8" stroke-width="1.25" />
            <line x1="34" y1="40" x2="86" y2="40" stroke="#C0C3DA" stroke-width="1.2" stroke-linecap="round" />
            <line x1="34" y1="52" x2="78" y2="52" stroke="#D1D3E6" stroke-width="1.1" stroke-linecap="round" />
          </g>
          <g class="tp-art-psr-doc">
            <rect x="28" y="18" width="110" height="80" rx="8" fill="#FFFFFF" stroke="#3E4163" stroke-width="1.4" />
            <line x1="44" y1="36" x2="94" y2="36" stroke="#3E4163" stroke-width="1.45" stroke-linecap="round" />
            <line x1="44" y1="48" x2="102" y2="48" stroke="#9A9DB8" stroke-width="1.2" stroke-linecap="round" />
            <line x1="44" y1="59" x2="88" y2="59" stroke="#9A9DB8" stroke-width="1.2" stroke-linecap="round" />
            <rect class="tp-art-psr-pill" x="44" y="71" width="52" height="16" rx="4" fill="#F4F4FA" stroke="#C0C3DA" stroke-width="1.1" />
            <rect class="tp-art-psr-bar tp-art-psr-bar--1" x="50" y="76" width="10" height="6" rx="1.5" fill="transparent" stroke="#8588B0" stroke-width="1.1" />
            <rect class="tp-art-psr-bar tp-art-psr-bar--2" x="63" y="76" width="12" height="6" rx="1.5" fill="transparent" stroke="#5A5FA8" stroke-width="1.1" />
            <rect class="tp-art-psr-bar tp-art-psr-bar--3" x="78" y="76" width="12" height="6" rx="1.5" fill="transparent" stroke="#3B4296" stroke-width="1.1" />
          </g>
          <g class="tp-art-psr-shield">
            <path class="tp-art-psr-shield-body" d="M126 36L152 46V65C152 80 141 91.5 126 98C111 91.5 100 80 100 65V46L126 36Z" fill="#FFFFFF" stroke="#3B4296" stroke-width="1.5" stroke-linejoin="round" />
            <path class="tp-art-psr-shield-inner" d="M126 42L146 50V64C146 76 137 85.5 126 91C115 85.5 106 76 106 64V50L126 42Z" stroke="#9A9DD0" stroke-width="1" stroke-dasharray="2.5 2.5" />
            <path class="tp-art-psr-check" d="M117.5 66L123.5 72L135 60" stroke="#3B4296" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g class="tp-art-psr-lens">
            <circle cx="36" cy="24" r="14" fill="#FFFFFF" stroke="#3E4163" stroke-width="1.4" />
            <circle class="tp-art-psr-glass" cx="36" cy="24" r="10" fill="#EEF0FA" stroke="#B5B8D4" stroke-width="1" />
            <line x1="26" y1="34" x2="16" y2="44" stroke="#3E4163" stroke-width="2.1" stroke-linecap="round" />
          </g>
        </svg>
      }
      @case ('etin') {
        <svg class="tp-art-svg tp-art-etin" viewBox="0 0 180 108" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="12" y1="96" x2="168" y2="96" stroke="#B9C7D4" stroke-width="1.15" stroke-linecap="round" />
          <line x1="28" y1="102" x2="152" y2="102" stroke="#D5DFE8" stroke-width="1" stroke-dasharray="3 4" stroke-linecap="round" />
          <g class="tp-art-etin-back">
            <rect class="tp-art-etin-back-rect" x="20" y="16" width="112" height="68" rx="8" fill="#FFFFFF" stroke="#889DAE" stroke-width="1.3" />
            <line x1="34" y1="31" x2="88" y2="31" stroke="#B9C7D4" stroke-width="1.3" stroke-linecap="round" />
            <line x1="34" y1="43" x2="112" y2="43" stroke="#D1DCE6" stroke-width="1.1" stroke-linecap="round" />
          </g>
          <g class="tp-art-etin-front">
            <rect x="34" y="20" width="118" height="70" rx="8.5" fill="#FFFFFF" stroke="#1E3446" stroke-width="1.45" />
            <line class="tp-art-etin-stripe" x1="46" y1="32" x2="88" y2="32" stroke="#2B506E" stroke-width="2.2" stroke-linecap="round" />
            <rect class="tp-art-etin-chip" x="46" y="44" width="24" height="17" rx="3" stroke="#53687A" stroke-width="1.2" fill="#F0F4F8" />
            <line x1="46" y1="52.5" x2="70" y2="52.5" stroke="#899AA8" stroke-width="1" />
            <line x1="58" y1="44" x2="58" y2="61" stroke="#899AA8" stroke-width="1" />
            <rect class="tp-art-etin-bar tp-art-etin-bar--1" x="46" y="70" width="12" height="6" rx="1.5" fill="transparent" stroke="#889DAE" stroke-width="1.1" />
            <rect class="tp-art-etin-bar tp-art-etin-bar--2" x="61" y="70" width="14" height="6" rx="1.5" fill="transparent" stroke="#53687A" stroke-width="1.1" />
            <rect class="tp-art-etin-bar tp-art-etin-bar--3" x="78" y="70" width="18" height="6" rx="1.5" fill="transparent" stroke="#2B506E" stroke-width="1.1" />
            <rect class="tp-art-etin-photo" x="106" y="34" width="32" height="40" rx="5.5" fill="#F2F6FA" stroke="#889DAE" stroke-width="1.2" />
            <circle class="tp-art-etin-avatar-fg" cx="122" cy="47.5" r="5.8" stroke="#2B506E" stroke-width="1.3" />
            <path class="tp-art-etin-avatar-fg" d="M112.5 66C112.5 60.6 116.8 57.5 122 57.5C127.2 57.5 131.5 60.6 131.5 66" stroke="#2B506E" stroke-width="1.3" stroke-linecap="round" />
          </g>
          <g class="tp-art-etin-seal">
            <circle class="tp-art-etin-seal-bg" cx="30" cy="76" r="14" fill="#FFFFFF" stroke="#2B506E" stroke-width="1.35" />
            <circle cx="30" cy="76" r="10.5" stroke="#889DAE" stroke-width="1" stroke-dasharray="2.2 2.2" />
            <path class="tp-art-etin-seal-fg" d="M25 76.2L28.5 79.6L35.5 72.5" stroke="#2B506E" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          </g>
        </svg>
      }
      @case ('trms') {
        <svg class="tp-art-svg tp-art-trms" viewBox="0 0 180 108" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="12" y1="96" x2="168" y2="96" stroke="#D1C5B0" stroke-width="1.1" stroke-linecap="round" />
          <line x1="28" y1="102" x2="152" y2="102" stroke="#E5DEC9" stroke-width="1" stroke-dasharray="3 4" stroke-linecap="round" />
          <line x1="56" y1="44" x2="124" y2="44" stroke="#B7A992" stroke-width="1.2" stroke-dasharray="3 3" />
          <line x1="90" y1="44" x2="90" y2="68" stroke="#B7A992" stroke-width="1.2" />
          <g class="tp-art-trms-left">
            <circle class="tp-art-trms-left-bg" cx="38" cy="44" r="15" fill="#FFFFFF" stroke="#6E5A3C" stroke-width="1.3" />
            <circle cx="38" cy="39.5" r="4.2" stroke="#6E5A3C" stroke-width="1.25" />
            <path d="M31 51.5C32 48 34.8 46.5 38 46.5C41.2 46.5 44 48 45 51.5" stroke="#6E5A3C" stroke-width="1.25" stroke-linecap="round" />
          </g>
          <g class="tp-art-trms-badge">
            <circle class="tp-art-trms-badge-bg" cx="142" cy="44" r="15" fill="#FFFFFF" stroke="#8C5A16" stroke-width="1.35" />
            <circle class="tp-art-trms-badge-fg" cx="142" cy="39.5" r="4.2" stroke="#8C5A16" stroke-width="1.25" />
            <path class="tp-art-trms-badge-fg" d="M135 51.5C136 48 138.8 46.5 142 46.5C145.2 46.5 148 48 149 51.5" stroke="#8C5A16" stroke-width="1.25" stroke-linecap="round" />
          </g>
          <g class="tp-art-trms-case">
            <rect class="tp-art-trms-case-body" x="62" y="22" width="56" height="39" rx="6.5" fill="#FFFFFF" stroke="#4F3816" stroke-width="1.45" />
            <path class="tp-art-trms-case-top" d="M62 28.5C62 24.9 64.9 22 68.5 22H111.5C115.1 22 118 24.9 118 28.5V37H62V28.5Z" fill="#FAF5EA" stroke="#4F3816" stroke-width="1.35" />
            <path d="M79 22V17.5C79 15.6 80.5 14 82.5 14H97.5C99.5 14 101 15.6 101 17.5V22" stroke="#4F3816" stroke-width="1.4" stroke-linecap="round" />
            <rect class="tp-art-trms-clasp" x="84.5" y="33.5" width="11" height="8" rx="1.8" fill="#FAF5EA" stroke="#8C5A16" stroke-width="1.3" />
          </g>
          <g class="tp-art-trms-pill">
            <rect x="46" y="68" width="88" height="20" rx="10" fill="#FFFFFF" stroke="#D1C5B0" stroke-width="1.2" />
            <circle class="tp-art-trms-check-bg" cx="59" cy="78" r="5" stroke="#8C5A16" stroke-width="1.2" fill="#F9F4EA" />
            <path class="tp-art-trms-check-fg" d="M57 78L58.5 79.5L61.2 76.6" stroke="#8C5A16" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
            <rect class="tp-art-trms-bar tp-art-trms-bar--1" x="70" y="75" width="16" height="6" rx="2" fill="transparent" stroke="#B7A992" stroke-width="1.1" />
            <rect class="tp-art-trms-bar tp-art-trms-bar--2" x="89" y="75" width="16" height="6" rx="2" fill="transparent" stroke="#8C5A16" stroke-width="1.1" />
            <rect class="tp-art-trms-bar tp-art-trms-bar--3" x="108" y="75" width="16" height="6" rx="2" fill="transparent" stroke="#5D3E12" stroke-width="1.1" />
          </g>
        </svg>
      }
      @case ('etds') {
        <svg class="tp-art-svg tp-art-etds" viewBox="0 0 210 124" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="12" y1="112" x2="198" y2="112" stroke="#BED3D7" stroke-width="1.15" stroke-linecap="round" />
          <line x1="30" y1="118" x2="180" y2="118" stroke="#D5E3E6" stroke-width="1" stroke-dasharray="3 4" stroke-linecap="round" />
          <g class="tp-art-etds-receipt">
            <path d="M116 14H184C187.3 14 190 16.7 190 20V104L180 97L170 104L160 97L150 104L140 97L130 104L120 97L110 104V20C110 16.7 112.7 14 116 14Z" fill="#FFFFFF" stroke="#36545B" stroke-width="1.35" stroke-linejoin="round" />
            <path class="tp-art-etds-receipt-head" d="M116 14H184C187.3 14 190 16.7 190 20V38H110V20C110 16.7 112.7 14 116 14Z" fill="#EAF4F6" />
            <line x1="124" y1="29" x2="164" y2="29" stroke="#0D6472" stroke-width="1.45" stroke-linecap="round" />
            <line x1="124" y1="48" x2="154" y2="48" stroke="#92AEB5" stroke-width="1.2" stroke-linecap="round" />
            <rect class="tp-art-etds-bar tp-art-etds-bar--1" x="162" y="45" width="16" height="6" rx="1.5" fill="transparent" stroke="#0D6472" stroke-width="1.1" />
            <line x1="124" y1="61" x2="156" y2="61" stroke="#92AEB5" stroke-width="1.2" stroke-linecap="round" />
            <rect class="tp-art-etds-bar tp-art-etds-bar--2" x="162" y="58" width="16" height="6" rx="1.5" fill="transparent" stroke="#53727A" stroke-width="1.1" />
            <line x1="124" y1="73" x2="178" y2="73" stroke="#D5E3E6" stroke-width="1.1" />
            <line x1="124" y1="84" x2="148" y2="84" stroke="#53727A" stroke-width="1.3" stroke-linecap="round" />
            <rect class="tp-art-etds-bar tp-art-etds-bar--3" x="158" y="81" width="20" height="6.5" rx="1.5" fill="transparent" stroke="#0D6472" stroke-width="1.15" />
          </g>
          <g class="tp-art-etds-card">
            <rect x="20" y="34" width="118" height="72" rx="9" fill="#FFFFFF" stroke="#18424A" stroke-width="1.5" />
            <rect class="tp-art-etds-band" x="20.75" y="42" width="116.5" height="12" fill="#F1F8F9" />
            <line x1="20" y1="54" x2="138" y2="54" stroke="#D5E3E6" stroke-width="1.2" />
            <rect class="tp-art-etds-chip" x="34" y="65" width="22" height="15" rx="3" stroke="#0D6472" stroke-width="1.25" fill="#EFF6F7" />
            <line x1="65" y1="72.5" x2="118" y2="72.5" stroke="#608087" stroke-width="1.25" stroke-dasharray="7 4" stroke-linecap="round" />
            <line x1="34" y1="92" x2="72" y2="92" stroke="#92AEB5" stroke-width="1.2" stroke-linecap="round" />
            <circle class="tp-art-etds-dot-1" cx="111" cy="92" r="5.5" stroke="#53727A" stroke-width="1.15" fill="transparent" />
            <circle class="tp-art-etds-dot-2" cx="119" cy="92" r="5.5" stroke="#0D6472" stroke-width="1.15" fill="transparent" />
          </g>
          <g class="tp-art-etds-stamp">
            <circle class="tp-art-etds-stamp-bg" cx="144" cy="94" r="14" fill="#FFFFFF" stroke="#0D6472" stroke-width="1.35" />
            <circle class="tp-art-etds-stamp-ring" cx="144" cy="94" r="10.5" stroke="#6097A0" stroke-width="1" stroke-dasharray="2.2 2.2" />
            <path class="tp-art-etds-stamp-fg" d="M139 94.2L142.5 97.6L149.5 90.5" stroke="#0D6472" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
          </g>
        </svg>
      }
      @case ('etaxservice') {
        <svg class="tp-art-svg tp-art-support" viewBox="0 0 210 124" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="12" y1="112" x2="198" y2="112" stroke="#D3CBC0" stroke-width="1.15" stroke-linecap="round" />
          <line x1="30" y1="118" x2="180" y2="118" stroke="#E4DFD8" stroke-width="1" stroke-dasharray="3 4" stroke-linecap="round" />
          <g class="tp-art-support-back">
            <rect class="tp-art-support-back-rect" x="86" y="18" width="106" height="58" rx="9" fill="#FFFFFF" stroke="#7A7065" stroke-width="1.3" />
            <line x1="102" y1="36" x2="156" y2="36" stroke="#8C8276" stroke-width="1.3" stroke-linecap="round" />
            <line x1="102" y1="48" x2="144" y2="48" stroke="#B7AEA2" stroke-width="1.2" stroke-linecap="round" />
            <circle class="tp-art-support-badge" cx="174" cy="40" r="8" stroke="#5C5349" stroke-width="1.3" fill="#FFFFFF" />
            <path class="tp-art-support-badge-fg" d="M170.8 40L173 42.2L177.4 37.8" stroke="#5C5349" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g class="tp-art-support-front">
            <rect x="24" y="50" width="132" height="52" rx="9" fill="#FFFFFF" stroke="#3B352E" stroke-width="1.45" />
            <g class="tp-art-support-avatar-group">
              <circle class="tp-art-support-avatar" cx="48" cy="76" r="13" fill="#F4F1EC" stroke="#5C5349" stroke-width="1.3" />
              <path class="tp-art-support-headset" d="M42.5 76V74.5C42.5 71.5 44.9 69 48 69C51.1 69 53.5 71.5 53.5 74.5V76" stroke="#5C5349" stroke-width="1.3" stroke-linecap="round" />
              <rect class="tp-art-support-headset" x="41" y="75" width="3" height="5.5" rx="1.2" stroke="#5C5349" stroke-width="1.15" />
              <rect class="tp-art-support-headset" x="52" y="75" width="3" height="5.5" rx="1.2" stroke="#5C5349" stroke-width="1.15" />
            </g>
            <line x1="70" y1="68" x2="136" y2="68" stroke="#3B352E" stroke-width="1.4" stroke-linecap="round" />
            <line x1="70" y1="80" x2="108" y2="80" stroke="#9B9287" stroke-width="1.2" stroke-linecap="round" />
            <circle class="tp-art-support-dot tp-art-support-dot--1" cx="122" cy="80" r="3.2" fill="transparent" stroke="#8C8276" stroke-width="1.15" />
            <circle class="tp-art-support-dot tp-art-support-dot--2" cx="132" cy="80" r="3.2" fill="transparent" stroke="#5C5349" stroke-width="1.15" />
            <circle class="tp-art-support-dot tp-art-support-dot--3" cx="142" cy="80" r="3.2" fill="transparent" stroke="#2F2A25" stroke-width="1.15" />
          </g>
        </svg>
      }
    }
  `,
  styles: [`
    :host {
      display: block;
      line-height: 0;
    }

    :host.tp-art-host--equal {
      position: relative;
      width: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      min-height: inherit;
    }

    .tp-art-backdrop {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      color: var(--service-muted, #4d6172);
      pointer-events: none;
      z-index: 0;
      transition: color 180ms ease, opacity 200ms ease;
    }

    @media (min-width: 1024px) {
      :host-context(.tp-service-art--lead) .tp-art-backdrop {
        top: auto;
        bottom: 0;
        height: 116px;
      }
    }

    :host-context(.tp-service:hover) .tp-art-backdrop {
      color: var(--service-accent, #1b4368);
    }

    .tp-art-svg {
      display: block;
      width: 100%;
      height: auto;
    }

    :host.tp-art-host--equal .tp-art-svg {
      position: relative;
      z-index: 1;
      width: var(--tp-equal-icon-width, 83px);
    }

    .tp-art-psr,
    .tp-art-etin,
    .tp-art-trms,
    .tp-art-etds,
    .tp-art-support {
      overflow: visible;
    }

    .tp-art-ereturn * {
      transition:
        fill 220ms ease,
        stroke 220ms ease,
        transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    .tp-art-psr *,
    .tp-art-etin *,
    .tp-art-trms *,
    .tp-art-etds *,
    .tp-art-support * {
      transform-box: fill-box;
      transform-origin: center;
      transition:
        fill 220ms ease,
        stroke 220ms ease,
        transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
    }

    /* eReturn (original hover choreography) */
    :host-context(.tp-service:hover) .tp-art-sheet-back {
      transform: rotate(-10deg) translate(-2px, -2px);
    }

    :host-context(.tp-service:hover) .tp-art-sheet-back-rect {
      fill: #dce9fa;
      stroke: #1a5fb4;
    }

    :host-context(.tp-service:hover) .tp-art-chart-box {
      fill: #e8f1fc;
      stroke: #9ebce0;
    }

    :host-context(.tp-service:hover) .tp-art-bar--1 {
      fill: #647b96;
    }

    :host-context(.tp-service:hover) .tp-art-bar--2 {
      fill: #4b6a91;
    }

    :host-context(.tp-service:hover) .tp-art-bar--3 {
      fill: #1a5fb4;
    }

    :host-context(.tp-service:hover) .tp-art-bar--tall {
      fill: #123c73;
      stroke: #123c73;
    }

    :host-context(.tp-service:hover) .tp-art-stamp {
      transform: translate(0, -2px) scale(1.03);
      transform-origin: 104px 154px;
    }

    :host-context(.tp-service:hover) .tp-art-pen {
      transform: rotate(10deg) translate(-2px, -3px);
    }

    /* ReturnVerify / PSR */
    :host-context(.tp-service:hover) .tp-art-psr-back,
    :host-context(.tp-service:focus-visible) .tp-art-psr-back {
      transform: rotate(-8deg) translate(-3px, -2px);
    }

    :host-context(.tp-service:hover) .tp-art-psr-back-rect,
    :host-context(.tp-service:focus-visible) .tp-art-psr-back-rect {
      fill: #e3e5f8;
      stroke: #3b4296;
    }

    :host-context(.tp-service:hover) .tp-art-psr-doc,
    :host-context(.tp-service:focus-visible) .tp-art-psr-doc {
      transform: translate(-1.5px, 1px);
    }

    :host-context(.tp-service:hover) .tp-art-psr-pill,
    :host-context(.tp-service:focus-visible) .tp-art-psr-pill {
      fill: #eceefa;
      stroke: #9ca0d6;
    }

    :host-context(.tp-service:hover) .tp-art-psr-bar--1,
    :host-context(.tp-service:focus-visible) .tp-art-psr-bar--1 {
      fill: #8588b0;
    }

    :host-context(.tp-service:hover) .tp-art-psr-bar--2,
    :host-context(.tp-service:focus-visible) .tp-art-psr-bar--2 {
      fill: #5a5fa8;
    }

    :host-context(.tp-service:hover) .tp-art-psr-bar--3,
    :host-context(.tp-service:focus-visible) .tp-art-psr-bar--3 {
      fill: #282d70;
      stroke: #282d70;
    }

    :host-context(.tp-service:hover) .tp-art-psr-shield,
    :host-context(.tp-service:focus-visible) .tp-art-psr-shield {
      transform: translate(1.5px, -3px) scale(1.06);
    }

    :host-context(.tp-service:hover) .tp-art-psr-shield-body,
    :host-context(.tp-service:focus-visible) .tp-art-psr-shield-body {
      fill: #3b4296;
      stroke: #282d70;
    }

    :host-context(.tp-service:hover) .tp-art-psr-shield-inner,
    :host-context(.tp-service:focus-visible) .tp-art-psr-shield-inner {
      stroke: #c6c8ec;
    }

    :host-context(.tp-service:hover) .tp-art-psr-check,
    :host-context(.tp-service:focus-visible) .tp-art-psr-check {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-psr-lens,
    :host-context(.tp-service:focus-visible) .tp-art-psr-lens {
      transform: translate(4px, 3px) rotate(7deg) scale(1.05);
    }

    :host-context(.tp-service:hover) .tp-art-psr-glass,
    :host-context(.tp-service:focus-visible) .tp-art-psr-glass {
      fill: #d7daf7;
      stroke: #5a5fa8;
    }

    /* eTIN */
    :host-context(.tp-service:hover) .tp-art-etin-back,
    :host-context(.tp-service:focus-visible) .tp-art-etin-back {
      transform: rotate(-9deg) translate(-3px, -2.5px);
    }

    :host-context(.tp-service:hover) .tp-art-etin-back-rect,
    :host-context(.tp-service:focus-visible) .tp-art-etin-back-rect {
      fill: #d8e4ee;
      stroke: #2b506e;
    }

    :host-context(.tp-service:hover) .tp-art-etin-front,
    :host-context(.tp-service:focus-visible) .tp-art-etin-front {
      transform: translate(2px, -1px);
    }

    :host-context(.tp-service:hover) .tp-art-etin-chip,
    :host-context(.tp-service:focus-visible) .tp-art-etin-chip {
      fill: #e3c47e;
      stroke: #946d22;
    }

    :host-context(.tp-service:hover) .tp-art-etin-photo,
    :host-context(.tp-service:focus-visible) .tp-art-etin-photo {
      fill: #dce7f1;
      stroke: #2b506e;
    }

    :host-context(.tp-service:hover) .tp-art-etin-bar--1,
    :host-context(.tp-service:focus-visible) .tp-art-etin-bar--1 {
      fill: #889dae;
    }

    :host-context(.tp-service:hover) .tp-art-etin-bar--2,
    :host-context(.tp-service:focus-visible) .tp-art-etin-bar--2 {
      fill: #53687a;
    }

    :host-context(.tp-service:hover) .tp-art-etin-bar--3,
    :host-context(.tp-service:focus-visible) .tp-art-etin-bar--3 {
      fill: #1b364d;
      stroke: #1b364d;
    }

    :host-context(.tp-service:hover) .tp-art-etin-seal,
    :host-context(.tp-service:focus-visible) .tp-art-etin-seal {
      transform: translate(-1px, -3px) scale(1.06);
    }

    :host-context(.tp-service:hover) .tp-art-etin-seal-bg,
    :host-context(.tp-service:focus-visible) .tp-art-etin-seal-bg {
      fill: #2b506e;
      stroke: #1e3446;
    }

    :host-context(.tp-service:hover) .tp-art-etin-seal-fg,
    :host-context(.tp-service:focus-visible) .tp-art-etin-seal-fg {
      stroke: #ffffff;
    }

    /* TRMS */
    :host-context(.tp-service:hover) .tp-art-trms-left,
    :host-context(.tp-service:focus-visible) .tp-art-trms-left {
      transform: translate(-3px, -1.5px) scale(1.04);
    }

    :host-context(.tp-service:hover) .tp-art-trms-left-bg,
    :host-context(.tp-service:focus-visible) .tp-art-trms-left-bg {
      fill: #f6ebd6;
      stroke: #8c5a16;
    }

    :host-context(.tp-service:hover) .tp-art-trms-badge,
    :host-context(.tp-service:focus-visible) .tp-art-trms-badge {
      transform: translate(3px, -1.5px) scale(1.05);
    }

    :host-context(.tp-service:hover) .tp-art-trms-badge-bg,
    :host-context(.tp-service:focus-visible) .tp-art-trms-badge-bg,
    :host-context(.tp-service:hover) .tp-art-trms-check-bg,
    :host-context(.tp-service:focus-visible) .tp-art-trms-check-bg {
      fill: #8c5a16;
      stroke: #5d3e12;
    }

    :host-context(.tp-service:hover) .tp-art-trms-badge-fg,
    :host-context(.tp-service:focus-visible) .tp-art-trms-badge-fg,
    :host-context(.tp-service:hover) .tp-art-trms-check-fg,
    :host-context(.tp-service:focus-visible) .tp-art-trms-check-fg {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-trms-case,
    :host-context(.tp-service:focus-visible) .tp-art-trms-case {
      transform: translateY(-3px) scale(1.04);
    }

    :host-context(.tp-service:hover) .tp-art-trms-case-top,
    :host-context(.tp-service:focus-visible) .tp-art-trms-case-top {
      fill: #f3e4c7;
      stroke: #8c5a16;
    }

    :host-context(.tp-service:hover) .tp-art-trms-clasp,
    :host-context(.tp-service:focus-visible) .tp-art-trms-clasp {
      fill: #8c5a16;
      stroke: #4f3816;
    }

    :host-context(.tp-service:hover) .tp-art-trms-pill,
    :host-context(.tp-service:focus-visible) .tp-art-trms-pill {
      transform: translateY(1.5px);
    }

    :host-context(.tp-service:hover) .tp-art-trms-bar--1,
    :host-context(.tp-service:focus-visible) .tp-art-trms-bar--1 {
      fill: #c7a56b;
    }

    :host-context(.tp-service:hover) .tp-art-trms-bar--2,
    :host-context(.tp-service:focus-visible) .tp-art-trms-bar--2 {
      fill: #9b6a1e;
    }

    :host-context(.tp-service:hover) .tp-art-trms-bar--3,
    :host-context(.tp-service:focus-visible) .tp-art-trms-bar--3 {
      fill: #5d3e12;
      stroke: #5d3e12;
    }

    /* eTaxPayment (eTDS) */
    :host-context(.tp-service:hover) .tp-art-etds-receipt,
    :host-context(.tp-service:focus-visible) .tp-art-etds-receipt {
      transform: rotate(3.5deg) translate(2px, -4px);
    }

    :host-context(.tp-service:hover) .tp-art-etds-receipt-head,
    :host-context(.tp-service:focus-visible) .tp-art-etds-receipt-head {
      fill: #cae6eb;
    }

    :host-context(.tp-service:hover) .tp-art-etds-bar--1,
    :host-context(.tp-service:focus-visible) .tp-art-etds-bar--1 {
      fill: #70a7b0;
    }

    :host-context(.tp-service:hover) .tp-art-etds-bar--2,
    :host-context(.tp-service:focus-visible) .tp-art-etds-bar--2 {
      fill: #358390;
    }

    :host-context(.tp-service:hover) .tp-art-etds-bar--3,
    :host-context(.tp-service:focus-visible) .tp-art-etds-bar--3 {
      fill: #0d6472;
    }

    :host-context(.tp-service:hover) .tp-art-etds-card,
    :host-context(.tp-service:focus-visible) .tp-art-etds-card {
      transform: translate(-3px, 1.5px);
    }

    :host-context(.tp-service:hover) .tp-art-etds-band,
    :host-context(.tp-service:focus-visible) .tp-art-etds-band {
      fill: #d7ecef;
    }

    :host-context(.tp-service:hover) .tp-art-etds-chip,
    :host-context(.tp-service:focus-visible) .tp-art-etds-chip {
      fill: #c2e3e8;
      stroke: #0d6472;
    }

    :host-context(.tp-service:hover) .tp-art-etds-dot-1,
    :host-context(.tp-service:focus-visible) .tp-art-etds-dot-1 {
      fill: #53727a;
    }

    :host-context(.tp-service:hover) .tp-art-etds-dot-2,
    :host-context(.tp-service:focus-visible) .tp-art-etds-dot-2 {
      fill: #0d6472;
    }

    :host-context(.tp-service:hover) .tp-art-etds-stamp,
    :host-context(.tp-service:focus-visible) .tp-art-etds-stamp {
      transform: translate(1px, -3px) scale(1.06);
    }

    :host-context(.tp-service:hover) .tp-art-etds-stamp-bg,
    :host-context(.tp-service:focus-visible) .tp-art-etds-stamp-bg {
      fill: #0d6472;
      stroke: #113a42;
    }

    :host-context(.tp-service:hover) .tp-art-etds-stamp-ring,
    :host-context(.tp-service:focus-visible) .tp-art-etds-stamp-ring {
      stroke: #a8d4db;
    }

    :host-context(.tp-service:hover) .tp-art-etds-stamp-fg,
    :host-context(.tp-service:focus-visible) .tp-art-etds-stamp-fg {
      stroke: #ffffff;
    }

    /* eTaxService */
    :host-context(.tp-service:hover) .tp-art-support-back,
    :host-context(.tp-service:focus-visible) .tp-art-support-back {
      transform: rotate(3.5deg) translate(2.5px, -4px);
    }

    :host-context(.tp-service:hover) .tp-art-support-back-rect,
    :host-context(.tp-service:focus-visible) .tp-art-support-back-rect {
      fill: #eae4dc;
      stroke: #5c5349;
    }

    :host-context(.tp-service:hover) .tp-art-support-badge,
    :host-context(.tp-service:focus-visible) .tp-art-support-badge {
      fill: #5c5349;
      stroke: #2f2a25;
    }

    :host-context(.tp-service:hover) .tp-art-support-badge-fg,
    :host-context(.tp-service:focus-visible) .tp-art-support-badge-fg {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-support-front,
    :host-context(.tp-service:focus-visible) .tp-art-support-front {
      transform: translate(-2.5px, 1.5px);
    }

    :host-context(.tp-service:hover) .tp-art-support-avatar-group,
    :host-context(.tp-service:focus-visible) .tp-art-support-avatar-group {
      transform: scale(1.06);
    }

    :host-context(.tp-service:hover) .tp-art-support-avatar,
    :host-context(.tp-service:focus-visible) .tp-art-support-avatar {
      fill: #5c5349;
      stroke: #2f2a25;
    }

    :host-context(.tp-service:hover) .tp-art-support-headset,
    :host-context(.tp-service:focus-visible) .tp-art-support-headset {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-support-dot--1,
    :host-context(.tp-service:focus-visible) .tp-art-support-dot--1 {
      fill: #9b9287;
    }

    :host-context(.tp-service:hover) .tp-art-support-dot--2,
    :host-context(.tp-service:focus-visible) .tp-art-support-dot--2 {
      fill: #5c5349;
    }

    :host-context(.tp-service:hover) .tp-art-support-dot--3,
    :host-context(.tp-service:focus-visible) .tp-art-support-dot--3 {
      fill: #2f2a25;
    }

    @media (prefers-reduced-motion: reduce) {
      .tp-art-svg * {
        transition-duration: 0.01ms !important;
      }
    }
  `],
})
export class ServiceLineArtComponent {
  @Input({ required: true }) serviceId!: LineArtServiceId;
  @Input() showEqualBackdrop = false;
}
