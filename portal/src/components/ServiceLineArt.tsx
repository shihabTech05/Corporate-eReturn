/**
 * Architectural monoline SVG illustrations for NBR Bangladesh tax services.
 * At rest: crisp wireframe line art. On parent `.group:hover`: smoothly crossfades into
 * dignified, theme-colored filled editorial illustrations via pure CSS opacity transitions.
 */

interface ArtProps {
  className?: string;
}

const FADE = 'transition-opacity duration-300 ease-out opacity-0 group-hover:opacity-100';

export function EReturnLineArt({ className = '' }: ArtProps) {
  return (
    <svg
      viewBox="0 0 320 210"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Subtle architectural baseline */}
      <line x1="16" y1="190" x2="304" y2="190" stroke="#BFCFE0" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="40" y1="198" x2="280" y2="198" stroke="#D9E4F0" strokeWidth="1" strokeDasharray="3 5" strokeLinecap="round" />

      {/* Back annexure sheet */}
      <g transform="rotate(-7 132 108)">
        <rect x="64" y="34" width="120" height="148" rx="8" fill="#FFFFFF" stroke="#92A8C2" strokeWidth="1.35" />
        {/* Hover fill wash on back sheet */}
        <rect x="64" y="34" width="120" height="148" rx="8" fill="#DCE9FA" stroke="#1A5FB4" strokeWidth="1.35" className={FADE} />
        <line x1="80" y1="56" x2="132" y2="56" stroke="#B9CBE0" strokeWidth="1.35" strokeLinecap="round" />
        <rect x="80" y="72" width="88" height="44" rx="4" stroke="#C5D4E6" strokeWidth="1.1" />
        <line x1="80" y1="86" x2="168" y2="86" stroke="#C5D4E6" strokeWidth="1.1" />
        <line x1="80" y1="101" x2="168" y2="101" stroke="#C5D4E6" strokeWidth="1.1" />
        <line x1="112" y1="72" x2="112" y2="116" stroke="#C5D4E6" strokeWidth="1.1" />
        <line x1="140" y1="72" x2="140" y2="116" stroke="#C5D4E6" strokeWidth="1.1" />
        <line x1="80" y1="134" x2="152" y2="134" stroke="#C5D4E6" strokeWidth="1.2" strokeLinecap="round" />
        <line x1="80" y1="146" x2="136" y2="146" stroke="#C5D4E6" strokeWidth="1.2" strokeLinecap="round" />
      </g>

      {/* Primary dossier sheet */}
      <rect x="108" y="20" width="132" height="162" rx="9" fill="#FFFFFF" stroke="#243B57" strokeWidth="1.5" />
      {/* Subtle top header fill on hover */}
      <g className={FADE}>
        <path d="M108 29C108 24.03 112.03 20 117 20H231C235.97 20 240 24.03 240 29V72H108V29Z" fill="#EDF4FC" />
      </g>

      {/* Checkmark header badge */}
      <rect x="124" y="38" width="22" height="22" rx="5" fill="#F2F6FB" stroke="#1A5FB4" strokeWidth="1.35" />
      <path d="M130 49.5L133.5 53L140 46" stroke="#1A5FB4" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      {/* Filled badge on hover */}
      <g className={FADE}>
        <rect x="124" y="38" width="22" height="22" rx="5" fill="#1A5FB4" />
        <path d="M130 49.5L133.5 53L140 46" stroke="#FFFFFF" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      <line x1="156" y1="44" x2="218" y2="44" stroke="#243B57" strokeWidth="1.45" strokeLinecap="round" />
      <line x1="156" y1="53" x2="196" y2="53" stroke="#859BB5" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="124" y1="72" x2="224" y2="72" stroke="#D5E1EE" strokeWidth="1.1" />

      {/* Form lines */}
      <line x1="124" y1="88" x2="180" y2="88" stroke="#647B96" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="192" y1="88" x2="224" y2="88" stroke="#1A5FB4" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="124" y1="102" x2="170" y2="102" stroke="#96AAC0" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="192" y1="102" x2="224" y2="102" stroke="#647B96" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="124" y1="116" x2="184" y2="116" stroke="#96AAC0" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="192" y1="116" x2="224" y2="116" stroke="#647B96" strokeWidth="1.2" strokeLinecap="round" />

      {/* Calculation summary card + bar chart */}
      <rect x="124" y="132" width="100" height="34" rx="5" fill="#F4F8FC" stroke="#C5D5E6" strokeWidth="1.1" />
      <rect x="124" y="132" width="100" height="34" rx="5" fill="#E8F1FC" stroke="#9EBCE0" strokeWidth="1.1" className={FADE} />
      <line x1="134" y1="145" x2="162" y2="145" stroke="#5E7694" strokeWidth="1.2" strokeLinecap="round" />
      {/* Wireframe bars */}
      <rect x="176" y="152" width="6" height="8" rx="1" stroke="#647B96" strokeWidth="1.1" />
      <rect x="186" y="146" width="6" height="14" rx="1" stroke="#647B96" strokeWidth="1.1" />
      <rect x="196" y="142" width="6" height="18" rx="1" stroke="#1A5FB4" strokeWidth="1.2" />
      <rect x="206" y="138" width="6" height="22" rx="1" stroke="#1A5FB4" strokeWidth="1.2" />
      {/* Filled bars on hover */}
      <g className={FADE}>
        <rect x="176" y="152" width="6" height="8" rx="1" fill="#8FB5E3" />
        <rect x="186" y="146" width="6" height="14" rx="1" fill="#5D92D1" />
        <rect x="196" y="142" width="6" height="18" fill="#1A5FB4" />
        <rect x="206" y="138" width="6" height="22" fill="#0E6B40" />
      </g>

      {/* Official Seal Stamp */}
      <g>
        <circle cx="104" cy="154" r="24" fill="#FFFFFF" stroke="#1A5FB4" strokeWidth="1.4" />
        <circle cx="104" cy="154" r="18.5" stroke="#1A5FB4" strokeWidth="1.1" strokeDasharray="2.5 2.5" />
        <path d="M96 154.5L101.5 160L112.5 148.5" stroke="#1A5FB4" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        {/* Filled seal on hover */}
        <g className={FADE}>
          <circle cx="104" cy="154" r="24" fill="#1A5FB4" />
          <circle cx="104" cy="154" r="18.5" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.1" strokeDasharray="2.5 2.5" />
          <path d="M96 154.5L101.5 160L112.5 148.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>

      {/* Technical fountain pen */}
      <g transform="rotate(14 268 118)">
        <rect x="261" y="54" width="13" height="96" rx="3" fill="#FFFFFF" stroke="#243B57" strokeWidth="1.35" />
        <line x1="261" y1="74" x2="274" y2="74" stroke="#243B57" strokeWidth="1.2" />
        <line x1="267.5" y1="74" x2="267.5" y2="108" stroke="#859BB5" strokeWidth="1.1" strokeLinecap="round" />
        <path d="M261 150L267.5 170L274 150" fill="#F2F6FB" stroke="#243B57" strokeWidth="1.35" strokeLinejoin="round" />
        <line x1="267.5" y1="158" x2="267.5" y2="170" stroke="#1A5FB4" strokeWidth="1.3" />
        {/* Filled pen barrel on hover */}
        <g className={FADE}>
          <rect x="261" y="54" width="13" height="20" rx="3" fill="#243B57" />
          <rect x="261" y="74" width="13" height="76" fill="#1A5FB4" />
          <line x1="267.5" y1="78" x2="267.5" y2="112" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M261 150L267.5 170L274 150Z" fill="#DCE9FA" stroke="#243B57" strokeWidth="1.35" strokeLinejoin="round" />
          <line x1="267.5" y1="158" x2="267.5" y2="170" stroke="#243B57" strokeWidth="1.3" />
        </g>
      </g>
    </svg>
  );
}

