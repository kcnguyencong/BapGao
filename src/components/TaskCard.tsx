"use client";

import React from "react";
import { Check, Clock, Coins, Flame, Lock, RotateCcw } from "lucide-react";
import { TaskItem, TaskType } from "@/lib/types";
import { formatFrequencyLabel } from "@/lib/utils";

interface TaskCardProps {
  task: TaskItem;
  justSubmitted?: boolean;
  isBursting?: boolean;
  isUpcoming?: boolean;
  upcomingLabel?: string;
  onMarkDone: (taskId: string) => void;
  onUndoWaiting: (taskId: string) => void;
}

const CARD_SPARKLES = [
  { tx: "-34px", ty: "-30px", rot: "-24deg", color: "#F59E0B" },
  { tx: "32px", ty: "-32px", rot: "28deg", color: "#46B11D" },
  { tx: "-38px", ty: "10px", rot: "-35deg", color: "#FDE047" },
  { tx: "36px", ty: "12px", rot: "32deg", color: "#FB923C" },
  { tx: "0px", ty: "-42px", rot: "12deg", color: "#65C93B" },
];

function getTaskVisual(title: string, type: TaskType): { emoji: string; bgClass: string } {
  const lower = title.toLowerCase();
  if (lower.includes("răng") || lower.includes("rửa mặt")) {
    return { emoji: "🪥", bgClass: "bg-sky-50 border-sky-100" };
  }
  if (lower.includes("cặp") || lower.includes("bàn học") || lower.includes("sách") || lower.includes("học")) {
    return { emoji: "🎒", bgClass: "bg-indigo-50 border-indigo-100" };
  }
  if (lower.includes("rau") || lower.includes("cơm") || lower.includes("bát") || lower.includes("bếp")) {
    return { emoji: "🥦", bgClass: "bg-emerald-50 border-emerald-100" };
  }
  if (lower.includes("quét") || lower.includes("lau") || lower.includes("rác")) {
    return { emoji: "🧹", bgClass: "bg-amber-50 border-amber-100" };
  }
  if (lower.includes("tưới") || lower.includes("cây") || lower.includes("hoa")) {
    return { emoji: "🪴", bgClass: "bg-lime-50 border-lime-100" };
  }
  if (lower.includes("đồ chơi") || lower.includes("lego") || lower.includes("gấu")) {
    return { emoji: "🧸", bgClass: "bg-rose-50 border-rose-100" };
  }
  if (lower.includes("quần áo") || lower.includes("mặc") || lower.includes("áo")) {
    return { emoji: "👕", bgClass: "bg-cyan-50 border-cyan-100" };
  }
  if (lower.includes("dép") || lower.includes("giày")) {
    return { emoji: "👟", bgClass: "bg-orange-50 border-orange-100" };
  }
  if (lower.includes("khăn") || lower.includes("gấp") || lower.includes("chăn") || lower.includes("giường")) {
    return { emoji: "🧺", bgClass: "bg-purple-50 border-purple-100" };
  }
  if (lower.includes("chó") || lower.includes("mèo") || lower.includes("thú")) {
    return { emoji: "🐶", bgClass: "bg-amber-50 border-amber-100" };
  }
  return type === "kiem_them"
    ? { emoji: "🪙", bgClass: "bg-amber-50 border-amber-100" }
    : { emoji: "⭐", bgClass: "bg-orange-50 border-orange-100" };
}

