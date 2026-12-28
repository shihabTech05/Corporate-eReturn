import { Component, Input } from '@angular/core';

export type LineArtServiceId = 'ereturn' | 'psr' | 'etin' | 'trms' | 'etds' | 'etaxservice';

@Component({
  selector: 'er-service-line-art',
  standalone: true,
  template: `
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
          <rect x="24" y="20" width="112" height="80" rx="8" fill="#F7F7FC" stroke="#3E4163" stroke-width="1.35" />
          <line x1="40" y1="42" x2="88" y2="42" stroke="#3E4163" stroke-width="1.35" stroke-linecap="round" />
          <line x1="40" y1="54" x2="96" y2="54" stroke="#9A9DB8" stroke-width="1.2" stroke-linecap="round" />
          <line x1="40" y1="66" x2="82" y2="66" stroke="#9A9DB8" stroke-width="1.2" stroke-linecap="round" />
          <line x1="40" y1="82" x2="72" y2="82" stroke="#C0C3DA" stroke-width="1.2" stroke-linecap="round" />
          <g class="tp-art-psr-shield">
            <path class="tp-art-psr-shield-body" d="M120 34L146 44V64C146 80 135 91.5 120 98C105 91.5 94 80 94 64V44L120 34Z" fill="#FFFFFF" stroke="#3B4296" stroke-width="1.5" stroke-linejoin="round" />
            <path class="tp-art-psr-check" d="M111.5 64.5L117.5 70.5L129 58.5" stroke="#3B4296" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g class="tp-art-psr-lens">
            <circle cx="38" cy="24" r="14" fill="#FFFFFF" stroke="#3E4163" stroke-width="1.35" />
            <circle cx="38" cy="24" r="10" fill="#D9DBF5" />
            <circle cx="38" cy="24" r="9.5" stroke="#B5B8D4" stroke-width="1" />
            <line x1="28" y1="34" x2="18" y2="44" stroke="#3E4163" stroke-width="1.9" stroke-linecap="round" />
          </g>
        </svg>
      }
      @case ('etin') {
        <svg class="tp-art-svg tp-art-etin" viewBox="0 0 160 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <rect class="tp-art-etin-back" x="20" y="12" width="106" height="64" rx="7" transform="rotate(-5 20 12)" fill="#E8EEF3" stroke="#889DAE" stroke-width="1.2" />
          <g class="tp-art-etin-front">
            <rect x="28" y="16" width="110" height="66" rx="8" fill="#FFFFFF" stroke="#1E3446" stroke-width="1.4" />
            <line class="tp-art-etin-stripe" x1="40" y1="26" x2="72" y2="26" stroke="#2B506E" stroke-width="2.2" stroke-linecap="round" />
            <rect class="tp-art-etin-chip" x="40" y="39" width="22" height="16" rx="3" stroke="#53687A" stroke-width="1.2" fill="#DCE6EF" />
            <line x1="40" y1="47" x2="62" y2="47" stroke="#899AA8" stroke-width="1" />
            <line x1="51" y1="39" x2="51" y2="55" stroke="#899AA8" stroke-width="1" />
            <line x1="40" y1="68" x2="88" y2="68" stroke="#2B506E" stroke-width="1.35" stroke-linecap="round" stroke-dasharray="8 4" />
            <rect x="96" y="34" width="30" height="36" rx="5" fill="#E8EEF3" stroke="#889DAE" stroke-width="1.2" />
            <circle cx="111" cy="46" r="5.5" stroke="#2B506E" stroke-width="1.3" />
            <path d="M102 63C102 57.8 106 55 111 55C116 55 120 57.8 120 63" stroke="#2B506E" stroke-width="1.3" stroke-linecap="round" />
          </g>
        </svg>
      }
      @case ('trms') {
        <svg class="tp-art-svg tp-art-trms" viewBox="0 0 160 88" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <line x1="52" y1="40" x2="108" y2="40" stroke="#B7A992" stroke-width="1.2" stroke-dasharray="3 3" />
          <line x1="80" y1="40" x2="80" y2="62" stroke="#B7A992" stroke-width="1.2" />
          <g class="tp-art-trms-case">
            <rect x="54" y="20" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#4F3816" stroke-width="1.4" />
            <path d="M70 20V16C70 14.3 71.3 13 73 13H87C88.7 13 90 14.3 90 16V20" stroke="#4F3816" stroke-width="1.35" stroke-linecap="round" />
            <line x1="54" y1="34" x2="106" y2="34" stroke="#D1C5B0" stroke-width="1.15" />
            <rect x="75" y="31" width="10" height="7" rx="1.5" fill="#F9F4EA" stroke="#8C5A16" stroke-width="1.25" />
          </g>
          <circle cx="34" cy="40" r="14" fill="#FFFFFF" stroke="#6E5A3C" stroke-width="1.3" />
          <circle cx="34" cy="36" r="4" stroke="#6E5A3C" stroke-width="1.2" />
          <path d="M27.5 47C28.5 43.8 31 42.5 34 42.5C37 42.5 39.5 43.8 40.5 47" stroke="#6E5A3C" stroke-width="1.2" stroke-linecap="round" />
          <g class="tp-art-trms-badge">
            <circle class="tp-art-trms-badge-bg" cx="126" cy="40" r="14" fill="#FFFFFF" stroke="#8C5A16" stroke-width="1.35" />
            <circle class="tp-art-trms-badge-fg" cx="126" cy="36" r="4" stroke="#8C5A16" stroke-width="1.25" />
            <path class="tp-art-trms-badge-fg" d="M119.5 47C120.5 43.8 123 42.5 126 42.5C129 42.5 131.5 43.8 132.5 47" stroke="#8C5A16" stroke-width="1.25" stroke-linecap="round" />
          </g>
          <rect x="44" y="62" width="72" height="18" rx="9" fill="#FFFFFF" stroke="#D1C5B0" stroke-width="1.2" />
          <circle class="tp-art-trms-check-bg" cx="56" cy="71" r="4.5" stroke="#8C5A16" stroke-width="1.2" fill="#F9F4EA" />
          <path class="tp-art-trms-check-fg" d="M54.3 71L55.6 72.3L58 69.8" stroke="#8C5A16" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
          <line x1="66" y1="71" x2="104" y2="71" stroke="#6E5A3C" stroke-width="1.2" stroke-linecap="round" />
        </svg>
      }
      @case ('etds') {
        <svg class="tp-art-svg tp-art-etds" viewBox="0 0 210 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g class="tp-art-etds-receipt">
            <path d="M116 14H184C187.3 14 190 16.7 190 20V104L180 97L170 104L160 97L150 104L140 97L130 104L120 97L110 104V20C110 16.7 112.7 14 116 14Z" fill="#FFFFFF" stroke="#36545B" stroke-width="1.35" stroke-linejoin="round" />
            <path d="M116 14H184C187.3 14 190 16.7 190 20V38H110V20C110 16.7 112.7 14 116 14Z" fill="#DCECEF" />
            <line x1="124" y1="30" x2="164" y2="30" stroke="#0D6472" stroke-width="1.4" stroke-linecap="round" />
            <line x1="124" y1="47" x2="152" y2="47" stroke="#92AEB5" stroke-width="1.2" stroke-linecap="round" />
            <line x1="164" y1="47" x2="176" y2="47" stroke="#0D6472" stroke-width="1.4" stroke-linecap="round" />
            <line x1="124" y1="60" x2="158" y2="60" stroke="#92AEB5" stroke-width="1.2" stroke-linecap="round" />
            <line x1="164" y1="60" x2="176" y2="60" stroke="#53727A" stroke-width="1.2" stroke-linecap="round" />
            <line x1="124" y1="72" x2="176" y2="72" stroke="#D5E3E6" stroke-width="1.1" />
            <line x1="124" y1="84" x2="148" y2="84" stroke="#53727A" stroke-width="1.3" stroke-linecap="round" />
            <line x1="160" y1="84" x2="176" y2="84" stroke="#0D6472" stroke-width="1.5" stroke-linecap="round" />
          </g>
          <g class="tp-art-etds-card">
            <rect x="20" y="34" width="118" height="72" rx="9" fill="#FFFFFF" stroke="#18424A" stroke-width="1.5" />
            <line x1="20" y1="54" x2="138" y2="54" stroke="#D5E3E6" stroke-width="1.2" />
            <rect class="tp-art-etds-chip" x="34" y="66" width="20" height="14" rx="2.5" stroke="#0D6472" stroke-width="1.25" fill="#EFF6F7" />
            <line x1="64" y1="73" x2="118" y2="73" stroke="#608087" stroke-width="1.25" stroke-dasharray="7 4" stroke-linecap="round" />
            <line x1="34" y1="92" x2="72" y2="92" stroke="#92AEB5" stroke-width="1.2" stroke-linecap="round" />
            <circle cx="112" cy="92" r="5" stroke="#53727A" stroke-width="1.15" />
            <circle class="tp-art-etds-dot" cx="119" cy="92" r="5" stroke="#0D6472" stroke-width="1.15" fill="transparent" />
          </g>
        </svg>
      }
      @case ('etaxservice') {
        <svg class="tp-art-svg tp-art-support" viewBox="0 0 210 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
          <g class="tp-art-support-back">
            <rect class="tp-art-support-back-rect" x="86" y="18" width="106" height="58" rx="9" fill="#F2EFEA" stroke="#5C5349" stroke-width="1.25" />
            <line x1="102" y1="36" x2="160" y2="36" stroke="#8C8276" stroke-width="1.25" stroke-linecap="round" />
            <line x1="102" y1="48" x2="144" y2="48" stroke="#B7AEA2" stroke-width="1.2" stroke-linecap="round" />
            <circle cx="174" cy="40" r="6" stroke="#5C5349" stroke-width="1.25" fill="#FFFFFF" />
            <path d="M171.8 40L173.4 41.6L176.4 38.4" stroke="#5C5349" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round" />
          </g>
          <g class="tp-art-support-front">
            <rect x="30" y="52" width="128" height="50" rx="9" fill="#FFFFFF" stroke="#3B352E" stroke-width="1.4" />
            <circle class="tp-art-support-avatar" cx="52" cy="77" r="12" fill="#F2EFEA" stroke="#5C5349" stroke-width="1.3" />
            <path class="tp-art-support-headset" d="M47 77V75.5C47 72.7 49.2 70.5 52 70.5C54.8 70.5 57 72.7 57 75.5V77" stroke="#5C5349" stroke-width="1.25" stroke-linecap="round" />
            <rect class="tp-art-support-headset" x="45.5" y="76" width="3" height="5" rx="1.2" stroke="#5C5349" stroke-width="1.1" />
            <rect class="tp-art-support-headset" x="55.5" y="76" width="3" height="5" rx="1.2" stroke="#5C5349" stroke-width="1.1" />
            <line x1="74" y1="71" x2="138" y2="71" stroke="#3B352E" stroke-width="1.35" stroke-linecap="round" />
            <line x1="74" y1="83" x2="118" y2="83" stroke="#9B9287" stroke-width="1.2" stroke-linecap="round" />
            <circle class="tp-art-support-dot" cx="144" cy="83" r="3.5" fill="#5C5349" />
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

    .tp-art-svg {
      display: block;
      width: 100%;
      height: auto;
    }

    .tp-art-svg * {
      transition:
        fill 220ms ease,
        stroke 220ms ease,
        transform 240ms cubic-bezier(0.22, 1, 0.36, 1);
    }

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

    :host-context(.tp-service:hover) .tp-art-psr-shield-body {
      fill: #282d70;
      stroke: #282d70;
    }

    :host-context(.tp-service:hover) .tp-art-psr-check {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-psr-lens {
      transform: translate(2px, 2px);
    }

    :host-context(.tp-service:hover) .tp-art-etin-back {
      fill: #2b506e;
      stroke: #1e3446;
      transform: rotate(-8deg) translate(-2px, -2px);
    }

    :host-context(.tp-service:hover) .tp-art-etin-front {
      transform: translate(1px, -1px);
    }

    :host-context(.tp-service:hover) .tp-art-etin-chip {
      fill: #e2c078;
      stroke: #9c7528;
    }

    :host-context(.tp-service:hover) .tp-art-trms-badge-bg,
    :host-context(.tp-service:hover) .tp-art-trms-check-bg {
      fill: #5d3e12;
      stroke: #5d3e12;
    }

    :host-context(.tp-service:hover) .tp-art-trms-badge-fg,
    :host-context(.tp-service:hover) .tp-art-trms-check-fg {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-trms-case {
      transform: translateY(-1.5px);
    }

    :host-context(.tp-service:hover) .tp-art-etds-receipt {
      transform: translateY(-2px);
    }

    :host-context(.tp-service:hover) .tp-art-etds-card {
      transform: translate(-1.5px, 1px);
    }

    :host-context(.tp-service:hover) .tp-art-etds-dot {
      fill: #0d6472;
    }

    :host-context(.tp-service:hover) .tp-art-support-back-rect {
      fill: #e6e1da;
    }

    :host-context(.tp-service:hover) .tp-art-support-back {
      transform: translate(1.5px, -1.5px);
    }

    :host-context(.tp-service:hover) .tp-art-support-avatar {
      fill: #5c5349;
      stroke: #3b352e;
    }

    :host-context(.tp-service:hover) .tp-art-support-headset {
      stroke: #ffffff;
    }

    :host-context(.tp-service:hover) .tp-art-support-dot {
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
}