export function PsrVerifyLineArt({ className = '' }: ArtProps) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Certificate frame */}
      <rect x="24" y="20" width="112" height="80" rx="8" fill="#F7F7FC" stroke="#3E4163" strokeWidth="1.35" />
      <g className={FADE}>
        <rect x="24" y="20" width="112" height="80" rx="8" fill="#E9E9F7" stroke="#3B4296" strokeWidth="1.35" />
        <rect x="24" y="20" width="112" height="10" rx="4" fill="#3B4296" />
      </g>
      <line x1="40" y1="42" x2="88" y2="42" stroke="#3E4163" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="40" y1="54" x2="96" y2="54" stroke="#9A9DB8" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="40" y1="66" x2="82" y2="66" stroke="#9A9DB8" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="40" y1="82" x2="72" y2="82" stroke="#C0C3DA" strokeWidth="1.2" strokeLinecap="round" />

      {/* Verification shield badge */}
      <path
        d="M120 34L146 44V64C146 80 135 91.5 120 98C105 91.5 94 80 94 64V44L120 34Z"
        fill="#FFFFFF"
        stroke="#3B4296"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path d="M111.5 64.5L117.5 70.5L129 58.5" stroke="#3B4296" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      {/* Filled shield on hover */}
      <g className={FADE}>
        <path
          d="M120 34L146 44V64C146 80 135 91.5 120 98C105 91.5 94 80 94 64V44L120 34Z"
          fill="#3B4296"
          stroke="#282D70"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
        <path
          d="M120 42L139 49.5V63.5C139 75.5 131 84.5 120 89.5C109 84.5 101 75.5 101 63.5V49.5L120 42Z"
          fill="#0E6B40"
        />
        <path d="M111.5 64.5L117.5 70.5L129 58.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Magnifying lens */}
      <circle cx="38" cy="24" r="14" fill="#FFFFFF" stroke="#3E4163" strokeWidth="1.35" />
      <circle cx="38" cy="24" r="10" fill="#D9DBF5" className={FADE} />
      <circle cx="38" cy="24" r="9.5" stroke="#B5B8D4" strokeWidth="1" />
      <line x1="28" y1="34" x2="18" y2="44" stroke="#3E4163" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

