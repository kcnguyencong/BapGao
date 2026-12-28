"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  History,
  Minus,
  Plus,
  Upload,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";
import {
  AvatarId,
  ChildProfile,
  GoalItem,
  HistoryItem,
  MascotVariant,
  TaskFrequency,
  TaskItem,
  TaskType,
} from "@/lib/types";
import {
  getMascotVariantLabel,
  MASCOT_VARIANT_OPTIONS,
  normalizeMascotVariant,
} from "@/lib/mascotVariants";
import {
  compressImageFile,
  formatCoins,
  formatHistoryDate,
  formatVnd,
  getActiveDayKey,
  getTomorrowDateKey,
  isAfterSixAm,
} from "@/lib/utils";
import { AVATAR_OPTIONS, ChildAvatar } from "@/components/ChildAvatar";
import { MamXuMascot } from "@/components/MamXuMascot";
import { ParentModal } from "./ParentModal";

/* ============================================================================
 * 1. Child Add / Edit Modal
 * ============================================================================ */
interface ChildFormModalProps {
  isOpen: boolean;
  editingChild: ChildProfile | null;
  onClose: () => void;
  onSave: (payload: {
    editingId: string | null;
    name: string;
    avatar: AvatarId;
    mascotVariant: MascotVariant;
    coinToVndRate: number;
    initialCoins: number;
  }) => void;
}

