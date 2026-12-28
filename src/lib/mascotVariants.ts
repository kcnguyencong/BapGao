import { MascotVariant } from "./types";

export interface MascotVariantOption {
  id: MascotVariant;
  label: string;
  shortLabel: string;
}

export const MASCOT_VARIANT_OPTIONS: MascotVariantOption[] = [
  { id: "default", label: "Mầm Xu", shortLabel: "Mầm Xu gốc" },
  { id: "rat", label: "Tý - Chuột", shortLabel: "Tý · Chuột" },
  { id: "ox", label: "Sửu - Trâu", shortLabel: "Sửu · Trâu" },
  { id: "tiger", label: "Dần - Hổ", shortLabel: "Dần · Hổ" },
  { id: "cat", label: "Mão - Mèo", shortLabel: "Mão · Mèo" },
  { id: "dragon", label: "Thìn - Rồng", shortLabel: "Thìn · Rồng" },
  { id: "snake", label: "Tỵ - Rắn", shortLabel: "Tỵ · Rắn" },
  { id: "horse", label: "Ngọ - Ngựa", shortLabel: "Ngọ · Ngựa" },
  { id: "goat", label: "Mùi - Dê", shortLabel: "Mùi · Dê" },
  { id: "monkey", label: "Thân - Khỉ", shortLabel: "Thân · Khỉ" },
  { id: "rooster", label: "Dậu - Gà", shortLabel: "Dậu · Gà" },
  { id: "dog", label: "Tuất - Chó", shortLabel: "Tuất · Chó" },
  { id: "pig", label: "Hợi - Lợn", shortLabel: "Hợi · Lợn" },
];

const VALID_MASCOT_VARIANTS = new Set<string>(
  MASCOT_VARIANT_OPTIONS.map((opt) => opt.id)
);

export function normalizeMascotVariant(value: unknown): MascotVariant {
  if (typeof value === "string") {
    const trimmed = value.trim().toLowerCase();
    if (VALID_MASCOT_VARIANTS.has(trimmed)) {
      return trimmed as MascotVariant;
    }
  }
  return "default";
}

export function getMascotVariantLabel(variant?: MascotVariant | null): string {
  const safe = normalizeMascotVariant(variant);
  return (
    MASCOT_VARIANT_OPTIONS.find((opt) => opt.id === safe)?.label ?? "Mầm Xu"
  );
}
