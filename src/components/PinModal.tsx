"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Delete, Lock, X } from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";

interface PinModalProps {
  isOpen: boolean;
  expectedPin: string;
  onClose: () => void;
  onSuccess: () => void;
}

const KEYPAD_DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function PinModal({ isOpen, expectedPin, onClose, onSuccess }: PinModalProps) {
  const [pin, setPin] = useState("");
  const [isShaking, setIsShaking] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleReset = useCallback(() => {
    setPin("");
    setIsShaking(false);
    setErrorMessage(null);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      handleReset();
    }
  }, [isOpen, handleReset]);

  const handleDigit = useCallback(
    (digit: string) => {
      if (isShaking) return;
      setErrorMessage(null);
      setPin((prev) => {
        if (prev.length >= 4) return prev;
        const next = prev + digit;
        if (next.length === 4) {
          if (next === expectedPin) {
            setTimeout(() => {
              onSuccess();
            }, 120);
          } else {
            setIsShaking(true);
            setErrorMessage("Mã PIN chưa đúng, bố mẹ thử lại nhé!");
            setTimeout(() => {
              setPin("");
              setIsShaking(false);
            }, 460);
          }
        }
        return next;
      });
    },
    [expectedPin, isShaking, onSuccess]
  );

  const handleBackspace = useCallback(() => {
    if (isShaking) return;
    setPin((prev) => prev.slice(0, -1));
  }, [isShaking]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (/^\d$/.test(e.key)) {
        handleDigit(e.key);
      } else if (e.key === "Backspace") {
        handleBackspace();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose, handleDigit, handleBackspace]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E3D13]/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[410px] rounded-t-3xl border border-[#E5ECE0] bg-white px-6 pt-5 pb-7 shadow-2xl sm:rounded-3xl safe-bottom">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
              <Lock className="h-5 w-5" />
            </span>
            <div>
              <h2 id="pin-modal-title" className="text-lg font-bold text-[#1E3D13]">
                Góc Bố Mẹ
              </h2>
              <p className="text-xs font-normal text-[#64748B]">
                Nhập mã PIN 4 số để tiếp tục
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng nhập mã PIN"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-[#F1F6EB] text-[#1E3D13] transition-colors hover:bg-[#E5ECE0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 PIN circles */}
        <div
          className={`mt-7 flex items-center justify-center gap-4 ${
            isShaking ? "animate-pin-shake" : ""
          }`}
          aria-live="polite"
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`h-4 w-4 rounded-full border-2 transition-all duration-150 ${
                  isShaking
                    ? "border-red-500 bg-red-500"
                    : filled
                      ? "scale-110 border-[#46B11D] bg-[#46B11D]"
                      : "border-[#C7D7BC] bg-transparent"
                }`}
              />
            );
          })}
        </div>

        <div className="mt-3 min-h-[20px] text-center">
          {errorMessage ? (
            <p className="text-sm font-semibold text-red-600" role="alert">
              {errorMessage}
            </p>
          ) : expectedPin === APP_CONFIG.defaultPin ? (
            <p className="text-xs text-[#7A8C72]">
              Mã PIN mặc định: {APP_CONFIG.defaultPin}
            </p>
          ) : null}
        </div>

        {/* Minimalist numeric keypad */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          {KEYPAD_DIGITS.map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleDigit(digit)}
              className="flex h-14 cursor-pointer items-center justify-center rounded-2xl border border-[#E5ECE0] bg-[#F7F9F4] text-2xl font-semibold tabular-nums text-[#1E3D13] transition-all duration-100 hover:bg-[#EDF5E6] active:scale-95 active:bg-[#E2F0D6] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            onClick={handleReset}
            className="flex h-14 cursor-pointer items-center justify-center rounded-2xl bg-transparent text-sm font-semibold text-[#5C6E55] transition-colors hover:bg-[#F1F6EB] active:scale-95"
          >
            Xóa hết
          </button>

          <button
            type="button"
            onClick={() => handleDigit("0")}
            className="flex h-14 cursor-pointer items-center justify-center rounded-2xl border border-[#E5ECE0] bg-[#F7F9F4] text-2xl font-bold tabular-nums text-[#1E3D13] transition-all duration-100 hover:bg-[#EDF5E6] active:scale-95 active:bg-[#E2F0D6]"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Xóa một số"
            className="flex h-14 cursor-pointer items-center justify-center rounded-2xl bg-transparent text-[#1E3D13] transition-colors hover:bg-[#F1F6EB] active:scale-95"
          >
            <Delete className="h-6 w-6" />
          </button>
        </div>
      </div>
    </div>
  );
}
