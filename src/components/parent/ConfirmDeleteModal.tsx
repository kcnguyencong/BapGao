"use client";

import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";

interface ConfirmDeleteModalProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDeleteModal({
  isOpen,
  title,
  message,
  confirmLabel = "Xác nhận xóa",
  tone = "danger",
  onCancel,
  onConfirm,
}: ConfirmDeleteModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen) return null;

  const isDanger = tone === "danger";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E3D13]/50 p-4 backdrop-blur-[2px]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      aria-describedby="confirm-modal-desc"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-[360px] rounded-3xl border border-[#E5ECE0] bg-white p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isDanger ? "bg-red-50 text-red-600" : "bg-[#EBF7E3] text-[#46B11D]"
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#F1F6EB] text-[#64748B] hover:bg-[#E5ECE0] hover:text-[#1E3D13]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="confirm-modal-title"
          className="mt-3.5 text-base font-bold text-[#1E3D13]"
        >
          {title}
        </h2>
        <p
          id="confirm-modal-desc"
          className="mt-1.5 text-sm font-normal leading-relaxed text-[#4D6345]"
        >
          {message}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] cursor-pointer whitespace-nowrap rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#1E3D13] transition-colors hover:bg-[#F7F9F4]"
          >
            Hủy
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] cursor-pointer whitespace-nowrap rounded-2xl px-4 text-sm font-bold text-white transition-all active:scale-[0.98] ${
              isDanger
                ? "bg-red-600 hover:bg-red-700"
                : "bg-[#46B11D] hover:bg-[#3A9616]"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
