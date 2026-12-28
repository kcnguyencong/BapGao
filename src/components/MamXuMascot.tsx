import React, { useId } from "react";
import { MascotVariant } from "@/lib/types";
import { normalizeMascotVariant } from "@/lib/mascotVariants";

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
  variant?: MascotVariant;
  celebrating?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: "h-12 w-12",
  md: "h-[74px] w-[74px]",
  lg: "h-28 w-28",
  hero: "h-[168px] w-[168px]",
};

/**
 * Layer rendered BEHIND Mầm Xu's base green body (tails, behind-head ears, horns, wings).
 * Carefully positioned around the base ellipse (cx=80, cy=98, rx=47, ry=42)
 * without touching the top "Lá Xu" + golden coin bud crown (x=52..108, y=14..58).
 */
function ZodiacBackOverlay({ variant }: { variant: MascotVariant }) {
  switch (variant) {
    case "rat":
      return (
        <g aria-hidden="true">
          {/* Curving slender pastel-taupe tail */}
          <path
            d="M36 124 C18 128 13 114 21 106 C26 101 30 107 26 112"
            fill="none"
            stroke="#C7BDB2"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          {/* Big round soft-gray mouse ears framed cleanly on upper corners */}
          <circle cx="43" cy="65" r="14.5" fill="#B8AEA4" stroke="#8C8278" strokeWidth="1.6" />
          <circle cx="43.5" cy="65.5" r="8.8" fill="#FBCFE8" />
          <circle cx="117" cy="65" r="14.5" fill="#B8AEA4" stroke="#8C8278" strokeWidth="1.6" />
          <circle cx="116.5" cy="65.5" r="8.8" fill="#FBCFE8" />
        </g>
      );

    case "ox":
      return (
        <g aria-hidden="true">
          {/* Short gentle ox tail */}
          <path
            d="M36 122 Q20 125 18 114"
            fill="none"
            stroke="#B79E82"
            strokeWidth="3.8"
            strokeLinecap="round"
          />
          <ellipse cx="17.5" cy="112" rx="3.4" ry="4.5" fill="#8C6D4F" />
          {/* Small horizontal ox ears beneath the horns */}
          <ellipse
            cx="32"
            cy="77"
            rx="11"
            ry="5.5"
            transform="rotate(-16 32 77)"
            fill="#C7B299"
            stroke="#8F775C"
            strokeWidth="1.5"
          />
          <ellipse
            cx="32"
            cy="77.5"
            rx="6"
            ry="2.6"
            transform="rotate(-16 32 77.5)"
            fill="#F3D9CE"
          />
          <ellipse
            cx="128"
            cy="77"
            rx="11"
            ry="5.5"
            transform="rotate(16 128 77)"
            fill="#C7B299"
            stroke="#8F775C"
            strokeWidth="1.5"
          />
          <ellipse
            cx="128"
            cy="77.5"
            rx="6"
            ry="2.6"
            transform="rotate(16 128 77.5)"
            fill="#F3D9CE"
          />
          {/* Curved cream-beige ox horns framing the sprout cleanly */}
          <path
            d="M47 68 C33 63 26 52 33 44 C37 51 42 56 54 60 Z"
            fill="#F5E6C8"
            stroke="#B69870"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
          <path
            d="M113 68 C127 63 134 52 127 44 C123 51 118 56 106 60 Z"
            fill="#F5E6C8"
            stroke="#B69870"
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        </g>
      );

    case "tiger":
      return (
        <g aria-hidden="true">
          {/* Curving striped apricot tiger tail */}
          <path
            d="M36 123 C17 125 14 109 22 100"
            fill="none"
            stroke="#FDBA74"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path d="M26 121 L23 116" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18.5 113 L23 111" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M19.5 105 L24 105" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" />
          {/* Rounded pastel-orange tiger ears */}
          <circle cx="44" cy="65" r="12.5" fill="#FDBA74" stroke="#C26D23" strokeWidth="1.6" />
          <circle cx="44.5" cy="65.5" r="6.8" fill="#FFF3E0" />
          <circle cx="116" cy="65" r="12.5" fill="#FDBA74" stroke="#C26D23" strokeWidth="1.6" />
          <circle cx="115.5" cy="65.5" r="6.8" fill="#FFF3E0" />
        </g>
      );

    case "cat":
      return (
        <g aria-hidden="true">
          {/* Soft curving pastel cream-peach cat tail */}
          <path
            d="M36 123 C17 126 14 111 22 101 C26 96 31 99 28 104"
            fill="none"
            stroke="#FCD9A5"
            strokeWidth="6.8"
            strokeLinecap="round"
          />
          <circle cx="28" cy="103" r="3.4" fill="#FFF7E6" />
          {/* Pointed pastel cream-peach cat ears with pink inner triangles */}
          <path
            d="M36 74 L41 49 C41.6 46 45 45.5 47 47.5 L62 63 Z"
            fill="#FCD9A5"
            stroke="#D69E5C"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M41.5 69 L44.2 54.5 L55.5 64 Z" fill="#FBCFE8" />
          <path
            d="M124 74 L119 49 C118.4 46 115 45.5 113 47.5 L98 63 Z"
            fill="#FCD9A5"
            stroke="#D69E5C"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M118.5 69 L115.8 54.5 L104.5 64 Z" fill="#FBCFE8" />
        </g>
      );

    case "dragon":
      return (
        <g aria-hidden="true">
          {/* Little scalloped teal-gold dorsal ridges peeking on upper-left curve */}
          <path
            d="M31 85 L24 81 L32 76 L26 70 L37 68"
            fill="#FDE047"
            stroke="#D97706"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Playful curved dragon tail with tiny golden flame tip */}
          <path
            d="M36 124 C17 128 13 112 22 103"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="6.5"
            strokeLinecap="round"
          />
          <path
            d="M22 103 C18 98 22 93 26 95 C27 99 25 102 22 103 Z"
            fill="#FBBF24"
            stroke="#D97706"
            strokeWidth="1.2"
          />
          {/* Petite branched golden-amber dragon antlers flanking the sprout */}
          <path
            d="M47 65 C41 56 36 49 38 42 M40 53 L32 50"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M47 65 C41 56 36 49 38 42 M40 53 L32 50"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M113 65 C119 56 124 49 122 42 M120 53 L128 50"
            fill="none"
            stroke="#F59E0B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <path
            d="M113 65 C119 56 124 49 122 42 M120 53 L128 50"
            fill="none"
            stroke="#FDE68A"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>
      );

    case "snake":
      return (
        <g aria-hidden="true">
          {/* Smooth undulating pastel mint-aqua snake tail with soft cream bands */}
          <path
            d="M36 125 C22 132 13 122 18 111 C22 102 15 95 21 89"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="7.2"
            strokeLinecap="round"
          />
          <path
            d="M36 125 C22 132 13 122 18 111 C22 102 15 95 21 89"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="2.4"
            strokeDasharray="3.5 5.5"
            strokeLinecap="round"
          />
        </g>
      );

    case "horse":
      return (
        <g aria-hidden="true">
          {/* Fluffy fanned chestnut tail on left */}
          <path
            d="M36 121 C22 121 15 113 17 104 C22 107 26 106 31 112 C24 114 21 119 24 126 C29 126 34 125 38 122 Z"
            fill="#C6864E"
            stroke="#8C582B"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Perky chestnut horse ears */}
          <path
            d="M40 70 C38 56 42 46 47 47 C52 48 56 56 57 64 Z"
            fill="#D4955E"
            stroke="#945E2F"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M44 65 C43.5 57 45.5 51.5 47.5 52 C50 53 52 58 52.5 63 Z" fill="#FDE6C4" />
          <path
            d="M120 70 C122 56 118 46 113 47 C108 48 104 56 103 64 Z"
            fill="#D4955E"
            stroke="#945E2F"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M116 65 C116.5 57 114.5 51.5 112.5 52 C110 53 108 58 107.5 63 Z" fill="#FDE6C4" />
        </g>
      );

    case "goat":
      return (
        <g aria-hidden="true">
          {/* Soft drooping cream-beige goat ears */}
          <ellipse
            cx="33"
            cy="78"
            rx="11"
            ry="5.5"
            transform="rotate(-32 33 78)"
            fill="#EFE4D1"
            stroke="#B6A386"
            strokeWidth="1.5"
          />
          <ellipse
            cx="33"
            cy="78.5"
            rx="6"
            ry="2.5"
            transform="rotate(-32 33 78.5)"
            fill="#F9D5D3"
          />
          <ellipse
            cx="127"
            cy="78"
            rx="11"
            ry="5.5"
            transform="rotate(32 127 78)"
            fill="#EFE4D1"
            stroke="#B6A386"
            strokeWidth="1.5"
          />
          <ellipse
            cx="127"
            cy="78.5"
            rx="6"
            ry="2.5"
            transform="rotate(32 127 78.5)"
            fill="#F9D5D3"
          />
          {/* Small gently curved ivory goat horns */}
          <path
            d="M49 65 C43 55 39 48 45 43 C49 48 53 54 57 61 Z"
            fill="#FAF4E6"
            stroke="#C2B194"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M111 65 C117 55 121 48 115 43 C111 48 107 54 103 61 Z"
            fill="#FAF4E6"
            stroke="#C2B194"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
      );

    case "monkey":
      return (
        <g aria-hidden="true">
          {/* Playful curled chestnut monkey tail */}
          <path
            d="M36 124 C17 129 12 114 19 104 C24 97 31 101 28 107 C26 111 22 109 23 106"
            fill="none"
            stroke="#B87642"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          {/* Classic round warm-brown monkey ears at left & right temples */}
          <circle cx="31" cy="83" r="11.5" fill="#C4834E" stroke="#8C562B" strokeWidth="1.6" />
          <circle cx="31.5" cy="83.5" r="6.4" fill="#FDE4C8" />
          <circle cx="129" cy="83" r="11.5" fill="#C4834E" stroke="#8C562B" strokeWidth="1.6" />
          <circle cx="128.5" cy="83.5" r="6.4" fill="#FDE4C8" />
        </g>
      );

    case "rooster":
      return (
        <g aria-hidden="true">
          {/* Cute pastel tail feathers peeking behind left */}
          <path
            d="M36 119 C22 116 16 105 22 97 C27 101 30 107 37 112 Z"
            fill="#FB7185"
            stroke="#E11D48"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          <path
            d="M35 124 C21 124 15 117 19 110 C25 113 30 116 36 119 Z"
            fill="#FDBA74"
            stroke="#D97706"
            strokeWidth="1.3"
            strokeLinejoin="round"
          />
          {/* Little flapping cream-gold wings on left & right */}
          <path
            d="M35 90 C21 85 16 95 22 103 C27 107 34 104 37 99 Z"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path
            d="M125 90 C139 85 144 95 138 103 C133 107 126 104 123 99 Z"
            fill="#FEF3C7"
            stroke="#D97706"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      );

    case "dog":
      return (
        <g aria-hidden="true">
          {/* Happy wagging warm-caramel puppy tail */}
          <path
            d="M36 123 C22 123 16 114 21 107"
            fill="none"
            stroke="#D99B52"
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <circle cx="20.5" cy="106.5" r="3.2" fill="#FEF3C7" />
        </g>
      );

    case "pig":
      return (
        <g aria-hidden="true">
          {/* Tiny curly pastel-pink piggy tail */}
          <path
            d="M36 124 C26 126 20 120 23 114 C25.5 110 30 113 27.5 117 C25 120 20 118 19 114"
            fill="none"
            stroke="#F472B6"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
        </g>
      );

    case "default":
    default:
      return null;
  }
}

