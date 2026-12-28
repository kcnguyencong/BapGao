"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  Check,
  ChevronLeft,
  ChevronRight,
  Gift,
  Lock,
  Pin,
  Sparkles,
  Sprout,
  Star,
  Target,
  Trophy,
} from "lucide-react";
import { GoalItem, MascotVariant } from "@/lib/types";
import { formatCoins } from "@/lib/utils";
import { getMascotStage, MamXuMascot } from "@/components/MamXuMascot";

interface MilestonePathViewProps {
  goals: GoalItem[];
  balanceCoins: number;
  childName: string;
  mascotVariant?: MascotVariant;
  onOpenWishlist: () => void;
}

interface MilestoneNode {
  coins: number;
  label: string;
  subtitle?: string;
  isFinal?: boolean;
  offsetClass: string;
}

function buildMilestones(targetCoins: number, goalTitle: string): MilestoneNode[] {
  const safeTarget = Math.max(3, Math.round(targetCoins));
  let step1: number;
  let step2: number;

  if (safeTarget >= 30) {
    step1 = Math.max(5, Math.round(safeTarget / 3 / 5) * 5);
    step2 = Math.max(step1 + 5, Math.round(((safeTarget * 2) / 3) / 5) * 5);
    if (step2 >= safeTarget) {
      step2 = Math.max(step1 + 1, Math.round((safeTarget * 2) / 3));
    }
    if (step1 >= step2) {
      step1 = Math.max(1, Math.floor(step2 / 2));
    }
  } else {
    step1 = Math.max(1, Math.round(safeTarget / 3));
    step2 = Math.max(step1 + 1, Math.round((safeTarget * 2) / 3));
    if (step2 >= safeTarget) step2 = Math.max(step1 + 1, safeTarget - 1);
  }

  return [
    {
      coins: 0,
      label: "Gieo hạt",
      offsetClass: "-translate-x-10",
    },
    {
      coins: step1,
      label: "Mầm xanh",
      offsetClass: "translate-x-10",
    },
    {
      coins: step2,
      label: "Cây lớn",
      offsetClass: "-translate-x-9",
    },
    {
      coins: safeTarget,
      label: "Mục tiêu lớn",
      subtitle: goalTitle,
      isFinal: true,
      offsetClass: "translate-x-0",
    },
  ];
}

