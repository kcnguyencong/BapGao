"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Lock } from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";
import { useAppStore } from "@/context/AppStoreContext";
import { ParentDashboard } from "@/components/ParentDashboard";
import { PinModal } from "@/components/PinModal";

export default function ParentPage() {
  const router = useRouter();
  const { state, isHydrated } = useAppStore();
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [checkedSession, setCheckedSession] = useState(false);

  useEffect(() => {
    try {
      const flag = window.sessionStorage.getItem(APP_CONFIG.parentSessionKey);
      if (flag === "1") {
        setIsUnlocked(true);
      }
    } catch {
      // Ignore sessionStorage errors
    } finally {
      setCheckedSession(true);
    }
  }, []);

  if (!isHydrated || !checkedSession) {
    return (
      <main className="min-h-dvh bg-[#F7F9F4] px-4 py-6 safe-top">
        <div className="h-12 animate-pulse rounded-2xl bg-[#E5ECE0]" />
        <div className="mt-4 h-12 animate-pulse rounded-2xl bg-[#EDF3E8]" />
        <div className="mt-6 space-y-3">
          <div className="h-32 animate-pulse rounded-3xl bg-white" />
          <div className="h-32 animate-pulse rounded-3xl bg-white" />
        </div>
      </main>
    );
  }

  if (!isUnlocked) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F9F4] px-6 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="mt-4 text-lg font-extrabold text-[#1E3D13]">Khu vực dành cho Bố Mẹ</h1>
        <p className="mt-1 text-sm text-[#5C6E55]">
          Vui lòng nhập mã PIN 4 số để mở Góc Bố Mẹ.
        </p>

        <PinModal
          isOpen={true}
          expectedPin={state.parentPin}
          onClose={() => router.replace("/")}
          onSuccess={() => {
            try {
              window.sessionStorage.setItem(APP_CONFIG.parentSessionKey, "1");
            } catch {
              // Ignore
            }
            setIsUnlocked(true);
          }}
        />
      </main>
    );
  }

  return <ParentDashboard />;
}