export function ETinLineArt({ className = '' }: ArtProps) {
  return (
    <svg
      viewBox="0 0 160 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Back secondary ID card */}
      <rect
        x="20"
        y="12"
        width="106"
        height="64"
        rx="7"
        transform="rotate(-5 20 12)"
        fill="#EAF4EE"
        stroke="#7BA891"
        strokeWidth="1.2"
      />
      <rect
        x="20"
        y="12"
        width="106"
        height="64"
        rx="7"
        transform="rotate(-5 20 12)"
        fill="#0E6B40"
        className={FADE}
      />

      {/* Front taxpayer smart ID card */}
      <rect x="28" y="16" width="110" height="66" rx="8" fill="#FFFFFF" stroke="#1E3F2E" strokeWidth="1.4" />
      <g className={FADE}>
        <path d="M28 24C28 19.58 31.58 16 36 16H130C134.42 16 138 19.58 138 24V31H28V24Z" fill="#0E6B40" />
      </g>
      <line x1="40" y1="26" x2="72" y2="26" stroke="#0E6B40" strokeWidth="2.2" strokeLinecap="round" />
      <line x1="40" y1="24" x2="72" y2="24" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" className={FADE} />

      {/* EMV chip */}
      <rect x="40" y="39" width="22" height="16" rx="3" stroke="#536B60" strokeWidth="1.2" fill="#F4F8F6" />
      <rect x="40" y="39" width="22" height="16" rx="3" fill="#E6C275" stroke="#9C7528" strokeWidth="1.1" className={FADE} />
      <line x1="40" y1="47" x2="62" y2="47" stroke="#8F9E96" strokeWidth="1" />
      <line x1="51" y1="39" x2="51" y2="55" stroke="#8F9E96" strokeWidth="1" />

      {/* 12-digit ID line */}
      <line x1="40" y1="68" x2="88" y2="68" stroke="#334840" strokeWidth="1.35" strokeLinecap="round" strokeDasharray="8 4" />

      {/* Portrait frame */}
      <rect x="96" y="34" width="30" height="36" rx="5" fill="#F3F7F5" stroke="#8EA89A" strokeWidth="1.2" />
      <circle cx="111" cy="46" r="5.5" stroke="#0E6B40" strokeWidth="1.3" />
      <path d="M102 63C102 57.8 106 55 111 55C116 55 120 57.8 120 63" stroke="#0E6B40" strokeWidth="1.3" strokeLinecap="round" />
      {/* Filled portrait on hover */}
      <g className={FADE}>
        <rect x="96" y="34" width="30" height="36" rx="5" fill="#DCEFE4" stroke="#0E6B40" strokeWidth="1.1" />
        <circle cx="111" cy="46" r="5.5" fill="#0E6B40" />
        <path d="M102 63C102 57.8 106 55 111 55C116 55 120 57.8 120 63Z" fill="#0E6B40" />
      </g>
    </svg>
  );
}