export function MilestonePathView({
  goals,
  balanceCoins,
  childName,
  mascotVariant = "default",
  onOpenWishlist,
}: MilestonePathViewProps) {
  // Put primary goal first, followed by other approved active goals
  const activeGoals = useMemo(() => {
    const actives = goals.filter((g) => g.status === "active");
    return [...actives].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary));
  }, [goals]);

  const purchasedGoals = useMemo(
    () => goals.filter((g) => g.status === "purchased"),
    [goals]
  );

  const [selectedIndex, setSelectedIndex] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Reset to primary goal when switching child
  useEffect(() => {
    setSelectedIndex(0);
  }, [childName]);

  // Clamp if goals list shrinks
  useEffect(() => {
    if (activeGoals.length > 0 && selectedIndex >= activeGoals.length) {
      setSelectedIndex(0);
    }
  }, [activeGoals.length, selectedIndex]);

  if (activeGoals.length === 0) {
    return (
      <section className="space-y-4">
        <div className="moss-hero-card rounded-3xl p-5 text-white shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MamXuMascot size="sm" variant={mascotVariant} />
              <div>
                <h2 className="text-base font-bold">Lộ trình của {childName}</h2>
                <p className="mt-0.5 text-xs font-normal text-[#CBE4BC]">
                  Chưa có mục tiêu đang tiết kiệm. Mở kho ước mơ để chọn ngay nhé!
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenWishlist}
              className="shrink-0 cursor-pointer rounded-full bg-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
            >
              Kho ước mơ
            </button>
          </div>
        </div>

        {purchasedGoals.length > 0 && (
          <div className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2 text-sm font-bold text-[#1E3D13]">
              <Trophy className="h-4 w-4 text-[#F59E0B]" />
              <span>Bộ sưu tập quà đã đạt ({purchasedGoals.length})</span>
            </div>
            <div className="mt-3 space-y-2.5">
              {purchasedGoals.map((goal) => (
                <div
                  key={goal.id}
                  className="flex items-center gap-3 rounded-2xl bg-[#F4F9F0] p-2.5"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={goal.imageUrl}
                    alt={goal.title}
                    className="h-12 w-14 rounded-xl object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#1E3D13]">{goal.title}</p>
                    <p className="text-xs font-normal tabular-nums text-[#2F7D12]">
                      Đã đổi với {formatCoins(goal.targetCoins)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    );
  }

  const safeIndex = selectedIndex % activeGoals.length;
  const currentGoal = activeGoals[safeIndex];
  const hasMultipleGoals = activeGoals.length > 1;

  const goPrev = () => {
    setSelectedIndex((prev) => (prev - 1 + activeGoals.length) % activeGoals.length);
  };

  const goNext = () => {
    setSelectedIndex((prev) => (prev + 1) % activeGoals.length);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!hasMultipleGoals) return;
    const touch = e.touches[0];
    touchStartRef.current = { x: touch.clientX, y: touch.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (!hasMultipleGoals || !touchStartRef.current) return;
    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartRef.current.x;
    const dy = touch.clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) goNext();
      else goPrev();
    }
  };

  const milestones = buildMilestones(currentGoal.targetCoins, currentGoal.title);
  const progressPct = Math.min(
    100,
    Math.round((balanceCoins / Math.max(1, currentGoal.targetCoins)) * 100)
  );
  const isGoalReady = balanceCoins >= currentGoal.targetCoins;
  const mascotStage = getMascotStage(progressPct);

  const nextTargetIdx = milestones.findIndex((m) => balanceCoins < m.coins);
  const activeNodeIdx = nextTargetIdx === -1 ? milestones.length - 1 : Math.max(0, nextTargetIdx - 1);

  return (
    <section aria-label="Lộ trình tích xu" className="space-y-4">
      {/* Deep Moss Multi-Goal Switcher / Carousel Card */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="moss-hero-card relative overflow-hidden rounded-3xl px-4 pt-3.5 pb-3.5 text-white shadow-[0_12px_28px_-14px_rgba(30,61,19,0.45)] select-none"
      >
        {/* Top Row: Eyebrow + Primary Badge + Left/Right Controls */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#B9E69E]">
              <Target className="h-3.5 w-3.5 shrink-0" />
              <span>Chặng đường mục tiêu</span>
            </span>

            {currentGoal.isPrimary && (
              <span className="inline-flex items-center gap-0.5 rounded-full bg-white/16 px-2 py-0.5 text-xs font-semibold text-[#E3F9D4]">
                <Pin className="h-3 w-3" />
                <span>Chính</span>
              </span>
            )}
          </div>

          {hasMultipleGoals && (
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Mục tiêu trước"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/24 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Mục tiêu tiếp theo"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-white/14 text-white transition-colors hover:bg-white/24 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* Main Goal Content Row */}
        <div
          key={currentGoal.id}
          className="animate-speech-pop mt-2.5 flex items-center justify-between gap-3"
        >
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-bold leading-snug text-white">
              {currentGoal.title}
            </h2>
            <p className="mt-0.5 text-[13px] font-normal tabular-nums text-[#CBE4BC]">
              Đang có {formatCoins(balanceCoins)} / {formatCoins(currentGoal.targetCoins)} (
              {progressPct}%)
            </p>

            {/* Prominent Golden Badge when Child Has Enough Coins for This Goal */}
            {isGoalReady && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#FDE047] px-3 py-0.5 text-[13px] font-bold text-[#1E3D13] shadow-xs">
                <span>Đã đủ xu để đổi! 🎉</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenWishlist}
            className="h-13 w-15 shrink-0 cursor-pointer overflow-hidden rounded-2xl bg-[#F5F1E6] p-1 shadow-sm transition-transform active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
            aria-label="Mở kho ước mơ"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={currentGoal.imageUrl}
              alt={currentGoal.title}
              className="h-full w-full rounded-xl object-cover"
            />
          </button>
        </div>

        {/* Carousel Indicator Dots at Bottom Edge */}
        {hasMultipleGoals && (
          <div
            role="tablist"
            aria-label="Chọn mục tiêu đang xem"
            className="mt-3 flex items-center justify-center gap-1.5"
          >
            {activeGoals.map((goal, idx) => {
              const isSelected = idx === safeIndex;
              return (
                <button
                  key={goal.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  aria-label={`Xem mục tiêu ${goal.title}`}
                  onClick={() => setSelectedIndex(idx)}
                  className={`h-1.5 cursor-pointer rounded-full transition-all focus:outline-none ${
                    isSelected ? "w-5 bg-[#46B11D]" : "w-1.5 bg-white/35 hover:bg-white/55"
                  }`}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Curved Vertical Winding Path Card — Synchronized to Selected Goal */}
      <div
        key={`map-${currentGoal.id}`}
        className="relative overflow-hidden rounded-3xl border border-[#E5ECE0] bg-gradient-to-b from-[#FFFFFF] via-[#F9FCF5] to-[#ECF7E1] px-4 pt-6 pb-14 shadow-sm"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 360 520"
          className="pointer-events-none absolute inset-0 h-full w-full"
          preserveAspectRatio="none"
        >
          <g fill="#E8F5DA" opacity="0.65">
            <ellipse cx="62" cy="105" rx="34" ry="12" />
            <ellipse cx="82" cy="100" rx="22" ry="11" />
            <ellipse cx="298" cy="235" rx="38" ry="13" />
            <ellipse cx="278" cy="230" rx="22" ry="11" />
            <ellipse cx="68" cy="365" rx="30" ry="11" />
          </g>
          <path
            d="M 140 60 C 242 96, 245 152, 220 198 C 194 246, 118 286, 144 342 C 162 382, 180 410, 180 448"
            fill="none"
            stroke="#9BD67F"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray="10 10"
            opacity="0.9"
          />
          <path
            d="M 0 486 Q 90 456 190 480 T 360 470 L 360 520 L 0 520 Z"
            fill="#88D54F"
            opacity="0.45"
          />
          <path
            d="M 0 498 Q 120 476 240 496 T 360 488 L 360 520 L 0 520 Z"
            fill="#46B11D"
            opacity="0.35"
          />
        </svg>

        <div className="relative z-10 flex flex-col items-center gap-7">
          {milestones.map((node, index) => {
            const isReached = balanceCoins >= node.coins;
            const isCurrent = index === activeNodeIdx;
            const nextMilestone = nextTargetIdx !== -1 ? milestones[nextTargetIdx] : null;
            const coinsToNext = nextMilestone ? Math.max(0, nextMilestone.coins - balanceCoins) : 0;

            return (
              <React.Fragment key={`${currentGoal.id}-${node.coins}-${index}`}>
                <div className={`flex flex-col items-center ${node.offsetClass}`}>
                  <div className="relative flex items-center justify-center">
                    {/* Mascot stands beside current reached milestone — or right beside final Gift Box when 100% ready! */}
                    {isCurrent && (
                      <div className="animate-gentle-bob absolute -left-16 -top-1">
                        <MamXuMascot
                          size="sm"
                          stage={mascotStage}
                          variant={mascotVariant}
                          celebrating={isGoalReady && Boolean(node.isFinal)}
                        />
                      </div>
                    )}

                    <div
                      className={`relative flex items-center justify-center rounded-full transition-all ${
                        node.isFinal ? "h-20 w-20" : "h-16 w-16"
                      } ${
                        isReached
                          ? "bg-[#46B11D] text-white shadow-[0_6px_0_0_#2F8211,0_10px_20px_-6px_rgba(70,177,29,0.45)]"
                          : "border-2 border-[#C8DFBA] bg-white text-[#8B9D84] shadow-[0_5px_0_0_#DCE6D5]"
                      } ${
                        isCurrent
                          ? isGoalReady && node.isFinal
                            ? "ring-4 ring-[#FDE047]/80"
                            : "ring-4 ring-[#46B11D]/25"
                          : ""
                      }`}
                    >
                      {node.isFinal ? (
                        isReached ? (
                          <Gift className="h-9 w-9 text-[#FDE047]" />
                        ) : (
                          <Gift className="h-8 w-8 text-[#F59E0B]" />
                        )
                      ) : isReached ? (
                        index === 0 ? (
                          <Sprout className="h-7 w-7" />
                        ) : (
                          <Check className="h-7 w-7 stroke-[2.8]" />
                        )
                      ) : index === 2 ? (
                        <Star className="h-6 w-6" />
                      ) : (
                        <Lock className="h-6 w-6" />
                      )}
                    </div>
                  </div>

                  {/* Clean 2-Line Milestone Label (No Bullet Dots) */}
                  <div
                    className={`mt-2.5 min-w-[116px] rounded-2xl border px-3.5 py-2 text-center shadow-2xs ${
                      isCurrent
                        ? isGoalReady && node.isFinal
                          ? "border-[#F59E0B] bg-[#FFFDF2]"
                          : "border-[#46B11D] bg-white"
                        : isReached
                          ? "border-[#CBE5B9] bg-white/95"
                          : "border-[#E5ECE0] bg-white/90"
                    }`}
                  >
                    <p
                      className={`text-[13px] font-medium tabular-nums ${
                        isReached ? "text-[#2F7D12]" : "text-[#64748B]"
                      }`}
                    >
                      {formatCoins(node.coins)}
                    </p>
                    <p
                      className={`mt-0.5 text-[15px] font-semibold leading-snug ${
                        isReached ? "text-[#1E3D13]" : "text-[#475569]"
                      }`}
                    >
                      {node.label}
                    </p>
                    {node.subtitle && (
                      <p className="mt-0.5 text-xs font-normal leading-snug text-[#64748B]">
                        {node.subtitle}
                      </p>
                    )}
                  </div>
                </div>

                {/* Directional Callout Pill */}
                {isCurrent && (
                  <div className="flex flex-col items-center">
                    {nextMilestone ? (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#BFE2A8] bg-[#EBF7E3] px-3.5 py-1.5 text-[13px] font-semibold tabular-nums text-[#2B6E11] shadow-2xs">
                        <span>
                          Còn {formatCoins(coinsToNext)} tới mốc {formatCoins(nextMilestone.coins)}
                        </span>
                        <ArrowDown className="h-3.5 w-3.5 shrink-0 text-[#46B11D]" />
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[#F59E0B]/60 bg-[#FEF9C3] px-3.5 py-1.5 text-[13px] font-bold text-[#1E3D13] shadow-2xs">
                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                        <span>Đã đủ xu để đổi! 🎉</span>
                      </div>
                    )}
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      {/* Achieved Goals Shelf */}
      {purchasedGoals.length > 0 && (
        <div className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold text-[#1E3D13]">
            <Trophy className="h-4 w-4 text-[#F59E0B]" />
            <span>Quà con đã chinh phục ({purchasedGoals.length})</span>
          </div>
          <div className="mt-3 space-y-2">
            {purchasedGoals.map((goal) => (
              <div
                key={goal.id}
                className="flex items-center gap-3 rounded-2xl bg-[#F4F9F0] p-2.5"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={goal.imageUrl}
                  alt={goal.title}
                  className="h-11 w-14 rounded-xl object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-[#1E3D13]">{goal.title}</p>
                  <p className="text-xs font-normal tabular-nums text-[#2F7D12]">
                    Đã đổi với {formatCoins(goal.targetCoins)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
