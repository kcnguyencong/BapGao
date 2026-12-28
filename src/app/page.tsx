"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Flame,
  Gift,
  Lock,
  Map,
  Snowflake,
  Sparkles,
  Sprout,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";
import { useAppStore } from "@/context/AppStoreContext";
import {
  formatVnd,
  getDailySnapshotTasksForChild,
  getUpcomingTasksForChild,
} from "@/lib/utils";
import { ChildAvatar } from "@/components/ChildAvatar";
import { PinModal } from "@/components/PinModal";
import { getMascotStage, MamXuMascot } from "@/components/MamXuMascot";
import { MilestonePathView } from "@/components/MilestonePathView";
import { WishlistDrawer } from "@/components/WishlistDrawer";

type HomeTab = "trang_chu" | "lo_trinh";
type CelebrationPhase = "idle" | "shaking" | "flying" | "cheering" | "settling";

interface SparkleParticle {
  id: number;
  kind: "star" | "leaf" | "dot";
  tx: string;
  ty: string;
  rot: string;
  color: string;
}

const PET_BURST_PRESETS: Omit<SparkleParticle, "id">[] = [
  { kind: "star", tx: "-68px", ty: "-54px", rot: "-24deg", color: "#F59E0B" },
  { kind: "leaf", tx: "66px", ty: "-58px", rot: "28deg", color: "#46B11D" },
  { kind: "star", tx: "-74px", ty: "16px", rot: "-36deg", color: "#FBBF24" },
  { kind: "leaf", tx: "72px", ty: "22px", rot: "34deg", color: "#65C93B" },
  { kind: "dot", tx: "4px", ty: "-82px", rot: "18deg", color: "#FB923C" },
];

const CELEBRATION_CONFETTI = [
  { kind: "leaf", tx: "-92px", ty: "-82px", rot: "-140deg", color: "#46B11D", delay: "0ms" },
  { kind: "star", tx: "94px", ty: "-88px", rot: "130deg", color: "#F59E0B", delay: "40ms" },
  { kind: "rect", tx: "-64px", ty: "-108px", rot: "-95deg", color: "#FDE047", delay: "80ms" },
  { kind: "rect", tx: "60px", ty: "-112px", rot: "115deg", color: "#FB923C", delay: "20ms" },
  { kind: "leaf", tx: "-108px", ty: "-22px", rot: "-160deg", color: "#65C93B", delay: "60ms" },
  { kind: "leaf", tx: "110px", ty: "-18px", rot: "155deg", color: "#34D399", delay: "100ms" },
  { kind: "star", tx: "-86px", ty: "36px", rot: "-80deg", color: "#FBBF24", delay: "50ms" },
  { kind: "rect", tx: "88px", ty: "38px", rot: "90deg", color: "#60A5FA", delay: "70ms" },
  { kind: "rect", tx: "-24px", ty: "-124px", rot: "-65deg", color: "#F472B6", delay: "30ms" },
  { kind: "leaf", tx: "26px", ty: "-120px", rot: "75deg", color: "#86EFAC", delay: "90ms" },
  { kind: "star", tx: "-44px", ty: "54px", rot: "-120deg", color: "#F59E0B", delay: "110ms" },
  { kind: "leaf", tx: "48px", ty: "50px", rot: "135deg", color: "#46B11D", delay: "60ms" },
] as const;

const FLYING_COINS = [
  // Flying up into the top-right Coin Pouch on the in-garden HUD bar
  { cx: "24px", cy: "-215px", delay: "0ms" },
  { cx: "4px", cy: "-208px", delay: "110ms" },
  { cx: "36px", cy: "-212px", delay: "220ms" },
  // Flying down into the Compact Goal Bar
  { cx: "-46px", cy: "148px", delay: "90ms" },
  { cx: "16px", cy: "154px", delay: "190ms" },
];

const FIREFLIES = [
  { left: "16%", bottom: "16%", size: 7, fx: "12px", fdur: "5.8s", fdelay: "0s", color: "#FDE047" },
  { left: "34%", bottom: "12%", size: 5, fx: "-10px", fdur: "6.8s", fdelay: "1.6s", color: "#BBF7D0" },
  { left: "68%", bottom: "14%", size: 6, fx: "14px", fdur: "6.2s", fdelay: "0.8s", color: "#FEF08A" },
  { left: "84%", bottom: "18%", size: 5, fx: "-12px", fdur: "7.2s", fdelay: "2.4s", color: "#86EFAC" },
];

function useAnimatedNumber(target: number, durationMs = 560) {
  const [display, setDisplay] = useState(target);
  const [didPop, setDidPop] = useState(false);
  const currentRef = useRef(target);

  useEffect(() => {
    const startVal = currentRef.current;
    if (startVal === target) return;

    setDidPop(true);
    const popTimer = setTimeout(() => setDidPop(false), 420);

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      const nextVal = Math.round(startVal + (target - startVal) * eased);
      currentRef.current = nextVal;
      setDisplay(nextVal);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(popTimer);
    };
  }, [target, durationMs]);

  return { display, didPop };
}

