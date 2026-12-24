"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Coins,
  Download,
  Eye,
  EyeOff,
  Gift,
  History,
  KeyRound,
  ListTodo,
  Minus,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings,
  ShieldCheck,
  Snowflake,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";
import { useAppStore } from "@/context/AppStoreContext";
import {
  AvatarId,
  ChildProfile,
  GoalItem,
  TaskFrequency,
  TaskItem,
  TaskType,
} from "@/lib/types";
import {
  compressImageFile,
  formatCoins,
  formatFrequencyLabel,
  formatHistoryDate,
  formatVnd,
} from "@/lib/utils";
import { AVATAR_OPTIONS, ChildAvatar } from "@/components/ChildAvatar";
import { CloudSyncCard } from "@/components/CloudSyncCard";

type ParentTab = "duyet_viec" | "quan_ly" | "tien_ich";

export function ParentDashboard() {
  const {
    state,
    activeChild,
    addChild,
    updateChild,
    deleteChild,
    updateAppName,
    toggleStreakFreeze,
    approveTask,
    approveAllPendingTasks,
    rejectTask,
    resetDailyCompletedTasks,
    addTaskForChildren,
    updateTask,
    deleteTask,
    approveGoalProposal,
    rejectGoalProposal,
    setPrimaryGoal,
    addGoal,
    updateGoal,
    deleteGoal,
    redeemGoal,
    simulateUnclaimedReward,
    adjustCoins,
    changeParentPin,
    exportStateJson,
    importStateJson,
    resetToSeedData,
    familyCode,
    syncStatus,
  } = useAppStore();

  const [activeTab, setActiveTab] = useState<ParentTab>("duyet_viec");
  // "all" or a specific childId
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>("all");
  const [toast, setToast] = useState<string | null>(null);

  // Add/Edit Child form state
  const [showChildForm, setShowChildForm] = useState(false);
  const [editingChildId, setEditingChildId] = useState<string | null>(null);
  const [childNameInput, setChildNameInput] = useState("");
  const [childAvatarInput, setChildAvatarInput] = useState<AvatarId>("meo");
  const [childRateInput, setChildRateInput] = useState("1000");
  const [childInitialCoins, setChildInitialCoins] = useState("0");
  const [childFormError, setChildFormError] = useState<string | null>(null);
  const [confirmDeleteChildId, setConfirmDeleteChildId] = useState<string | null>(null);

  // Pending wishlist price inputs (goalId -> coin string)
  const [wishPriceInputs, setWishPriceInputs] = useState<Record<string, string>>({});

  // Task form state (supports multi-child assignment when adding a task)
  const [showTaskForm, setShowTaskForm] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [taskChildIds, setTaskChildIds] = useState<string[]>([activeChild.id]);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskType, setTaskType] = useState<TaskType>("kiem_them");
  const [taskReward, setTaskReward] = useState("5");
  const [taskFrequency, setTaskFrequency] = useState<TaskFrequency>("hang_ngay");
  const [taskFormError, setTaskFormError] = useState<string | null>(null);
  const [confirmDeleteTaskId, setConfirmDeleteTaskId] = useState<string | null>(null);

  // Goal form state
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalChildId, setGoalChildId] = useState<string>(activeChild.id);
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("100");
  const [goalImageUrl, setGoalImageUrl] = useState<string>(APP_CONFIG.presetGoalImages[0].url);
  const [goalIsPrimary, setGoalIsPrimary] = useState(true);
  const [goalFormError, setGoalFormError] = useState<string | null>(null);
  const [isCompressingImg, setIsCompressingImg] = useState(false);
  const [confirmRedeemGoalId, setConfirmRedeemGoalId] = useState<string | null>(null);
  const [confirmDeleteGoalId, setConfirmDeleteGoalId] = useState<string | null>(null);

  // Manual coin adjustment state
  const [adjustChildId, setAdjustChildId] = useState<string>(activeChild.id);
  const [adjustMode, setAdjustMode] = useState<"add" | "subtract">("add");
  const [adjustAmount, setAdjustAmount] = useState("10");
  const [adjustNote, setAdjustNote] = useState("");

  // App Name setting
  const [appNameInput, setAppNameInput] = useState(state.appName);

  // PIN change state
  const [currentPinInput, setCurrentPinInput] = useState("");
  const [newPinInput, setNewPinInput] = useState("");
  const [confirmPinInput, setConfirmPinInput] = useState("");
  const [showPinDigits, setShowPinDigits] = useState(false);
  const [pinFeedback, setPinFeedback] = useState<{ type: "ok" | "error"; text: string } | null>(
    null
  );

  // Backup/Reset feedback
  const [backupFeedback, setBackupFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const [confirmResetSeed, setConfirmResetSeed] = useState(false);
  const importFileRef = useRef<HTMLInputElement>(null);

  // Keep selectedChildFilter valid if a child is deleted
  useEffect(() => {
    if (
      selectedChildFilter !== "all" &&
      !state.children.some((c) => c.id === selectedChildFilter)
    ) {
      setSelectedChildFilter("all");
    }
  }, [state.children, selectedChildFilter]);

  useEffect(() => {
    if (selectedChildFilter !== "all") {
      setAdjustChildId(selectedChildFilter);
    } else if (!state.children.some((c) => c.id === adjustChildId)) {
      setAdjustChildId(state.children[0].id);
    }
  }, [selectedChildFilter, state.children, adjustChildId]);

  useEffect(() => {
    setAppNameInput(state.appName);
  }, [state.appName]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const showNotice = (message: string) => setToast(message);

  const getChildById = (id: string): ChildProfile | undefined =>
    state.children.find((c) => c.id === id);

  const filteredChild =
    selectedChildFilter === "all" ? null : getChildById(selectedChildFilter) || null;
  const childFilterId = filteredChild ? filteredChild.id : null;

  // Filtered datasets
  const filteredTasks = childFilterId
    ? state.tasks.filter((t) => t.childId === childFilterId)
    : state.tasks;
  const pendingTasks = filteredTasks.filter((t) => t.status === "cho_duyet");
  const completedTodayCount = filteredTasks.filter((t) => t.status === "hoan_thanh").length;

  const filteredGoals = childFilterId
    ? state.goals.filter((g) => g.childId === childFilterId)
    : state.goals;
  const pendingWishProposals = filteredGoals.filter((g) => g.status === "pending_approval");
  const activeGoals = filteredGoals.filter((g) => g.status === "active");
  const purchasedGoals = filteredGoals.filter((g) => g.status === "purchased");

  const filteredHistory = childFilterId
    ? state.history.filter((h) => h.childId === childFilterId)
    : state.history;

  const totalPendingBadge = pendingTasks.length + pendingWishProposals.length;

  // --- Child CRUD Handlers ---
  const openAddChildForm = () => {
    setEditingChildId(null);
    setChildNameInput("");
    setChildAvatarInput("meo");
    setChildRateInput("1000");
    setChildInitialCoins("0");
    setChildFormError(null);
    setShowChildForm(true);
  };

  const openEditChildForm = (child: ChildProfile) => {
    setEditingChildId(child.id);
    setChildNameInput(child.name);
    setChildAvatarInput(child.avatar);
    setChildRateInput(String(child.coinToVndRate));
    setChildInitialCoins(String(child.balanceCoins));
    setChildFormError(null);
    setShowChildForm(true);
  };

  const handleSaveChild = (e: React.FormEvent) => {
    e.preventDefault();
    if (!childNameInput.trim()) {
      setChildFormError("Bố mẹ vui lòng nhập tên gọi của bé nhé.");
      return;
    }
    const rateNum = Number(childRateInput);
    const cleanRate = Number.isFinite(rateNum) && rateNum >= 100 ? Math.round(rateNum) : 1000;

    if (editingChildId) {
      updateChild(editingChildId, {
        name: childNameInput.trim(),
        avatar: childAvatarInput,
        coinToVndRate: cleanRate,
      });
      showNotice(`Đã cập nhật hồ sơ bé ${childNameInput.trim()}.`);
    } else {
      const created = addChild({
        name: childNameInput.trim(),
        avatar: childAvatarInput,
        coinToVndRate: cleanRate,
        balanceCoins: Math.max(0, Number(childInitialCoins) || 0),
      });
      setSelectedChildFilter(created.id);
      showNotice(`Đã thêm hồ sơ bé ${created.name}!`);
    }

    setShowChildForm(false);
    setEditingChildId(null);
    setChildFormError(null);
  };

  // --- Task Handlers ---
  const openAddTaskForm = () => {
    setEditingTaskId(null);
    setTaskChildIds(
      childFilterId ? [childFilterId] : state.children.map((c) => c.id)
    );
    setTaskTitle("");
    setTaskType("kiem_them");
    setTaskReward("5");
    setTaskFrequency("hang_ngay");
    setTaskFormError(null);
    setShowTaskForm(true);
  };

  const openEditTaskForm = (task: TaskItem) => {
    setEditingTaskId(task.id);
    setTaskChildIds([task.childId]);
    setTaskTitle(task.title);
    setTaskType(task.type);
    setTaskReward(String(task.rewardCoins || 5));
    setTaskFrequency(task.frequency);
    setTaskFormError(null);
    setShowTaskForm(true);
  };

  const toggleTaskChild = (id: string) => {
    if (editingTaskId) {
      setTaskChildIds([id]);
      return;
    }
    setTaskChildIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSaveTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) {
      setTaskFormError("Bố mẹ vui lòng nhập tên công việc nhé.");
      return;
    }
    const validChildIds = taskChildIds.filter((id) =>
      state.children.some((c) => c.id === id)
    );
    if (validChildIds.length === 0) {
      setTaskFormError("Bố mẹ chọn ít nhất 1 bé để giao việc nhé.");
      return;
    }
    const rewardNum = Number(taskReward);
    if (taskType === "kiem_them" && (!Number.isFinite(rewardNum) || rewardNum < 1)) {
      setTaskFormError("Số xu thưởng phải từ 1 xu trở lên.");
      return;
    }

    const basePayload = {
      title: taskTitle.trim(),
      type: taskType,
      rewardCoins: taskType === "kiem_them" ? Math.round(rewardNum) : 0,
      frequency: taskFrequency,
    };

    if (editingTaskId) {
      updateTask(editingTaskId, { ...basePayload, childId: validChildIds[0] });
      showNotice("Đã cập nhật việc nhà.");
    } else {
      addTaskForChildren(validChildIds, basePayload);
      const assignedNames = validChildIds
        .map((id) => getChildById(id)?.name)
        .filter(Boolean)
        .join(", ");
      showNotice(
        validChildIds.length > 1
          ? `Đã giao việc cho ${validChildIds.length} bé (${assignedNames})!`
          : `Đã thêm việc mới cho bé ${assignedNames}.`
      );
    }

    setShowTaskForm(false);
    setEditingTaskId(null);
    setTaskFormError(null);
  };

  // --- Goal Handlers ---
  const openAddGoalForm = () => {
    setEditingGoalId(null);
    setGoalChildId(childFilterId || activeChild.id);
    setGoalTitle("");
    setGoalTarget("100");
    setGoalImageUrl(APP_CONFIG.presetGoalImages[0].url);
    setGoalIsPrimary(false);
    setGoalFormError(null);
    setShowGoalForm(true);
  };

  const openEditGoalForm = (goal: GoalItem) => {
    setEditingGoalId(goal.id);
    setGoalChildId(goal.childId);
    setGoalTitle(goal.title);
    setGoalTarget(String(goal.targetCoins));
    setGoalImageUrl(goal.imageUrl);
    setGoalIsPrimary(goal.isPrimary);
    setGoalFormError(null);
    setShowGoalForm(true);
  };

  const handleUploadGoalImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingImg(true);
    setGoalFormError(null);
    try {
      const dataUrl = await compressImageFile(file, 480);
      setGoalImageUrl(dataUrl);
    } catch (err) {
      setGoalFormError(err instanceof Error ? err.message : "Không thể tải ảnh lên.");
    } finally {
      setIsCompressingImg(false);
      e.target.value = "";
    }
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) {
      setGoalFormError("Vui lòng nhập tên món đồ mục tiêu.");
      return;
    }
    const targetNum = Number(goalTarget);
    if (!Number.isFinite(targetNum) || targetNum < 1) {
      setGoalFormError("Giá mục tiêu phải từ 1 xu trở lên.");
      return;
    }

    const payload = {
      childId: goalChildId,
      title: goalTitle.trim(),
      targetCoins: Math.round(targetNum),
      imageUrl: goalImageUrl,
      isPrimary: goalIsPrimary,
    };

    if (editingGoalId) {
      updateGoal(editingGoalId, payload);
      showNotice("Đã cập nhật mục tiêu mua đồ.");
    } else {
      addGoal(payload);
      showNotice("Đã thêm mục tiêu mới cho bé.");
    }

    setShowGoalForm(false);
    setEditingGoalId(null);
    setGoalFormError(null);
  };

  const handleApproveWish = (goal: GoalItem) => {
    const rawVal = wishPriceInputs[goal.id] ?? "50";
    const coins = Number(rawVal);
    const res = approveGoalProposal(goal.id, coins);
    if (!res.ok) {
      showNotice(res.error || "Vui lòng nhập số xu hợp lệ.");
      return;
    }
    showNotice(`Đã duyệt "${goal.title}" với giá ${Math.round(coins)} xu!`);
  };

  const handleConfirmRedeem = (goalId: string, goalName: string) => {
    const result = redeemGoal(goalId);
    setConfirmRedeemGoalId(null);
    if (result.ok) {
      showNotice(`Chúc mừng! Đã đổi thưởng "${goalName}".`);
    } else if (result.error) {
      showNotice(result.error);
    }
  };

  // --- Coin Adjust Handler ---
  const handleManualAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.round(Number(adjustAmount));
    if (!Number.isFinite(num) || num <= 0) {
      showNotice("Vui lòng nhập số xu lớn hơn 0.");
      return;
    }
    const delta = adjustMode === "add" ? num : -num;
    const targetChild = getChildById(adjustChildId);
    adjustCoins(adjustChildId, delta, adjustNote);
    setAdjustNote("");
    showNotice(
      delta > 0
        ? `Đã cộng +${num} xu cho bé ${targetChild?.name || ""}.`
        : `Đã trừ -${num} xu từ hũ xu của bé ${targetChild?.name || ""}.`
    );
  };

  // --- PIN Handler ---
  const handleChangePin = (e: React.FormEvent) => {
    e.preventDefault();
    setPinFeedback(null);
    const cur = currentPinInput.replace(/\D/g, "").slice(0, 4);
    const next = newPinInput.replace(/\D/g, "").slice(0, 4);
    const conf = confirmPinInput.replace(/\D/g, "").slice(0, 4);

    if (cur.length !== 4) {
      setPinFeedback({
        type: "error",
        text:
          state.parentPin === APP_CONFIG.defaultPin
            ? `Vui lòng nhập đủ 4 số PIN hiện tại (mặc định: ${APP_CONFIG.defaultPin}).`
            : "Vui lòng nhập đủ 4 số mã PIN hiện tại.",
      });
      return;
    }
    if (!/^\d{4}$/.test(next)) {
      setPinFeedback({ type: "error", text: "Mã PIN mới phải gồm đúng 4 chữ số." });
      return;
    }
    if (next !== conf) {
      setPinFeedback({ type: "error", text: "Mã PIN nhập lại chưa khớp." });
      return;
    }
    const res = changeParentPin(cur, next);
    if (!res.ok) {
      setPinFeedback({ type: "error", text: res.error || "Không thể đổi mã PIN." });
      return;
    }
    setCurrentPinInput("");
    setNewPinInput("");
    setConfirmPinInput("");
    setPinFeedback({ type: "ok", text: "Đã đổi mã PIN mới thành công!" });
    showNotice("Đã đổi mã PIN Góc Bố Mẹ thành công!");
  };

  // --- Export / Import JSON ---
  const handleExportJson = () => {
    const json = exportStateJson();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const today = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mam-xu-sao-luu-${today}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupFeedback({ type: "ok", text: "Đã tải tệp sao lưu JSON xuống máy." });
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBackupFeedback(null);
    try {
      const text = await file.text();
      const res = importStateJson(text);
      if (res.ok) {
        setBackupFeedback({ type: "ok", text: "Khôi phục dữ liệu thành công!" });
        showNotice("Đã khôi phục dữ liệu từ tệp JSON.");
      } else {
        setBackupFeedback({
          type: "error",
          text: res.error || "Không thể khôi phục dữ liệu.",
        });
      }
    } catch {
      setBackupFeedback({ type: "error", text: "Không thể đọc tệp đã chọn." });
    } finally {
      e.target.value = "";
    }
  };

  const totalFamilyCoins = state.children.reduce((sum, c) => sum + c.balanceCoins, 0);

  return (
    <div className="min-h-dvh bg-[#F7F9F4] pb-12 safe-bottom">
      {/* Sticky Parent Top Header */}
      <header className="sticky top-0 z-20 border-b border-[#E5ECE0] bg-[#F7F9F4]/95 px-4 pt-3 pb-3 backdrop-blur-md safe-top">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            onClick={() => {
              try {
                window.sessionStorage.removeItem(APP_CONFIG.parentSessionKey);
              } catch {
                // Ignore
              }
            }}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-2xl border border-[#DCE6D5] bg-white px-3 py-1.5 text-sm font-semibold text-[#1E3D13] shadow-2xs transition-all hover:bg-[#F1F6EB] active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Về góc của bé</span>
          </Link>

          <div className="text-right">
            <div className="flex items-center justify-end gap-1.5">
              {familyCode && (
                <button
                  type="button"
                  onClick={() => setActiveTab("tien_ich")}
                  title={`Đang đồng bộ gia đình ${familyCode}`}
                  className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    syncStatus === "synced"
                      ? "bg-[#EBF7E3] text-[#2B6E11]"
                      : syncStatus === "offline"
                        ? "bg-stone-100 text-stone-600"
                        : syncStatus === "error"
                          ? "bg-red-50 text-red-700"
                          : "bg-[#FEF3C7] text-[#B45309]"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      syncStatus === "synced"
                        ? "bg-[#46B11D]"
                        : syncStatus === "offline"
                          ? "bg-stone-400"
                          : syncStatus === "error"
                            ? "bg-red-500"
                            : "bg-[#F59E0B] animate-pulse"
                    }`}
                  />
                  <span>{familyCode}</span>
                </button>
              )}
              <p className="text-xs font-medium text-[#64748B]">
                {filteredChild ? `Bé ${filteredChild.name}` : "Góc Bố Mẹ"}
              </p>
            </div>
            <p className="text-sm font-bold tabular-nums text-[#1E3D13]">
              <span className="text-[#D97706]">
                {formatCoins(filteredChild ? filteredChild.balanceCoins : totalFamilyCoins)}
              </span>{" "}
              <span className="text-xs font-normal text-[#64748B]">
                {filteredChild
                  ? `(~${formatVnd(filteredChild.balanceCoins, filteredChild.coinToVndRate)})`
                  : `(${state.children.length} bé)`}
              </span>
            </p>
          </div>
        </div>

        {/* Multi-child Filter Bar: Tất cả | Gạo | Bông | + Thêm bé */}
        <div
          role="tablist"
          aria-label="Lọc theo bé"
          className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedChildFilter === "all"}
            onClick={() => setSelectedChildFilter("all")}
            className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
              selectedChildFilter === "all"
                ? "bg-[#1E3D13] font-semibold text-white"
                : "border border-[#DCE6D5] bg-white font-medium text-[#4D6345] hover:bg-[#F1F6EB]"
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Tất cả</span>
          </button>

          {state.children.map((child) => {
            const isSelected = selectedChildFilter === child.id;
            return (
              <button
                key={child.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedChildFilter(child.id)}
                className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
                  isSelected
                    ? "bg-[#1E3D13] font-semibold text-white"
                    : "border border-[#DCE6D5] bg-white font-medium text-[#1E3D13] hover:bg-[#F1F6EB]"
                }`}
              >
                <ChildAvatar avatar={child.avatar} size="xs" className="ring-1" />
                <span>{child.name}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={openAddChildForm}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-dashed border-[#46B11D] bg-[#F4FAF0] px-3 text-xs font-semibold text-[#2B6E11] transition-colors hover:bg-[#EBF7E3] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60"
          >
            <Plus className="h-3.5 w-3.5 shrink-0" />
            <span>Thêm bé</span>
          </button>
        </div>

        {/* 3 Clear Section Tabs */}
        <nav
          aria-label="Khu vực Góc Bố Mẹ"
          className="mt-2.5 grid grid-cols-3 gap-1 rounded-2xl border border-[#E5ECE0] bg-[#EBF2E5] p-1"
        >
          <button
            type="button"
            onClick={() => setActiveTab("duyet_viec")}
            className={`relative flex min-h-[40px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
              activeTab === "duyet_viec"
                ? "bg-[#1E3D13] font-semibold text-white shadow-xs"
                : "font-medium text-[#4D6345] hover:text-[#1E3D13]"
            }`}
          >
            <ClipboardCheck className="h-3.5 w-3.5 shrink-0" />
            <span>Duyệt việc</span>
            {totalPendingBadge > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#EA580C] px-1 text-[10px] font-bold tabular-nums text-white">
                {totalPendingBadge}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("quan_ly")}
            className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
              activeTab === "quan_ly"
                ? "bg-[#1E3D13] font-semibold text-white shadow-xs"
                : "font-medium text-[#4D6345] hover:text-[#1E3D13]"
            }`}
          >
            <ListTodo className="h-3.5 w-3.5 shrink-0" />
            <span>Việc & Quà</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("tien_ich")}
            className={`flex min-h-[40px] cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl px-1.5 text-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#46B11D]/60 ${
              activeTab === "tien_ich"
                ? "bg-[#1E3D13] font-semibold text-white shadow-xs"
                : "font-medium text-[#4D6345] hover:text-[#1E3D13]"
            }`}
          >
            <Settings className="h-3.5 w-3.5 shrink-0" />
            <span>Cài đặt</span>
          </button>
        </nav>
      </header>

      <main className="px-4 pt-4">
        {/* Inline Add/Edit Child Form (accessible from top "+ Thêm bé" or Settings) */}
        {showChildForm && (
          <form
            onSubmit={handleSaveChild}
            className="mb-4 space-y-3 rounded-3xl border border-[#CBE5B9] bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-bold text-[#1E3D13]">
                <UserPlus className="h-4 w-4 text-[#46B11D]" />
                <span>{editingChildId ? "Sửa hồ sơ bé" : "Thêm hồ sơ bé mới"}</span>
              </h2>
              <button
                type="button"
                onClick={() => setShowChildForm(false)}
                className="cursor-pointer text-xs font-medium text-[#64748B] hover:text-[#1E3D13]"
              >
                Đóng
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label
                  htmlFor="child-name-input"
                  className="mb-1 block text-xs font-medium text-[#1E3D13]"
                >
                  Tên gọi của bé *
                </label>
                <input
                  id="child-name-input"
                  type="text"
                  value={childNameInput}
                  onChange={(e) => setChildNameInput(e.target.value)}
                  placeholder="VD: Bắp, Sóc..."
                  className="min-h-[42px] w-full rounded-xl border border-[#D4E0CC] px-3 text-sm text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="child-rate-input"
                  className="mb-1 block text-xs font-medium text-[#1E3D13]"
                >
                  Giá trị 1 xu (đồng)
                </label>
                <input
                  id="child-rate-input"
                  type="number"
                  min={100}
                  step={100}
                  inputMode="numeric"
                  value={childRateInput}
                  onChange={(e) => setChildRateInput(e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-[#D4E0CC] px-3 text-sm tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                />
              </div>
            </div>

            {!editingChildId && (
              <div>
                <label
                  htmlFor="child-init-coins"
                  className="mb-1 block text-xs font-medium text-[#1E3D13]"
                >
                  Số xu khởi đầu (không bắt buộc)
                </label>
                <input
                  id="child-init-coins"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  value={childInitialCoins}
                  onChange={(e) => setChildInitialCoins(e.target.value)}
                  className="min-h-[42px] w-32 rounded-xl border border-[#D4E0CC] px-3 text-sm tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                />
              </div>
            )}

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#1E3D13]">
                Chọn ảnh đại diện
              </span>
              <div className="grid grid-cols-6 gap-2">
                {AVATAR_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setChildAvatarInput(opt.id)}
                    aria-label={opt.label}
                    className={`flex cursor-pointer items-center justify-center rounded-2xl p-1 transition-all ${
                      childAvatarInput === opt.id
                        ? "bg-[#EBF7E3] ring-2 ring-[#46B11D]"
                        : "bg-[#F7F9F4] hover:bg-[#EBF2E5]"
                    }`}
                  >
                    <ChildAvatar avatar={opt.id} size="sm" />
                  </button>
                ))}
              </div>
            </div>

            {childFormError && (
              <p className="text-xs font-medium text-red-600" role="alert">
                {childFormError}
              </p>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                className="min-h-[44px] flex-1 cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white hover:bg-[#3A9616]"
              >
                {editingChildId ? "Lưu hồ sơ" : "Tạo hồ sơ bé"}
              </button>
              <button
                type="button"
                onClick={() => setShowChildForm(false)}
                className="min-h-[44px] cursor-pointer rounded-2xl border border-[#DCE6D5] px-4 text-sm font-medium text-[#64748B] hover:bg-[#F1F6EB]"
              >
                Hủy
              </button>
            </div>
          </form>
        )}

        {/* ================= TAB 1: DUYỆT VIỆC & DUYỆT ƯỚC MƠ ================= */}
        {activeTab === "duyet_viec" && (
          <div className="space-y-5">
            {/* Block 1A: Việc chờ kiểm tra */}
            <section aria-label="Duyệt việc bé đã làm" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h1 className="text-base font-bold text-[#1E3D13]">Việc chờ kiểm tra</h1>
                  <p className="text-xs font-normal text-[#64748B]">
                    {filteredChild
                      ? `Kiểm tra việc của bé ${filteredChild.name} rồi bấm duyệt`
                      : "Kiểm tra việc các bé đã báo xong"}
                  </p>
                </div>

                {pendingTasks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const count = approveAllPendingTasks(childFilterId);
                      if (count > 0) {
                        showNotice(`Đã duyệt tất cả ${count} việc!`);
                      }
                    }}
                    className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95"
                  >
                    <CheckCheck className="h-4 w-4 shrink-0" />
                    <span>Duyệt tất cả</span>
                  </button>
                )}
              </div>

              {pendingTasks.length === 0 ? (
                <div className="rounded-3xl border border-[#E5ECE0] bg-white p-5 text-center shadow-sm">
                  <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <p className="mt-2.5 text-sm font-semibold text-[#1E3D13]">
                    Chưa có việc nào chờ duyệt
                  </p>
                  <p className="mt-1 text-xs font-normal text-[#64748B]">
                    Khi bé bấm &ldquo;Xong!&rdquo;, công việc sẽ hiện ở đây để bố mẹ kiểm tra.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {pendingTasks.map((task) => {
                    const isEarn = task.type === "kiem_them";
                    const owner = getChildById(task.childId);
                    return (
                      <article
                        key={task.id}
                        className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {!filteredChild && owner && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF2E5] py-0.5 pr-2 pl-1 text-[11px] font-semibold text-[#1E3D13]">
                                  <ChildAvatar avatar={owner.avatar} size="xs" className="h-4 w-4 ring-0" />
                                  <span>{owner.name}</span>
                                </span>
                              )}
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                  isEarn
                                    ? "bg-[#FEF3C7] text-[#B45309]"
                                    : "bg-[#FFF1E6] text-[#EA580C]"
                                }`}
                              >
                                {isEarn ? "Việc kiếm thêm" : "Việc trách nhiệm"}
                              </span>
                            </div>
                            <h2 className="mt-1.5 text-base font-semibold text-[#1E3D13]">
                              {task.title}
                            </h2>
                          </div>

                          {isEarn && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-2xl bg-[#FEF3C7] px-2.5 py-1 text-sm font-bold tabular-nums text-[#B45309]">
                              <Coins className="h-4 w-4 text-[#F59E0B]" />+{task.rewardCoins} xu
                            </span>
                          )}
                        </div>

                        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => {
                              approveTask(task.id);
                              showNotice(
                                isEarn
                                  ? `Đã duyệt và cộng +${task.rewardCoins} xu!`
                                  : "Đã duyệt việc trách nhiệm!"
                              );
                            }}
                            className="flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#46B11D] px-3 py-2 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[2px] active:shadow-[0_1px_0_0_#2F8211]"
                          >
                            <Check className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">
                              {isEarn ? `Duyệt (+${task.rewardCoins} xu)` : "Duyệt xong"}
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              rejectTask(task.id);
                              showNotice("Đã chuyển lại để bé làm kỹ hơn.");
                            }}
                            className="flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 transition-all hover:bg-stone-50 active:scale-[0.98]"
                          >
                            <RotateCcw className="h-4 w-4 shrink-0" />
                            <span className="whitespace-nowrap">Nhắc làm lại</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Block 1B: Duyệt ước mơ mới (Child Wishlist Proposals) */}
            <section aria-label="Duyệt ước mơ mới của bé" className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="flex items-center gap-1.5 text-base font-bold text-[#1E3D13]">
                    <Gift className="h-4.5 w-4.5 text-[#46B11D]" />
                    <span>Duyệt ước mơ mới</span>
                    {pendingWishProposals.length > 0 && (
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FEF3C7] px-1.5 text-xs font-bold tabular-nums text-[#B45309]">
                        {pendingWishProposals.length}
                      </span>
                    )}
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Định giá số xu cần đạt cho món đồ bé vừa đề xuất
                  </p>
                </div>
              </div>

              {pendingWishProposals.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#D6E2CE] bg-white/75 p-4 text-center text-xs font-normal text-[#64748B]">
                  Hiện chưa có ước mơ mới nào chờ bố mẹ định giá xu.
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingWishProposals.map((goal) => {
                    const owner = getChildById(goal.childId);
                    const priceStr = wishPriceInputs[goal.id] ?? "50";
                    const priceNum = Number(priceStr) || 0;
                    const rate = owner?.coinToVndRate || APP_CONFIG.defaultCoinToVndRate;

                    return (
                      <article
                        key={goal.id}
                        className="rounded-3xl border border-[#F5DE9B] bg-white p-4 shadow-sm"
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
                            {owner && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF2E5] py-0.5 pr-2 pl-1 text-[11px] font-semibold text-[#1E3D13]">
                                <ChildAvatar avatar={owner.avatar} size="xs" className="h-4 w-4 ring-0" />
                                <span>Bé {owner.name} đề xuất</span>
                              </span>
                            )}
                            <h3 className="mt-1 truncate text-base font-semibold text-[#1E3D13]">
                              {goal.title}
                            </h3>
                          </div>
                        </div>

                        <div className="mt-3 rounded-2xl bg-[#F7F9F4] p-3">
                          <label
                            htmlFor={`wish-price-${goal.id}`}
                            className="block text-xs font-medium text-[#1E3D13]"
                          >
                            Nhập số xu cần đạt
                          </label>
                          <div className="mt-1.5 flex items-center gap-2">
                            <input
                              id={`wish-price-${goal.id}`}
                              type="number"
                              min={1}
                              inputMode="numeric"
                              value={priceStr}
                              onChange={(e) =>
                                setWishPriceInputs((prev) => ({
                                  ...prev,
                                  [goal.id]: e.target.value,
                                }))
                              }
                              className="min-h-[42px] w-24 rounded-xl border border-[#D4E0CC] bg-white px-3 text-sm font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {["30", "50", "100", "150"].map((preset) => (
                                <button
                                  key={preset}
                                  type="button"
                                  onClick={() =>
                                    setWishPriceInputs((prev) => ({
                                      ...prev,
                                      [goal.id]: preset,
                                    }))
                                  }
                                  className={`min-h-[34px] cursor-pointer rounded-lg px-2.5 text-xs font-medium tabular-nums ${
                                    priceStr === preset
                                      ? "bg-[#1E3D13] text-white"
                                      : "bg-white text-[#1E3D13] ring-1 ring-[#DCE6D5] hover:bg-[#EBF2E5]"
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

                        <div className="mt-3 grid grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() => handleApproveWish(goal)}
                            className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl bg-[#46B11D] px-3 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[2px]"
                          >
                            <Check className="h-4 w-4 shrink-0" />
                            <span>Duyệt mục tiêu</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              rejectGoalProposal(goal.id);
                              showNotice(`Đã từ chối đề xuất "${goal.title}".`);
                            }}
                            className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-2xl border border-stone-300 bg-white px-3 text-sm font-medium text-stone-700 hover:bg-stone-50"
                          >
                            <Trash2 className="h-4 w-4 shrink-0" />
                            <span>Từ chối</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Quick today summary, optional reset, and quick Gift Test button */}
            <div className="space-y-3 rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#1E3D13]">Tiến độ hôm nay</p>
                  <p className="mt-0.5 text-xs font-normal tabular-nums text-[#64748B]">
                    Đã hoàn thành {completedTodayCount} / {filteredTasks.length} việc
                  </p>
                </div>

                {completedTodayCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      resetDailyCompletedTasks(childFilterId);
                      showNotice("Đã làm mới các việc lặp lại cho ngày mới.");
                    }}
                    className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#DCE6D5] bg-[#F7F9F4] px-3 py-1.5 text-xs font-medium text-[#1E3D13] transition-colors hover:bg-[#EBF2E5]"
                  >
                    <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                    <span>Mở lại việc lặp</span>
                  </button>
                )}
              </div>

              {/* Streak Freeze ("Đóng băng ngày nghỉ") toggle */}
              {(() => {
                const target = filteredChild || activeChild;
                const frozen = Boolean(target.isStreakFrozen);
                return (
                  <div className="flex items-center justify-between gap-2 border-t border-[#EEF3EA] pt-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3D13]">
                        <Snowflake className="h-3.5 w-3.5 text-[#0284C7]" />
                        <span>Đóng băng ngày nghỉ ({target.name})</span>
                      </p>
                      <p className="mt-0.5 text-[11px] font-normal text-[#64748B]">
                        {frozen
                          ? `Đang bảo vệ chuỗi ${target.streakDays} ngày (tự tắt khi bé làm lại việc)`
                          : "Bật khi nhà đi chơi hoặc bé bị ốm để không mất chuỗi"}
                      </p>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={frozen}
                      onClick={() => {
                        toggleStreakFreeze(target.id);
                        showNotice(
                          frozen
                            ? `Đã tắt đóng băng chuỗi ngày cho bé ${target.name}.`
                            : `Đã bật đóng băng ngày nghỉ — chuỗi ${target.streakDays} ngày của bé ${target.name} được bảo vệ!`
                        );
                      }}
                      className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold transition-all active:scale-95 ${
                        frozen
                          ? "bg-[#0284C7] text-white shadow-xs hover:bg-[#0369A1]"
                          : "border border-sky-200 bg-sky-50 text-[#0369A1] hover:bg-sky-100"
                      }`}
                    >
                      <Snowflake className="h-3.5 w-3.5 shrink-0" />
                      <span>{frozen ? "Đang đóng băng" : "Đóng băng"}</span>
                    </button>
                  </div>
                );
              })()}

              <div className="flex items-center justify-between gap-2 border-t border-[#EEF3EA] pt-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1E3D13]">Thử nghiệm mở quà</p>
                  <p className="text-[11px] font-normal text-[#64748B]">
                    Gửi hộp quà +10 xu để test hiệu ứng ăn mừng cho bé{" "}
                    {(filteredChild || activeChild).name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const target = filteredChild || activeChild;
                    simulateUnclaimedReward(target.id, 10, "Quà thưởng việc tốt (+10 xu)");
                    showNotice(
                      `Đã gửi hộp quà +10 xu cho bé ${target.name}! Quay về góc của bé để mở quà nhé.`
                    );
                  }}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#F5DE9B] bg-[#FFFBEB] px-3 py-1.5 text-xs font-semibold text-[#B45309] transition-colors hover:bg-[#FEF3C7] active:scale-95"
                >
                  <Gift className="h-3.5 w-3.5 shrink-0 text-[#F59E0B]" />
                  <span>Giả lập có quà</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: QUẢN LÝ VIỆC NHÀ & MỤC TIÊU ================= */}
        {activeTab === "quan_ly" && (
          <div className="space-y-6">
            {/* Section 2A: Mục tiêu mua đồ */}
            <section aria-labelledby="parent-goals-heading" className="space-y-3">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <h2 id="parent-goals-heading" className="text-base font-bold text-[#1E3D13]">
                    Mục tiêu mua đồ
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Mỗi bé có 1 mục tiêu chính hiển thị trên màn hình chính
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddGoalForm}
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>Thêm mục tiêu</span>
                </button>
              </div>

              {/* Add/Edit Goal Form */}
              {showGoalForm && (
                <form
                  onSubmit={handleSaveGoal}
                  className="space-y-3.5 rounded-3xl border border-[#CBE5B9] bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#1E3D13]">
                      {editingGoalId ? "Sửa mục tiêu" : "Thêm mục tiêu mới"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowGoalForm(false)}
                      className="cursor-pointer text-xs font-medium text-[#64748B] hover:text-[#1E3D13]"
                    >
                      Đóng
                    </button>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#1E3D13]">
                      Mục tiêu của bé
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {state.children.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setGoalChildId(c.id)}
                          className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-xs ${
                            goalChildId === c.id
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
                      htmlFor="goal-title"
                      className="mb-1 block text-xs font-medium text-[#1E3D13]"
                    >
                      Tên món đồ *
                    </label>
                    <input
                      id="goal-title"
                      type="text"
                      value={goalTitle}
                      onChange={(e) => setGoalTitle(e.target.value)}
                      placeholder="VD: Bộ Lego thành phố"
                      className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="goal-target"
                      className="mb-1 block text-xs font-medium text-[#1E3D13]"
                    >
                      Giá mục tiêu (xu) *
                    </label>
                    <input
                      id="goal-target"
                      type="number"
                      min={1}
                      inputMode="numeric"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                    />
                    <p className="mt-1 text-xs font-normal tabular-nums text-[#64748B]">
                      Tương đương ~
                      {formatVnd(
                        Number(goalTarget) || 0,
                        getChildById(goalChildId)?.coinToVndRate ||
                          APP_CONFIG.defaultCoinToVndRate
                      )}
                    </p>
                  </div>

                  <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[#1E3D13]">
                    <input
                      type="checkbox"
                      checked={goalIsPrimary}
                      onChange={(e) => setGoalIsPrimary(e.target.checked)}
                      className="h-4 w-4 accent-[#46B11D]"
                    />
                    <span>Ghim làm mục tiêu chính hiển thị ngay trang chủ của bé</span>
                  </label>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#1E3D13]">
                      Hình ảnh món đồ
                    </span>
                    <div className="grid grid-cols-4 gap-2">
                      {APP_CONFIG.presetGoalImages.map((preset) => {
                        const selected = goalImageUrl === preset.url;
                        return (
                          <button
                            key={preset.id}
                            type="button"
                            onClick={() => setGoalImageUrl(preset.url)}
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
                      <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl border border-[#D4E0CC] bg-[#F7F9F4] px-3 py-1.5 text-xs font-medium text-[#1E3D13] hover:bg-[#EBF2E5]">
                        <Upload className="h-3.5 w-3.5" />
                        <span>{isCompressingImg ? "Đang xử lý ảnh..." : "Tải ảnh từ máy"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadGoalImage}
                          className="sr-only"
                        />
                      </label>
                      {goalImageUrl.startsWith("data:") && (
                        <div className="flex items-center gap-2">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={goalImageUrl}
                            alt="Ảnh đã chọn"
                            className="h-10 w-12 rounded-lg border border-[#E5ECE0] object-cover"
                          />
                          <span className="text-xs font-medium text-[#2F7D12]">
                            Đã chọn ảnh riêng
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {goalFormError && (
                    <p className="text-xs font-medium text-red-600" role="alert">
                      {goalFormError}
                    </p>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={isCompressingImg}
                      className="min-h-[44px] flex-1 cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white transition-all hover:bg-[#3A9616] disabled:opacity-50"
                    >
                      {editingGoalId ? "Lưu thay đổi" : "Lưu mục tiêu"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowGoalForm(false)}
                      className="min-h-[44px] cursor-pointer rounded-2xl border border-[#DCE6D5] px-4 text-sm font-medium text-[#64748B] hover:bg-[#F1F6EB]"
                    >
                      Hủy
                    </button>
                  </div>
                </form>
              )}

              {/* Active Goals List */}
              {activeGoals.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-[#D6E2CE] bg-white p-4 text-center text-xs font-normal text-[#64748B]">
                  Chưa có mục tiêu đang tiết kiệm nào.
                </div>
              ) : (
                <div className="space-y-3">
                  {activeGoals.map((goal) => {
                    const owner = getChildById(goal.childId);
                    const ownerBalance = owner?.balanceCoins ?? 0;
                    const canRedeem = ownerBalance >= goal.targetCoins;
                    const pct = Math.min(
                      100,
                      Math.round((ownerBalance / Math.max(1, goal.targetCoins)) * 100)
                    );
                    return (
                      <article
                        key={goal.id}
                        className="rounded-3xl border border-[#E5ECE0] bg-white p-3.5 shadow-sm"
                      >
                        <div className="flex items-center gap-3">
                          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#FAF6EE] p-1">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={goal.imageUrl}
                              alt={goal.title}
                              className="h-full w-full rounded-xl object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {!filteredChild && owner && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF2E5] py-0.5 pr-2 pl-1 text-[11px] font-semibold text-[#1E3D13]">
                                  <ChildAvatar avatar={owner.avatar} size="xs" className="h-4 w-4 ring-0" />
                                  <span>{owner.name}</span>
                                </span>
                              )}
                              {goal.isPrimary && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EBF7E3] px-2 py-0.5 text-[11px] font-medium text-[#2F7D12]">
                                  <Pin className="h-3 w-3" />
                                  <span>Mục tiêu chính</span>
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1 truncate text-sm font-semibold text-[#1E3D13]">
                              {goal.title}
                            </h3>
                            <p className="mt-0.5 text-xs font-normal tabular-nums text-[#64748B]">
                              {formatCoins(Math.min(ownerBalance, goal.targetCoins))} /{" "}
                              {formatCoins(goal.targetCoins)} ({pct}%)
                            </p>
                            <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#EDF3E8]">
                              <div
                                className="h-full rounded-full bg-[#46B11D]"
                                style={{ width: `${Math.max(pct, 5)}%` }}
                              />
                            </div>
                          </div>

                          <div className="flex shrink-0 flex-col gap-1">
                            <button
                              type="button"
                              onClick={() => openEditGoalForm(goal)}
                              aria-label={`Sửa mục tiêu ${goal.title}`}
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#F1F6EB] text-[#1E3D13] hover:bg-[#E5ECE0]"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteGoalId(goal.id)}
                              aria-label={`Xóa mục tiêu ${goal.title}`}
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>

                        {!goal.isPrimary && (
                          <button
                            type="button"
                            onClick={() => {
                              setPrimaryGoal(goal.id);
                              showNotice(`Đã ghim "${goal.title}" làm mục tiêu chính.`);
                            }}
                            className="mt-2.5 inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-xl border border-[#DCE6D5] bg-[#F7F9F4] px-3 text-xs font-medium text-[#1E3D13] hover:bg-[#EBF2E5]"
                          >
                            <Pin className="h-3.5 w-3.5 text-[#46B11D]" />
                            <span>Ghim làm mục tiêu chính</span>
                          </button>
                        )}

                        {confirmDeleteGoalId === goal.id && (
                          <div className="mt-3 flex items-center justify-between gap-2 rounded-2xl bg-red-50 px-3 py-2">
                            <span className="text-xs font-medium text-red-800">
                              Xóa mục tiêu này?
                            </span>
                            <div className="flex gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  deleteGoal(goal.id);
                                  setConfirmDeleteGoalId(null);
                                  showNotice("Đã xóa mục tiêu.");
                                }}
                                className="min-h-[34px] cursor-pointer rounded-lg bg-red-600 px-3 text-xs font-bold text-white"
                              >
                                Xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteGoalId(null)}
                                className="min-h-[34px] cursor-pointer rounded-lg bg-white px-3 text-xs font-medium text-stone-700"
                              >
                                Hủy
                              </button>
                            </div>
                          </div>
                        )}

                        {canRedeem && (
                          <div className="mt-3 border-t border-[#E5ECE0] pt-3">
                            {confirmRedeemGoalId === goal.id ? (
                              <div className="space-y-2 rounded-2xl bg-[#EBF7E3] p-3">
                                <p className="text-xs font-semibold text-[#1E3D13]">
                                  Xác nhận trừ {formatCoins(goal.targetCoins)} của bé{" "}
                                  {owner?.name} để đổi &ldquo;{goal.title}&rdquo;?
                                </p>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleConfirmRedeem(goal.id, goal.title)}
                                    className="min-h-[40px] flex-1 cursor-pointer rounded-xl bg-[#46B11D] px-3 text-xs font-bold text-white hover:bg-[#3A9616]"
                                  >
                                    Xác nhận đổi thưởng
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmRedeemGoalId(null)}
                                    className="min-h-[40px] cursor-pointer rounded-xl bg-white px-3 text-xs font-medium text-[#1E3D13]"
                                  >
                                    Hủy
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmRedeemGoalId(goal.id)}
                                className="flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[2px]"
                              >
                                <Gift className="h-4 w-4" />
                                <span>
                                  Đổi thưởng / Đã mua (-{formatCoins(goal.targetCoins)})
                                </span>
                              </button>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {purchasedGoals.length > 0 && (
                <div className="space-y-2 pt-1">
                  <p className="text-xs font-semibold text-[#64748B]">
                    Mục tiêu đã đạt ({purchasedGoals.length})
                  </p>
                  {purchasedGoals.map((goal) => {
                    const owner = getChildById(goal.childId);
                    return (
                      <div
                        key={goal.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#CDE6BE] bg-[#F1F9EC] px-3.5 py-2.5"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <Sparkles className="h-4 w-4 shrink-0 text-[#46B11D]" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#1E3D13]">
                              {goal.title}
                            </p>
                            <p className="text-xs font-normal tabular-nums text-[#64748B]">
                              {owner ? `Bé ${owner.name} — ` : ""}Đã đổi với{" "}
                              {formatCoins(goal.targetCoins)}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteGoal(goal.id)}
                          aria-label={`Xóa mục tiêu đã đạt ${goal.title}`}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl text-[#7A8C72] hover:bg-white hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 2B: Quản lý việc nhà */}
            <section aria-labelledby="parent-tasks-heading" className="space-y-3 pt-2">
              <div className="flex items-center justify-between gap-2.5">
                <div className="min-w-0 flex-1">
                  <h2 id="parent-tasks-heading" className="text-base font-bold text-[#1E3D13]">
                    Danh sách việc nhà
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Giao việc phù hợp độ tuổi cho một hoặc nhiều bé
                  </p>
                </div>

                <button
                  type="button"
                  onClick={openAddTaskForm}
                  className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-2xl bg-[#1E3D13] px-3 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#29501B] active:scale-95"
                >
                  <Plus className="h-4 w-4 shrink-0" />
                  <span>Thêm việc</span>
                </button>
              </div>

              {/* Add/Edit Task Form */}
              {showTaskForm && (
                <form
                  onSubmit={handleSaveTask}
                  className="space-y-3.5 rounded-3xl border border-[#CBE5B9] bg-white p-4 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-[#1E3D13]">
                      {editingTaskId ? "Sửa việc nhà" : "Thêm việc nhà mới"}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowTaskForm(false)}
                      className="cursor-pointer whitespace-nowrap text-xs font-medium text-[#64748B] hover:text-[#1E3D13]"
                    >
                      Đóng
                    </button>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#1E3D13]">
                        {editingTaskId ? "Giao cho bé" : "Giao cho bé (chọn nhiều bé)"}
                      </span>
                      {!editingTaskId && state.children.length > 1 && (
                        <button
                          type="button"
                          onClick={() => {
                            const allSelected = state.children.every((c) =>
                              taskChildIds.includes(c.id)
                            );
                            setTaskChildIds(
                              allSelected ? [] : state.children.map((c) => c.id)
                            );
                          }}
                          className="cursor-pointer whitespace-nowrap text-xs font-semibold text-[#2B6E11] hover:underline"
                        >
                          {state.children.every((c) => taskChildIds.includes(c.id))
                            ? "Bỏ chọn tất cả"
                            : "Chọn tất cả"}
                        </button>
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {state.children.map((c) => {
                        const isSelected = taskChildIds.includes(c.id);
                        return (
                          <button
                            key={c.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => toggleTaskChild(c.id)}
                            className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full py-1 pr-3 pl-1.5 text-xs transition-all ${
                              isSelected
                                ? "bg-[#1E3D13] font-semibold text-white shadow-2xs"
                                : "border border-[#DCE6D5] bg-[#F7F9F4] font-medium text-[#1E3D13] hover:bg-[#EBF2E5]"
                            }`}
                          >
                            <ChildAvatar avatar={c.avatar} size="xs" className="h-5 w-5 ring-0" />
                            <span>{c.name}</span>
                            {isSelected && <Check className="h-3.5 w-3.5 text-[#8CE55A]" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="task-title"
                      className="mb-1 block text-xs font-medium text-[#1E3D13]"
                    >
                      Tên việc nhà *
                    </label>
                    <input
                      id="task-title"
                      type="text"
                      value={taskTitle}
                      onChange={(e) => setTaskTitle(e.target.value)}
                      placeholder="VD: Gấp quần áo gọn gàng"
                      className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                    />
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#1E3D13]">
                      Loại công việc
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setTaskType("trach_nhiem")}
                        className={`min-h-[42px] cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-all ${
                          taskType === "trach_nhiem"
                            ? "border-[#1E3D13] bg-[#1E3D13] text-white"
                            : "border-[#E5ECE0] bg-[#F7F9F4] text-[#4D6345]"
                        }`}
                      >
                        Trách nhiệm (0 xu)
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskType("kiem_them")}
                        className={`min-h-[42px] cursor-pointer rounded-xl border px-3 text-xs font-semibold transition-all ${
                          taskType === "kiem_them"
                            ? "border-[#46B11D] bg-[#46B11D] text-white"
                            : "border-[#E5ECE0] bg-[#F7F9F4] text-[#4D6345]"
                        }`}
                      >
                        Kiếm thêm (Có xu)
                      </button>
                    </div>
                  </div>

                  {taskType === "kiem_them" && (
                    <div>
                      <label
                        htmlFor="task-reward"
                        className="mb-1 block text-xs font-medium text-[#1E3D13]"
                      >
                        Số xu thưởng *
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          id="task-reward"
                          type="number"
                          min={1}
                          inputMode="numeric"
                          value={taskReward}
                          onChange={(e) => setTaskReward(e.target.value)}
                          className="min-h-[42px] w-24 rounded-xl border border-[#D4E0CC] bg-white px-3 text-base font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                        />
                        <div className="flex flex-wrap gap-1.5">
                          {["2", "5", "10", "20"].map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => setTaskReward(preset)}
                              className={`min-h-[36px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold tabular-nums ${
                                taskReward === preset
                                  ? "bg-[#F59E0B] text-white"
                                  : "bg-[#FEF3C7] text-[#B45309] hover:bg-[#FDE68A]"
                              }`}
                            >
                              +{preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <span className="mb-1.5 block text-xs font-medium text-[#1E3D13]">
                      Tần suất lặp
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {(["hang_ngay", "cuoi_tuan", "mot_lan"] as TaskFrequency[]).map((freq) => (
                        <button
                          key={freq}
                          type="button"
                          onClick={() => setTaskFrequency(freq)}
                          className={`min-h-[38px] cursor-pointer rounded-xl border px-2 text-xs font-medium transition-all ${
                            taskFrequency === freq
                              ? "border-[#1E3D13] bg-[#1E3D13] text-white"
                              : "border-[#E5ECE0] bg-[#F7F9F4] text-[#4D6345]"
                          }`}
                        >
                          {formatFrequencyLabel(freq)}
                        </button>
                      ))}
                    </div>
                  </div>

                  {taskFormError && (
                    <p className="text-xs font-medium text-red-600" role="alert">
                      {taskFormError}
                    </p>
                  )}

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      className="min-h-[44px] flex-1 cursor-pointer rounded-2xl bg-[#46B11D] px-4 text-sm font-bold text-white hover:bg-[#3A9616]"
                    >
                      {editingTaskId ? "Lưu thay đổi" : "Thêm việc nhà"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowTaskForm(false)}
                      className="min-h-[44px] cursor-pointer rounded-2xl border border-[#DCE6D5] px-4 text-sm font-medium text-[#64748B] hover:bg-[#F1F6EB]"
                    >
                      Hủy
                    </button>
                  </div>
                </form>
              )}

              {/* Task list */}
              <div className="space-y-2.5">
                {filteredTasks.map((task) => {
                  const isEarn = task.type === "kiem_them";
                  const owner = getChildById(task.childId);
                  return (
                    <article
                      key={task.id}
                      className="rounded-3xl border border-[#E5ECE0] bg-white p-3.5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#1E3D13]">{task.title}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            {!filteredChild && owner && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF2E5] py-0.5 pr-2 pl-1 text-[11px] font-semibold text-[#1E3D13]">
                                <ChildAvatar avatar={owner.avatar} size="xs" className="h-4 w-4 ring-0" />
                                <span>{owner.name}</span>
                              </span>
                            )}
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                                isEarn
                                  ? "bg-[#FEF3C7] text-[#B45309]"
                                  : "bg-[#FFF1E6] text-[#EA580C]"
                              }`}
                            >
                              {isEarn ? `Kiếm thêm (+${task.rewardCoins} xu)` : "Trách nhiệm"}
                            </span>
                            <span className="rounded-full bg-[#F1F6EB] px-2.5 py-0.5 text-[11px] font-normal text-[#64748B]">
                              {formatFrequencyLabel(task.frequency)}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditTaskForm(task)}
                            aria-label={`Sửa việc ${task.title}`}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#F1F6EB] text-[#1E3D13] hover:bg-[#E5ECE0]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteTaskId(task.id)}
                            aria-label={`Xóa việc ${task.title}`}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>

                      {confirmDeleteTaskId === task.id && (
                        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-2xl bg-red-50 px-3 py-2">
                          <span className="text-xs font-medium text-red-800">
                            Xóa công việc này?
                          </span>
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteTask(task.id);
                                setConfirmDeleteTaskId(null);
                                showNotice("Đã xóa việc nhà.");
                              }}
                              className="min-h-[34px] cursor-pointer rounded-lg bg-red-600 px-3 text-xs font-bold text-white"
                            >
                              Xóa
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteTaskId(null)}
                              className="min-h-[34px] cursor-pointer rounded-lg bg-white px-3 text-xs font-medium text-stone-700"
                            >
                              Hủy
                            </button>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {/* ================= TAB 3: TIỆN ÍCH & CÀI ĐẶT ================= */}
        {activeTab === "tien_ich" && (
          <div className="space-y-5">
            {/* Multi-device Cloud Sync */}
            <CloudSyncCard onNotice={showNotice} />

            {/* Manage Children Profiles */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EBF7E3] text-[#46B11D]">
                    <Users className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">Hồ sơ các bé</h2>
                    <p className="text-xs font-normal text-[#64748B]">
                      Thêm, sửa hoặc xóa hồ sơ bé trong gia đình
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={openAddChildForm}
                  className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#EBF7E3] px-3 text-xs font-semibold text-[#2B6E11] hover:bg-[#DCF0CF]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0" />
                  <span>Thêm bé</span>
                </button>
              </div>

              <div className="mt-3 space-y-2">
                {state.children.map((child) => (
                  <div
                    key={child.id}
                    className="rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <ChildAvatar avatar={child.avatar} size="sm" />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1E3D13]">
                            Bé {child.name}
                          </p>
                          <p className="text-xs font-normal tabular-nums text-[#64748B]">
                            {formatCoins(child.balanceCoins)} ({child.streakDays} ngày
                            {child.isStreakFrozen ? ", đang đóng băng" : ""})
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditChildForm(child)}
                          aria-label={`Sửa hồ sơ bé ${child.name}`}
                          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-white text-[#1E3D13] ring-1 ring-[#E5ECE0] hover:bg-[#F1F6EB]"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        {state.children.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteChildId(child.id)}
                            aria-label={`Xóa hồ sơ bé ${child.name}`}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-red-50 text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {confirmDeleteChildId === child.id && (
                      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl bg-red-50 px-3 py-2">
                        <span className="text-xs font-medium text-red-800">
                          Xóa bé {child.name} cùng toàn bộ việc & mục tiêu?
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = deleteChild(child.id);
                              setConfirmDeleteChildId(null);
                              if (res.ok) showNotice(`Đã xóa hồ sơ bé ${child.name}.`);
                            }}
                            className="min-h-[32px] cursor-pointer rounded-lg bg-red-600 px-2.5 text-xs font-bold text-white"
                          >
                            Xóa
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteChildId(null)}
                            className="min-h-[32px] cursor-pointer rounded-lg bg-white px-2.5 text-xs font-medium text-stone-700"
                          >
                            Hủy
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* Manual Coin Adjustment */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
                  <Coins className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#1E3D13]">
                    +/- Điều chỉnh xu thủ công
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Thưởng thêm (điểm 10, ngoan ngoãn) hoặc trừ xu
                  </p>
                </div>
              </div>

              <form onSubmit={handleManualAdjust} className="mt-3.5 space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  {state.children.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setAdjustChildId(c.id)}
                      className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-xs ${
                        adjustChildId === c.id
                          ? "bg-[#1E3D13] font-semibold text-white"
                          : "border border-[#DCE6D5] bg-[#F7F9F4] font-medium text-[#1E3D13]"
                      }`}
                    >
                      <ChildAvatar avatar={c.avatar} size="xs" className="h-5 w-5 ring-0" />
                      <span>{c.name}</span>
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setAdjustMode("add")}
                    className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-all ${
                      adjustMode === "add"
                        ? "border-[#46B11D] bg-[#46B11D] text-white"
                        : "border-[#E5ECE0] bg-[#F7F9F4] text-[#4D6345]"
                    }`}
                  >
                    <Plus className="h-4 w-4" />
                    <span>Cộng xu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdjustMode("subtract")}
                    className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border text-sm font-bold transition-all ${
                      adjustMode === "subtract"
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
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(e.target.value)}
                    className="min-h-[42px] w-24 rounded-xl border border-[#D4E0CC] px-3 text-base font-bold tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                  />
                  <div className="flex flex-wrap gap-1.5">
                    {["5", "10", "20", "50"].map((v) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setAdjustAmount(v)}
                        className={`min-h-[36px] cursor-pointer rounded-lg px-2.5 text-xs font-semibold tabular-nums ${
                          adjustAmount === v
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
                  value={adjustNote}
                  onChange={(e) => setAdjustNote(e.target.value)}
                  placeholder="Ghi chú (VD: Thưởng điểm 10 môn Toán)"
                  className="min-h-[44px] w-full rounded-xl border border-[#D4E0CC] px-3.5 text-base text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                />

                <button
                  type="submit"
                  className={`min-h-[44px] w-full cursor-pointer rounded-2xl px-4 text-sm font-bold text-white transition-all active:scale-[0.98] ${
                    adjustMode === "add"
                      ? "bg-[#46B11D] hover:bg-[#3A9616]"
                      : "bg-rose-600 hover:bg-rose-700"
                  }`}
                >
                  {adjustMode === "add"
                    ? `Xác nhận cộng +${adjustAmount || 0} xu`
                    : `Xác nhận trừ -${adjustAmount || 0} xu`}
                </button>
              </form>
            </section>

            {/* Recent History */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF7E3] text-[#46B11D]">
                  <History className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#1E3D13]">
                    Lịch sử cộng/trừ xu gần đây
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Ghi nhận tự động mọi lần duyệt việc và đổi thưởng
                  </p>
                </div>
              </div>

              {filteredHistory.length === 0 ? (
                <p className="mt-4 text-center text-xs font-normal text-[#64748B]">
                  Chưa có lịch sử nào.
                </p>
              ) : (
                <ul className="mt-3 divide-y divide-[#EEF3EA]">
                  {filteredHistory.slice(0, 15).map((item) => {
                    const isPositive = item.coinsDelta > 0;
                    const isZero = item.coinsDelta === 0;
                    const owner = getChildById(item.childId);
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-[#1E3D13]">
                            {item.title}
                          </p>
                          <p className="text-xs font-normal text-[#64748B]">
                            {!filteredChild && owner ? `Bé ${owner.name}, ` : ""}
                            {formatHistoryDate(item.createdAt)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${
                            isZero
                              ? "bg-[#F1F6EB] text-[#64748B]"
                              : isPositive
                                ? "bg-[#EBF7E3] text-[#2F7D12]"
                                : "bg-rose-50 text-rose-700"
                          }`}
                        >
                          {isZero
                            ? "Thói quen"
                            : isPositive
                              ? `+${item.coinsDelta} xu`
                              : `${item.coinsDelta} xu`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            {/* App Name & Change PIN */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F1F6EB] text-[#1E3D13]">
                  <KeyRound className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#1E3D13]">
                    Tên ứng dụng & Mã PIN 4 số
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Đổi tên hiển thị hoặc mã PIN bảo vệ Góc Bố Mẹ
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex gap-2">
                <input
                  type="text"
                  aria-label="Tên ứng dụng"
                  value={appNameInput}
                  onChange={(e) => setAppNameInput(e.target.value)}
                  className="min-h-[42px] flex-1 rounded-xl border border-[#D4E0CC] px-3 text-sm text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    updateAppName(appNameInput);
                    showNotice("Đã cập nhật tên ứng dụng.");
                  }}
                  className="min-h-[42px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl bg-[#1E3D13] px-4 text-xs font-semibold text-white hover:bg-[#29501B]"
                >
                  Lưu tên
                </button>
              </div>

              <form
                onSubmit={handleChangePin}
                autoComplete="off"
                className="mt-4 space-y-2.5 border-t border-[#EEF3EA] pt-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#1E3D13]">
                    Đổi mã PIN 4 số
                    {state.parentPin === APP_CONFIG.defaultPin && (
                      <span className="ml-1.5 font-normal text-[#64748B]">
                        (mặc định: {APP_CONFIG.defaultPin})
                      </span>
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPinDigits((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-medium text-[#4D6345] hover:bg-[#F1F6EB]"
                  >
                    {showPinDigits ? (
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
                      htmlFor="pin-current"
                      className="mb-1 block text-[11px] font-medium text-[#64748B]"
                    >
                      PIN hiện tại
                    </label>
                    <input
                      id="pin-current"
                      name="mamxu_pin_current"
                      type={showPinDigits ? "text" : "password"}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="off"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      maxLength={4}
                      value={currentPinInput}
                      onChange={(e) => {
                        setCurrentPinInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                        if (pinFeedback) setPinFeedback(null);
                      }}
                      placeholder={showPinDigits ? "1234" : "••••"}
                      className="min-h-[42px] w-full rounded-xl border border-[#D4E0CC] px-2 text-center text-base font-semibold tracking-[0.2em] tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pin-new"
                      className="mb-1 block text-[11px] font-medium text-[#64748B]"
                    >
                      PIN mới
                    </label>
                    <input
                      id="pin-new"
                      name="mamxu_pin_new"
                      type={showPinDigits ? "text" : "password"}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      maxLength={4}
                      value={newPinInput}
                      onChange={(e) => {
                        setNewPinInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                        if (pinFeedback) setPinFeedback(null);
                      }}
                      placeholder={showPinDigits ? "0000" : "••••"}
                      className="min-h-[42px] w-full rounded-xl border border-[#D4E0CC] px-2 text-center text-base font-semibold tracking-[0.2em] tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="pin-confirm"
                      className="mb-1 block text-[11px] font-medium text-[#64748B]"
                    >
                      Nhập lại
                    </label>
                    <input
                      id="pin-confirm"
                      name="mamxu_pin_confirm"
                      type={showPinDigits ? "text" : "password"}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="new-password"
                      data-lpignore="true"
                      data-1p-ignore="true"
                      maxLength={4}
                      value={confirmPinInput}
                      onChange={(e) => {
                        setConfirmPinInput(e.target.value.replace(/\D/g, "").slice(0, 4));
                        if (pinFeedback) setPinFeedback(null);
                      }}
                      placeholder={showPinDigits ? "0000" : "••••"}
                      className="min-h-[42px] w-full rounded-xl border border-[#D4E0CC] px-2 text-center text-base font-semibold tracking-[0.2em] tabular-nums text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                    />
                  </div>
                </div>

                {pinFeedback && (
                  <p
                    className={`rounded-xl px-3 py-2 text-xs font-medium ${
                      pinFeedback.type === "ok"
                        ? "bg-[#EBF7E3] text-[#2B6E11]"
                        : "bg-red-50 text-red-700"
                    }`}
                    role={pinFeedback.type === "error" ? "alert" : "status"}
                  >
                    {pinFeedback.text}
                  </p>
                )}

                <button
                  type="submit"
                  className="min-h-[42px] w-full cursor-pointer rounded-2xl border border-[#D4E0CC] bg-[#F7F9F4] px-4 text-sm font-semibold text-[#1E3D13] transition-colors hover:bg-[#EBF2E5] active:scale-[0.99]"
                >
                  Cập nhật mã PIN
                </button>
              </form>
            </section>

            {/* Backup & Restore JSON */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#EBF7E3] text-[#46B11D]">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#1E3D13]">
                    Sao lưu & Khôi phục dữ liệu
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Dữ liệu lưu ngay trên máy (JSON), không cần tài khoản
                  </p>
                </div>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#1E3D13] px-3 text-xs font-bold text-white hover:bg-[#29501B]"
                >
                  <Download className="h-4 w-4 shrink-0" />
                  <span>Sao lưu (Export)</span>
                </button>

                <button
                  type="button"
                  onClick={() => importFileRef.current?.click()}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#D4E0CC] bg-white px-3 text-xs font-semibold text-[#1E3D13] hover:bg-[#F7F9F4]"
                >
                  <Upload className="h-4 w-4 shrink-0" />
                  <span>Khôi phục (Import)</span>
                </button>
                <input
                  ref={importFileRef}
                  type="file"
                  accept="application/json,.json"
                  onChange={handleImportJson}
                  className="sr-only"
                />
              </div>

              {backupFeedback && (
                <p
                  className={`mt-2.5 text-xs font-medium ${
                    backupFeedback.type === "ok" ? "text-[#2F7D12]" : "text-red-600"
                  }`}
                >
                  {backupFeedback.text}
                </p>
              )}

              <div className="mt-4 border-t border-[#EEF3EA] pt-3">
                {confirmResetSeed ? (
                  <div className="flex items-center justify-between gap-2 rounded-2xl bg-red-50 px-3 py-2.5">
                    <span className="text-xs font-medium text-red-800">
                      Đặt lại về dữ liệu mẫu 2 bé (Gạo & Bông)?
                    </span>
                    <div className="flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          resetToSeedData();
                          setConfirmResetSeed(false);
                          showNotice("Đã đặt lại dữ liệu mẫu ban đầu.");
                        }}
                        className="min-h-[34px] cursor-pointer rounded-lg bg-red-600 px-3 text-xs font-bold text-white"
                      >
                        Đặt lại
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetSeed(false)}
                        className="min-h-[34px] cursor-pointer rounded-lg bg-white px-3 text-xs font-medium text-stone-700"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmResetSeed(true)}
                    className="w-full cursor-pointer py-1.5 text-center text-xs font-medium text-[#64748B] hover:text-red-600"
                  >
                    Đặt lại dữ liệu mẫu ban đầu
                  </button>
                )}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Parent Feedback Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="animate-toast-up fixed bottom-6 left-1/2 z-40 flex w-[calc(100%-2rem)] max-w-[390px] items-center gap-2 rounded-2xl bg-[#1E3D13] px-4 py-3 text-sm font-medium text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#46B11D]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
