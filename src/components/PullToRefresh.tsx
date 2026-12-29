"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Check, RefreshCw, WifiOff } from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";

type PtrPhase = "idle" | "pulling" | "ready" | "refreshing" | "updating" | "done" | "offline";

const PULL_THRESHOLD = 62;
const MAX_PULL = 96;
const DEADZONE = 8;

function isInsideIgnoredArea(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (
    target.closest(
      '[role="dialog"], [aria-modal="true"], [data-ptr-ignore="true"], input, textarea, select'
    )
  ) {
    return true;
  }
  return false;
}

function hasScrolledAncestor(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  let el: HTMLElement | null = target;
  while (el && el !== document.body && el !== document.documentElement) {
    const style = window.getComputedStyle(el);
    const overflowY = style.overflowY;
    const isScrollable =
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      el.scrollHeight > el.clientHeight + 2;
    if (isScrollable && el.scrollTop > 1) {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function isAtPageTop(): boolean {
  if (typeof window === "undefined") return true;
  const scrollY =
    window.scrollY ||
    document.documentElement.scrollTop ||
    document.body.scrollTop ||
    0;
  return scrollY <= 1;
}

export function PullToRefresh({ children }: { children: React.ReactNode }) {
  const { syncNow, isCloudConfigured } = useAppStore();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const initialBuildIdRef = useRef<string | null>(null);
  const phaseRef = useRef<PtrPhase>("idle");
  const pullDistanceRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const gestureLockRef = useRef<"none" | "vertical_pull" | "ignored">("none");
  const resetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [phase, setPhase] = useState<PtrPhase>("idle");
  const [pullDistance, setPullDistance] = useState(0);

  const updatePhase = useCallback((next: PtrPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const updatePull = useCallback((dist: number) => {
    pullDistanceRef.current = dist;
    setPullDistance(dist);
  }, []);

  // Capture initial deployment buildId once on mount so we can detect new Vercel deploys
  useEffect(() => {
    let active = true;
    fetch("/api/sync/status", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { buildId?: string } | null) => {
        if (active && data?.buildId) {
          initialBuildIdRef.current = data.buildId;
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  const performRefresh = useCallback(async () => {
    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      updatePhase("offline");
      updatePull(52);
      resetTimerRef.current = setTimeout(() => {
        updatePhase("idle");
        updatePull(0);
      }, 1100);
      return;
    }

    updatePhase("refreshing");
    updatePull(52);

    const startedAt = Date.now();
    let hasNewDeployment = false;

    try {
      // 1. Pull/push latest family data from Neon Postgres
      const syncPromise = isCloudConfigured
        ? syncNow().catch(() => ({ ok: false }))
        : Promise.resolve({ ok: true });

      // 2. Check Service Worker for updates
      const swPromise =
        typeof navigator !== "undefined" && "serviceWorker" in navigator
          ? navigator.serviceWorker
              .getRegistration()
              .then(async (reg) => {
                if (!reg) return false;
                await reg.update().catch(() => {});
                return Boolean(reg.waiting || reg.installing);
              })
              .catch(() => false)
          : Promise.resolve(false);

      // 3. Check if Vercel deployed a newer buildId than the currently loaded page
      const buildCheckPromise = fetch("/api/sync/status", { cache: "no-store" })
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { buildId?: string } | null) => {
          const remoteId = data?.buildId;
          if (!remoteId) return false;
          if (!initialBuildIdRef.current) {
            initialBuildIdRef.current = remoteId;
            return false;
          }
          return remoteId !== "local" && remoteId !== initialBuildIdRef.current;
        })
        .catch(() => false);

      const [, swHasUpdate, buildChanged] = await Promise.all([
        syncPromise,
        swPromise,
        buildCheckPromise,
      ]);

      hasNewDeployment = Boolean(swHasUpdate || buildChanged);
    } catch {
      // Keep UX smooth even if a check fails
    }

    // Ensure spinner stays visible briefly so feedback feels intentional
    const elapsed = Date.now() - startedAt;
    if (elapsed < 450) {
      await new Promise((resolve) => setTimeout(resolve, 450 - elapsed));
    }

    if (hasNewDeployment) {
      updatePhase("updating");
      resetTimerRef.current = setTimeout(() => {
        window.location.reload();
      }, 450);
      return;
    }

    updatePhase("done");
    resetTimerRef.current = setTimeout(() => {
      updatePhase("idle");
      updatePull(0);
    }, 800);
  }, [isCloudConfigured, syncNow, updatePhase, updatePull]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (
        phaseRef.current === "refreshing" ||
        phaseRef.current === "updating" ||
        e.touches.length !== 1
      ) {
        gestureLockRef.current = "ignored";
        return;
      }

      if (
        !isAtPageTop() ||
        isInsideIgnoredArea(e.target) ||
        hasScrolledAncestor(e.target)
      ) {
        gestureLockRef.current = "ignored";
        return;
      }

      touchStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
      };
      gestureLockRef.current = "none";
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (gestureLockRef.current === "ignored" || !touchStartRef.current) return;
      if (e.touches.length !== 1) {
        gestureLockRef.current = "ignored";
        updatePull(0);
        updatePhase("idle");
        return;
      }

      const dx = e.touches[0].clientX - touchStartRef.current.x;
      const dy = e.touches[0].clientY - touchStartRef.current.y;

      if (gestureLockRef.current === "none") {
        if (Math.abs(dx) < DEADZONE && Math.abs(dy) < DEADZONE) return;

        // Abort if swiping horizontally (e.g. Lộ trình goal carousel) or scrolling down
        if (dy <= 0 || Math.abs(dx) > Math.abs(dy) * 1.1 || !isAtPageTop()) {
          gestureLockRef.current = "ignored";
          return;
        }
        gestureLockRef.current = "vertical_pull";
      }

      if (gestureLockRef.current === "vertical_pull") {
        if (dy <= 0) {
          updatePull(0);
          updatePhase("idle");
          return;
        }

        // Prevent iOS Safari rubber-band bounce while actively pulling down
        if (e.cancelable) {
          e.preventDefault();
        }

        const damped = Math.min(MAX_PULL, Math.round((dy - DEADZONE) * 0.48));
        const safeDist = Math.max(0, damped);
        updatePull(safeDist);
        updatePhase(safeDist >= PULL_THRESHOLD ? "ready" : "pulling");
      }
    };

    const handleTouchEnd = () => {
      if (gestureLockRef.current === "vertical_pull") {
        if (pullDistanceRef.current >= PULL_THRESHOLD) {
          if (typeof navigator !== "undefined" && "vibrate" in navigator) {
            try {
              navigator.vibrate(10);
            } catch {
              // Ignore vibration restrictions
            }
          }
          void performRefresh();
        } else {
          updatePull(0);
          updatePhase("idle");
        }
      }
      touchStartRef.current = null;
      gestureLockRef.current = "none";
    };

    el.addEventListener("touchstart", handleTouchStart, { passive: true });
    el.addEventListener("touchmove", handleTouchMove, { passive: false });
    el.addEventListener("touchend", handleTouchEnd, { passive: true });
    el.addEventListener("touchcancel", handleTouchEnd, { passive: true });

    return () => {
      el.removeEventListener("touchstart", handleTouchStart);
      el.removeEventListener("touchmove", handleTouchMove);
      el.removeEventListener("touchend", handleTouchEnd);
      el.removeEventListener("touchcancel", handleTouchEnd);
    };
  }, [performRefresh, updatePhase, updatePull]);

  const showIndicator = phase !== "idle" && (pullDistance > 6 || phase !== "pulling");
  const isSpinning = phase === "refreshing" || phase === "updating";
  const progressRatio = Math.min(1, pullDistance / PULL_THRESHOLD);
  const indicatorOffset = Math.min(pullDistance, 74);

  // IMPORTANT: Only apply transform when actively dragging, never at rest (preserves fixed children)
  const contentShift =
    phase === "pulling" || phase === "ready" ? Math.round(pullDistance * 0.34) : 0;

  return (
    <div ref={containerRef} className="relative min-h-dvh w-full">
      {/* Floating iOS-style Pull-to-Refresh Pill Indicator */}
      <div
        aria-live="polite"
        aria-hidden={!showIndicator}
        className="pointer-events-none fixed inset-x-0 z-50 flex justify-center"
        style={{
          top: "max(0.65rem, env(safe-area-inset-top))",
          opacity: showIndicator ? Math.min(1, 0.35 + progressRatio * 0.65) : 0,
          transform: `translateY(${showIndicator ? Math.max(0, indicatorOffset - 42) : -48}px)`,
          transition:
            phase === "pulling" || phase === "ready"
              ? "opacity 120ms ease-out"
              : "transform 240ms cubic-bezier(0.22, 1, 0.36, 1), opacity 200ms ease-out",
        }}
      >
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-bold shadow-md backdrop-blur-md transition-colors ${
            phase === "done"
              ? "border-[#BFE2A8] bg-[#EBF7E3]/95 text-[#2F7D12]"
              : phase === "offline"
                ? "border-amber-200 bg-amber-50/95 text-amber-800"
                : phase === "ready" || isSpinning
                  ? "border-[#9CD67A] bg-white/95 text-[#1E3D13]"
                  : "border-[#DCE6D5] bg-white/92 text-[#4D6345]"
          }`}
        >
          {phase === "done" ? (
            <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-[#46B11D] text-white">
              <Check className="h-3 w-3" strokeWidth={3} />
            </span>
          ) : phase === "offline" ? (
            <WifiOff className="h-3.5 w-3.5 text-amber-600" />
          ) : (
            <RefreshCw
              className={`h-3.5 w-3.5 text-[#46B11D] ${isSpinning ? "animate-spin" : ""}`}
              style={
                !isSpinning
                  ? { transform: `rotate(${Math.round(progressRatio * 220)}deg)` }
                  : undefined
              }
            />
          )}
          <span className="whitespace-nowrap">
            {phase === "ready"
              ? "Thả tay để làm mới"
              : phase === "refreshing"
                ? "Đang đồng bộ..."
                : phase === "updating"
                  ? "Có bản mới, đang tải lại..."
                  : phase === "done"
                    ? "Đã cập nhật mới nhất!"
                    : phase === "offline"
                      ? "Đang ngoại tuyến"
                      : "Kéo xuống để làm mới"}
          </span>
        </div>
      </div>

      {/* App Content (subtle elastic pull offset only while dragging) */}
      <div
        style={
          contentShift > 0
            ? {
                transform: `translateY(${contentShift}px)`,
                willChange: "transform",
              }
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
