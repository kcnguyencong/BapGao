"use client";

import React, { useEffect, useState } from "react";
import { Clock, Gift, Pin, Plus, Sparkles, Trash2, Trophy, X } from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";
import { GoalItem } from "@/lib/types";
import { formatCoins } from "@/lib/utils";

interface WishlistDrawerProps {
  isOpen: boolean;
  childName: string;
  balanceCoins: number;
  goals: GoalItem[];
  onClose: () => void;
  onPinPrimary: (goalId: string) => void;
  onProposeGoal: (input: { title: string; imageUrl: string }) => void;
  onCancelProposal: (goalId: string) => void;
}

export function WishlistDrawer({
  isOpen,
  childName,
  balanceCoins,
  goals,
  onClose,
  onPinPrimary,
  onProposeGoal,
  onCancelProposal,
}: WishlistDrawerProps) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState("");
  const [imageUrl, setImageUrl] = useState<string>(APP_CONFIG.presetGoalImages[0].url);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setShowAddForm(false);
      setTitle("");
      setImageUrl(APP_CONFIG.presetGoalImages[0].url);
      setFormError(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const primaryGoal = goals.find((g) => g.status === "active" && g.isPrimary);
  const otherActiveGoals = goals.filter((g) => g.status === "active" && !g.isPrimary);
  const pendingGoals = goals.filter((g) => g.status === "pending_approval");
  const purchasedGoals = goals.filter((g) => g.status === "purchased");

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError("Con hãy nhập tên món đồ con thích nhé!");
      return;
    }
    onProposeGoal({ title: title.trim(), imageUrl });
    setTitle("");
    setImageUrl(APP_CONFIG.presetGoalImages[0].url);
    setFormError(null);
    setShowAddForm(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1E3D13]/45 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wishlist-drawer-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[88dvh] w-full max-w-[430px] flex-col overflow-hidden rounded-t-3xl border border-[#E5ECE0] bg-[#F7F9F4] shadow-2xl sm:rounded-3xl">
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-[#E5ECE0] bg-white px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
              <Gift className="h-5 w-5" />
            </span>
            <div>
              <h2 id="wishlist-drawer-title" className="text-base font-bold text-[#1E3D13]">
                Kho ước mơ của {childName}
              </h2>
              <p className="text-xs font-normal tabular-nums text-[#64748B]">
                {childName} đang có {formatCoins(balanceCoins)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kho ước mơ"
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-[#F1F6EB] text-[#1E3D13] transition-colors hover:bg-[#E5ECE0] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4 safe-bottom">
          {/* Prominent Add Dream CTA or Form */}
          {!showAddForm ? (
            <button
              type="button"
              onClick={() => setShowAddForm(true)}
              className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#46B11D] px-4 py-2.5 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[2px] active:shadow-[0_1px_0_0_#2F8211] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]"
            >
              <Plus className="h-4.5 w-4.5" />
              <span>Thêm món con thích</span>
            </button>
          ) : (
            <form
              onSubmit={handleSubmitProposal}
              className="space-y-3 rounded-3xl border border-[#CBE5B9] bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#1E3D13]">Thêm món con thích</h3>
                <button
                  type="button"
                  onClick={() => {
                    setShowAddForm(false);
                    setFormError(null);
                  }}
                  className="cursor-pointer text-xs font-medium text-[#64748B] hover:text-[#1E3D13]"
                >
                  Đóng
                </button>
              </div>

              <div>
                <label
                  htmlFor="child-wish-title"
                  className="mb-1 block text-xs font-medium text-[#1E3D13]"
                >
                  Món đồ con thích *
                </label>
                <input
                  id="child-wish-title"
                  type="text"
                  value={title}
                  onChange={(e) => {
                    setTitle(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="VD: Truyện Doremon, Giày patin..."
                  className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-1.5 block text-xs font-medium text-[#1E3D13]">
                  Chọn hình minh họa
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {APP_CONFIG.presetGoalImages.map((preset) => {
                    const selected = imageUrl === preset.url;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setImageUrl(preset.url)}
                        className={`cursor-pointer overflow-hidden rounded-xl border-2 p-1 text-center transition-all focus:outline-none ${
                          selected
                            ? "border-[#46B11D] bg-[#EBF7E3]"
                            : "border-[#E5ECE0] bg-white hover:border-[#C7D7BC]"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={preset.url}
                          alt={preset.label}
                          className="h-11 w-full rounded-lg object-cover"
                        />
                        <span className="mt-1 block truncate text-xs font-medium text-[#1E3D13]">
                          {preset.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600" role="alert">
                  {formError}
                </p>
              )}

              <p className="text-xs font-normal text-[#64748B]">
                Món đồ này sẽ gửi bố mẹ xem và đặt số xu phù hợp nhé.
              </p>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="min-h-[44px] flex-1 cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white hover:bg-[#3A9616]"
                >
                  Gửi bố mẹ xem
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="min-h-[44px] cursor-pointer rounded-2xl border border-[#DCE6D5] px-4 text-sm font-medium text-[#64748B] hover:bg-[#F1F6EB]"
                >
                  Hủy
                </button>
              </div>
            </form>
          )}

          {/* 1. Primary Pinned Goal */}
          {primaryGoal && (
            <section className="space-y-2">
              <h3 className="px-0.5 text-xs font-semibold text-[#64748B]">
                Đang để dành mua
              </h3>
              <article className="rounded-3xl border-2 border-[#46B11D] bg-white p-3.5 shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#FAF6EE] p-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={primaryGoal.imageUrl}
                      alt={primaryGoal.title}
                      className="h-full w-full rounded-xl object-cover"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF7E3] px-2.5 py-0.5 text-xs font-medium text-[#2F7D12]">
                      <Pin className="h-3 w-3" />
                      <span>Đang ưu tiên</span>
                    </span>
                    <p className="mt-1 truncate text-base font-semibold leading-snug text-[#1E3D13]">
                      {primaryGoal.title}
                    </p>
                    <p className="mt-0.5 text-[13px] font-normal tabular-nums text-[#64748B]">
                      {balanceCoins >= primaryGoal.targetCoins ? (
                        <span className="font-medium text-[#2F7D12]">Đã đủ xu rồi nè!</span>
                      ) : (
                        <>
                          Cần {formatCoins(primaryGoal.targetCoins)} (còn thiếu{" "}
                          {formatCoins(primaryGoal.targetCoins - balanceCoins)})
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </article>
            </section>
          )}

          {/* 2. Other Approved Active Goals */}
          {otherActiveGoals.length > 0 && (
            <section className="space-y-2">
              <h3 className="px-0.5 text-xs font-semibold text-[#64748B]">
                Món khác con thích ({otherActiveGoals.length})
              </h3>
              <div className="space-y-2.5">
                {otherActiveGoals.map((goal) => {
                  const isEnough = balanceCoins >= goal.targetCoins;
                  const missing = Math.max(0, goal.targetCoins - balanceCoins);
                  return (
                    <article
                      key={goal.id}
                      className="rounded-3xl border border-[#E5ECE0] bg-white p-3.5 shadow-2xs"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-14 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#FAF6EE] p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={goal.imageUrl}
                            alt={goal.title}
                            className="h-full w-full rounded-xl object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[15px] font-semibold leading-snug text-[#1E3D13]">
                            {goal.title}
                          </p>
                          <p className="mt-0.5 text-[13px] font-normal tabular-nums text-[#64748B]">
                            {isEnough ? (
                              <span className="font-medium text-[#2F7D12]">
                                Đã đủ xu rồi nè!
                              </span>
                            ) : (
                              <>
                                Cần {formatCoins(goal.targetCoins)} (còn thiếu{" "}
                                {formatCoins(missing)})
                              </>
                            )}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => onPinPrimary(goal.id)}
                        className="mt-2.5 flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#CBE5B9] bg-[#F4FAF0] px-3 text-[13px] font-semibold text-[#2B6E11] transition-colors hover:bg-[#EBF7E3] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
                      >
                        <Pin className="h-3.5 w-3.5" />
                        <span>Chọn món này trước</span>
                      </button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* 3. Pending Approval Proposals */}
          {pendingGoals.length > 0 && (
            <section className="space-y-2">
              <h3 className="px-0.5 text-xs font-semibold text-[#64748B]">
                Đang chờ bố mẹ xem ({pendingGoals.length})
              </h3>
              <div className="space-y-2">
                {pendingGoals.map((goal) => (
                  <article
                    key={goal.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#F5DE9B] bg-[#FFFDF5] p-3"
                  >
                    <div className="h-12 w-14 shrink-0 overflow-hidden rounded-xl bg-[#FAF6EE] p-0.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={goal.imageUrl}
                        alt={goal.title}
                        className="h-full w-full rounded-lg object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-semibold text-[#1E3D13]">
                        {goal.title}
                      </p>
                      <span className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-[#B45309]">
                        <Clock className="h-3.5 w-3.5" />
                        <span>Đang chờ bố mẹ đặt xu</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onCancelProposal(goal.id)}
                      aria-label={`Hủy đề xuất ${goal.title}`}
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#94A3B8] hover:bg-white hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </article>
                ))}
              </div>
            </section>
          )}

          {/* 4. Purchased / Achieved Goals */}
          {purchasedGoals.length > 0 && (
            <section className="space-y-2">
              <h3 className="flex items-center gap-1.5 px-0.5 text-xs font-semibold text-[#64748B]">
                <Trophy className="h-3.5 w-3.5 text-[#F59E0B]" />
                <span>Đã đạt được ({purchasedGoals.length})</span>
              </h3>
              <div className="space-y-2">
                {purchasedGoals.map((goal) => (
                  <div
                    key={goal.id}
                    className="flex items-center gap-3 rounded-2xl border border-[#CDE6BE] bg-[#F1F9EC] p-2.5"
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
                    <Sparkles className="h-4 w-4 shrink-0 text-[#46B11D]" />
                  </div>
                ))}
              </div>
            </section>
          )}

          {!primaryGoal &&
            otherActiveGoals.length === 0 &&
            pendingGoals.length === 0 &&
            purchasedGoals.length === 0 && (
              <div className="rounded-3xl border border-dashed border-[#D6E2CE] bg-white p-6 text-center">
                <p className="text-sm font-semibold text-[#1E3D13]">Kho ước mơ đang trống</p>
                <p className="mt-1 text-xs font-normal text-[#64748B]">
                  Bấm nút &ldquo;Thêm món con thích&rdquo; phía trên để chọn món đồ nhé!
                </p>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
