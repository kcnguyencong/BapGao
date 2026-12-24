"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";

interface ParentModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ParentModal({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
}: ParentModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E3D13]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl border border-[#E5ECE0] bg-white shadow-2xl sm:rounded-3xl">
        {/* Sticky modal header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#EEF3EA] bg-white px-5 pt-4 pb-3.5">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold text-[#1E3D13]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#F1F6EB] text-[#1E3D13] transition-colors hover:bg-[#E5ECE0]"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-5 py-4 safe-bottom">{children}</div>
      </div>
    </div>
  );
}
