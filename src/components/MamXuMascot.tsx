import React, { useId } from "react";

export type MascotStage = "seed" | "sprout" | "bloom";

export function getMascotStage(progressPercent: number): MascotStage {
  if (progressPercent >= 80) return "bloom";
  if (progressPercent >= 30) return "sprout";
  return "seed";
}

export function getMascotStageLabel(stage: MascotStage): string {
  switch (stage) {
    case "seed":
      return "Hạt mầm mới nhú";
    case "sprout":
      return "Mầm xanh cứng cáp";
    case "bloom":
      return "Sắp bung hoa rồi";
  }
}

interface MamXuMascotProps {
  size?: "sm" | "md" | "lg" | "hero";
  stage?: MascotStage;
  celebrating?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-12 w-12",
  md: "h-[74px] w-[74px]",
  lg: "h-28 w-28",
  hero: "h-[168px] w-[168px]",
};

export function MamXuMascot({
  size = "md",
  stage = "sprout",
  celebrating = false,
  className = "",
}: MamXuMascotProps) {
  const uid = useId().replace(/:/g, "");
  const bodyGradId = `mxBody_${uid}`;
  const seedGradId = `mxSeed_${uid}`;
  const leafDarkId = `mxLeafDark_${uid}`;
  const leafLightId = `mxLeafLight_${uid}`;
  const coinGradId = `mxCoin_${uid}`;
  const pouchGradId = `mxPouch_${uid}`;
  const pouchFlapId = `mxFlap_${uid}`;
  const flowerGradId = `mxFlower_${uid}`;
  const bodyClipId = `mxBodyClip_${uid}`;

  const bodyRx = stage === "seed" ? 44 : 47;
  const bodyRy = stage === "seed" ? 39.5 : 42;
  const bodyCy = 98;

  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center ${SIZE_MAP[size]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 160 160"
        className="h-full w-full drop-shadow-[0_12px_18px_rgba(30,61,19,0.16)]"
      >
        <defs>
          <linearGradient id={bodyGradId} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#75DC45" />
            <stop offset="65%" stopColor="#46B11D" />
            <stop offset="100%" stopColor="#359213" />
          </linearGradient>
          <linearGradient id={seedGradId} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#8DE25D" />
            <stop offset="100%" stopColor="#46B11D" />
          </linearGradient>
          <linearGradient id={leafDarkId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#65CC36" />
            <stop offset="100%" stopColor="#389415" />
          </linearGradient>
          <linearGradient id={leafLightId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#A2F06B" />
            <stop offset="100%" stopColor="#46B11D" />
          </linearGradient>
          <linearGradient id={coinGradId} x1="0.15" y1="0.1" x2="0.85" y2="0.95">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="48%" stopColor="#FACC15" />
            <stop offset="100%" stopColor="#EA8C08" />
          </linearGradient>
          <linearGradient id={pouchGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="100%" stopColor="#9A4A0B" />
          </linearGradient>
          <linearGradient id={pouchFlapId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#C2610A" />
          </linearGradient>
          <linearGradient id={flowerGradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="55%" stopColor="#FDBA74" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
          <clipPath id={bodyClipId}>
            <ellipse cx="80" cy={bodyCy} rx={bodyRx} ry={bodyRy} />
          </clipPath>
        </defs>

        {/* Ground soft shadow ellipse (exact original anchor) */}
        <ellipse cx="80" cy="144" rx="44" ry="8" fill="#1E3D13" opacity="0.11" />

        {/* === 1. SIGNATURE "LÁ XU" CROWN BY STAGE (gentle independent sway) === */}
        {stage === "seed" && (
          <g className="animate-leaf-sway" style={{ transformOrigin: "80px 60px" }}>
            {/* Curved tender stem */}
            <path
              d="M80 62 L80 46"
              fill="none"
              stroke="#2E7D12"
              strokeWidth="4.8"
              strokeLinecap="round"
            />
            {/* Soft rounded twin baby coin-leaves */}
            <path
              d="M79 50 C65 37 47 39 45 50 C48 59 66 59 79 50 Z"
              fill={`url(#${leafDarkId})`}
            />
            <path
              d="M76 50 C66 47 57 47 51 50"
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity="0.9"
            />
            <path
              d="M81 50 C95 37 113 39 115 50 C112 59 94 59 81 50 Z"
              fill={`url(#${leafLightId})`}
            />
            <path
              d="M84 50 C94 47 103 47 109 50"
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="1.9"
              strokeLinecap="round"
              opacity="0.95"
            />
            {/* Tiny golden coin bud peeking up between the two leaves */}
            <circle
              cx="80"
              cy="37"
              r="8.5"
              fill={`url(#${coinGradId})`}
              stroke="#FFFFFF"
              strokeWidth="2.2"
            />
            <circle cx="80" cy="37" r="4.6" fill="none" stroke="#FEF9C3" strokeWidth="1.3" />
            <circle cx="77.2" cy="34.2" r="1.4" fill="#FFFFFF" opacity="0.9" />
            {/* Tiny sparkle */}
            <path
              d="M114 31 L115.3 27.5 L116.6 31 L120 32.3 L116.6 33.6 L115.3 37 L114 33.6 L110.5 32.3 Z"
              fill="#FDE047"
            />
          </g>
        )}

        {stage === "sprout" && (
          <g className="animate-leaf-sway" style={{ transformOrigin: "80px 58px" }}>
            {/* Sturdy central sprout stem */}
            <path
              d="M80 60 L80 41"
              stroke="#2E7D12"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
            {/* Plush rounded Left "Lá Xu" with warm cream-gold midrib vein */}
            <path
              d="M79 49 C64 28 38 28 33 43 C35 58 60 60 79 49 Z"
              fill={`url(#${leafDarkId})`}
            />
            <path
              d="M75 48 C63 42 51 40 41 44"
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.92"
            />
            <circle cx="52" cy="41.5" r="1.3" fill="#FDE68A" />

            {/* Plush rounded Right "Lá Xu" with warm cream-gold midrib vein */}
            <path
              d="M81 49 C96 28 122 28 127 43 C125 58 100 60 81 49 Z"
              fill={`url(#${leafLightId})`}
            />
            <path
              d="M85 48 C97 42 109 40 119 44"
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.95"
            />
            <circle cx="108" cy="41.5" r="1.3" fill="#FDE68A" />

            {/* Signature Gleaming Golden Coin Bud ("Nụ Xu") sprouting right between the 2 leaves */}
            <g>
              {/* Soft halo glow behind coin bud */}
              <circle cx="80" cy="28" r="14.5" fill="#FEF08A" opacity="0.38" />
              <circle
                cx="80"
                cy="28"
                r="11.2"
                fill={`url(#${coinGradId})`}
                stroke="#FFFFFF"
                strokeWidth="2.6"
              />
              <circle cx="80" cy="28" r="6.8" fill="none" stroke="#FEF9C3" strokeWidth="1.5" />
              {/* Crisp embossed coin emblem */}
              <path
                d="M80 24.2v7.6M77.5 26.6h5M77.5 29.4h5"
                stroke="#B45309"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {/* Specular shine */}
              <circle cx="75.8" cy="23.8" r="1.6" fill="#FFFFFF" opacity="0.92" />
            </g>

            {/* Twin tiny star glints */}
            <path
              d="M44 24 L45.4 20.5 L46.8 24 L50.3 25.4 L46.8 26.8 L45.4 30.3 L44 26.8 L40.5 25.4 Z"
              fill="#FDE047"
            />
            <path
              d="M116 21 L117.6 16.8 L119.2 21 L123.4 22.6 L119.2 24.2 L117.6 28.4 L116 24.2 L111.8 22.6 Z"
              fill="#F59E0B"
            />
          </g>
        )}

        {stage === "bloom" && (
          <g className="animate-leaf-sway" style={{ transformOrigin: "80px 58px" }}>
            {/* Tall sturdy stem */}
            <path
              d="M80 60 L80 35"
              stroke="#2E7D12"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Lush rounded Left & Right "Lá Xu" with cream-gold veins */}
            <path
              d="M79 52 C61 33 35 34 29 49 C34 63 59 64 79 52 Z"
              fill={`url(#${leafDarkId})`}
            />
            <path
              d="M75 51 C62 46 49 45 38 49"
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.92"
            />
            <path
              d="M81 52 C99 33 125 34 131 49 C126 63 101 64 81 52 Z"
              fill={`url(#${leafLightId})`}
            />
            <path
              d="M85 51 C98 46 111 45 122 49"
              fill="none"
              stroke="#FEF3C7"
              strokeWidth="2.2"
              strokeLinecap="round"
              opacity="0.95"
            />

            {/* Blossoming Coin-Flower Crown */}
            <ellipse
              cx="67"
              cy="28"
              rx="8.5"
              ry="13"
              transform="rotate(-30 67 28)"
              fill={`url(#${flowerGradId})`}
            />
            <ellipse
              cx="93"
              cy="28"
              rx="8.5"
              ry="13"
              transform="rotate(30 93 28)"
              fill={`url(#${flowerGradId})`}
            />
            <ellipse cx="80" cy="20" rx="9" ry="12" fill="#FDE047" />
            {/* Radiant golden coin heart in the bloom */}
            <circle
              cx="80"
              cy="27"
              r="11.5"
              fill={`url(#${coinGradId})`}
              stroke="#FFFFFF"
              strokeWidth="2.5"
            />
            <circle cx="80" cy="27" r="7" fill="none" stroke="#FEF9C3" strokeWidth="1.5" />
            <path
              d="M80 23.2v7.6M77.5 25.6h5M77.5 28.4h5"
              stroke="#B45309"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            {/* Sepal cup */}
            <path
              d="M68 38 Q80 46 92 38 Q86 42 80 42 Q74 42 68 38 Z"
              fill="#359213"
            />
            {/* Radiant golden sparkles */}
            <path
              d="M42 22 L44 17 L46 22 L51 24 L46 26 L44 31 L42 26 L37 24 Z"
              fill="#F59E0B"
            />
            <path
              d="M117 19 L118.6 14.5 L120.2 19 L124.7 20.6 L120.2 22.2 L118.6 26.7 L117 22.2 L112.5 20.6 Z"
              fill="#F59E0B"
            />
            <circle cx="105" cy="11" r="2.4" fill="#FDE047" />
          </g>
        )}

        {/* === 2. CHUBBY MASCOT BODY, FEET & CHEERFUL ARMS === */}
        {/* Cute little feet */}
        <ellipse cx="62" cy="135" rx="12" ry="7.8" fill="#2A7A0F" />
        <ellipse cx="98" cy="135" rx="12" ry="7.8" fill="#2A7A0F" />

        {/* Little cheerful waving arms */}
        <ellipse
          cx="32"
          cy="99"
          rx="11"
          ry="7.8"
          transform="rotate(-28 32 99)"
          fill="#46B11D"
        />
        <ellipse
          cx="128"
          cy="97"
          rx="11"
          ry="7.8"
          transform="rotate(26 128 97)"
          fill="#46B11D"
        />

        {/* Main rounded green body */}
        <ellipse
          cx="80"
          cy={bodyCy}
          rx={bodyRx}
          ry={bodyRy}
          fill={stage === "seed" ? `url(#${seedGradId})` : `url(#${bodyGradId})`}
        />

        {/* Subtle glossy crown highlight on top of head */}
        <ellipse
          cx="66"
          cy="66"
          rx="14"
          ry="5.5"
          transform="rotate(-14 66 66)"
          fill="#FFFFFF"
          opacity="0.18"
        />

        {/* Crossbody Explorer Strap (clipped neatly to body curve!) */}
        <g clipPath={`url(#${bodyClipId})`}>
          <path
            d="M42 74 Q74 106 112 126"
            fill="none"
            stroke="#9A4A0B"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            d="M42 74 Q74 106 112 126"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M46 78 Q74 105 107 123"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="1.1"
            strokeDasharray="3 3.5"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>

        {/* Crisp Soft-Ivory Face Frame */}
        <ellipse
          cx="80"
          cy="94"
          rx={stage === "seed" ? "32.5" : "35"}
          ry={stage === "seed" ? "25.5" : "27.5"}
          fill="#FCFEFA"
          stroke="#E7F4DE"
          strokeWidth="1.6"
        />

        {/* === 3. SHARP SPARKLING EYES & SOFT PEACH CHEEKS === */}
        {stage === "bloom" || celebrating ? (
          /* Joyful beaming arc eyes */
          <g>
            <path
              d="M59.5 92 Q66 83.5 72.5 92"
              fill="none"
              stroke="#1E3D13"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M87.5 92 Q94 83.5 100.5 92"
              fill="none"
              stroke="#1E3D13"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
          </g>
        ) : (
          /* Crisp sparkling eyes with dual catchlights (natural ambient blink preserved) */
          <g className="animate-eye-blink" style={{ transformOrigin: "80px 91px" }}>
            {/* Left eye */}
            <circle cx="65.5" cy="91" r="5.5" fill="#1E3D13" />
            <circle cx="63.5" cy="88.8" r="2.2" fill="#FFFFFF" />
            <circle cx="67.8" cy="93.2" r="1.05" fill="#FFFFFF" opacity="0.9" />
            {/* Right eye */}
            <circle cx="94.5" cy="91" r="5.5" fill="#1E3D13" />
            <circle cx="92.5" cy="88.8" r="2.2" fill="#FFFFFF" />
            <circle cx="96.8" cy="93.2" r="1.05" fill="#FFFFFF" opacity="0.9" />
          </g>
        )}

        {/* Soft Peach-Pink Rosy Cheeks (clear even at small icon sizes) */}
        <ellipse
          cx="53.5"
          cy="99"
          rx="6.8"
          ry="4.2"
          fill="#FF9E9E"
          opacity={celebrating ? "0.92" : "0.78"}
        />
        <ellipse
          cx="106.5"
          cy="99"
          rx="6.8"
          ry="4.2"
          fill="#FF9E9E"
          opacity={celebrating ? "0.92" : "0.78"}
        />

        {/* Expressive Friendly Smile */}
        {celebrating ? (
          <path
            d="M69 99.5 Q80 114.5 91 99.5 Z"
            fill="#EA580C"
            stroke="#1E3D13"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d={stage === "seed" ? "M73 100.5 Q80 106.5 87 100.5" : "M71.5 100 Q80 109.5 88.5 100"}
            fill="none"
            stroke="#1E3D13"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        )}

        {/* === 4. SIGNATURE CROSSBODY EXPLORER COIN POUCH === */}
        <g transform="translate(99, 121) rotate(-10)">
          {/* Subtle pouch shadow against belly */}
          <rect
            x="-13"
            y="-9"
            width="26"
            height="22"
            rx="8.5"
            fill="#1E3D13"
            opacity="0.16"
            transform="translate(1.5, 2.5)"
          />
          {/* Pouch body (warm ochre/brown canvas) */}
          <rect
            x="-13"
            y="-9"
            width="26"
            height="21"
            rx="8"
            fill={`url(#${pouchGradId})`}
            stroke="#7C3706"
            strokeWidth="1.6"
          />
          {/* Rounded pouch flap */}
          <path
            d="M-13 -3 C-13 -8 -9 -9.5 0 -9.5 C9 -9.5 13 -8 13 -3 L12 1.5 Q0 6.5 -12 1.5 Z"
            fill={`url(#${pouchFlapId})`}
            stroke="#7C3706"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Tiny stitched accent along flap */}
          <path
            d="M-8.5 -0.2 Q0 3.2 8.5 -0.2"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="1"
            strokeDasharray="2 2.2"
            strokeLinecap="round"
            opacity="0.85"
          />
          {/* Little golden coin clasp button */}
          <circle
            cx="0"
            cy="2.8"
            r="4.5"
            fill={`url(#${coinGradId})`}
            stroke="#FFFBEB"
            strokeWidth="1.2"
          />
          <circle cx="0" cy="2.8" r="2.2" fill="none" stroke="#B45309" strokeWidth="0.9" />
        </g>
      </svg>
    </div>
  );
}