export function TrmsLineArt({ className = '' }: ArtProps) {
  return (
    <svg
      viewBox="0 0 160 88"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Connection lines */}
      <line x1="52" y1="40" x2="108" y2="40" stroke="#B7A992" strokeWidth="1.2" strokeDasharray="3 3" />
      <line x1="80" y1="40" x2="80" y2="62" stroke="#B7A992" strokeWidth="1.2" />

      {/* Central mandate briefcase */}
      <rect x="54" y="20" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#4F3816" strokeWidth="1.4" />
      <path d="M70 20V16C70 14.3 71.3 13 73 13H87C88.7 13 90 14.3 90 16V20" stroke="#4F3816" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="54" y1="34" x2="106" y2="34" stroke="#D1C5B0" strokeWidth="1.15" />
      <rect x="75" y="31" width="10" height="7" rx="1.5" fill="#F9F4EA" stroke="#8C5A16" strokeWidth="1.25" />
      {/* Filled briefcase on hover */}
      <g className={FADE}>
        <rect x="54" y="20" width="52" height="36" rx="6" fill="#8C5A16" stroke="#6B430E" strokeWidth="1.3" />
        <path d="M54 26C54 22.68 56.68 20 60 20H100C103.32 20 106 22.68 106 26V34H54V26Z" fill="#A66D1E" />
        <rect x="75" y="31" width="10" height="7" rx="1.5" fill="#F9EEDB" />
      </g>

      {/* Left practitioner badge */}
      <circle cx="34" cy="40" r="14" fill="#FFFFFF" stroke="#6E5A3C" strokeWidth="1.3" />
      <circle cx="34" cy="36" r="4" stroke="#6E5A3C" strokeWidth="1.2" />
      <path d="M27.5 47C28.5 43.8 31 42.5 34 42.5C37 42.5 39.5 43.8 40.5 47" stroke="#6E5A3C" strokeWidth="1.2" strokeLinecap="round" />
      <g className={FADE}>
        <circle cx="34" cy="40" r="14" fill="#F3E6CE" stroke="#8C5A16" strokeWidth="1.3" />
        <circle cx="34" cy="36" r="4" fill="#8C5A16" />
        <path d="M27.5 47C28.5 43.8 31 42.5 34 42.5C37 42.5 39.5 43.8 40.5 47Z" fill="#8C5A16" />
      </g>

      {/* Right authorized practitioner badge */}
      <circle cx="126" cy="40" r="14" fill="#FFFFFF" stroke="#8C5A16" strokeWidth="1.35" />
      <circle cx="126" cy="36" r="4" stroke="#8C5A16" strokeWidth="1.25" />
      <path d="M119.5 47C120.5 43.8 123 42.5 126 42.5C129 42.5 131.5 43.8 132.5 47" stroke="#8C5A16" strokeWidth="1.25" strokeLinecap="round" />
      <g className={FADE}>
        <circle cx="126" cy="40" r="14" fill="#0E6B40" />
        <circle cx="126" cy="36" r="4" fill="#FFFFFF" />
        <path d="M119.5 47C120.5 43.8 123 42.5 126 42.5C129 42.5 131.5 43.8 132.5 47Z" fill="#FFFFFF" />
      </g>

      {/* Authorization baseline bar */}
      <rect x="44" y="62" width="72" height="18" rx="9" fill="#FFFFFF" stroke="#D1C5B0" strokeWidth="1.2" />
      <circle cx="56" cy="71" r="4.5" stroke="#8C5A16" strokeWidth="1.2" fill="#F9F4EA" />
      <path d="M54.3 71L55.6 72.3L58 69.8" stroke="#8C5A16" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="66" y1="71" x2="104" y2="71" stroke="#6E5A3C" strokeWidth="1.2" strokeLinecap="round" />
      <g className={FADE}>
        <circle cx="56" cy="71" r="4.5" fill="#0E6B40" />
        <path d="M54.3 71L55.6 72.3L58 69.8" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function ETdsLineArt({ className = '' }: ArtProps) {
  return (
    <svg
      viewBox="0 0 210 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Treasury challan / ledger receipt sheet */}
      <path
        d="M116 14H184C187.3 14 190 16.7 190 20V104L180 97L170 104L160 97L150 104L140 97L130 104L120 97L110 104V20C110 16.7 112.7 14 116 14Z"
        fill="#FFFFFF"
        stroke="#36545B"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M116 14H184C187.3 14 190 16.7 190 20V38H110V20C110 16.7 112.7 14 116 14Z"
        fill="#DCECEF"
        className={FADE}
      />
      <line x1="124" y1="30" x2="164" y2="30" stroke="#0D6472" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="124" y1="47" x2="152" y2="47" stroke="#92AEB5" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="164" y1="47" x2="176" y2="47" stroke="#0D6472" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="124" y1="60" x2="158" y2="60" stroke="#92AEB5" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="164" y1="60" x2="176" y2="60" stroke="#53727A" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="124" y1="72" x2="176" y2="72" stroke="#D5E3E6" strokeWidth="1.1" />
      <line x1="124" y1="84" x2="148" y2="84" stroke="#53727A" strokeWidth="1.3" strokeLinecap="round" />
      <line x1="160" y1="84" x2="176" y2="84" stroke="#0D6472" strokeWidth="1.5" strokeLinecap="round" />

      {/* Treasury payment card overlapping left */}
      <rect x="20" y="34" width="118" height="72" rx="9" fill="#FFFFFF" stroke="#18424A" strokeWidth="1.5" />
      <line x1="20" y1="54" x2="138" y2="54" stroke="#D5E3E6" strokeWidth="1.2" />
      <rect x="34" y="66" width="20" height="14" rx="2.5" stroke="#0D6472" strokeWidth="1.25" fill="#EFF6F7" />
      <line x1="64" y1="73" x2="118" y2="73" stroke="#608087" strokeWidth="1.25" strokeDasharray="7 4" strokeLinecap="round" />
      <line x1="34" y1="92" x2="72" y2="92" stroke="#92AEB5" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="112" cy="92" r="5" stroke="#53727A" strokeWidth="1.15" />
      <circle cx="119" cy="92" r="5" stroke="#0D6472" strokeWidth="1.15" />

      {/* Filled payment card on hover */}
      <g className={FADE}>
        <rect x="20" y="34" width="118" height="72" rx="9" fill="#0D6472" stroke="#084852" strokeWidth="1.3" />
        <rect x="20" y="46" width="118" height="11" fill="#094D58" />
        <rect x="34" y="66" width="20" height="14" rx="2.5" fill="#E6C275" />
        <line x1="64" y1="73" x2="118" y2="73" stroke="#FFFFFF" strokeOpacity="0.82" strokeWidth="1.4" strokeDasharray="7 4" strokeLinecap="round" />
        <line x1="34" y1="92" x2="72" y2="92" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="112" cy="92" r="5.2" fill="#E6C275" />
        <circle cx="119" cy="92" r="5.2" fill="#FFFFFF" fillOpacity="0.88" />
      </g>
    </svg>
  );
}

export function SupportLineArt({ className = '' }: ArtProps) {
  return (
    <svg
      viewBox="0 0 210 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Back dialogue card */}
      <rect x="86" y="18" width="106" height="58" rx="9" fill="#FAF5F6" stroke="#A6828C" strokeWidth="1.25" />
      <rect x="86" y="18" width="106" height="58" rx="9" fill="#F2E2E6" stroke="#883047" strokeWidth="1.25" className={FADE} />
      <line x1="102" y1="36" x2="160" y2="36" stroke="#9B7580" strokeWidth="1.25" strokeLinecap="round" />
      <line x1="102" y1="48" x2="144" y2="48" stroke="#C5A9B1" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="174" cy="40" r="6" stroke="#883047" strokeWidth="1.25" fill="#FFFFFF" />
      <path d="M171.8 40L173.4 41.6L176.4 38.4" stroke="#883047" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <g className={FADE}>
        <circle cx="174" cy="40" r="6" fill="#0E6B40" />
        <path d="M171.8 40L173.4 41.6L176.4 38.4" stroke="#FFFFFF" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Front support ticket card */}
      <rect x="30" y="52" width="128" height="50" rx="9" fill="#FFFFFF" stroke="#4D232E" strokeWidth="1.4" />
      <circle cx="52" cy="77" r="12" fill="#F9F0F2" stroke="#883047" strokeWidth="1.3" />
      <circle cx="52" cy="77" r="12" fill="#883047" className={FADE} />

      {/* Headset mark (base burgundy, white on hover) */}
      <path d="M47 77V75.5C47 72.7 49.2 70.5 52 70.5C54.8 70.5 57 72.7 57 75.5V77" stroke="#883047" strokeWidth="1.25" strokeLinecap="round" />
      <rect x="45.5" y="76" width="3" height="5" rx="1.2" stroke="#883047" strokeWidth="1.1" />
      <rect x="55.5" y="76" width="3" height="5" rx="1.2" stroke="#883047" strokeWidth="1.1" />
      <g className={FADE}>
        <path d="M47 77V75.5C47 72.7 49.2 70.5 52 70.5C54.8 70.5 57 72.7 57 75.5V77" stroke="#FFFFFF" strokeWidth="1.35" strokeLinecap="round" />
        <rect x="45.5" y="76" width="3" height="5" rx="1.2" fill="#FFFFFF" />
        <rect x="55.5" y="76" width="3" height="5" rx="1.2" fill="#FFFFFF" />
      </g>

      <line x1="74" y1="71" x2="138" y2="71" stroke="#4D232E" strokeWidth="1.35" strokeLinecap="round" />
      <line x1="74" y1="83" x2="118" y2="83" stroke="#A6828C" strokeWidth="1.2" strokeLinecap="round" />
      <circle cx="144" cy="83" r="3.5" fill="#883047" />
      <circle cx="144" cy="83" r="3.5" fill="#0E6B40" className={FADE} />
    </svg>
  );
}