export function ChildFormModal({
  isOpen,
  editingChild,
  onClose,
  onSave,
}: ChildFormModalProps) {
  const [name, setName] = useState("");
  const [avatar, setAvatar] = useState<AvatarId>("meo");
  const [mascotVariant, setMascotVariant] = useState<MascotVariant>("default");
  const [rateStr, setRateStr] = useState("1000");
  const [initialCoinsStr, setInitialCoinsStr] = useState("0");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingChild) {
      setName(editingChild.name);
      setAvatar(editingChild.avatar);
      setMascotVariant(normalizeMascotVariant(editingChild.mascotVariant));
      setRateStr(String(editingChild.coinToVndRate));
      setInitialCoinsStr(String(editingChild.balanceCoins));
    } else {
      setName("");
      setAvatar("meo");
      setMascotVariant("default");
      setRateStr(String(APP_CONFIG.defaultCoinToVndRate));
      setInitialCoinsStr("0");
    }
  }, [isOpen, editingChild]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Bố mẹ vui lòng nhập tên bé.");
      return;
    }
    const rate = Number(rateStr);
    if (!Number.isFinite(rate) || rate < 0) {
      setError("Giá trị quy đổi 1 xu phải lớn hơn hoặc bằng 0đ.");
      return;
    }
    const coins = Math.max(0, Math.round(Number(initialCoinsStr) || 0));
    onSave({
      editingId: editingChild ? editingChild.id : null,
      name: trimmed,
      avatar,
      mascotVariant,
      coinToVndRate: Math.round(rate),
      initialCoins: coins,
    });
    onClose();
  };

  return (
    <ParentModal
      isOpen={isOpen}
      title={editingChild ? `Sửa hồ sơ bé ${editingChild.name}` : "Thêm hồ sơ bé mới"}
      subtitle="Mỗi bé có hũ xu, chuỗi ngày và danh sách việc riêng"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="modal-child-name"
            className="mb-1 block text-xs font-semibold text-[#1E3D13]"
          >
            Tên gọi ở nhà *
          </label>
          <input
            id="modal-child-name"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="VD: Gạo, Bông, Sóc..."
            className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1E3D13]">
            Chọn hình đại diện
          </span>
          <div className="grid grid-cols-3 gap-2">
            {AVATAR_OPTIONS.map((opt) => {
              const selected = avatar === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAvatar(opt.id)}
                  className={`flex cursor-pointer items-center gap-2 rounded-2xl border p-2 text-left transition-all ${
                    selected
                      ? "border-[#46B11D] bg-[#EBF7E3]"
                      : "border-[#E5ECE0] bg-[#FAFDF8] hover:border-[#C7D7BC]"
                  }`}
                >
                  <ChildAvatar avatar={opt.id} size="xs" className="h-8 w-8" />
                  <span className="truncate text-xs font-semibold text-[#1E3D13]">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Zodiac Companion Picker (Default + 12 Vietnamese Zodiac Mascot Variants) */}
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1E3D13]">
              Bạn đồng hành theo tuổi
            </span>
            <span className="rounded-full bg-[#EBF7E3] px-2.5 py-0.5 text-[11px] font-bold text-[#2F7D12]">
              {getMascotVariantLabel(mascotVariant)}
            </span>
          </div>
          <div className="max-h-[236px] overflow-y-auto rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] p-2">
            <div className="grid grid-cols-3 gap-2">
              {MASCOT_VARIANT_OPTIONS.map((opt) => {
                const selected = mascotVariant === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMascotVariant(opt.id)}
                    className={`relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-1.5 py-2 text-center transition-all ${
                      selected
                        ? "border-[#46B11D] bg-[#EBF7E3] shadow-2xs ring-2 ring-[#46B11D]/25"
                        : "border-[#E5ECE0] bg-white hover:border-[#C7D7BC]"
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-[#46B11D] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                    <MamXuMascot
                      size="sm"
                      stage="sprout"
                      variant={opt.id}
                      className="!h-12 !w-12"
                    />
                    <span className="mt-1 line-clamp-1 text-[11px] font-bold leading-tight text-[#1E3D13]">
                      {opt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className={`grid gap-2.5 ${editingChild ? "grid-cols-1" : "grid-cols-2"}`}>
          <div>
            <label
              htmlFor="modal-child-rate"
              className="mb-1 block text-xs font-semibold text-[#1E3D13]"
            >
              Giá trị 1 xu (đồng)
            </label>
            <input
              id="modal-child-rate"
              type="number"
              min={100}
              step={100}
              inputMode="numeric"
              value={rateStr}
              onChange={(e) => {
                setRateStr(e.target.value);
                if (error) setError(null);
              }}
              className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3 text-base tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
            />
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {["500", "1000", "2000", "5000"].map((v) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => setRateStr(v)}
                  className={`min-h-[28px] cursor-pointer rounded-lg px-2 text-[11px] font-semibold tabular-nums ${
                    rateStr === v
                      ? "bg-[#1E3D13] text-white"
                      : "bg-[#F1F6EB] text-[#1E3D13] hover:bg-[#E5ECE0]"
                  }`}
                >
                  {Number(v).toLocaleString("vi-VN")}đ
                </button>
              ))}
            </div>
          </div>

          {!editingChild && (
            <div>
              <label
                htmlFor="modal-child-coins"
                className="mb-1 block text-xs font-semibold text-[#1E3D13]"
              >
                Số xu ban đầu
              </label>
              <input
                id="modal-child-coins"
                type="number"
                min={0}
                inputMode="numeric"
                value={initialCoinsStr}
                onChange={(e) => setInitialCoinsStr(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3 text-base tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
              />
            </div>
          )}
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] cursor-pointer rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#4D6345] hover:bg-[#F7F9F4]"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="min-h-[46px] cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
          >
            {editingChild ? "Lưu thay đổi" : "Lưu hồ sơ"}
          </button>
        </div>
      </form>
    </ParentModal>
  );
}

/* ============================================================================
 * 2. Task Add / Edit Modal (Supports multi-child assignment when adding)
 * ============================================================================ */
interface TaskFormModalProps {
  isOpen: boolean;
  editingTasks: TaskItem[] | null;
  childrenList: ChildProfile[];
  defaultChildId: string | null;
  defaultType?: TaskType;
  onClose: () => void;
  onSave: (payload: {
    editingIds: string[];
    childIds: string[];
    title: string;
    type: TaskType;
    rewardCoins: number;
    frequency: TaskFrequency;
    effectiveFromDate: string | null;
  }) => void;
}

export function TaskFormModal({
  isOpen,
  editingTasks,
  childrenList,
  defaultChildId,
  defaultType = "kiem_them",
  onClose,
  onSave,
}: TaskFormModalProps) {
  const isEditing = Boolean(editingTasks && editingTasks.length > 0);
  const primaryEditingTask = isEditing && editingTasks ? editingTasks[0] : null;
  const [childIds, setChildIds] = useState<string[]>([]);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<TaskType>("kiem_them");
  const [rewardStr, setRewardStr] = useState("5");
  const [frequency, setFrequency] = useState<TaskFrequency>("hang_ngay");
  const [applyTiming, setApplyTiming] = useState<"tomorrow" | "today">("tomorrow");
  const [error, setError] = useState<string | null>(null);

  const afterSix = isAfterSixAm();
  const activeDayKey = getActiveDayKey();
  const tomorrowKey = getTomorrowDateKey();

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const curActiveDay = getActiveDayKey();
    if (editingTasks && editingTasks.length > 0) {
      const first = editingTasks[0];
      setChildIds(Array.from(new Set(editingTasks.map((t) => t.childId))));
      setTitle(first.title);
      setType(first.type);
      setRewardStr(String(first.rewardCoins || 5));
      setFrequency(first.frequency);
      setApplyTiming(
        first.effectiveFromDate && first.effectiveFromDate > curActiveDay
          ? "tomorrow"
          : "today"
      );
    } else {
      const initial = defaultChildId
        ? [defaultChildId]
        : childrenList.map((c) => c.id);
      setChildIds(initial);
      setTitle("");
      setType(defaultType);
      setRewardStr("5");
      setFrequency("hang_ngay");
      setApplyTiming("tomorrow");
    }
  }, [isOpen, editingTasks, defaultChildId, defaultType, childrenList]);

  const toggleChild = (id: string) => {
    setChildIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (error) setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Bố mẹ vui lòng nhập tên công việc.");
      return;
    }
    if (childIds.length === 0) {
      setError("Vui lòng chọn ít nhất 1 bé để giao việc này.");
      return;
    }
    const reward = type === "kiem_them" ? Math.round(Number(rewardStr) || 0) : 0;
    if (type === "kiem_them" && reward < 1) {
      setError("Số xu thưởng phải từ 1 xu trở lên.");
      return;
    }
    let effectiveFromDate: string | null = primaryEditingTask?.effectiveFromDate ?? null;
    if (!isEditing) {
      if (afterSix) {
        if (type === "trach_nhiem") {
          effectiveFromDate = tomorrowKey;
        } else {
          effectiveFromDate = applyTiming === "today" ? activeDayKey : tomorrowKey;
        }
      } else {
        effectiveFromDate = null;
      }
    } else if (type === "kiem_them") {
      effectiveFromDate = applyTiming === "today" ? activeDayKey : tomorrowKey;
    }

    onSave({
      editingIds: editingTasks ? editingTasks.map((t) => t.id) : [],
      childIds,
      title: trimmed,
      type,
      rewardCoins: reward,
      frequency,
      effectiveFromDate,
    });
    onClose();
  };

  return (
    <ParentModal
      isOpen={isOpen}
      title={isEditing ? "Sửa công việc" : "Thêm việc nhà mới"}
      subtitle={
        isEditing
          ? "Chỉnh sửa nội dung, số xu, tần suất hoặc các bé được giao"
          : "Có thể giao cùng lúc cho nhiều bé trong nhà"
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#1E3D13]">
              Giao cho bé (chọn nhiều bé được)
            </span>
            {childrenList.length > 1 && (
              <button
                type="button"
                onClick={() =>
                  setChildIds(
                    childIds.length === childrenList.length
                      ? [childrenList[0].id]
                      : childrenList.map((c) => c.id)
                  )
                }
                className="cursor-pointer whitespace-nowrap text-xs font-semibold text-[#2B6E11] hover:underline"
              >
                {childIds.length === childrenList.length ? "Bỏ chọn bớt" : "Chọn tất cả"}
              </button>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {childrenList.map((c) => {
              const selected = childIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleChild(c.id)}
                  className={`inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full py-1 pr-3 pl-1.5 text-xs transition-all ${
                    selected
                      ? "bg-[#1E3D13] font-semibold text-white"
                      : "border border-[#DCE6D5] bg-[#F7F9F4] font-medium text-[#1E3D13]"
                  }`}
                >
                  <ChildAvatar avatar={c.avatar} size="xs" className="h-5 w-5 ring-0" />
                  <span>{c.name}</span>
                  {selected && <Check className="h-3.5 w-3.5 text-[#86EFAC]" />}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label
            htmlFor="modal-task-title"
            className="mb-1 block text-xs font-semibold text-[#1E3D13]"
          >
            Tên công việc *
          </label>
          <input
            id="modal-task-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="VD: Gấp quần áo gọn gàng"
            className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
          />
        </div>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1E3D13]">
            Loại công việc
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setType("trach_nhiem")}
              className={`min-h-[42px] cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-all ${
                type === "trach_nhiem"
                  ? "border-[#EA580C] bg-[#FFF1E6] text-[#C2410C]"
                  : "border-[#E5ECE0] bg-[#FAFDF8] text-[#4D6345]"
              }`}
            >
              Việc trách nhiệm (0 xu)
            </button>
            <button
              type="button"
              onClick={() => setType("kiem_them")}
              className={`min-h-[42px] cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-all ${
                type === "kiem_them"
                  ? "border-[#46B11D] bg-[#EBF7E3] text-[#2B6E11]"
                  : "border-[#E5ECE0] bg-[#FAFDF8] text-[#4D6345]"
              }`}
            >
              Việc kiếm thêm (+xu)
            </button>
          </div>
        </div>

        {type === "kiem_them" && (
          <div>
            <label
              htmlFor="modal-task-reward"
              className="mb-1 block text-xs font-semibold text-[#1E3D13]"
            >
              Thưởng bao nhiêu xu?
            </label>
            <div className="flex items-center gap-2">
              <input
                id="modal-task-reward"
                type="number"
                min={1}
                inputMode="numeric"
                value={rewardStr}
                onChange={(e) => setRewardStr(e.target.value)}
                className="min-h-[42px] w-24 rounded-xl border border-[#D4E0CC] bg-white px-3 text-base font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {["3", "5", "10", "15", "20"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setRewardStr(v)}
                    className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold tabular-nums ${
                      rewardStr === v
                        ? "bg-[#1E3D13] text-white"
                        : "bg-[#F1F6EB] text-[#1E3D13] hover:bg-[#E5ECE0]"
                    }`}
                  >
                    +{v} xu
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1E3D13]">
            Tần suất lặp lại
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "hang_ngay", label: "Hàng ngày" },
                { id: "cuoi_tuan", label: "Cuối tuần" },
                { id: "mot_lan", label: "Một lần" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFrequency(opt.id)}
                className={`min-h-[40px] cursor-pointer rounded-xl border text-xs font-semibold transition-all ${
                  frequency === opt.id
                    ? "border-[#1E3D13] bg-[#1E3D13] text-white"
                    : "border-[#E5ECE0] bg-[#FAFDF8] text-[#4D6345]"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Effective Date selector for Earn tasks (Ngày mai | Hôm nay) */}
        {type === "kiem_them" && (afterSix || Boolean(primaryEditingTask?.effectiveFromDate)) && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] px-3 py-2.5">
            <span className="text-xs font-semibold text-[#1E3D13]">Áp dụng từ:</span>
            <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#EBF2E5] p-0.5">
              <button
                type="button"
                onClick={() => setApplyTiming("tomorrow")}
                className={`min-h-[32px] cursor-pointer whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all ${
                  applyTiming === "tomorrow"
                    ? "bg-white text-[#1E3D13] shadow-2xs"
                    : "text-[#4D6345] hover:text-[#1E3D13]"
                }`}
              >
                Ngày mai
              </button>
              <button
                type="button"
                onClick={() => setApplyTiming("today")}
                className={`min-h-[32px] cursor-pointer whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all ${
                  applyTiming === "today"
                    ? "bg-[#46B11D] text-white shadow-2xs"
                    : "text-[#4D6345] hover:text-[#1E3D13]"
                }`}
              >
                Hôm nay
              </button>
            </div>
          </div>
        )}

        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] cursor-pointer rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#4D6345] hover:bg-[#F7F9F4]"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="min-h-[46px] cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
          >
            {isEditing ? "Lưu thay đổi" : "Lưu việc nhà"}
          </button>
        </div>

        {/* Friendly notice when adding a Responsibility task after 06:00 */}
        {!isEditing && afterSix && type === "trach_nhiem" && (
          <p className="rounded-xl bg-[#FFF8EB] px-3 py-2 text-center text-[11px] font-medium leading-relaxed text-[#92400E]">
            Việc trách nhiệm mới sẽ bắt đầu xuất hiện vào 06:00 sáng mai để bé không bị bất
            ngờ hôm nay.
          </p>
        )}
      </form>
    </ParentModal>
  );
}

/* ============================================================================
 * 3. Goal Add / Edit Modal
 * ============================================================================ */
interface GoalFormModalProps {
  isOpen: boolean;
  editingGoal: GoalItem | null;
  childrenList: ChildProfile[];
  defaultChildId: string;
  onClose: () => void;
  onSave: (payload: {
    editingId: string | null;
    childId: string;
    title: string;
    targetCoins: number;
    imageUrl: string;
    isPrimary: boolean;
  }) => void;
}

export function GoalFormModal({
  isOpen,
  editingGoal,
  childrenList,
  defaultChildId,
  onClose,
  onSave,
}: GoalFormModalProps) {
  const [childId, setChildId] = useState(defaultChildId);
  const [title, setTitle] = useState("");
  const [targetStr, setTargetStr] = useState("100");
  const [imageUrl, setImageUrl] = useState<string>(APP_CONFIG.presetGoalImages[0].url);
  const [isPrimary, setIsPrimary] = useState(true);
  const [isCompressing, setIsCompressing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingGoal) {
      setChildId(editingGoal.childId);
      setTitle(editingGoal.title);
      setTargetStr(String(editingGoal.targetCoins || 50));
      setImageUrl(editingGoal.imageUrl);
      setIsPrimary(editingGoal.isPrimary);
    } else {
      setChildId(defaultChildId);
      setTitle("");
      setTargetStr("100");
      setImageUrl(APP_CONFIG.presetGoalImages[0].url);
      setIsPrimary(true);
    }
  }, [isOpen, editingGoal, defaultChildId]);

  const owner = childrenList.find((c) => c.id === childId);
  const rate = owner?.coinToVndRate ?? APP_CONFIG.defaultCoinToVndRate;

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressing(true);
    setError(null);
    try {
      const dataUrl = await compressImageFile(file);
      setImageUrl(dataUrl);
    } catch {
      setError("Không thể tải ảnh này, bố mẹ thử chọn ảnh khác nhé.");
    } finally {
      setIsCompressing(false);
      e.target.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Bố mẹ vui lòng nhập tên món đồ.");
      return;
    }
    const target = Math.round(Number(targetStr) || 0);
    if (target < 1) {
      setError("Giá mục tiêu phải từ 1 xu trở lên.");
      return;
    }
    onSave({
      editingId: editingGoal ? editingGoal.id : null,
      childId,
      title: trimmed,
      targetCoins: target,
      imageUrl,
      isPrimary,
    });
    onClose();
  };

  return (
    <ParentModal
      isOpen={isOpen}
      title={editingGoal ? "Sửa ước mơ" : "Thêm ước mơ gợi ý"}
      subtitle="Mỗi bé chọn 1 mục tiêu ưu tiên hiển thị ở khu vườn chính"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1E3D13]">
            Dành cho bé
          </span>
          <div className="flex flex-wrap gap-1.5">
            {childrenList.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChildId(c.id)}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full py-1 pr-3 pl-1.5 text-xs ${
                  childId === c.id
                    ? "bg-[#1E3D13] font-semibold text-white"
                    : "border border-[#DCE6D5] bg-[#F7F9F4] font-medium text-[#1E3D13]"
                }`}
              >
                <ChildAvatar avatar={c.avatar} size="xs" className="h-5 w-5 ring-0" />
                <span>{c.name}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label
            htmlFor="modal-goal-title"
            className="mb-1 block text-xs font-semibold text-[#1E3D13]"
          >
            Tên món đồ *
          </label>
          <input
            id="modal-goal-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError(null);
            }}
            placeholder="VD: Bộ Lego thành phố"
            className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="modal-goal-target"
            className="mb-1 block text-xs font-semibold text-[#1E3D13]"
          >
            Giá mục tiêu (xu) *
          </label>
          <input
            id="modal-goal-target"
            type="number"
            min={1}
            inputMode="numeric"
            value={targetStr}
            onChange={(e) => setTargetStr(e.target.value)}
            className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
          />
          <p className="mt-1 text-xs font-normal tabular-nums text-[#64748B]">
            Tương đương ~{formatVnd(Number(targetStr) || 0, rate)}
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E3D13]">
          <input
            type="checkbox"
            checked={isPrimary}
            onChange={(e) => setIsPrimary(e.target.checked)}
            className="h-4 w-4 accent-[#46B11D]"
          />
          <span>Đặt làm mục tiêu ưu tiên hiển thị ở trang chủ của bé</span>
        </label>

        <div>
          <span className="mb-1.5 block text-xs font-semibold text-[#1E3D13]">
            Hình ảnh món đồ
          </span>
          <div className="grid grid-cols-4 gap-2">
            {APP_CONFIG.presetGoalImages.map((preset) => {
              const selected = imageUrl === preset.url;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setImageUrl(preset.url)}
                  className={`cursor-pointer overflow-hidden rounded-xl border-2 p-1 text-center transition-all ${
                    selected
                      ? "border-[#46B11D] bg-[#EBF7E3]"
                      : "border-[#E5ECE0] bg-white hover:border-[#C7D7BC]"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preset.url}
                    alt={preset.label}
                    className="h-12 w-full rounded-lg object-cover"
                  />
                  <span className="mt-1 block truncate text-[11px] font-medium text-[#1E3D13]">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center gap-2.5">
            <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4E0CC] bg-[#F7F9F4] px-3 py-1.5 text-xs font-medium text-[#1E3D13] hover:bg-[#EBF2E5]">
              <Upload className="h-3.5 w-3.5" />
              <span>{isCompressing ? "Đang xử lý ảnh..." : "Tải ảnh từ máy"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleUploadImage}
                className="sr-only"
              />
            </label>
            {imageUrl.startsWith("data:") && (
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl}
                  alt="Ảnh đã chọn"
                  className="h-9 w-11 rounded-lg border border-[#E5ECE0] object-cover"
                />
                <span className="text-xs font-medium text-[#2F7D12]">Đã chọn ảnh riêng</span>
              </div>
            )}
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] cursor-pointer rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#4D6345] hover:bg-[#F7F9F4]"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={isCompressing}
            className="min-h-[46px] cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px] disabled:opacity-50"
          >
            {editingGoal ? "Lưu thay đổi" : "Lưu ước mơ"}
          </button>
        </div>
      </form>
    </ParentModal>
  );
}

/* ============================================================================
 * 4. Approve Child Wishlist Proposal Modal ("Chốt giá xu & Duyệt")
 * ============================================================================ */
interface ApproveWishModalProps {
  goal: GoalItem | null;
  owner: ChildProfile | null;
  onClose: () => void;
  onApprove: (goalId: string, targetCoins: number, makePrimary: boolean) => void;
}

export function ApproveWishModal({
  goal,
  owner,
  onClose,
  onApprove,
}: ApproveWishModalProps) {
  const [priceStr, setPriceStr] = useState("50");
  const [makePrimary, setMakePrimary] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!goal) return;
    setPriceStr("50");
    setMakePrimary(false);
    setError(null);
  }, [goal]);

  const rate = owner?.coinToVndRate ?? APP_CONFIG.defaultCoinToVndRate;
  const priceNum = Number(priceStr) || 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goal) return;
    const clean = Math.round(priceNum);
    if (!Number.isFinite(clean) || clean < 1) {
      setError("Số xu cần đạt phải từ 1 xu trở lên.");
      return;
    }
    onApprove(goal.id, clean, makePrimary);
    onClose();
  };

  return (
    <ParentModal
      isOpen={Boolean(goal)}
      title="Chốt giá xu & Duyệt ước mơ"
      subtitle={owner ? `Đề xuất từ bé ${owner.name}` : undefined}
      onClose={onClose}
    >
      {goal && (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] p-3">
            <div className="h-14 w-16 shrink-0 overflow-hidden rounded-xl bg-[#FAF6EE] p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={goal.imageUrl}
                alt={goal.title}
                className="h-full w-full rounded-lg object-cover"
              />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[#64748B]">Món đồ bé muốn</p>
              <p className="truncate text-base font-bold text-[#1E3D13]">{goal.title}</p>
            </div>
          </div>

          <div>
            <label
              htmlFor="modal-wish-price"
              className="mb-1.5 block text-xs font-semibold text-[#1E3D13]"
            >
              Nhập số xu cần đạt *
            </label>
            <div className="flex items-center gap-2">
              <input
                id="modal-wish-price"
                type="number"
                min={1}
                inputMode="numeric"
                value={priceStr}
                onChange={(e) => {
                  setPriceStr(e.target.value);
                  if (error) setError(null);
                }}
                className="min-h-[44px] w-28 rounded-xl border border-[#D4E0CC] bg-white px-3 text-base font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {["30", "50", "100", "150"].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPriceStr(preset)}
                    className={`min-h-[36px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold tabular-nums ${
                      priceStr === preset
                        ? "bg-[#1E3D13] text-white"
                        : "bg-[#F1F6EB] text-[#1E3D13] hover:bg-[#E5ECE0]"
                    }`}
                  >
                    {preset} xu
                  </button>
                ))}
              </div>
            </div>
            <p className="mt-1.5 text-xs font-normal tabular-nums text-[#64748B]">
              Tương đương ~{formatVnd(priceNum, rate)}
            </p>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E3D13]">
            <input
              type="checkbox"
              checked={makePrimary}
              onChange={(e) => setMakePrimary(e.target.checked)}
              className="h-4 w-4 accent-[#46B11D]"
            />
            <span>Đặt ngay làm mục tiêu ưu tiên của bé</span>
          </label>

          {error && (
            <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
              {error}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[46px] cursor-pointer rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#4D6345] hover:bg-[#F7F9F4]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="min-h-[46px] cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
            >
              Chốt &amp; Duyệt
            </button>
          </div>
        </form>
      )}
    </ParentModal>
  );
}

/* ============================================================================
 * 5. Change Parent PIN Modal
 * ============================================================================ */
interface ChangePinModalProps {
  isOpen: boolean;
  isDefaultPin: boolean;
  onClose: () => void;
  onSubmitPin: (currentPin: string, newPin: string) => { ok: boolean; error?: string };
}

export function ChangePinModal({
  isOpen,
  isDefaultPin,
  onClose,
  onSubmitPin,
}: ChangePinModalProps) {
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [showDigits, setShowDigits] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setShowDigits(true);
    setError(null);
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cur = currentPin.replace(/\D/g, "").slice(0, 4);
    const next = newPin.replace(/\D/g, "").slice(0, 4);
    const conf = confirmPin.replace(/\D/g, "").slice(0, 4);

    if (cur.length !== 4) {
      setError(
        isDefaultPin
          ? `Vui lòng nhập đủ 4 số PIN hiện tại (mặc định: ${APP_CONFIG.defaultPin}).`
          : "Vui lòng nhập đủ 4 số mã PIN hiện tại."
      );
      return;
    }
    if (!/^\d{4}$/.test(next)) {
      setError("Mã PIN mới phải gồm đúng 4 chữ số.");
      return;
    }
    if (next !== conf) {
      setError("Mã PIN nhập lại chưa khớp.");
      return;
    }
    const res = onSubmitPin(cur, next);
    if (!res.ok) {
      setError(res.error || "Không thể đổi mã PIN.");
      return;
    }
    onClose();
  };

  return (
    <ParentModal
      isOpen={isOpen}
      title="Đổi mã PIN 4 số"
      subtitle={
        isDefaultPin
          ? `Mã PIN mặc định hiện tại là ${APP_CONFIG.defaultPin}`
          : "Nhập mã PIN hiện tại và mã PIN mới gồm 4 chữ số"
      }
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} autoComplete="off" className="space-y-4">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setShowDigits((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#F1F6EB] px-2.5 py-1 text-xs font-semibold text-[#1E3D13] hover:bg-[#E5ECE0]"
          >
            {showDigits ? (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                <span>Ẩn số</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>Hiện số</span>
              </>
            )}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <div>
            <label
              htmlFor="modal-pin-current"
              className="mb-1 block text-xs font-medium text-[#64748B]"
            >
              PIN hiện tại
            </label>
            <input
              id="modal-pin-current"
              name="mamxu_modal_pin_cur"
              type={showDigits ? "text" : "password"}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="off"
              data-lpignore="true"
              data-1p-ignore="true"
              maxLength={4}
              value={currentPin}
              onChange={(e) => {
                setCurrentPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (error) setError(null);
              }}
              placeholder={showDigits ? "1234" : "••••"}
              className="min-h-[46px] w-full rounded-xl border border-[#D4E0CC] px-2 text-center text-base font-bold tracking-[0.2em] tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="modal-pin-new"
              className="mb-1 block text-xs font-medium text-[#64748B]"
            >
              PIN mới
            </label>
            <input
              id="modal-pin-new"
              name="mamxu_modal_pin_new"
              type={showDigits ? "text" : "password"}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              maxLength={4}
              value={newPin}
              onChange={(e) => {
                setNewPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (error) setError(null);
              }}
              placeholder={showDigits ? "0000" : "••••"}
              className="min-h-[46px] w-full rounded-xl border border-[#D4E0CC] px-2 text-center text-base font-bold tracking-[0.2em] tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="modal-pin-confirm"
              className="mb-1 block text-xs font-medium text-[#64748B]"
            >
              Nhập lại
            </label>
            <input
              id="modal-pin-confirm"
              name="mamxu_modal_pin_conf"
              type={showDigits ? "text" : "password"}
              inputMode="numeric"
              pattern="[0-9]*"
              autoComplete="new-password"
              data-lpignore="true"
              data-1p-ignore="true"
              maxLength={4}
              value={confirmPin}
              onChange={(e) => {
                setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                if (error) setError(null);
              }}
              placeholder={showDigits ? "0000" : "••••"}
              className="min-h-[46px] w-full rounded-xl border border-[#D4E0CC] px-2 text-center text-base font-bold tracking-[0.2em] tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
            />
          </div>
        </div>

        {error && (
          <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[46px] cursor-pointer rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#4D6345] hover:bg-[#F7F9F4]"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="min-h-[46px] cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
          >
            Lưu mã PIN
          </button>
        </div>
      </form>
    </ParentModal>
  );
}

/* ============================================================================
 * 6. Adjust Child Coins & History Modal
 * ============================================================================ */
interface AdjustCoinsModalProps {
  child: ChildProfile | null;
  history: HistoryItem[];
  onClose: () => void;
  onAdjust: (childId: string, delta: number, note: string) => void;
}

export function AdjustCoinsModal({
  child,
  history,
  onClose,
  onAdjust,
}: AdjustCoinsModalProps) {
  const [mode, setMode] = useState<"add" | "subtract">("add");
  const [amountStr, setAmountStr] = useState("10");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!child) return;
    setMode("add");
    setAmountStr("10");
    setNote("");
  }, [child]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!child) return;
    const num = Math.max(1, Math.round(Number(amountStr) || 0));
    const delta = mode === "add" ? num : -num;
    onAdjust(child.id, delta, note);
    onClose();
  };

  return (
    <ParentModal
      isOpen={Boolean(child)}
      title={child ? `Điều chỉnh xu của bé ${child.name}` : "Điều chỉnh xu"}
      subtitle={
        child
          ? `Hiện có ${formatCoins(child.balanceCoins)} (~${formatVnd(child.balanceCoins, child.coinToVndRate)})`
          : undefined
      }
      onClose={onClose}
    >
      {child && (
        <div className="space-y-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setMode("add")}
                className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-all ${
                  mode === "add"
                    ? "border-[#46B11D] bg-[#46B11D] text-white"
                    : "border-[#E5ECE0] bg-[#F7F9F4] text-[#4D6345]"
                }`}
              >
                <Plus className="h-4 w-4" />
                <span>Cộng xu</span>
              </button>
              <button
                type="button"
                onClick={() => setMode("subtract")}
                className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-all ${
                  mode === "subtract"
                    ? "border-rose-600 bg-rose-600 text-white"
                    : "border-[#E5ECE0] bg-[#F7F9F4] text-[#4D6345]"
                }`}
              >
                <Minus className="h-4 w-4" />
                <span>Trừ xu</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                inputMode="numeric"
                aria-label="Số xu điều chỉnh"
                value={amountStr}
                onChange={(e) => setAmountStr(e.target.value)}
                className="min-h-[42px] w-24 rounded-xl border border-[#D4E0CC] px-3 text-base font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {["5", "10", "20", "50"].map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setAmountStr(v)}
                    className={`min-h-[36px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold tabular-nums ${
                      amountStr === v
                        ? "bg-[#1E3D13] text-white"
                        : "bg-[#F1F6EB] text-[#1E3D13] hover:bg-[#E5ECE0]"
                    }`}
                  >
                    {v} xu
                  </button>
                ))}
              </div>
            </div>

            <input
              type="text"
              aria-label="Ghi chú lý do điều chỉnh xu"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Ghi chú (VD: Thưởng điểm 10 môn Toán)"
              className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] cursor-pointer rounded-2xl border border-[#D4E0CC] bg-white px-4 text-sm font-semibold text-[#4D6345]"
              >
                Hủy
              </button>
              <button
                type="submit"
                className={`min-h-[44px] cursor-pointer rounded-2xl px-4 text-sm font-bold text-white transition-all active:scale-[0.98] ${
                  mode === "add"
                    ? "bg-[#46B11D] hover:bg-[#3A9616]"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {mode === "add"
                  ? `Cộng +${amountStr || 0} xu`
                  : `Trừ -${amountStr || 0} xu`}
              </button>
            </div>
          </form>

          {/* Recent history for this child */}
          <div className="border-t border-[#EEF3EA] pt-4">
            <h3 className="flex items-center gap-1.5 text-xs font-bold text-[#1E3D13]">
              <History className="h-3.5 w-3.5 text-[#46B11D]" />
              <span>Lịch sử xu gần đây</span>
            </h3>
            {history.length === 0 ? (
              <p className="mt-2.5 text-center text-xs text-[#64748B]">
                Chưa có lịch sử cộng/trừ xu.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[#EEF3EA]">
                {history.slice(0, 8).map((item) => {
                  const isPos = item.coinsDelta > 0;
                  const isZero = item.coinsDelta === 0;
                  return (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#1E3D13]">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#64748B]">
                          {formatHistoryDate(item.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                          isZero
                            ? "bg-[#F1F6EB] text-[#64748B]"
                            : isPos
                              ? "bg-[#EBF7E3] text-[#2F7D12]"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {isZero
                          ? "Thói quen"
                          : isPos
                            ? `+${item.coinsDelta} xu`
                            : `${item.coinsDelta} xu`}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </ParentModal>
  );
}
