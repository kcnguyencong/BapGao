"use client";

import React, { useEffect, useState } from "react";
import { Award, Check, Flame, ShieldAlert } from "lucide-react";
import { RewardRulesConfig, StreakRewardRule } from "@/lib/types";

interface RewardRulesCardProps {
  rules: RewardRulesConfig;
  onSave: (updates: Partial<RewardRulesConfig>) => void;
  onNotice?: (message: string) => void;
}

export function RewardRulesCard({ rules, onSave, onNotice }: RewardRulesCardProps) {
  const [dailyBonusStr, setDailyBonusStr] = useState(String(rules.dailyBonusCoins));
  const [streakInputs, setStreakInputs] = useState<Record<number, string>>(() => {
    const map: Record<number, string> = {};
    for (const r of rules.streakRewards) {
      map[r.days] = String(r.bonusCoins);
    }
    return map;
  });
  const [penaltyEnabled, setPenaltyEnabled] = useState(rules.missedPenaltyEnabled);
  const [penaltyCoinsStr, setPenaltyCoinsStr] = useState(String(rules.missedPenaltyCoins));

  useEffect(() => {
    setDailyBonusStr(String(rules.dailyBonusCoins));
    const map: Record<number, string> = {};
    for (const r of rules.streakRewards) {
      map[r.days] = String(r.bonusCoins);
    }
    setStreakInputs(map);
    setPenaltyEnabled(rules.missedPenaltyEnabled);
    setPenaltyCoinsStr(String(rules.missedPenaltyCoins));
  }, [rules]);

  const parsedDaily = Math.max(0, Math.round(Number(dailyBonusStr) || 0));
  const parsedPenalty = Math.max(0, Math.round(Number(penaltyCoinsStr) || 0));
  const parsedStreaks: StreakRewardRule[] = rules.streakRewards.map((r) => ({
    days: r.days,
    bonusCoins: Math.max(0, Math.round(Number(streakInputs[r.days]) || 0)),
  }));

  const isDirty =
    parsedDaily !== rules.dailyBonusCoins ||
    penaltyEnabled !== rules.missedPenaltyEnabled ||
    parsedPenalty !== rules.missedPenaltyCoins ||
    parsedStreaks.some(
      (r, idx) => r.bonusCoins !== rules.streakRewards[idx]?.bonusCoins
    );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      dailyBonusCoins: parsedDaily,
      streakRewards: parsedStreaks,
      missedPenaltyEnabled: penaltyEnabled,
      missedPenaltyCoins: parsedPenalty,
    });
    onNotice?.("Đã lưu quy tắc thưởng & chuỗi ngày!");
  };

  return (
    <section
      aria-label="Quy tắc thưởng và chuỗi ngày"
      className="rounded-3xl border border-[#CBE5B9] bg-white p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EBF7E3] text-[#46B11D]">
            <Award className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <h2 className="text-sm font-bold text-[#1E3D13]">
              Quy tắc thưởng &amp; chuỗi ngày
            </h2>
            <p className="text-[11px] font-normal text-[#64748B]">
              Áp dụng cho nhóm Việc trách nhiệm (chốt mỗi sáng 06:00)
            </p>
          </div>
        </div>
      </div>

      <form onSubmit={handleSave} className="mt-3.5 space-y-3.5">
        {/* 1. Daily Bonus for Completing All Responsibility Tasks */}
        <div className="flex items-center justify-between gap-2.5 rounded-2xl bg-[#FAFDF8] px-3 py-2.5">
          <label
            htmlFor="rule-daily-bonus"
            className="min-w-0 flex-1 text-xs font-semibold leading-snug text-[#1E3D13]"
          >
            Thưởng xong hết Việc trách nhiệm hôm nay
          </label>
          <div className="flex shrink-0 items-center gap-1.5">
            <input
              id="rule-daily-bonus"
              type="number"
              min={0}
              inputMode="numeric"
              value={dailyBonusStr}
              onChange={(e) => setDailyBonusStr(e.target.value)}
              className="min-h-[38px] w-18 rounded-xl border border-[#D4E0CC] bg-white px-2.5 text-center text-sm font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
            />
            <span className="text-xs font-semibold text-[#64748B]">xu</span>
          </div>
        </div>

        {/* 2. Streak Milestone Rewards (7 / 14 / 30 days) */}
        <div className="rounded-2xl bg-[#FAFDF8] px-3 py-2.5">
          <p className="flex items-center gap-1 text-xs font-semibold text-[#1E3D13]">
            <Flame className="h-3.5 w-3.5 text-[#EA580C]" />
            <span>Thưởng mốc chuỗi Streak</span>
          </p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {rules.streakRewards.map((rule) => (
              <div
                key={rule.days}
                className="rounded-xl border border-[#E5ECE0] bg-white p-2 text-center"
              >
                <label
                  htmlFor={`rule-streak-${rule.days}`}
                  className="block text-[11px] font-semibold text-[#EA580C]"
                >
                  {rule.days} ngày
                </label>
                <div className="mt-1 flex items-center justify-center gap-1">
                  <input
                    id={`rule-streak-${rule.days}`}
                    type="number"
                    min={0}
                    inputMode="numeric"
                    value={streakInputs[rule.days] ?? String(rule.bonusCoins)}
                    onChange={(e) =>
                      setStreakInputs((prev) => ({
                        ...prev,
                        [rule.days]: e.target.value,
                      }))
                    }
                    className="min-h-[34px] w-14 rounded-lg border border-[#D4E0CC] bg-[#FAFDF8] px-1.5 text-center text-sm font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                  />
                  <span className="text-[11px] font-medium text-[#64748B]">xu</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 3. Missed Responsibility Penalty Toggle + Penalty Coins Input */}
        <div className="rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 text-xs font-semibold leading-snug text-[#1E3D13]">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                <span>Trừ xu nếu bỏ sót Việc trách nhiệm trong ngày</span>
              </p>
              <p className="mt-0.5 text-[11px] font-normal text-[#64748B]">
                Không làm âm ví xu; bỏ qua nếu đang bật Đóng băng chuỗi
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={penaltyEnabled}
              aria-label="Bật hoặc tắt trừ xu khi bỏ sót Việc trách nhiệm"
              onClick={() => {
                const next = !penaltyEnabled;
                setPenaltyEnabled(next);
                onSave({
                  missedPenaltyEnabled: next,
                  missedPenaltyCoins: parsedPenalty,
                });
                onNotice?.(
                  next
                    ? `Đã bật trừ -${parsedPenalty} xu nếu bỏ sót Việc trách nhiệm.`
                    : "Đã tắt chế độ trừ xu khi bỏ sót việc."
                );
              }}
              className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                penaltyEnabled ? "bg-[#EA580C]" : "bg-[#D4E0CC]"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                  penaltyEnabled ? "translate-x-6" : "translate-x-1"
                }`}
              />
            </button>
          </div>

          {penaltyEnabled && (
            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E5ECE0] pt-2.5">
              <label
                htmlFor="rule-penalty-coins"
                className="text-xs font-medium text-[#4D6345]"
              >
                Số xu bị trừ mỗi ngày bỏ sót
              </label>
              <div className="flex shrink-0 items-center gap-1.5">
                <span className="text-xs font-bold text-rose-600">-</span>
                <input
                  id="rule-penalty-coins"
                  type="number"
                  min={1}
                  inputMode="numeric"
                  value={penaltyCoinsStr}
                  onChange={(e) => setPenaltyCoinsStr(e.target.value)}
                  className="min-h-[36px] w-16 rounded-xl border border-rose-200 bg-white px-2 text-center text-sm font-bold tabular-nums text-rose-700 focus:border-rose-500 focus:outline-none"
                />
                <span className="text-xs font-semibold text-[#64748B]">xu</span>
              </div>
            </div>
          )}
        </div>

        {isDirty && (
          <button
            type="submit"
            className="flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#46B11D] px-4 text-xs font-bold text-white shadow-[0_2px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>Lưu quy tắc thưởng &amp; chuỗi</span>
          </button>
        )}
      </form>
    </section>
  );
}
