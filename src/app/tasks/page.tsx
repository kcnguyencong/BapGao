"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Coins,
  Flame,
  Gift,
  Sparkles,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { TaskItem } from "@/lib/types";
import {
  formatShortVietnameseDate,
  getDailySnapshotTasksForChild,
  getTomorrowDateKey,
  getUpcomingTasksForChild,
} from "@/lib/utils";
import { getMascotStage, MamXuMascot } from "@/components/MamXuMascot";
import { TaskCard } from "@/components/TaskCard";

function sortTasksForQuestBoard(tasks: TaskItem[]): TaskItem[] {
  const rank = (status: TaskItem["status"]) => {
    if (status === "chua_lam") return 0;
    if (status === "cho_duyet") return 1;
    return 2;
  };
  return [...tasks].sort((a, b) => rank(a.status) - rank(b.status));
}

export default function ChildTasksPage() {
  const {
    state,
    activeChild,
    isHydrated,
    markTaskWaitingApproval,
    undoTaskWaitingApproval,
  } = useAppStore();

  const [burstingTaskId, setBurstingTaskId] = useState<string | null>(null);
  const [recentSubmittedId, setRecentSubmittedId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const timersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
    };
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  const handleMarkDone = (taskId: string) => {
    if (burstingTaskId === taskId) return;
    setBurstingTaskId(taskId);

    const tCommit = setTimeout(() => {
      const res = markTaskWaitingApproval(taskId);
      setBurstingTaskId((prev) => (prev === taskId ? null : prev));
      setRecentSubmittedId(taskId);

      if (res.milestoneReward) {
        const bonusTotal = (res.dailyBonusCoins || 0) + res.milestoneReward.coins;
        setToastMessage(
          `Tuyệt vời! Đạt chuỗi ${res.milestoneReward.days} ngày — về khu vườn mở quà +${bonusTotal} xu nhé!`
        );
      } else if (res.dailyBonusCoins && res.dailyBonusCoins > 0) {
        setToastMessage(
          `Giỏi quá ${activeChild.name} ơi! Xong hết việc trách nhiệm (chuỗi ${res.newStreakDays} ngày) — về khu vườn mở quà +${res.dailyBonusCoins} xu nhé!`
        );
      } else if (res.streakIncremented) {
        setToastMessage(
          `Giỏi quá ${activeChild.name} ơi! Chuỗi chăm chỉ đã lên ${res.newStreakDays} ngày rồi!`
        );
      } else {
        setToastMessage(`Giỏi quá ${activeChild.name} ơi! Đã gửi bố mẹ kiểm tra nhé.`);
      }

      const tClear = setTimeout(() => {
        setRecentSubmittedId((prev) => (prev === taskId ? null : prev));
      }, 650);
      timersRef.current.push(tClear);
    }, 340);

    timersRef.current.push(tCommit);
  };

  if (!isHydrated) {
    return (
      <div className="min-h-dvh bg-[#F7F9F4]">
        <div className="h-[250px] animate-pulse bg-[#E5F4D6]" />
        <div className="-mt-7 space-y-3 px-4">
          <div className="h-22 animate-pulse rounded-2xl bg-white" />
          <div className="h-20 animate-pulse rounded-3xl bg-white" />
          <div className="h-20 animate-pulse rounded-3xl bg-white" />
        </div>
      </div>
    );
  }

  // Strictly display today's locked dailySnapshot (06:00 - 22:00) for active tasks,
  // plus read-only preview of upcoming tasks starting at 06:00 tomorrow!
  const childTasks = getDailySnapshotTasksForChild(state, activeChild.id);
  const upcomingTasks = getUpcomingTasksForChild(state, activeChild.id);
  const tomorrowKey = getTomorrowDateKey();
  const childGoals = state.goals.filter((g) => g.childId === activeChild.id);
  const primaryGoal =
    childGoals.find((g) => g.status === "active" && g.isPrimary) ||
    childGoals.find((g) => g.status === "active");

  const responsibilityTasks = sortTasksForQuestBoard(
    childTasks.filter((t) => t.type === "trach_nhiem")
  );
  const earnTasks = sortTasksForQuestBoard(
    childTasks.filter((t) => t.type === "kiem_them")
  );
  const upcomingResponsibility = upcomingTasks.filter((t) => t.type === "trach_nhiem");
  const upcomingEarn = upcomingTasks.filter((t) => t.type === "kiem_them");

  const getUpcomingLabel = (task: TaskItem) =>
    task.effectiveFromDate === tomorrowKey
      ? "06:00 mai"
      : task.effectiveFromDate
        ? `06:00 ${formatShortVietnameseDate(task.effectiveFromDate)}`
        : "06:00 mai";

  const totalCount = childTasks.length;
  const doneOrSubmittedCount = childTasks.filter(
    (t) => t.status === "cho_duyet" || t.status === "hoan_thanh"
  ).length;
  const remainingTodoCount = Math.max(0, totalCount - doneOrSubmittedCount);
  const waitingCount = childTasks.filter((t) => t.status === "cho_duyet").length;
  const dailyBonusCoins =
    responsibilityTasks.length > 0 ? state.rewardRules.dailyBonusCoins : 0;
  const totalDailyEarnCoins =
    childTasks
      .filter((t) => t.type === "kiem_them")
      .reduce((sum, t) => sum + t.rewardCoins, 0) + dailyBonusCoins;

  const progressPct =
    totalCount > 0 ? Math.round((doneOrSubmittedCount / totalCount) * 100) : 0;
  const allDoneToday = totalCount > 0 && doneOrSubmittedCount === totalCount;

  const unclaimedTotal = (activeChild.unclaimedRewards || []).reduce(
    (sum, r) => sum + r.amount,
    0
  );
  const displayedBalance = Math.max(0, activeChild.balanceCoins - unclaimedTotal);
  const goalPct = primaryGoal
    ? Math.min(100, Math.round((displayedBalance / Math.max(1, primaryGoal.targetCoins)) * 100))
    : 45;
  const mascotStage = getMascotStage(goalPct);

  return (
    <div className="min-h-dvh bg-[#F7F9F4] pb-12 safe-bottom">
      {/* ================= 1. 3-LAYER PARALLAX SCENIC GARDEN HERO HEADER ================= */}
      <header className="relative overflow-hidden bg-gradient-to-b from-[#DDF7C8] via-[#EAF9DB] to-[#F2FCE6] pb-12 safe-top">
        {/* 3-Layer Parallax Backdrop SVG: Sunbeams, Clouds, 3 Layered Hills (#A7E074 -> #68C938 -> #1E3D13) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 390 295"
          preserveAspectRatio="xMidYMax slice"
          className="pointer-events-none absolute inset-0 h-full w-full"
        >
          <defs>
            <linearGradient id="tasksSunBeam" x1="1" y1="0" x2="0.2" y2="1">
              <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FEF9C3" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="farHillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#B6E986" />
              <stop offset="100%" stopColor="#A7E074" />
            </linearGradient>
            <linearGradient id="midHillGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#77D447" />
              <stop offset="100%" stopColor="#58BA2B" />
            </linearGradient>
          </defs>

          {/* Soft Diagonal Sunbeams from Top-Right */}
          <polygon points="390,0 285,0 135,235 235,235" fill="url(#tasksSunBeam)" />
          <polygon points="390,28 345,0 245,235 335,235" fill="url(#tasksSunBeam)" opacity="0.7" />

          {/* Glowing Breathing & Spinning Sun */}
          <g>
            <circle
              cx="332"
              cy="56"
              r="36"
              fill="#FEF9C3"
              className="animate-sun-breathe"
              style={{ transformOrigin: "332px 56px" }}
            />
            <g
              className="animate-sun-spin"
              style={{ transformOrigin: "332px 56px" }}
              stroke="#FDE047"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.72"
            >
              <line x1="332" y1="24" x2="332" y2="32" />
              <line x1="332" y1="80" x2="332" y2="88" />
              <line x1="300" y1="56" x2="308" y2="56" />
              <line x1="356" y1="56" x2="364" y2="56" />
              <line x1="309" y1="33" x2="315" y2="39" />
              <line x1="349" y1="73" x2="355" y2="79" />
              <line x1="355" y1="33" x2="349" y2="39" />
              <line x1="315" y1="73" x2="309" y2="79" />
            </g>
            <circle cx="332" cy="56" r="17" fill="#FDE047" opacity="0.82" />
          </g>

          {/* Soft Drifting Clouds */}
          <g className="animate-cloud-drift" fill="#FFFFFF" opacity="0.82">
            <ellipse cx="76" cy="74" rx="30" ry="11.5" />
            <ellipse cx="98" cy="69" rx="19" ry="10" />
          </g>
          <g className="animate-cloud-drift-slow" fill="#FFFFFF" opacity="0.68">
            <ellipse cx="212" cy="56" rx="22" ry="8.5" />
            <ellipse cx="229" cy="52" rx="14" ry="7.5" />
          </g>

          {/* === LAYER 1: Far Background Hill (#A7E074) + Minimalist Bushes === */}
          <path
            d="M 0 182 Q 86 146 192 174 T 390 156 L 390 295 L 0 295 Z"
            fill="url(#farHillGrad)"
          />
          {/* Small round distant bushes on left crest */}
          <g fill="#8FD65C" opacity="0.9">
            <circle cx="34" cy="167" r="11" />
            <circle cx="46" cy="171" r="8" />
            <circle cx="152" cy="166" r="9" />
          </g>

          {/* === LAYER 2: Midground Lush Hill (#68C938) — Mascot Stands Right on This Crest === */}
          <path
            d="M 0 210 Q 108 188 214 202 Q 312 172 390 194 L 390 295 L 0 295 Z"
            fill="url(#midHillGrad)"
          />
          {/* Minimalist decorative bushes & tiny golden blossoms/stars */}
          <g fill="#46B11D">
            <circle cx="24" cy="212" r="12" />
            <circle cx="38" cy="216" r="9" />
            <circle cx="372" cy="200" r="13" />
            <circle cx="358" cy="206" r="8.5" />
          </g>
          {/* Tiny sparkling golden flowers & stars near hill base */}
          <g>
            <circle cx="66" cy="216" r="3.4" fill="#FDE047" />
            <circle cx="118" cy="206" r="2.6" fill="#FFFFFF" opacity="0.92" />
            <circle cx="204" cy="218" r="3" fill="#FDBA74" />
            <path
              d="M234 186 L235.5 182 L237 186 L241 187.5 L237 189 L235.5 193 L234 189 L230 187.5 Z"
              fill="#FDE047"
            />
            <path
              d="M366 176 L367.2 173 L368.4 176 L371.4 177.2 L368.4 178.4 L367.2 181.4 L366 178.4 L363 177.2 Z"
              fill="#FEF08A"
            />
          </g>

          {/* === LAYER 3: Deep Moss Foreground Wave (#1E3D13) for Rich 3D Depth === */}
          <path
            d="M 0 220 Q 94 198 198 218 T 390 206 L 390 295 L 0 295 Z"
            fill="#1E3D13"
          />
        </svg>

        {/* Floating Transparent Overlay Top Nav (Single Row, No Duplicate Switcher) */}
        <div className="relative z-10 flex items-center justify-between gap-2 px-4 pt-2.5">
          <Link
            href="/"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-white/85 bg-white/85 px-3.5 py-1.5 text-sm font-semibold text-[#1E3D13] shadow-xs backdrop-blur-md transition-all hover:bg-white active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về khu vườn</span>
          </Link>

          <div className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/85 bg-white/85 px-3.5 py-1.5 shadow-xs backdrop-blur-md">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE047] to-[#F59E0B] text-white shadow-2xs">
              <Coins className="h-3.5 w-3.5" />
            </span>
            <span className="text-[15px] font-bold tabular-nums text-[#1E3D13]">
              {displayedBalance} xu
            </span>
          </div>
        </div>

        {/* Hero Centerpiece: Crisp Title + Pill on Left, Large Glowing Mascot Standing on Hilltop Right */}
        <div className="relative z-10 mt-2 flex items-end justify-between gap-2 px-5 pb-2">
          <div className="min-w-0 flex-1 pb-6">
            <h1 className="text-[22px] font-extrabold leading-tight tracking-tight text-[#1E3D13]">
              <span className="block">Nhiệm vụ của</span>
              <span className="block truncate">{activeChild.name}</span>
            </h1>
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-3 py-1 text-[13px] font-semibold text-[#1E3D13] shadow-2xs backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#46B11D]" />
              <span>
                {remainingTodoCount > 0
                  ? `Còn ${remainingTodoCount} việc nữa thôi!`
                  : totalCount === 0 && upcomingTasks.length > 0
                    ? `Sắp mở ${upcomingTasks.length} việc vào 06:00 mai!`
                    : "Hoàn thành hết hôm nay rồi! 🎉"}
              </span>
            </div>
          </div>

          {/* Focal Mascot (~28% larger, soft white glow halo behind, grounded on hill crest) */}
          <div className="relative -mb-1 shrink-0">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-1 rounded-full bg-white/70 blur-xl"
            />
            <div className="animate-hero-float relative drop-shadow-[0_12px_16px_rgba(30,61,19,0.28)]">
              <MamXuMascot
                size="lg"
                stage={mascotStage}
                celebrating={allDoneToday}
                className="!h-[144px] !w-[144px]"
              />
            </div>
          </div>
        </div>

        {/* Smooth Organic SVG Wave Cutout Sculpting the Deep Moss Foreground Into #F7F9F4 */}
        <svg
          aria-hidden="true"
          viewBox="0 0 390 32"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 bottom-0 left-0 z-10 h-6 w-full"
        >
          <path
            d="M 0 14 Q 95 -2, 195 16 T 390 8 L 390 32 L 0 32 Z"
            fill="#F7F9F4"
          />
        </svg>
      </header>

      {/* ================= 2. 3D OVERLAPPING DAILY REWARD CARD (-mt-8) & QUEST LIST ================= */}
      <main className="relative z-20 -mt-8 space-y-4 px-4">
        {/* Elevated Progress Card Overlapping Directly Onto the Deep Moss Wave Band */}
        {totalCount === 0 && upcomingTasks.length > 0 ? (
          <section
            aria-label="Nhiệm vụ sắp mở sáng mai"
            className="relative z-10 rounded-2xl border border-sky-200/90 bg-white px-4 py-3.5 shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-bold text-[#1E3D13]">
                Hẹn gặp bé lúc 06:00 sáng mai!
              </p>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-sky-50 px-2.5 py-1 text-xs font-bold tabular-nums text-[#0369A1]">
                <Clock className="h-3.5 w-3.5" />
                <span>{upcomingTasks.length} việc mới</span>
              </span>
            </div>
            <p className="mt-1.5 text-xs font-normal leading-relaxed text-[#64748B]">
              Bé xem trước các nhiệm vụ ngày mai ở bên dưới nhé, sáng mai 06:00 sẽ mở nút
              &ldquo;Xong!&rdquo; để bé bắt đầu tích xu.
            </p>
          </section>
        ) : (
          <section
            aria-label="Tiến độ nhiệm vụ hôm nay"
            className={`relative z-10 rounded-2xl border bg-white px-4 py-3.5 shadow-md transition-colors ${
              allDoneToday ? "border-[#BFE2A8]" : "border-[#DCE8D3]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-[15px] font-bold tabular-nums text-[#1E3D13]">
                Đã xong {doneOrSubmittedCount}/{totalCount} việc
              </p>

              {/* Daily Reward Gift Pill at End of Progress */}
              <div
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[13px] font-bold tabular-nums shadow-2xs ${
                  allDoneToday
                    ? "animate-gift-bob border-[#F59E0B] bg-[#FEF3C7] text-[#92400E]"
                    : "border-amber-200/80 bg-amber-50 text-[#B45309]"
                }`}
              >
                <Gift className="h-4 w-4 text-[#F59E0B]" />
                <span>
                  {totalDailyEarnCoins > 0 ? `+${totalDailyEarnCoins} xu` : "Giữ chuỗi"}
                </span>
              </div>
            </div>

            {/* Smooth Green Progress Bar */}
            <div
              className="mt-2.5 h-3 w-full overflow-hidden rounded-full bg-[#E5F0DF]"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Tiến độ nhiệm vụ hôm nay"
            >
              <div
                className="relative h-full overflow-hidden rounded-full bg-[#46B11D] transition-all duration-500 ease-out"
                style={{ width: `${doneOrSubmittedCount > 0 ? Math.max(progressPct, 8) : 0}%` }}
              >
                {doneOrSubmittedCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="animate-progress-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent"
                  />
                )}
              </div>
            </div>

            {/* All-Done Quick CTA back to Garden */}
            {allDoneToday && (
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#E6F1DF] pt-2.5">
                <p className="text-xs font-medium text-[#2F7D12]">
                  Hoàn thành xuất sắc hôm nay!
                </p>
                <Link
                  href="/"
                  className="inline-flex min-h-[38px] shrink-0 items-center gap-1 rounded-full bg-[#46B11D] px-3.5 py-1.5 text-[13px] font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
                >
                  <span>Về khu vườn mở quà</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            )}
          </section>
        )}

        {/* Yellow Waiting Banner */}
        {waitingCount > 0 && (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-[#F5DE9B] bg-[#FFFBEB] px-3.5 py-2.5 text-[13px] font-medium text-[#92400E]">
            <Clock className="h-4 w-4 shrink-0 text-[#D97706]" />
            <span className="tabular-nums">
              Đang có {waitingCount} việc chờ bố mẹ kiểm tra
            </span>
          </div>
        )}

        {/* Group 1: Việc trách nhiệm + Badge "Giữ chuỗi ngày" */}
        <section aria-labelledby="tasks-responsibility">
          <div className="mb-2.5 flex items-center gap-2 px-0.5">
            <h2 id="tasks-responsibility" className="text-base font-bold text-[#1E3D13]">
              Việc trách nhiệm
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 py-0.5 text-xs font-medium text-[#EA580C]">
              <Flame className="h-3 w-3" />
              <span>
                {dailyBonusCoins > 0
                  ? `Giữ chuỗi & +${dailyBonusCoins} xu`
                  : "Giữ chuỗi ngày"}
              </span>
            </span>
          </div>

          {responsibilityTasks.length === 0 && upcomingResponsibility.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D6E2CE] bg-white/80 p-3.5 text-center text-xs font-normal text-[#64748B]">
              Chưa có việc trách nhiệm nào cho {activeChild.name}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {responsibilityTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isBursting={burstingTaskId === task.id}
                  justSubmitted={recentSubmittedId === task.id}
                  onMarkDone={handleMarkDone}
                  onUndoWaiting={undoTaskWaitingApproval}
                />
              ))}
              {upcomingResponsibility.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isUpcoming={true}
                  upcomingLabel={getUpcomingLabel(task)}
                  onMarkDone={handleMarkDone}
                  onUndoWaiting={undoTaskWaitingApproval}
                />
              ))}
            </div>
          )}
        </section>

        {/* Group 2: Việc kiếm thêm + Badge "Tích thêm xu" */}
        <section aria-labelledby="tasks-earn">
          <div className="mb-2.5 flex items-center gap-2 px-0.5">
            <h2 id="tasks-earn" className="text-base font-bold text-[#1E3D13]">
              Việc kiếm thêm
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-medium text-[#B45309]">
              <Coins className="h-3 w-3 text-[#F59E0B]" />
              <span>Tích thêm xu</span>
            </span>
          </div>

          {earnTasks.length === 0 && upcomingEarn.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D6E2CE] bg-white/80 p-3.5 text-center text-xs font-normal text-[#64748B]">
              Chưa có việc kiếm thêm nào cho {activeChild.name}.
            </div>
          ) : (
            <div className="space-y-2.5">
              {earnTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isBursting={burstingTaskId === task.id}
                  justSubmitted={recentSubmittedId === task.id}
                  onMarkDone={handleMarkDone}
                  onUndoWaiting={undoTaskWaitingApproval}
                />
              ))}
              {upcomingEarn.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  isUpcoming={true}
                  upcomingLabel={getUpcomingLabel(task)}
                  onMarkDone={handleMarkDone}
                  onUndoWaiting={undoTaskWaitingApproval}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Cheerful Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-up fixed bottom-6 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-[390px] items-center gap-2.5 rounded-2xl bg-[#1E3D13] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <Sparkles className="h-5 w-5 shrink-0 text-[#F59E0B]" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