export function TaskCard({
  task,
  justSubmitted = false,
  isBursting = false,
  isUpcoming = false,
  upcomingLabel = "06:00 mai",
  onMarkDone,
  onUndoWaiting,
}: TaskCardProps) {
  const isEarnTask = task.type === "kiem_them";
  const isWaiting = !isUpcoming && task.status === "cho_duyet";
  const isCompleted = !isUpcoming && task.status === "hoan_thanh";
  const visual = getTaskVisual(task.title, task.type);

  return (
    <article
      className={`rounded-3xl border px-3.5 py-3 transition-all duration-200 ${
        justSubmitted ? "animate-celebrate-pop" : ""
      } ${
        isUpcoming
          ? "border-dashed border-[#C7DEC0] bg-white/80"
          : isCompleted
            ? "border-[#CDE6BE] bg-[#F1F9EC]/85"
            : isWaiting
              ? "border-[#F5DF9E] bg-[#FFFDF4]"
              : "border-[#E5ECE0] bg-white shadow-sm"
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        {/* Left: Lively Illustrated Emoji Icon + 16px Title + Readable Badges */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div
            aria-hidden="true"
            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border text-2xl leading-none transition-opacity ${
              isUpcoming
                ? `${visual.bgClass} opacity-85`
                : isCompleted
                  ? "border-[#CDE6BE] bg-[#EBF7E3] opacity-80"
                  : visual.bgClass
            }`}
          >
            <span>{visual.emoji}</span>
          </div>

          <div className="min-w-0 flex-1">
            <h3
              className={`text-base font-semibold leading-snug text-pretty ${
                isUpcoming
                  ? "text-[#355129]"
                  : isCompleted || isWaiting
                    ? isCompleted
                      ? "text-[#64748B] line-through decoration-[#46B11D]/60"
                      : "text-[#475569]"
                    : "text-[#1E3D13]"
              }`}
            >
              {task.title}
            </h3>

            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              {isEarnTask ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[13px] font-medium tabular-nums text-[#B45309]">
                  <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />+{task.rewardCoins} xu
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 py-0.5 text-[13px] font-medium tabular-nums text-[#EA580C]">
                  <Flame className="h-3.5 w-3.5" />
                  {task.streak > 0 ? `${task.streak} ngày` : "Thói quen"}
                </span>
              )}

              <span className="inline-flex items-center rounded-full bg-[#F1F6EB] px-2.5 py-0.5 text-xs font-normal text-[#64748B]">
                {formatFrequencyLabel(task.frequency)}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Vertically Centered 3D Game CTA + In-place 5-Star Sparkle Burst */}
        <div className="relative flex shrink-0 flex-col items-center justify-center self-center">
          {(isBursting || justSubmitted) && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            >
              {CARD_SPARKLES.map((s, idx) => (
                <span
                  key={idx}
                  className="animate-sparkle-burst absolute"
                  style={
                    {
                      "--tx": s.tx,
                      "--ty": s.ty,
                      "--rot": s.rot,
                      color: s.color,
                    } as React.CSSProperties
                  }
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
                  </svg>
                </span>
              ))}
            </div>
          )}

          {isUpcoming ? (
            <span
              aria-disabled="true"
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-2xl border border-sky-200/90 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-[#0369A1]"
            >
              <Lock className="h-3.5 w-3.5 shrink-0" />
              <span>{upcomingLabel}</span>
            </span>
          ) : (
            <>
              {task.status === "chua_lam" && (
                <button
                  type="button"
                  disabled={isBursting}
                  onClick={() => onMarkDone(task.id)}
                  aria-label={`Con làm xong việc ${task.title}`}
                  className="flex min-h-[48px] min-w-[84px] cursor-pointer items-center justify-center rounded-2xl border-b-4 border-[#328512] bg-[#46B11D] px-4 py-2 text-[17px] font-bold text-white shadow-sm transition-all duration-150 hover:bg-[#3EA118] active:translate-y-1 active:border-b-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D] focus-visible:ring-offset-2 disabled:scale-95"
                >
                  Xong!
                </button>
              )}

              {isWaiting && (
                <div className="flex flex-col items-center justify-center gap-1">
                  <span className="inline-flex items-center gap-1 rounded-xl bg-[#FEF3C7] px-2.5 py-1 text-[13px] font-medium text-[#92400E]">
                    <Clock className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                    <span>Chờ mẹ duyệt</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => onUndoWaiting(task.id)}
                    aria-label={`Hủy báo xong việc ${task.title}`}
                    className="inline-flex min-h-[26px] cursor-pointer items-center gap-1 rounded-lg px-2 text-xs font-normal text-[#64748B] transition-colors hover:bg-stone-100 hover:text-[#1E3D13] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/50"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Hủy</span>
                  </button>
                </div>
              )}

              {isCompleted && (
                <span className="inline-flex min-h-[38px] items-center gap-1 rounded-2xl bg-[#46B11D]/15 px-3 py-1 text-[13px] font-semibold text-[#2F7D12]">
                  <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>Đã xong</span>
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </article>
  );
}
