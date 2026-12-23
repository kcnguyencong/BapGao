"use client";

import React from "react";
import { ArrowRight, Gift, Sparkles, Target } from "lucide-react";
import { GoalItem } from "@/lib/types";
import { formatCoins } from "@/lib/utils";

interface GoalProgressCardProps {
  primaryGoal: GoalItem | undefined;
  totalWishlistCount: number;
  balanceCoins: number;
  onOpenWishlist: () => void;
}

export function GoalProgressCard({
  primaryGoal,
  totalWishlistCount,
  balanceCoins,
  onOpenWishlist,
}: GoalProgressCardProps) {
  if (!primaryGoal) {
    return (
      <section
        aria-label="Mục tiêu chính của con"
        className="moss-hero-card relative overflow-hidden rounded-3xl p-4 text-white shadow-[0_12px_26px_-14px_rgba(30,61,19,0.42)]"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/12 text-[#A7E97F]">
              <Gift className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-bold leading-snug text-white">
                Chưa có mục tiêu chính
              </p>
              <p className="mt-0.5 text-xs font-normal text-[#D7E9CC]">
                Mở kho ước mơ để chọn món đồ con thích nhé!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenWishlist}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-white/25 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
          >
            <span>Kho ước mơ</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </section>
    );
  }

  const rawPercent =
    primaryGoal.targetCoins > 0
      ? Math.round((balanceCoins / primaryGoal.targetCoins) * 100)
      : 100;
  const progressPercent = Math.min(100, Math.max(0, rawPercent));
  const remainingCoins = Math.max(0, primaryGoal.targetCoins - balanceCoins);
  const isReady = remainingCoins === 0;

  return (
    <section
      aria-label="Mục tiêu chính của con"
      className="moss-hero-card relative overflow-hidden rounded-3xl px-4 py-3.5 text-white shadow-[0_12px_28px_-14px_rgba(30,61,19,0.45)]"
    >
      {/* Subtle top-right ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-10 -right-8 h-32 w-32 rounded-full bg-[#46B11D]/22 blur-2xl"
      />

      {/* Main compact row: info + warm cream-framed illustration */}
      <div className="relative flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#B9E69E]">
            <Target className="h-3.5 w-3.5 shrink-0" />
            <span>Mục tiêu của con</span>
          </div>

          <h2 className="mt-1 truncate text-[17px] font-bold leading-snug text-white">
            {primaryGoal.title}
          </h2>

          <p className="mt-0.5 text-xs font-normal tabular-nums text-[#CBE4BC]">
            {formatCoins(Math.min(balanceCoins, primaryGoal.targetCoins))} /{" "}
            {formatCoins(primaryGoal.targetCoins)}
          </p>

          {/* Progress bar + % badge */}
          <div className="mt-2 flex items-center gap-2">
            <div
              className="h-2.5 flex-1 overflow-hidden rounded-full bg-white/20"
              role="progressbar"
              aria-valuenow={progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Tiến độ mục tiêu ${primaryGoal.title}`}
            >
              <div
                className="h-full rounded-full bg-[#46B11D] transition-all duration-300 ease-out"
                style={{ width: `${Math.max(progressPercent, 5)}%` }}
              />
            </div>
            <span className="inline-flex shrink-0 items-center rounded-full bg-[#46B11D] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
              {progressPercent}%
            </span>
          </div>
        </div>

        {/* Soft cream-tinted rounded illustration blending warmly into moss green */}
        <div className="h-[68px] w-[82px] shrink-0 overflow-hidden rounded-2xl bg-[#F5F1E6] p-1 shadow-sm ring-1 ring-white/15">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={primaryGoal.imageUrl}
            alt={primaryGoal.title}
            className="h-full w-full rounded-xl object-cover"
          />
        </div>
      </div>

      {/* Tight bottom row: motivation + "Xem mục tiêu ->" opening Wishlist Drawer */}
      <div className="relative mt-2.5 flex items-center justify-between gap-2 border-t border-white/12 pt-2.5">
        <p className="flex min-w-0 items-center gap-1.5 text-xs font-normal text-[#E8F5DF]">
          <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
          <span className="truncate tabular-nums">
            {isReady
              ? "Đã đủ xu để đổi quà rồi!"
              : `Còn ${formatCoins(remainingCoins)} nữa là đủ mua!`}
          </span>
        </p>

        <button
          type="button"
          onClick={onOpenWishlist}
          className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-full bg-white/14 px-3 py-1 text-xs font-semibold text-white transition-all hover:bg-white/24 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
        >
          <span>
            Xem mục tiêu{totalWishlistCount > 1 ? ` (${totalWishlistCount})` : ""}
          </span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </section>
  );
}