export default function ChildHomePage() {
  const router = useRouter();
  const {
    state,
    activeChild,
    isHydrated,
    setActiveChildId,
    setPrimaryGoal,
    proposeGoal,
    rejectGoalProposal,
    claimUnclaimedRewards,
    cloudBanner,
    dismissCloudBanner,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<HomeTab>("trang_chu");
  const [isPinOpen, setIsPinOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);

  // Layer 1 + Tap & Pet state
  const [petSpeech, setPetSpeech] = useState<string | null>(null);
  const [petCounter, setPetCounter] = useState(0);
  const [isPetting, setIsPetting] = useState(false);
  const [sparkles, setSparkles] = useState<SparkleParticle[]>([]);
  const petSpeechTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Layer 2 — Deferred Celebration state machine
  const [celebrationPhase, setCelebrationPhase] = useState<CelebrationPhase>("idle");
  const [celebrationSnapshot, setCelebrationSnapshot] = useState<{
    totalCoins: number;
    taskCount: number;
    childName: string;
  } | null>(null);
  const [goalShimmerBoost, setGoalShimmerBoost] = useState(false);
  const celebrationTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const clearCelebrationTimers = useCallback(() => {
    celebrationTimersRef.current.forEach((t) => clearTimeout(t));
    celebrationTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      clearCelebrationTimers();
      if (petSpeechTimerRef.current) clearTimeout(petSpeechTimerRef.current);
    };
  }, [clearCelebrationTimers]);

  // Reset transient speech/celebration when switching child
  useEffect(() => {
    clearCelebrationTimers();
    if (petSpeechTimerRef.current) {
      clearTimeout(petSpeechTimerRef.current);
      petSpeechTimerRef.current = null;
    }
    setPetSpeech(null);
    setSparkles([]);
    setIsPetting(false);
    setCelebrationPhase("idle");
    setCelebrationSnapshot(null);
    setGoalShimmerBoost(false);
  }, [activeChild.id, clearCelebrationTimers]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(null), 3000);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    if (!cloudBanner) return;
    setToastMessage(cloudBanner);
    dismissCloudBanner();
  }, [cloudBanner, dismissCloudBanner]);

  // Unclaimed rewards for active child
  const unclaimedRewards = activeChild.unclaimedRewards || [];
  const unclaimedCount = unclaimedRewards.length;
  const unclaimedTotalCoins = unclaimedRewards.reduce((sum, r) => sum + r.amount, 0);

  // Hold back unclaimed coins visually on Home until Beat 2 delivers them!
  const effectiveDisplayBalance = Math.max(0, activeChild.balanceCoins - unclaimedTotalCoins);
  const { display: animatedCoins, didPop: coinDidPop } = useAnimatedNumber(
    effectiveDisplayBalance,
    620
  );

  const switchHomeTab = (tab: HomeTab) => {
    setActiveTab(tab);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const handleParentUnlocked = () => {
    try {
      window.sessionStorage.setItem(APP_CONFIG.parentSessionKey, "1");
    } catch {
      // Ignore session storage errors
    }
    setIsPinOpen(false);
    router.push("/parent");
  };

  // Layer 2: Trigger 4-beat Deferred Celebration (~3.5s) ONLY when child taps the Gift Box (or parent test-celebrates)
  const triggerCelebration = useCallback(
    (overrideCoins?: number, overrideTaskCount?: number) => {
      const targetChildId = activeChild.id;
      const coins = overrideCoins !== undefined ? overrideCoins : unclaimedTotalCoins;
      const taskCount = overrideTaskCount !== undefined ? overrideTaskCount : unclaimedCount;
      const snapshot = {
        totalCoins: coins,
        taskCount,
        childName: activeChild.name,
      };

      clearCelebrationTimers();
      setPetSpeech(null);
      setIsPetting(false);
      setSparkles([]);
      setCelebrationSnapshot(snapshot);

      // Beat 1 (0–600ms): Gift shakes & pops open
      setCelebrationPhase("shaking");

      // Beat 2 (580ms): Flying golden coins arc to Coin Pill & Goal Bar
      const tFly = setTimeout(() => {
        setCelebrationPhase("flying");
      }, 580);

      // Coins land (~950ms): Claim rewards -> triggers smooth count-up + shimmer boost + Beat 3 Cheer!
      const tClaimAndCheer = setTimeout(() => {
        if (unclaimedCount > 0) {
          claimUnclaimedRewards(targetChildId);
        }
        setGoalShimmerBoost(true);
        setCelebrationPhase("cheering");
      }, 980);

      // Beat 4 (~2700ms): Soft landing back toward idle
      const tSettle = setTimeout(() => {
        setCelebrationPhase("settling");
        setGoalShimmerBoost(false);
      }, 2700);

      // Finish (~3500ms): Clean idle loop
      const tDone = setTimeout(() => {
        setCelebrationPhase("idle");
        setCelebrationSnapshot(null);
      }, 3500);

      celebrationTimersRef.current = [tFly, tClaimAndCheer, tSettle, tDone];
    },
    [
      activeChild.id,
      activeChild.name,
      claimUnclaimedRewards,
      clearCelebrationTimers,
      unclaimedCount,
      unclaimedTotalCoins,
    ]
  );

  // Auto-run test celebration if triggered from Parent Settings ("Chạy thử ăn mừng")
  useEffect(() => {
    if (!isHydrated || celebrationPhase !== "idle") return;
    try {
      const testFlag = window.sessionStorage.getItem("mam_xu_test_celebrate");
      if (testFlag === "1") {
        window.sessionStorage.removeItem("mam_xu_test_celebrate");
        const timer = setTimeout(() => {
          triggerCelebration(
            unclaimedTotalCoins > 0 ? unclaimedTotalCoins : 10,
            unclaimedCount > 0 ? unclaimedCount : 1
          );
        }, 280);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore sessionStorage errors
    }
  }, [isHydrated, celebrationPhase, triggerCelebration, unclaimedTotalCoins, unclaimedCount]);

  if (!isHydrated) {
    return (
      <div className="flex h-dvh flex-col justify-between bg-[#F7F9F4] px-4 pt-3 pb-4 safe-top">
        <div className="flex items-center justify-between">
          <div className="flex gap-2">
            <div className="h-10 w-20 animate-pulse rounded-full bg-white" />
            <div className="h-10 w-20 animate-pulse rounded-full bg-white" />
          </div>
          <div className="h-10 w-28 animate-pulse rounded-full bg-white" />
        </div>
        <div className="my-3 flex-1 animate-pulse rounded-3xl bg-[#EAF4E2]" />
        <div className="space-y-2.5">
          <div className="h-16 animate-pulse rounded-2xl bg-[#1E3D13]/20" />
          <div className="h-14 animate-pulse rounded-2xl bg-[#46B11D]/30" />
        </div>
      </div>
    );
  }

  // Strictly use today's locked dailySnapshot (06:00 - 22:00) for child's tasks
  const childTasks = getDailySnapshotTasksForChild(state, activeChild.id);
  const upcomingTasks = getUpcomingTasksForChild(state, activeChild.id);
  const upcomingCount = upcomingTasks.length;
  const childGoals = state.goals.filter((g) => g.childId === activeChild.id);
  const primaryGoal =
    childGoals.find((g) => g.status === "active" && g.isPrimary) ||
    childGoals.find((g) => g.status === "active");

  const todoTasks = childTasks.filter((t) => t.status === "chua_lam");
  const todoCount = todoTasks.length;
  const respTasksToday = childTasks.filter((t) => t.type === "trach_nhiem");
  const hasRemainingResp = respTasksToday.some((t) => t.status === "chua_lam");
  const dailyBonusCoins =
    respTasksToday.length > 0 ? state.rewardRules.dailyBonusCoins : 0;
  const remainingExtraTasks = todoTasks.filter((t) => t.type === "kiem_them");
  const remainingExtraCoins = remainingExtraTasks.reduce(
    (sum, t) => sum + t.rewardCoins,
    0
  );

  const progressPercent = primaryGoal
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round((effectiveDisplayBalance / Math.max(1, primaryGoal.targetCoins)) * 100)
        )
      )
    : 0;
  const remainingCoins = primaryGoal
    ? Math.max(0, primaryGoal.targetCoins - effectiveDisplayBalance)
    : 0;

  const mascotStage = getMascotStage(progressPercent);

  const defaultSpeech = !primaryGoal
    ? `${activeChild.name} ơi, vào Kho ước mơ chọn món đồ mình thích nhé!`
    : remainingCoins <= 0
      ? `${activeChild.name} giỏi quá! Đã đủ xu mua ${primaryGoal.title} rồi nè! 🎉`
      : `${activeChild.name} cố thêm ${remainingCoins} xu nữa thôi là đủ mua ${primaryGoal.title}!`;

  const isCelebrating = celebrationPhase !== "idle";
  const hasWaitingGift = unclaimedCount > 0 && celebrationPhase === "idle";
  const streakMilestoneGift = unclaimedRewards.find((r) =>
    r.taskTitle.startsWith("Thưởng chuỗi")
  );
  const dailyBonusGift = unclaimedRewards.find((r) =>
    r.taskTitle.startsWith("Thưởng xong hết việc trách nhiệm")
  );

  // Speech priority: Active Celebration > Waiting Gift Prompt > Tap&Pet Phrase > Broken Streak Reminder > Default Progress
  let currentSpeech = defaultSpeech;
  if (
    (celebrationPhase === "cheering" || celebrationPhase === "settling") &&
    celebrationSnapshot
  ) {
    currentSpeech =
      celebrationSnapshot.totalCoins > 0
        ? `Hoan hô ${celebrationSnapshot.childName}! Nhận được +${celebrationSnapshot.totalCoins} xu rồi nè! 🎉`
        : `Hoan hô ${celebrationSnapshot.childName}! Hoàn thành ${celebrationSnapshot.taskCount} việc giỏi quá! 🎉`;
  } else if (celebrationPhase === "shaking" || celebrationPhase === "flying") {
    currentSpeech = `Mở quà nào ${activeChild.name} ơi! ✨`;
  } else if (petSpeech) {
    currentSpeech = petSpeech;
  } else if (hasWaitingGift) {
    currentSpeech = streakMilestoneGift
      ? `${activeChild.name} ơi! ${streakMilestoneGift.taskTitle} Chạm mở quà nào!`
      : dailyBonusGift
        ? `${activeChild.name} giỏi quá! Xong hết việc trách nhiệm rồi, chạm mở quà nào!`
        : `${activeChild.name} ơi! Mẹ vừa duyệt ${unclaimedCount} việc rồi, chạm mở quà nào!`;
  } else if (activeChild.streakWasBrokenNotice && activeChild.streakDays === 0) {
    currentSpeech = "Cùng bắt đầu lại chuỗi mới nhé!";
  }

  const handleOpenGift = () => {
    if (celebrationPhase !== "idle" || unclaimedCount === 0) return;
    triggerCelebration();
  };

  // Preserved Tap & Pet Interaction (safe no-op during active gift opening so zero jitter)
  const handleTapMascot = () => {
    if (isCelebrating) return;

    const petPhrases = [
      `Nhột quá ${activeChild.name} ơi! 😆`,
      "Cùng tưới mầm hôm nay nhé!",
      `Thích ${activeChild.name} quá đi! 🌱`,
      todoCount > 0
        ? `Hôm nay còn ${todoCount} việc chờ ${activeChild.name} làm nhé!`
        : defaultSpeech,
    ];

    const nextIdx = petCounter % petPhrases.length;
    setPetCounter((c) => c + 1);
    setPetSpeech(petPhrases[nextIdx]);

    if (petSpeechTimerRef.current) clearTimeout(petSpeechTimerRef.current);
    petSpeechTimerRef.current = setTimeout(() => {
      setPetSpeech(null);
      petSpeechTimerRef.current = null;
    }, 4200);

    setIsPetting(false);
    requestAnimationFrame(() => {
      setIsPetting(true);
    });

    const baseId = Date.now();
    const newParticles: SparkleParticle[] = PET_BURST_PRESETS.map((p, i) => ({
      ...p,
      id: baseId + i,
    }));
    setSparkles(newParticles);

    setTimeout(() => {
      setIsPetting(false);
    }, 440);
    setTimeout(() => {
      setSparkles((prev) => prev.filter((item) => item.id < baseId));
    }, 680);
  };

  const mascotMotionClass =
    celebrationPhase === "cheering"
      ? "animate-celebrate-jump"
      : isPetting
        ? "animate-pet-bounce"
        : "animate-hero-float";

  return (
    <div
      className={`relative flex flex-col bg-[#F7F9F4] ${
        activeTab === "trang_chu"
          ? "h-dvh sm:h-[calc(100dvh-2rem)] overflow-hidden"
          : "min-h-dvh pb-24"
      }`}
    >
      {/* Compact Top Header (Profile Switcher + Parent Lock only — stats moved into Garden HUD) */}
      <header className="shrink-0 px-4 pt-2.5 pb-1.5 safe-top">
        <div className="flex items-center justify-between gap-2">
          {/* Left: 1-tap Child Profile Switcher */}
          <div
            role="tablist"
            aria-label="Chọn bé"
            className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5"
          >
            {state.children.map((child) => {
              const isSelected = child.id === activeChild.id;
              const childHasGift = (child.unclaimedRewards?.length || 0) > 0;
              return (
                <button
                  key={child.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveChildId(child.id)}
                  className={`relative inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-[13px] transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
                    isSelected
                      ? "bg-[#1E3D13] font-semibold text-white shadow-xs"
                      : "border border-[#DCE6D5] bg-white font-medium text-[#1E3D13] hover:bg-[#F1F6EB]"
                  }`}
                >
                  <ChildAvatar avatar={child.avatar} size="xs" className="ring-1" />
                  <span>{child.name}</span>
                  {childHasGift && (
                    <span
                      aria-label="Có quà chờ mở"
                      className="inline-block h-2 w-2 rounded-full bg-[#F59E0B] ring-2 ring-white"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Right: Compact Parent Lock Button */}
          <button
            type="button"
            onClick={() => setIsPinOpen(true)}
            aria-label="Mở Góc Bố Mẹ"
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full border border-[#DCE6D5] bg-white px-3 py-1 text-[13px] font-semibold text-[#1E3D13] shadow-2xs transition-all hover:bg-[#F1F6EB] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
          >
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#EDF6E6] text-[#1E3D13]">
              <Lock className="h-3 w-3" />
            </span>
            <span>Góc Bố Mẹ</span>
          </button>
        </div>
      </header>

      {/* ================= TAB 1: TRANG CHỦ — 2-LAYER LIVING HERO STAGE ================= */}
      {activeTab === "trang_chu" && (
        <main className="flex min-h-0 flex-1 flex-col justify-between gap-2.5 px-4 pt-0.5 pb-2.5">
          {/* Hero Garden Stage with Integrated Top Floating HUD */}
          <section
            aria-label="Khu vườn Mầm Xu"
            className="relative flex min-h-0 flex-1 flex-col items-center justify-between overflow-hidden rounded-3xl border border-[#DFECD5] bg-gradient-to-b from-[#EFF7E7] via-[#F5FBF0] to-[#E6F4D9] px-3.5 pt-3 pb-3"
          >
            {/* Layer 1 Ambient Garden Background SVG */}
            <svg
              aria-hidden="true"
              viewBox="0 0 360 440"
              preserveAspectRatio="xMidYMax slice"
              className="pointer-events-none absolute inset-0 h-full w-full"
            >
              {/* Soft Breathing & Gently Spinning Sun (positioned cleanly below HUD bar) */}
              <g>
                <circle
                  cx="306"
                  cy="112"
                  r="36"
                  fill="#FEF9C3"
                  className="animate-sun-breathe"
                  style={{ transformOrigin: "306px 112px" }}
                />
                <g
                  className="animate-sun-spin"
                  style={{ transformOrigin: "306px 112px" }}
                  stroke="#FDE047"
                  strokeWidth="3"
                  strokeLinecap="round"
                  opacity="0.65"
                >
                  <line x1="306" y1="80" x2="306" y2="88" />
                  <line x1="306" y1="136" x2="306" y2="144" />
                  <line x1="274" y1="112" x2="282" y2="112" />
                  <line x1="330" y1="112" x2="338" y2="112" />
                  <line x1="283" y1="89" x2="289" y2="95" />
                  <line x1="323" y1="129" x2="329" y2="135" />
                  <line x1="329" y1="89" x2="323" y2="95" />
                  <line x1="289" y1="129" x2="283" y2="135" />
                </g>
                <circle cx="306" cy="112" r="17" fill="#FDE047" opacity="0.72" />
              </g>

              {/* Slowly Drifting Clouds */}
              <g className="animate-cloud-drift" fill="#FFFFFF" opacity="0.76">
                <ellipse cx="76" cy="118" rx="28" ry="11" />
                <ellipse cx="96" cy="113" rx="18" ry="10" />
              </g>
              <g className="animate-cloud-drift-slow" fill="#FFFFFF" opacity="0.65">
                <ellipse cx="242" cy="156" rx="24" ry="9" />
                <ellipse cx="258" cy="152" rx="15" ry="8" />
              </g>

              {/* Soft Rolling Garden Hills */}
              <path
                d="M 0 364 Q 95 326 195 356 T 360 346 L 360 440 L 0 440 Z"
                fill="#BCE89C"
                opacity="0.55"
              />
              <path
                d="M 0 388 Q 130 358 250 386 T 360 374 L 360 440 L 0 440 Z"
                fill="#8FD95E"
                opacity="0.45"
              />
              <circle cx="52" cy="384" r="3.5" fill="#FDE047" opacity="0.82" />
              <circle cx="312" cy="374" r="3" fill="#FFFFFF" opacity="0.85" />
              <circle cx="290" cy="404" r="2.5" fill="#FDBA74" opacity="0.8" />
            </svg>

            {/* Layer 1 Floating Meadow Fireflies */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
              {FIREFLIES.map((f, idx) => (
                <span
                  key={idx}
                  className="animate-firefly absolute rounded-full blur-[0.5px]"
                  style={
                    {
                      left: f.left,
                      bottom: f.bottom,
                      width: `${f.size}px`,
                      height: `${f.size}px`,
                      backgroundColor: f.color,
                      boxShadow: `0 0 8px 2px ${f.color}`,
                      "--fx": f.fx,
                      "--fdur": f.fdur,
                      "--fdelay": f.fdelay,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>

            {/* Floating Game HUD Overlay Inside Top of Garden */}
            <div
              aria-label="Chỉ số hiện tại của bé"
              className="relative z-20 flex w-full items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/85 px-3 py-2 shadow-sm backdrop-blur-md"
            >
              {/* Left Cluster: Streak Badge (with Frozen Holiday Indicator) */}
              <div
                className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 transition-colors ${
                  activeChild.isStreakFrozen
                    ? "bg-sky-50 ring-1 ring-sky-200/80"
                    : "bg-orange-50"
                }`}
              >
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white shadow-2xs ${
                    activeChild.isStreakFrozen ? "text-[#0284C7]" : "text-[#EA580C]"
                  }`}
                >
                  {activeChild.isStreakFrozen ? (
                    <Snowflake className="h-4 w-4" />
                  ) : (
                    <Flame className="h-4 w-4" />
                  )}
                </span>
                <div className="leading-tight">
                  <div className="flex items-baseline gap-1">
                    <span
                      className={`text-[22px] font-bold tabular-nums tracking-tight ${
                        activeChild.isStreakFrozen ? "text-[#0369A1]" : "text-[#C2410C]"
                      }`}
                    >
                      {activeChild.streakDays}
                    </span>
                    <span
                      className={`text-sm font-medium ${
                        activeChild.isStreakFrozen ? "text-[#0284C7]/85" : "text-[#9A3412]/80"
                      }`}
                    >
                      ngày
                    </span>
                  </div>
                  {activeChild.isStreakFrozen && (
                    <p className="mt-0.5 text-xs font-medium text-[#0284C7]">
                      Đang nghỉ
                    </p>
                  )}
                </div>
              </div>

              {/* Right Cluster: Primary Coin Pouch & Compact VND Conversion */}
              <div
                className={`flex items-center gap-2.5 rounded-xl bg-amber-50/90 px-3 py-1.5 transition-all ${
                  coinDidPop
                    ? "animate-coin-pop ring-2 ring-[#F59E0B]/70"
                    : "ring-1 ring-amber-200/60"
                }`}
              >
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#FDE047] to-[#F59E0B] text-white shadow-2xs">
                  <Coins className="h-4.5 w-4.5" />
                </span>
                <div className="text-right leading-tight">
                  <p className="inline-flex items-baseline gap-1">
                    <span className="text-[22px] font-bold tabular-nums tracking-tight text-[#1E3D13]">
                      {animatedCoins}
                    </span>
                    <span className="text-sm font-medium text-[#1E3D13]">xu</span>
                  </p>
                  <p className="mt-0.5 text-xs font-normal tabular-nums text-[#64748B]">
                    ~{formatVnd(animatedCoins, activeChild.coinToVndRate)}
                  </p>
                </div>
              </div>
            </div>

            {/* Center Stage Group: Speech Bubble + Mascot + Gift Box */}
            <div className="relative z-10 flex flex-1 flex-col items-center justify-center">
              {/* Speech Bubble above Mascot (16px child-friendly scale) */}
              <div key={currentSpeech} className="animate-speech-pop relative z-20 mb-2 max-w-[322px]">
              <div
                className={`rounded-2xl border px-4 py-2.5 text-center shadow-sm transition-colors ${
                  celebrationPhase === "cheering" || celebrationPhase === "settling"
                    ? "border-[#F59E0B] bg-[#FFFDF2]"
                    : hasWaitingGift
                      ? "border-[#F5DE9B] bg-[#FFFDF5]"
                      : "border-[#D8E7CD] bg-white/95"
                }`}
              >
                <p className="text-base font-semibold leading-snug text-pretty text-[#1E3D13]">
                  {currentSpeech}
                </p>
              </div>
              <div
                aria-hidden="true"
                className={`mx-auto -mt-1.5 h-3 w-3 rotate-45 border-r border-b ${
                  celebrationPhase === "cheering" || celebrationPhase === "settling"
                    ? "border-[#F59E0B] bg-[#FFFDF2]"
                    : hasWaitingGift
                      ? "border-[#F5DE9B] bg-[#FFFDF5]"
                      : "border-[#D8E7CD] bg-white"
                }`}
              />
            </div>

            {/* Centerpiece: Mascot + Optional Sparkling Gift Box + Particles */}
            <div className="relative z-10 flex items-center justify-center">
              {/* Layer 2 Celebration Glowing Halo Ring behind Mascot */}
              {celebrationPhase === "cheering" && (
                <div
                  aria-hidden="true"
                  className="animate-celebrate-halo pointer-events-none absolute h-52 w-52 rounded-full bg-radial from-[#FDE047]/65 via-[#86EFAC]/40 to-transparent blur-sm"
                />
              )}

              {/* Tap & Pet Sparkle Particles (5 particles) */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                {sparkles.map((p) => (
                  <span
                    key={p.id}
                    className="animate-sparkle-burst absolute"
                    style={
                      {
                        "--tx": p.tx,
                        "--ty": p.ty,
                        "--rot": p.rot,
                        color: p.color,
                      } as React.CSSProperties
                    }
                  >
                    {p.kind === "star" && (
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
                      </svg>
                    )}
                    {p.kind === "leaf" && (
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z" />
                      </svg>
                    )}
                    {p.kind === "dot" && (
                      <span
                        className="block h-3 w-3 rounded-full"
                        style={{ backgroundColor: p.color }}
                      />
                    )}
                  </span>
                ))}
              </div>

              {/* Layer 2 Celebration Confetti & Green Leaves (12 particles) */}
              {celebrationPhase === "cheering" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 flex items-center justify-center"
                >
                  {CELEBRATION_CONFETTI.map((c, idx) => (
                    <span
                      key={idx}
                      className="animate-confetti-burst absolute"
                      style={
                        {
                          "--tx": c.tx,
                          "--ty": c.ty,
                          "--rot": c.rot,
                          "--pdelay": c.delay,
                          color: c.color,
                        } as React.CSSProperties
                      }
                    >
                      {c.kind === "star" && (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M12 2l2.6 6.4L21 11l-6.4 2.6L12 20l-2.6-6.4L3 11l6.4-2.6L12 2z" />
                        </svg>
                      )}
                      {c.kind === "leaf" && (
                        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8Z" />
                        </svg>
                      )}
                      {c.kind === "rect" && (
                        <span
                          className="block h-3 w-2 rounded-xs"
                          style={{ backgroundColor: c.color }}
                        />
                      )}
                    </span>
                  ))}
                </div>
              )}

              {/* Interactive Mascot (Tap & Pet preserved!) */}
              <button
                type="button"
                onClick={handleTapMascot}
                aria-label={`Chạm vào bạn Mầm Xu của ${activeChild.name}`}
                className={`relative cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${mascotMotionClass}`}
              >
                <MamXuMascot
                  size="hero"
                  stage={mascotStage}
                  variant={activeChild.mascotVariant}
                  celebrating={celebrationPhase === "cheering"}
                />
              </button>

              {/* Layer 2 — Sparkling Gift Box beside Mascot (waiting or shaking open) */}
              {(hasWaitingGift || celebrationPhase === "shaking") && (
                <button
                  type="button"
                  onClick={handleOpenGift}
                  disabled={celebrationPhase !== "idle"}
                  aria-label={`Mở hộp quà thưởng ${unclaimedTotalCoins > 0 ? `+${unclaimedTotalCoins} xu` : ""}`}
                  className={`absolute -right-14 bottom-2 z-20 flex cursor-pointer flex-col items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
                    celebrationPhase === "shaking" ? "animate-gift-open" : "animate-gift-bob"
                  }`}
                >
                  {/* Soft golden aura */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-2 rounded-full bg-[#FDE047]/45 blur-md"
                  />
                  {/* Custom crisp sparkling Gift Box SVG */}
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl bg-white/90 shadow-md ring-2 ring-[#F59E0B]/70">
                    <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
                      <defs>
                        <linearGradient id="giftBox" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#FBBF24" />
                          <stop offset="100%" stopColor="#F59E0B" />
                        </linearGradient>
                      </defs>
                      {/* Ribbon bow */}
                      <path
                        d="M32 20 C24 10 14 14 18 22 C22 26 28 24 32 20 Z"
                        fill="#46B11D"
                      />
                      <path
                        d="M32 20 C40 10 50 14 46 22 C42 26 36 24 32 20 Z"
                        fill="#65C93B"
                      />
                      {/* Lid */}
                      <rect x="10" y="20" width="44" height="10" rx="4" fill="#FDE047" />
                      {/* Box base */}
                      <rect x="13" y="30" width="38" height="24" rx="5" fill="url(#giftBox)" />
                      {/* Vertical green ribbon */}
                      <rect x="28" y="20" width="8" height="34" fill="#46B11D" />
                      {/* Sparkle stars */}
                      <circle cx="52" cy="14" r="2.6" fill="#F59E0B" />
                      <circle cx="12" cy="12" r="2" fill="#46B11D" />
                    </svg>
                  </div>
                  <span className="relative -mt-2 inline-flex items-center rounded-full bg-[#EA580C] px-2.5 py-0.5 text-xs font-bold tabular-nums text-white shadow-xs ring-2 ring-white">
                    {unclaimedTotalCoins > 0 ? `+${unclaimedTotalCoins} xu` : "Mở quà!"}
                  </span>
                </button>
              )}

              {/* Layer 2 Beat 2 — Curved Flying Golden Coins */}
              {celebrationPhase === "flying" && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-6 bottom-8 z-30"
                >
                  {FLYING_COINS.map((coin, idx) => (
                    <span
                      key={idx}
                      className="animate-coin-fly absolute flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-[#FDE047] to-[#F59E0B] text-[#92400E] shadow-md"
                      style={
                        {
                          "--cx": coin.cx,
                          "--cy": coin.cy,
                          "--cdelay": coin.delay,
                        } as React.CSSProperties
                      }
                    >
                      <Coins className="h-4 w-4" />
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Daily Reward Pill beneath Mascot's feet (13px) — strictly uses dailyBonusCoins from config */}
            {todoCount > 0 ? (
              <div className="relative z-10 mt-1 inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/90 px-3.5 py-1 text-[13px] font-medium leading-snug tabular-nums text-amber-800 shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                <span>
                  {hasRemainingResp && dailyBonusCoins > 0
                    ? `Xong hết hôm nay nhận thêm +${dailyBonusCoins} xu`
                    : !hasRemainingResp && remainingExtraCoins > 0
                      ? `Còn ${remainingExtraTasks.length} việc kiếm thêm (+${remainingExtraCoins} xu)`
                      : `Còn ${todoCount} việc hôm nay để giữ chuỗi`}
                </span>
              </div>
            ) : childTasks.length === 0 && upcomingCount > 0 ? (
              <div className="relative z-10 mt-1 inline-flex items-center gap-1.5 rounded-full border border-sky-200/90 bg-sky-50/95 px-3.5 py-1 text-[13px] font-medium leading-snug tabular-nums text-[#0369A1] shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                <span>Sáng mai 06:00 mở {upcomingCount} nhiệm vụ mới!</span>
              </div>
            ) : (
              <div className="relative z-10 mt-1 inline-flex items-center gap-1.5 rounded-full border border-[#BFE2A8] bg-[#EBF7E3]/95 px-3.5 py-1 text-[13px] font-medium leading-snug tabular-nums text-[#2F7D12] shadow-2xs">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#46B11D]" />
                <span>
                  {dailyBonusCoins > 0
                    ? `Đã xong hết việc hôm nay (+${dailyBonusCoins} xu)`
                    : "Đã xong hết việc hôm nay!"}
                </span>
              </div>
            )}
            </div>
          </section>

          {/* Bottom Action Dock: Compact Goal Bar (with Shimmer) + Single Primary CTA */}
          <div className="shrink-0 space-y-2.5">
            {/* Compact Goal Bar — Tapping opens "Kho ước mơ của con" */}
            <button
              type="button"
              onClick={() => setIsWishlistOpen(true)}
              className={`moss-hero-card group flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-white shadow-sm transition-all active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D] ${
                goalShimmerBoost ? "ring-2 ring-[#FDE047]/80" : ""
              }`}
            >
              {primaryGoal ? (
                <>
                  <div className="h-11 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F5F1E6] p-0.5 shadow-2xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryGoal.imageUrl}
                      alt={primaryGoal.title}
                      className="h-full w-full rounded-lg object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-[15px] font-bold leading-snug text-white">
                        {primaryGoal.title}
                      </p>
                      <span className="shrink-0 text-[13px] font-semibold tabular-nums text-[#B9E69E]">
                        {progressPercent}%
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2.5">
                      <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-white/20">
                        <div
                          className="relative h-full overflow-hidden rounded-full bg-[#46B11D] transition-all duration-700 ease-out"
                          style={{ width: `${Math.max(progressPercent, 6)}%` }}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/70 to-transparent ${
                              goalShimmerBoost
                                ? "animate-shimmer-boost"
                                : "animate-progress-shimmer"
                            }`}
                          />
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-normal tabular-nums text-[#D7E9CC]">
                        {animatedCoins}/{primaryGoal.targetCoins} xu
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/12 text-[#B9E69E]">
                    <Gift className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-white">Chọn mục tiêu ước mơ</p>
                    <p className="text-xs font-normal text-[#CBE4BC]">
                      Chạm để mở kho ước mơ của {activeChild.name}
                    </p>
                  </div>
                </>
              )}

              <ArrowRight className="h-4 w-4 shrink-0 text-[#B9E69E] transition-transform group-hover:translate-x-0.5" />
            </button>

            {/* Single Clean Primary CTA: "Thực hiện nhiệm vụ" (17px bold) */}
            <Link
              href="/tasks"
              className="animate-cta-pulse relative flex min-h-[54px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#46B11D] px-5 text-[17px] font-bold text-white transition-transform hover:bg-[#3DA118] active:translate-y-[2px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D] focus-visible:ring-offset-2"
            >
              <span>
                {childTasks.length === 0 && upcomingCount > 0
                  ? "Xem nhiệm vụ ngày mai"
                  : "Thực hiện nhiệm vụ"}
              </span>
              {todoCount > 0 && (
                <span className="animate-badge-hop relative inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-[#F59E0B] px-1.5 text-[13px] font-bold tabular-nums text-white shadow-xs ring-2 ring-white/45">
                  {todoCount}
                </span>
              )}
            </Link>
          </div>
        </main>
      )}

      {/* ================= TAB 2: LỘ TRÌNH ================= */}
      {activeTab === "lo_trinh" && (
        <main className="px-4 pt-2">
          <MilestonePathView
            goals={childGoals}
            balanceCoins={effectiveDisplayBalance}
            childName={activeChild.name}
            mascotVariant={activeChild.mascotVariant}
            onOpenWishlist={() => setIsWishlistOpen(true)}
          />
        </main>
      )}

      {/* Cheerful Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-up fixed bottom-22 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-[390px] items-center gap-2.5 rounded-2xl bg-[#1E3D13] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <Sparkles className="h-5 w-5 shrink-0 text-[#F59E0B]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Minimalist 2-Tab Bottom Navigation: Trang chủ & Lộ trình */}
      <nav
        aria-label="Điều hướng chính của bé"
        className={`${
          activeTab === "trang_chu"
            ? "shrink-0"
            : "fixed bottom-0 left-1/2 z-30 w-full max-w-[430px] -translate-x-1/2"
        } border-t border-[#E5ECE0] bg-white/95 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md`}
      >
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => switchHomeTab("trang_chu")}
            aria-current={activeTab === "trang_chu" ? "page" : undefined}
            className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 text-[15px] transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
              activeTab === "trang_chu"
                ? "bg-[#EBF7E3] font-semibold text-[#1E3D13] ring-1 ring-[#BFE2A8]"
                : "font-medium text-[#64748B] hover:bg-[#F4F8F0] hover:text-[#1E3D13]"
            }`}
          >
            <Sprout
              className={`h-5 w-5 ${
                activeTab === "trang_chu" ? "text-[#46B11D]" : "text-[#7A8C72]"
              }`}
            />
            <span>Trang chủ</span>
          </button>

          <button
            type="button"
            onClick={() => switchHomeTab("lo_trinh")}
            aria-current={activeTab === "lo_trinh" ? "page" : undefined}
            className={`flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-2xl px-4 text-[15px] transition-all active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
              activeTab === "lo_trinh"
                ? "bg-[#EBF7E3] font-semibold text-[#1E3D13] ring-1 ring-[#BFE2A8]"
                : "font-medium text-[#64748B] hover:bg-[#F4F8F0] hover:text-[#1E3D13]"
            }`}
          >
            <Map
              className={`h-5 w-5 ${
                activeTab === "lo_trinh" ? "text-[#46B11D]" : "text-[#7A8C72]"
              }`}
            />
            <span>Lộ trình</span>
          </button>
        </div>
      </nav>

      {/* Child Wishlist Drawer ("Kho ước mơ của con") */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        childName={activeChild.name}
        balanceCoins={effectiveDisplayBalance}
        goals={childGoals}
        onClose={() => setIsWishlistOpen(false)}
        onPinPrimary={(goalId) => {
          setPrimaryGoal(goalId);
          setToastMessage("Đã chọn món này để dành mua trước!");
        }}
        onProposeGoal={(input) => {
          proposeGoal({ childId: activeChild.id, ...input });
          setToastMessage("Đã gửi món con thích cho bố mẹ xem rồi nhé!");
        }}
        onCancelProposal={(goalId) => {
          rejectGoalProposal(goalId);
          setToastMessage("Đã hủy đề xuất ước mơ.");
        }}
      />

      {/* Parent PIN Modal */}
      <PinModal
        isOpen={isPinOpen}
        expectedPin={state.parentPin}
        onClose={() => setIsPinOpen(false)}
        onSuccess={handleParentUnlocked}
      />
    </div>
  );
}