/**
 * Layer rendered IN FRONT of Mầm Xu's body/face edges (whiskers, forehead stripes,
 * floppy ears, comb, mane tuft, chin beard, piggy snout) without obscuring eyes or sprout.
 */
function ZodiacFrontOverlay({ variant }: { variant: MascotVariant }) {
  switch (variant) {
    case "rat":
      return (
        <g aria-hidden="true" stroke="#7A7067" strokeWidth="1.7" strokeLinecap="round" opacity="0.82">
          <line x1="35" y1="95" x2="47" y2="96.5" />
          <line x1="36" y1="102" x2="47" y2="100.5" />
          <line x1="125" y1="95" x2="113" y2="96.5" />
          <line x1="124" y1="102" x2="113" y2="100.5" />
        </g>
      );

    case "ox":
      return (
        <g aria-hidden="true">
          {/* Light caramel forehead hair tuft below the sprout stem */}
          <path
            d="M69 63 Q75 58 80 63 Q85 58 91 63 Q85 68 80 65.5 Q75 68 69 63 Z"
            fill="#D4B087"
            stroke="#9C7A52"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
        </g>
      );

    case "tiger":
      return (
        <g aria-hidden="true" stroke="#9A3412" strokeLinecap="round">
          {/* 3 cute small forehead tiger stripes (below sprout stem, above face frame) */}
          <line x1="80" y1="59.5" x2="80" y2="65.5" strokeWidth="2.8" />
          <line x1="72.5" y1="60.5" x2="74" y2="65.5" strokeWidth="2.4" />
          <line x1="87.5" y1="60.5" x2="86" y2="65.5" strokeWidth="2.4" />
          {/* Subtle outer cheek stripes */}
          <line x1="36.5" y1="92" x2="43.5" y2="93.5" strokeWidth="2.4" />
          <line x1="37" y1="99" x2="43.5" y2="98.5" strokeWidth="2.2" />
          <line x1="123.5" y1="92" x2="116.5" y2="93.5" strokeWidth="2.4" />
          <line x1="123" y1="99" x2="116.5" y2="98.5" strokeWidth="2.2" />
        </g>
      );

    case "cat":
      return (
        <g aria-hidden="true" stroke="#9C7044" strokeWidth="1.7" strokeLinecap="round" opacity="0.82">
          <line x1="34" y1="94.5" x2="46.5" y2="96.5" />
          <line x1="35" y1="102" x2="46.5" y2="100.5" />
          <line x1="126" y1="94.5" x2="113.5" y2="96.5" />
          <line x1="125" y1="102" x2="113.5" y2="100.5" />
        </g>
      );

    case "dragon":
      return (
        <g aria-hidden="true" fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round">
          {/* Flowing golden dragon whiskers curving gently from lower cheek rim */}
          <path d="M46 104 C36 105 31 112 24 109" />
          <path d="M114 104 C124 105 129 112 136 109" />
          <circle cx="23.5" cy="109" r="1.8" fill="#FDE047" stroke="none" />
          <circle cx="136.5" cy="109" r="1.8" fill="#FDE047" stroke="none" />
        </g>
      );

    case "snake":
      return (
        <g aria-hidden="true">
          {/* Pastel aqua-gold scalloped scale trim hugging the upper head rim */}
          <path
            d="M46 72 Q53 64 60 68 Q67 61 73 65.5"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M114 72 Q107 64 100 68 Q93 61 87 65.5"
            fill="none"
            stroke="#5EEAD4"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <circle cx="53" cy="67" r="2.2" fill="#FEF08A" />
          <circle cx="67" cy="64" r="2.2" fill="#FEF08A" />
          <circle cx="107" cy="67" r="2.2" fill="#FEF08A" />
          <circle cx="93" cy="64" r="2.2" fill="#FEF08A" />
        </g>
      );

    case "horse":
      return (
        <g aria-hidden="true">
          {/* Warm chestnut swooping forelock mane tuft parted neatly away from sprout */}
          <path
            d="M54 67 C58 58 68 56 75 61 C71 63 67 65 65 69 C62 66 58 66 54 67 Z"
            fill="#B8763E"
            stroke="#7C4A1E"
            strokeWidth="1.2"
            strokeLinejoin="round"
          />
          <path
            d="M60 65 C63 61 68 59.5 72 61.5"
            fill="none"
            stroke="#FDE6C4"
            strokeWidth="1.2"
            strokeLinecap="round"
            opacity="0.75"
          />
        </g>
      );

    case "goat":
      return (
        <g aria-hidden="true">
          {/* Adorable tiny cream-white chin beard right below the face rim */}
          <path
            d="M75.5 119.5 Q80 128 84.5 119.5 Q80 121.5 75.5 119.5 Z"
            fill="#FAF4E6"
            stroke="#C2B194"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      );

    case "monkey":
      return (
        <g aria-hidden="true">
          {/* Playful curled monkey hair tuft beside sprout */}
          <path
            d="M56 66 C58 58 66 57 71 62 C67 62.5 64 64.5 63 67"
            fill="#B87642"
            stroke="#8C562B"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      );

    case "rooster":
      return (
        <g aria-hidden="true">
          {/* Cute 3-lobe coral-red rooster comb perched cleanly to the left of the sprout */}
          <path
            d="M50 67 C45 61 48 53 54 56 C55 49 63 49 64 56 C69 53 72 60 67 65 Z"
            fill="#F87171"
            stroke="#DC2626"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="58.5" cy="55.5" r="2" fill="#FECACA" opacity="0.85" />
        </g>
      );

    case "dog":
      return (
        <g aria-hidden="true">
          {/* Adorable floppy golden-caramel puppy ears framing the head */}
          <path
            d="M46 66 C34 65 27 77 30 92 C32 99 39 98 42 91 C44 84 44 74 48 69 Z"
            fill="#D99B52"
            stroke="#9A6224"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M42 74 C36 76 34 83 36 90"
            fill="none"
            stroke="#FDE6C4"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M114 66 C126 65 133 77 130 92 C128 99 121 98 118 91 C116 84 116 74 112 69 Z"
            fill="#D99B52"
            stroke="#9A6224"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path
            d="M118 74 C124 76 126 83 124 90"
            fill="none"
            stroke="#FDE6C4"
            strokeWidth="2.2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      );

    case "pig":
      return (
        <g aria-hidden="true">
          {/* Soft pastel-pink folded piggy ears */}
          <path
            d="M49 64 C37 56 30 64 34 74 C38 73 44 72 49 68 Z"
            fill="#FBCFE8"
            stroke="#DB2777"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M44 65.5 C39 63 36 66 37.5 70" fill="none" stroke="#F472B6" strokeWidth="1.6" strokeLinecap="round" />
          <path
            d="M111 64 C123 56 130 64 126 74 C122 73 116 72 111 68 Z"
            fill="#FBCFE8"
            stroke="#DB2777"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M116 65.5 C121 63 124 66 122.5 70" fill="none" stroke="#F472B6" strokeWidth="1.6" strokeLinecap="round" />
          {/* Tiny soft pastel-pink pig snout between eyes & smile */}
          <ellipse
            cx="80"
            cy="93.5"
            rx="6.5"
            ry="4.1"
            fill="#FBCFE8"
            stroke="#EC4899"
            strokeWidth="1.3"
          />
          <ellipse cx="77.7" cy="93.5" rx="1.15" ry="1.65" fill="#BE185D" />
          <ellipse cx="82.3" cy="93.5" rx="1.15" ry="1.65" fill="#BE185D" />
        </g>
      );

    case "default":
    default:
      return null;
  }
}

export function MamXuMascot({
  size = "md",
  stage = "sprout",
  variant = "default",
  celebrating = false,
  className = "",
}: MamXuMascotProps) {
  const safeVariant = normalizeMascotVariant(variant);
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

        {/* === ZODIAC BACK OVERLAY (behind base body: tails, ears, horns, wings) === */}
        <ZodiacBackOverlay variant={safeVariant} />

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

        {/* === ZODIAC FRONT OVERLAY (whiskers, stripes, floppy ears, comb, snout) === */}
        <ZodiacFrontOverlay variant={safeVariant} />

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
