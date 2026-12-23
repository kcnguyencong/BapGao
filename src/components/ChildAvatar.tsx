import React from "react";
import { AvatarId } from "@/lib/types";

interface ChildAvatarProps {
  avatar: AvatarId;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export const AVATAR_OPTIONS: { id: AvatarId; label: string }[] = [
  { id: "gao", label: "Bé Gạo" },
  { id: "be_gai", label: "Bé Bông" },
  { id: "meo", label: "Mèo Con" },
  { id: "gau", label: "Gấu Nâu" },
  { id: "tho", label: "Thỏ Trắng" },
  { id: "khung_long", label: "Khủng Long" },
];

const SIZE_CLASS = {
  xs: "h-6 w-6",
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-16 w-16",
};

export function ChildAvatar({ avatar, size = "md", className = "" }: ChildAvatarProps) {
  return (
    <div
      className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full ring-2 ring-white shadow-sm ${SIZE_CLASS[size]} ${className}`}
      aria-hidden="true"
    >
      {avatar === "gao" && (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <rect width="64" height="64" fill="#FFEDD5" />
          <circle cx="32" cy="36" r="18" fill="#FDE68A" />
          <path d="M14 31c2-12 10-18 18-18s16 6 18 18c-5-5-11-7-18-7s-13 2-18 7z" fill="#44403C" />
          <circle cx="25" cy="36" r="2.4" fill="#1C1917" />
          <circle cx="39" cy="36" r="2.4" fill="#1C1917" />
          <circle cx="20" cy="40" r="3" fill="#FCA5A5" opacity="0.65" />
          <circle cx="44" cy="40" r="3" fill="#FCA5A5" opacity="0.65" />
          <path d="M27 43c2.5 3 7.5 3 10 0" stroke="#9A3412" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      )}
      {avatar === "be_gai" && (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <rect width="64" height="64" fill="#FCE7F3" />
          <circle cx="15" cy="24" r="7" fill="#57534E" />
          <circle cx="49" cy="24" r="7" fill="#57534E" />
          <circle cx="32" cy="36" r="18" fill="#FEF3C7" />
          <path d="M14 32c2-11 9-17 18-17s16 6 18 17c-6-4-12-6-18-6s-12 2-18 6z" fill="#57534E" />
          <circle cx="25" cy="37" r="2.4" fill="#1C1917" />
          <circle cx="39" cy="37" r="2.4" fill="#1C1917" />
          <circle cx="20" cy="41" r="3.2" fill="#F9A8D4" opacity="0.75" />
          <circle cx="44" cy="41" r="3.2" fill="#F9A8D4" opacity="0.75" />
          <path d="M27 43.5c2.5 2.8 7.5 2.8 10 0" stroke="#BE185D" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      )}
      {avatar === "meo" && (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <rect width="64" height="64" fill="#FEF3C7" />
          <path d="M15 28L19 13l11 9zM49 28L45 13l-11 9z" fill="#FB923C" />
          <circle cx="32" cy="37" r="18" fill="#FDBA74" />
          <circle cx="25" cy="35" r="2.4" fill="#1C1917" />
          <circle cx="39" cy="35" r="2.4" fill="#1C1917" />
          <polygon points="32,40 29,37 35,37" fill="#EA580C" />
          <path d="M27 43c2.5 2 4.5 1 5-1 .5 2 2.5 3 5 1" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      )}
      {avatar === "gau" && (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <rect width="64" height="64" fill="#E0F2FE" />
          <circle cx="18" cy="21" r="7" fill="#92400E" />
          <circle cx="46" cy="21" r="7" fill="#92400E" />
          <circle cx="32" cy="36" r="18" fill="#B45309" />
          <ellipse cx="32" cy="41" rx="8" ry="6.5" fill="#FDE68A" />
          <circle cx="25" cy="33" r="2.3" fill="#1C1917" />
          <circle cx="39" cy="33" r="2.3" fill="#1C1917" />
          <ellipse cx="32" cy="39" rx="3" ry="2" fill="#451A03" />
        </svg>
      )}
      {avatar === "tho" && (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <rect width="64" height="64" fill="#EDE9FE" />
          <ellipse cx="24" cy="18" rx="5" ry="12" fill="#FFFFFF" />
          <ellipse cx="40" cy="18" rx="5" ry="12" fill="#FFFFFF" />
          <ellipse cx="24" cy="18" rx="2.5" ry="7" fill="#F9A8D4" />
          <ellipse cx="40" cy="18" rx="2.5" ry="7" fill="#F9A8D4" />
          <circle cx="32" cy="39" r="17" fill="#FFFFFF" />
          <circle cx="25" cy="37" r="2.3" fill="#1C1917" />
          <circle cx="39" cy="37" r="2.3" fill="#1C1917" />
          <circle cx="32" cy="41" r="2.2" fill="#EC4899" />
        </svg>
      )}
      {avatar === "khung_long" && (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          <rect width="64" height="64" fill="#DCFCE7" />
          <circle cx="24" cy="18" r="5" fill="#059669" />
          <circle cx="34" cy="16" r="5" fill="#059669" />
          <circle cx="43" cy="20" r="4.5" fill="#059669" />
          <circle cx="32" cy="38" r="18" fill="#10B981" />
          <circle cx="25" cy="36" r="2.4" fill="#064E3B" />
          <circle cx="39" cy="36" r="2.4" fill="#064E3B" />
          <path d="M26 44c3 2.5 9 2.5 12 0" stroke="#064E3B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      )}
    </div>
  );
}
