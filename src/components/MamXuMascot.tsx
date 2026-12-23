import React from "react";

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
          <linearGradient id="mxBodyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#72D942" />
            <stop offset="100%" stopColor="#3DA416" />
          </linearGradient>
          <linearGradient id="mxSeedBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#8DE05C" />
            <stop offset="100%" stopColor="#4DB523" />
          </linearGradient>
          <linearGradient id="mxLeafLight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#9CEE66" />
            <stop offset="100%" stopColor="#46B11D" />
          </linearGradient>
          <linearGradient id="mxCoinGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="mxFlowerGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="55%" stopColor="#FB923C" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>
        </defs>

        {/* Ground soft shadow ellipse */}
        <ellipse cx="80" cy="144" rx="44" ry="8" fill="#1E3D13" opacity="0.1" />

        {/* === TOP BOTANICAL GROWTH BY STAGE (independent gentle leaf sway) === */}
        {stage === "seed" && (
          <g className="animate-leaf-sway" style={{ transformOrigin: "80px 58px" }}>
            {/* Tiny single baby shoot */}
            <path
              d="M80 62 Q78 44 88 36"
              fill="none"
              stroke="#3A9616"
              strokeWidth="4.5"
              strokeLinecap="round"
            />
            <path
              d="M86 38 C92 25 108 26 110 36 C104 45 92 46 86 38 Z"
              fill="url(#mxLeafLight)"
            />
            {/* Tiny dewdrop sparkle */}
            <circle cx="118" cy="30" r="3" fill="#60A5FA" opacity="0.7" />
          </g>
        )}

        {stage === "sprout" && (
          <g className="animate-leaf-sway" style={{ transformOrigin: "80px 58px" }}>
            {/* Sturdy stem with 3 vibrant fresh leaves */}
            <path
              d="M80 58 L80 42"
              stroke="#2E7D12"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Left leaf */}
            <path
              d="M80 49 C64 30 38 28 32 42 C36 56 60 58 80 49 Z"
              fill="#46B11D"
            />
            {/* Right leaf */}
            <path
              d="M80 48 C96 27 122 25 128 40 C123 54 98 58 80 48 Z"
              fill="url(#mxLeafLight)"
            />
            {/* Center baby top leaf */}
            <path
              d="M80 44 C73 26 80 14 86 18 C92 24 88 38 80 44 Z"
              fill="#8CE55A"
            />
            {/* Sparkling dewdrop & floating shimmer */}
            <path
              d="M36 28 C36 28 40 22 40 19 C40 17 38 15 36 15 C34 15 32 17 32 19 C32 22 36 28 36 28 Z"
              fill="#7DD3FC"
            />
            <circle cx="127" cy="24" r="3.5" fill="#FDE047" />
            <circle cx="136" cy="32" r="2" fill="#F59E0B" opacity="0.8" />
          </g>
        )}

        {stage === "bloom" && (
          <g className="animate-leaf-sway" style={{ transformOrigin: "80px 58px" }}>
            {/* Tall sturdy stem + full leafy crown + opening golden flower bud */}
            <path
              d="M80 58 L80 32"
              stroke="#2E7D12"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            {/* Lush left & right leaves */}
            <path
              d="M80 52 C60 36 34 38 28 52 C35 64 60 63 80 52 Z"
              fill="#46B11D"
            />
            <path
              d="M80 52 C100 36 126 38 132 52 C125 64 100 63 80 52 Z"
              fill="url(#mxLeafLight)"
            />
            {/* Opening flower bud petals */}
            <ellipse
              cx="69"
              cy="25"
              rx="9"
              ry="14"
              transform="rotate(-24 69 25)"
              fill="#FDBA74"
            />
            <ellipse
              cx="91"
              cy="25"
              rx="9"
              ry="14"
              transform="rotate(24 91 25)"
              fill="#FDBA74"
            />
            <ellipse cx="80" cy="22" rx="11" ry="15" fill="url(#mxFlowerGrad)" />
            <circle cx="80" cy="21" r="5" fill="#FEF08A" />
            {/* Sepal cup */}
            <path
              d="M68 33 Q80 42 92 33 Q86 38 80 38 Q74 38 68 33 Z"
              fill="#3A9616"
            />
            {/* Radiant golden sparkles */}
            <path
              d="M44 22 L46 17 L48 22 L53 24 L48 26 L46 31 L44 26 L39 24 Z"
              fill="#F59E0B"
            />
            <path
              d="M116 18 L117.5 14 L119 18 L123 19.5 L119 21 L117.5 25 L116 21 L112 19.5 Z"
              fill="#F59E0B"
            />
            <circle cx="106" cy="11" r="2.5" fill="#FDE047" />
          </g>
        )}

        {/* === CHUBBY MASCOT BODY === */}
        {/* Cute little feet */}
        <ellipse cx="62" cy="134" rx="12" ry="8" fill="#2F8211" />
        <ellipse cx="98" cy="134" rx="12" ry="8" fill="#2F8211" />

        {/* Little cheerful waving arms */}
        <ellipse
          cx="32"
          cy="98"
          rx="11"
          ry="8"
          transform="rotate(-28 32 98)"
          fill="#46B11D"
        />
        <ellipse
          cx="128"
          cy="96"
          rx="11"
          ry="8"
          transform="rotate(26 128 96)"
          fill="#46B11D"
        />

        {/* Rounded body (slightly smaller/rounder for baby seed stage) */}
        <ellipse
          cx="80"
          cy="97"
          rx={stage === "seed" ? "44" : "48"}
          ry={stage === "seed" ? "40" : "43"}
          fill={stage === "seed" ? "url(#mxSeedBody)" : "url(#mxBodyGrad)"}
        />

        {/* Soft ivory face */}
        <ellipse
          cx="80"
          cy="98"
          rx={stage === "seed" ? "33" : "36"}
          ry={stage === "seed" ? "27" : "30"}
          fill="#F9FBF7"
        />

        {/* Sparkling expressive eyes (natural ambient blink or beaming celebration) */}
        {stage === "bloom" || celebrating ? (
          /* Happy beaming arc eyes */
          <g>
            <path
              d="M60 95 Q66 87 72 95"
              fill="none"
              stroke="#1E3D13"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <path
              d="M88 95 Q94 87 100 95"
              fill="none"
              stroke="#1E3D13"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <g className="animate-eye-blink" style={{ transformOrigin: "80px 94px" }}>
            <circle cx="66" cy="94" r="5.2" fill="#1E3D13" />
            <circle cx="64.5" cy="92" r="1.9" fill="#FFFFFF" />
            <circle cx="94" cy="94" r="5.2" fill="#1E3D13" />
            <circle cx="92.5" cy="92" r="1.9" fill="#FFFFFF" />
          </g>
        )}

        {/* Rosy cheeks */}
        <ellipse cx="54" cy="103" rx="6.5" ry="4" fill="#FDA4AF" opacity={celebrating ? "0.9" : "0.72"} />
        <ellipse cx="106" cy="103" rx="6.5" ry="4" fill="#FDA4AF" opacity={celebrating ? "0.9" : "0.72"} />

        {/* Friendly smile (excited open cheer when celebrating!) */}
        {celebrating ? (
          <path
            d="M69 103 Q80 118 91 103 Z"
            fill="#EA580C"
            stroke="#1E3D13"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
        ) : (
          <path
            d={stage === "seed" ? "M73 104 Q80 110 87 104" : "M71 104 Q80 114 89 104"}
            fill="none"
            stroke="#1E3D13"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
        )}

        {/* Signature floating golden coin charm */}
        <g className="animate-coin-charm">
          <circle
            cx="126"
            cy="68"
            r="15"
            fill="url(#mxCoinGrad)"
            stroke="#FFFFFF"
            strokeWidth="3.5"
          />
          <circle cx="126" cy="68" r="9" fill="none" stroke="#FEF08A" strokeWidth="1.8" />
          <path
            d="M126 63v10M122.5 66h7M122.5 70h7"
            stroke="#B45309"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
}
