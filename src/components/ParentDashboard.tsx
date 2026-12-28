"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  Check,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Coins,
  Download,
  Eye,
  EyeOff,
  Flame,
  Gift,
  KeyRound,
  ListTodo,
  PartyPopper,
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
  Users,
} from "lucide-react";
import { APP_CONFIG } from "@/lib/appConfig";
import { useAppStore } from "@/context/AppStoreContext";
import { ChildProfile, GoalItem, TaskItem } from "@/lib/types";
import {
  formatCoins,
  formatFrequencyLabel,
  formatShortVietnameseDate,
  formatVnd,
  getActiveDayKey,
  getTomorrowDateKey,
} from "@/lib/utils";
import { ChildAvatar } from "@/components/ChildAvatar";
import { MamXuMascot } from "@/components/MamXuMascot";
import { getMascotVariantLabel } from "@/lib/mascotVariants";
import { CloudSyncCard } from "@/components/CloudSyncCard";
import { ConfirmDeleteModal } from "@/components/parent/ConfirmDeleteModal";
import { RewardRulesCard } from "@/components/parent/RewardRulesCard";
import {
  AdjustCoinsModal,
  ApproveWishModal,
  ChangePinModal,
  ChildFormModal,
  GoalFormModal,
  TaskFormModal,
} from "@/components/parent/ParentModals";

type ParentView =
  | "overview"
  | "settings"
  | "settings_children"
  | "settings_tasks"
  | "settings_goals"
  | "settings_rules"
  | "settings_system";

interface ConfirmDialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  tone?: "danger" | "primary";
  onConfirm: () => void;
}

interface GroupedTaskCard {
  key: string;
  representative: TaskItem;
  tasks: TaskItem[];
}

function groupManagedTasks(tasks: TaskItem[], shouldGroup: boolean): GroupedTaskCard[] {
  if (!shouldGroup) {
    return tasks.map((t) => ({ key: t.id, representative: t, tasks: [t] }));
  }
  const map = new Map<string, GroupedTaskCard>();
  for (const t of tasks) {
    const sigKey = t.groupId
      ? `grp:${t.groupId}`
      : `sig:${t.title.trim().toLowerCase()}|${t.type}|${t.rewardCoins}|${t.frequency}|${t.effectiveFromDate || ""}|${t.isHidden ? "1" : "0"}`;
    const existing = map.get(sigKey);
    if (existing && !existing.tasks.some((item) => item.childId === t.childId)) {
      existing.tasks.push(t);
    } else if (!existing) {
      map.set(sigKey, { key: sigKey, representative: t, tasks: [t] });
    } else {
      map.set(`single:${t.id}`, {
        key: `single:${t.id}`,
        representative: t,
        tasks: [t],
      });
    }
  }
  return Array.from(map.values());
}

export function ParentDashboard() {
  const router = useRouter();
  const {
    state,
    activeChild,
    setActiveChildId,
    addChild,
    updateChild,
    deleteChild,
    updateAppName,
    updateRewardRules,
    toggleStreakFreeze,
    approveTask,
    approveAllPendingTasks,
    rejectTask,
    resetDailyCompletedTasks,
    addTaskForChildren,
    updateTaskGroup,
    toggleTasksHidden,
    deleteTasks,
    approveGoalProposal,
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
    clearAllChildrenData,
    resetToSeedData,
  } = useAppStore();

  // Navigation view state (Overview vs Settings Menu vs 4 Sub-modules)
  const [view, setView] = useState<ParentView>("overview");
  const [selectedChildFilter, setSelectedChildFilter] = useState<string>("all");
  const [taskModuleTab, setTaskModuleTab] = useState<"trach_nhiem" | "kiem_them">("trach_nhiem");
  const [deferredProposalIds, setDeferredProposalIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  // Modals state (100% modal-based Add / Edit / Approve / PIN / Coins / Confirm)
  const [childModalOpen, setChildModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTasks, setEditingTasks] = useState<TaskItem[] | null>(null);

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);

  const [approvingWish, setApprovingWish] = useState<GoalItem | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [adjustingChild, setAdjustingChild] = useState<ChildProfile | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<ConfirmDialogState | null>(null);

  // System module local controls
  const [appNameInput, setAppNameInput] = useState(state.appName);
  const [testChildId, setTestChildId] = useState<string>(activeChild.id);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: "ok" | "error";
    text: string;
  } | null>(null);
  const importFileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAppNameInput(state.appName);
  }, [state.appName]);

  useEffect(() => {
    if (
      selectedChildFilter !== "all" &&
      !state.children.some((c) => c.id === selectedChildFilter)
    ) {
      setSelectedChildFilter("all");
    }
    if (!state.children.some((c) => c.id === testChildId)) {
      setTestChildId(state.children[0].id);
    }
  }, [state.children, selectedChildFilter, testChildId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  const showNotice = (message: string) => setToast(message);

  const navigateView = (next: ParentView) => {
    setView(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const getChildById = (id: string): ChildProfile | undefined =>
    state.children.find((c) => c.id === id);

  const filteredChild =
    selectedChildFilter === "all" ? null : getChildById(selectedChildFilter) || null;
  const childFilterId = filteredChild ? filteredChild.id : null;

  // Pending counts per child (tasks waiting approval + visible pending proposals)
  const getPendingCountForChild = (childId: string) => {
    const taskCount = state.tasks.filter(
      (t) => t.childId === childId && t.status === "cho_duyet"
    ).length;
    const wishCount = state.goals.filter(
      (g) =>
        g.childId === childId &&
        g.status === "pending_approval" &&
        !deferredProposalIds.includes(g.id)
    ).length;
    return taskCount + wishCount;
  };

  const totalOverviewPending = state.children.reduce(
    (sum, c) => sum + getPendingCountForChild(c.id),
    0
  );

  // Filtered overview items
  const overviewPendingTasks = state.tasks.filter(
    (t) => t.status === "cho_duyet" && (!childFilterId || t.childId === childFilterId)
  );
  const overviewPendingProposals = state.goals.filter(
    (g) =>
      g.status === "pending_approval" &&
      !deferredProposalIds.includes(g.id) &&
      (!childFilterId || g.childId === childFilterId)
  );
  const deferredCountInFilter = state.goals.filter(
    (g) =>
      g.status === "pending_approval" &&
      deferredProposalIds.includes(g.id) &&
      (!childFilterId || g.childId === childFilterId)
  ).length;

  // Filtered datasets for Settings sub-modules
  const managedTasks = childFilterId
    ? state.tasks.filter((t) => t.childId === childFilterId)
    : state.tasks;
  const managedResponsibilityTasks = managedTasks.filter((t) => t.type === "trach_nhiem");
  const managedEarnTasks = managedTasks.filter((t) => t.type === "kiem_them");
  const managedResponsibilityCards = groupManagedTasks(
    managedResponsibilityTasks,
    !filteredChild
  );
  const managedEarnCards = groupManagedTasks(managedEarnTasks, !filteredChild);
  const completedRepeatableCount = managedTasks.filter(
    (t) => t.status === "hoan_thanh" && t.frequency !== "mot_lan"
  ).length;

  const managedGoals = childFilterId
    ? state.goals.filter((g) => g.childId === childFilterId)
    : state.goals;
  const managedPendingGoals = managedGoals.filter((g) => g.status === "pending_approval");
  const managedActiveGoals = managedGoals.filter((g) => g.status === "active");
  const managedPurchasedGoals = managedGoals.filter((g) => g.status === "purchased");

  // Summary counts for the Settings Menu cards (grouped so shared tasks count once)
  const childrenNamesSummary = state.children.map((c) => c.name).join(", ");
  const activeTaskCount = groupManagedTasks(
    state.tasks.filter((t) => !t.isHidden),
    true
  ).length;
  const hiddenTaskCount = groupManagedTasks(
    state.tasks.filter((t) => t.isHidden),
    true
  ).length;
  const activeGoalCount = state.goals.filter((g) => g.status === "active").length;
  const allPendingWishCount = state.goals.filter((g) => g.status === "pending_approval").length;

  // Export / Import JSON handlers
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

  const handleRunTestCelebration = () => {
    const target = getChildById(testChildId) || activeChild;
    setActiveChildId(target.id);
    simulateUnclaimedReward(target.id, 10, "Quà chạy thử ăn mừng (+10 xu)");
    try {
      window.sessionStorage.removeItem(APP_CONFIG.parentSessionKey);
      window.sessionStorage.setItem("mam_xu_test_celebrate", "1");
    } catch {
      // Ignore sessionStorage errors
    }
    router.push("/");
  };

  const isInSubModule =
    view === "settings_children" ||
    view === "settings_tasks" ||
    view === "settings_goals" ||
    view === "settings_rules" ||
    view === "settings_system";

  // Reusable compact child filter strip (used in Tasks & Goals sub-modules)
  const renderSimpleChildFilter = () => (
    <div
      role="tablist"
      aria-label="Lọc theo bé"
      className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
    >
      <button
        type="button"
        role="tab"
        aria-selected={selectedChildFilter === "all"}
        onClick={() => setSelectedChildFilter("all")}
        className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs transition-all ${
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
            className={`inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full py-1 pr-3 pl-1.5 text-xs transition-all ${
              isSelected
                ? "bg-[#1E3D13] font-semibold text-white"
                : "border border-[#DCE6D5] bg-white font-medium text-[#1E3D13] hover:bg-[#F1F6EB]"
            }`}
          >
            <ChildAvatar avatar={child.avatar} size="xs" className="h-5 w-5 ring-0" />
            <span>{child.name}</span>
          </button>
        );
      })}
    </div>
  );

  // Helper to render a single or grouped multi-child task card in Module 2 (Danh sách Việc nhà)
  const renderManagedTaskCard = (card: GroupedTaskCard) => {
    const task = card.representative;
    const taskIds = card.tasks.map((t) => t.id);
    const assignedChildren = card.tasks
      .map((t) => getChildById(t.childId))
      .filter((c): c is ChildProfile => Boolean(c));
    const isEarn = task.type === "kiem_them";
    const isHidden = card.tasks.every((t) => Boolean(t.isHidden));
    const activeDayKey = getActiveDayKey();
    const tomorrowKey = getTomorrowDateKey();
    const isScheduledFuture = Boolean(
      task.effectiveFromDate && task.effectiveFromDate > activeDayKey
    );
    const assignedNamesText = assignedChildren.map((c) => c.name).join(", ");

    return (
      <article
        key={card.key}
        className={`rounded-3xl border bg-white p-3.5 shadow-sm transition-opacity ${
          isHidden ? "border-dashed border-[#D4E0CC] opacity-75" : "border-[#E5ECE0]"
        }`}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {!filteredChild &&
                assignedChildren.map((owner) => (
                  <span
                    key={owner.id}
                    className="inline-flex items-center gap-1 rounded-full bg-[#EBF2E5] py-0.5 pr-2 pl-1 text-[11px] font-semibold text-[#1E3D13]"
                  >
                    <ChildAvatar avatar={owner.avatar} size="xs" className="h-4 w-4 ring-0" />
                    <span>{owner.name}</span>
                  </span>
                ))}
              <span className="rounded-full bg-[#F7F9F4] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                {formatFrequencyLabel(task.frequency)}
              </span>
              {isScheduledFuture && task.effectiveFromDate && (
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-[#0369A1]">
                  {task.effectiveFromDate === tomorrowKey
                    ? "Từ 06:00 ngày mai"
                    : `Từ ${formatShortVietnameseDate(task.effectiveFromDate)}`}
                </span>
              )}
              {isHidden && (
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-semibold text-stone-600">
                  Đang tạm ẩn
                </span>
              )}
            </div>
            <h3
              className={`mt-1.5 text-[15px] font-semibold leading-snug ${
                isHidden ? "text-[#64748B] line-through" : "text-[#1E3D13]"
              }`}
            >
              {task.title}
            </h3>
          </div>

          {isEarn && (
            <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-[#FEF3C7] px-2.5 py-1 text-xs font-bold tabular-nums text-[#B45309]">
              <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />+{task.rewardCoins} xu
            </span>
          )}
        </div>

        <div className="mt-3 flex items-center gap-1.5 border-t border-[#EEF3EA] pt-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingTasks(card.tasks);
              setTaskModalOpen(true);
            }}
            className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[#F1F6EB] px-2.5 text-xs font-semibold text-[#1E3D13] transition-colors hover:bg-[#E5ECE0]"
          >
            <Pencil className="h-3.5 w-3.5 shrink-0" />
            <span>Sửa</span>
          </button>

          <button
            type="button"
            onClick={() => {
              toggleTasksHidden(taskIds);
              showNotice(
                isHidden
                  ? `Đã hiện lại việc "${task.title}".`
                  : `Đã tạm ẩn việc "${task.title}" khỏi danh sách của bé.`
              );
            }}
            className={`inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
              isHidden
                ? "border-[#CBE5B9] bg-[#EBF7E3] text-[#2B6E11] hover:bg-[#DCF0CF]"
                : "border-[#E5ECE0] bg-white text-[#4D6345] hover:bg-[#F7F9F4]"
            }`}
          >
            {isHidden ? (
              <>
                <Eye className="h-3.5 w-3.5 shrink-0" />
                <span>Hiện lại</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5 shrink-0" />
                <span>Tạm ẩn</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() =>
              setConfirmDialog({
                title: "Xóa việc nhà",
                message:
                  card.tasks.length > 1
                    ? `Bạn chắc chắn muốn xóa việc "${task.title}" của cả ${assignedNamesText}?`
                    : `Bạn chắc chắn muốn xóa việc "${task.title}"?`,
                confirmLabel: "Xác nhận xóa",
                tone: "danger",
                onConfirm: () => {
                  deleteTasks(taskIds);
                  setConfirmDialog(null);
                  showNotice(`Đã xóa việc "${task.title}".`);
                },
              })
            }
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-red-50 px-3 text-xs font-semibold text-red-600 transition-colors hover:bg-red-100"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" />
            <span>Xóa</span>
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="min-h-dvh bg-[#F7F9F4] pb-12 safe-bottom">
      {/* ==================== STICKY TOP HEADER (2-AREA NAVIGATION) ==================== */}
      <header className="sticky top-0 z-20 border-b border-[#E5ECE0] bg-[#F7F9F4]/95 px-4 py-3 backdrop-blur-md safe-top">
        <div className="flex items-center justify-between gap-2">
          {/* Left: Always exit back to child's garden */}
          <Link
            href="/"
            onClick={() => {
              try {
                window.sessionStorage.removeItem(APP_CONFIG.parentSessionKey);
              } catch {
                // Ignore
              }
            }}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#DCE6D5] bg-white px-3 py-1.5 text-sm font-semibold text-[#1E3D13] shadow-2xs transition-all hover:bg-[#F1F6EB] active:scale-95"
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>Về khu vườn</span>
          </Link>

          {/* Right: Settings (from Overview) OR Back (from Settings / Sub-module) */}
          {view === "overview" && (
            <button
              type="button"
              onClick={() => navigateView("settings")}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#1E3D13] px-3.5 py-1.5 text-sm font-semibold text-white shadow-2xs transition-all hover:bg-[#29501B] active:scale-95"
            >
              <Settings className="h-4 w-4 shrink-0" />
              <span>Cài đặt</span>
            </button>
          )}

          {view === "settings" && (
            <button
              type="button"
              onClick={() => navigateView("overview")}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#CBE5B9] bg-[#EBF7E3] px-3.5 py-1.5 text-sm font-semibold text-[#1E3D13] transition-all hover:bg-[#DCF0CF] active:scale-95"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              <span>Quay lại</span>
            </button>
          )}

          {isInSubModule && (
            <button
              type="button"
              onClick={() => navigateView("settings")}
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#CBE5B9] bg-[#EBF7E3] px-3 py-1.5 text-xs font-bold text-[#1E3D13] transition-all hover:bg-[#DCF0CF] active:scale-95"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>Quay lại Cài đặt</span>
            </button>
          )}
        </div>
      </header>

      <main className="px-4 pt-4">
        {/* ========================================================================
         * AREA 1: DEFAULT SCREEN — "CẦN DUYỆT" (OVERVIEW)
         * ======================================================================== */}
        {view === "overview" && (
          <div className="space-y-5">
            {/* Screen title + Quick Child Filter Pills */}
            <section className="space-y-3">
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                  Cần duyệt hôm nay
                </h1>
                <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                  Kiểm tra việc các bé đã làm và chốt giá ước mơ mới
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Lọc nhanh theo bé"
                className="flex items-center gap-1.5 overflow-x-auto pb-0.5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={selectedChildFilter === "all"}
                  onClick={() => setSelectedChildFilter("all")}
                  className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs transition-all ${
                    selectedChildFilter === "all"
                      ? "bg-[#1E3D13] font-bold text-white shadow-xs"
                      : "border border-[#DCE6D5] bg-white font-semibold text-[#4D6345] hover:bg-[#F1F6EB]"
                  }`}
                >
                  <span>Tất cả ({totalOverviewPending})</span>
                </button>

                {state.children.map((child) => {
                  const isSelected = selectedChildFilter === child.id;
                  const count = getPendingCountForChild(child.id);
                  return (
                    <button
                      key={child.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedChildFilter(child.id)}
                      className={`inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full py-1 pr-3 pl-1.5 text-xs transition-all ${
                        isSelected
                          ? "bg-[#1E3D13] font-bold text-white shadow-xs"
                          : "border border-[#DCE6D5] bg-white font-semibold text-[#1E3D13] hover:bg-[#F1F6EB]"
                      }`}
                    >
                      <ChildAvatar avatar={child.avatar} size="xs" className="h-5 w-5 ring-0" />
                      <span>
                        {child.name} ({count})
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Quick Status Summary Cards (2-col compact row) */}
            <section aria-label="Tóm tắt nhanh các bé">
              <div className="grid grid-cols-2 gap-2.5">
                {state.children.map((child) => {
                  const isHighlighted = selectedChildFilter === child.id;
                  return (
                    <button
                      key={child.id}
                      type="button"
                      onClick={() =>
                        setSelectedChildFilter((cur) =>
                          cur === child.id ? "all" : child.id
                        )
                      }
                      className={`cursor-pointer rounded-2xl border p-3 text-left transition-all ${
                        isHighlighted
                          ? "border-[#46B11D] bg-[#F4FAF0] ring-1 ring-[#46B11D]/40"
                          : "border-[#E5ECE0] bg-white hover:border-[#CBE5B9]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <ChildAvatar avatar={child.avatar} size="xs" className="h-6 w-6" />
                          <span className="truncate text-sm font-bold text-[#1E3D13]">
                            {child.name}
                          </span>
                        </div>
                        {child.isStreakFrozen && (
                          <span
                            title="Đang đóng băng chuỗi ngày"
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sky-100 text-[#0284C7]"
                          >
                            <Snowflake className="h-3 w-3" />
                          </span>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-between gap-1 text-xs tabular-nums">
                        <span className="inline-flex items-center gap-1 font-bold text-[#1E3D13]">
                          <Coins className="h-3.5 w-3.5 text-[#F59E0B]" />
                          <span>{formatCoins(child.balanceCoins)}</span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-0.5 font-semibold ${
                            child.isStreakFrozen ? "text-[#0284C7]" : "text-[#EA580C]"
                          }`}
                        >
                          <Flame className="h-3.5 w-3.5" />
                          <span>{child.streakDays} ngày</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Empty State when ALL caught up */}
            {overviewPendingTasks.length === 0 && overviewPendingProposals.length === 0 ? (
              <section className="rounded-3xl border border-[#E5ECE0] bg-white px-5 py-8 text-center shadow-sm">
                <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
                  <CheckCircle2 className="h-7 w-7" />
                </div>
                <p className="mt-3 text-base font-bold text-[#1E3D13]">
                  Hôm nay đã duyệt xong hết rồi!
                </p>
                <p className="mt-1 text-sm font-normal text-[#64748B]">
                  Các bé đang làm rất tốt.
                </p>

                {deferredCountInFilter > 0 && (
                  <button
                    type="button"
                    onClick={() => setDeferredProposalIds([])}
                    className="mt-4 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl bg-[#F1F6EB] px-3.5 text-xs font-semibold text-[#1E3D13] hover:bg-[#E5ECE0]"
                  >
                    <span>Xem lại {deferredCountInFilter} ước mơ đã tạm gác</span>
                  </button>
                )}
              </section>
            ) : (
              <>
                {/* Group 1: Việc chờ duyệt */}
                {overviewPendingTasks.length > 0 && (
                  <section aria-label="Việc chờ duyệt" className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="flex items-center gap-1.5 text-base font-bold text-[#1E3D13]">
                        <span>Việc chờ duyệt</span>
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#EA580C] px-1.5 text-xs font-bold tabular-nums text-white">
                          {overviewPendingTasks.length}
                        </span>
                      </h2>

                      {overviewPendingTasks.length >= 2 && (
                        <button
                          type="button"
                          onClick={() => {
                            const count = approveAllPendingTasks(childFilterId);
                            if (count > 0) {
                              showNotice(`Đã duyệt tất cả ${count} việc!`);
                            }
                          }}
                          className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#46B11D] px-3 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95"
                        >
                          <CheckCheck className="h-3.5 w-3.5 shrink-0" />
                          <span>Duyệt tất cả</span>
                        </button>
                      )}
                    </div>

                    <div className="space-y-2.5">
                      {overviewPendingTasks.map((task) => {
                        const isEarn = task.type === "kiem_them";
                        const owner = getChildById(task.childId);
                        return (
                          <article
                            key={task.id}
                            className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {owner && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#EBF2E5] py-0.5 pr-2 pl-1 text-[11px] font-semibold text-[#1E3D13]">
                                      <ChildAvatar
                                        avatar={owner.avatar}
                                        size="xs"
                                        className="h-4 w-4 ring-0"
                                      />
                                      <span>Bé {owner.name}</span>
                                    </span>
                                  )}
                                  <span
                                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                      isEarn
                                        ? "bg-[#FEF3C7] text-[#B45309]"
                                        : "bg-[#FFF1E6] text-[#EA580C]"
                                    }`}
                                  >
                                    {isEarn ? "Việc kiếm thêm" : "Việc trách nhiệm"}
                                  </span>
                                </div>
                                <h3 className="mt-1.5 text-base font-semibold leading-snug text-[#1E3D13]">
                                  {task.title}
                                </h3>
                              </div>

                              {isEarn && (
                                <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-2xl bg-[#FEF3C7] px-2.5 py-1 text-sm font-bold tabular-nums text-[#B45309]">
                                  <Coins className="h-4 w-4 text-[#F59E0B]" />+
                                  {task.rewardCoins} xu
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
                                      ? `Đã duyệt và thưởng +${task.rewardCoins} xu!`
                                      : "Đã duyệt việc trách nhiệm!"
                                  );
                                }}
                                className="flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[2px]"
                              >
                                <Check className="h-4 w-4 shrink-0" />
                                <span>Duyệt</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  rejectTask(task.id);
                                  showNotice("Đã chuyển lại để bé làm kỹ hơn.");
                                }}
                                className="flex min-h-[46px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-stone-300 bg-white px-3 text-sm font-semibold text-stone-700 transition-all hover:bg-stone-50 active:scale-[0.98]"
                              >
                                <RotateCcw className="h-4 w-4 shrink-0" />
                                <span>Nhắc làm lại</span>
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}

                {/* Group 2: Ước mơ mới con đề xuất */}
                {overviewPendingProposals.length > 0 && (
                  <section aria-label="Ước mơ mới con đề xuất" className="space-y-3">
                    <h2 className="flex items-center gap-1.5 text-base font-bold text-[#1E3D13]">
                      <Gift className="h-4.5 w-4.5 text-[#46B11D]" />
                      <span>Ước mơ mới con đề xuất</span>
                      <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FEF3C7] px-1.5 text-xs font-bold tabular-nums text-[#B45309]">
                        {overviewPendingProposals.length}
                      </span>
                    </h2>

                    <div className="space-y-2.5">
                      {overviewPendingProposals.map((goal) => {
                        const owner = getChildById(goal.childId);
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
                                    <ChildAvatar
                                      avatar={owner.avatar}
                                      size="xs"
                                      className="h-4 w-4 ring-0"
                                    />
                                    <span>Bé {owner.name} đề xuất</span>
                                  </span>
                                )}
                                <h3 className="mt-1 truncate text-base font-semibold text-[#1E3D13]">
                                  {goal.title}
                                </h3>
                              </div>
                            </div>

                            <div className="mt-3.5 flex gap-2">
                              <button
                                type="button"
                                onClick={() => setApprovingWish(goal)}
                                className="flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3 text-sm font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[2px]"
                              >
                                <Check className="h-4 w-4 shrink-0" />
                                <span>Chốt giá xu &amp; Duyệt</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setDeferredProposalIds((prev) => [...prev, goal.id]);
                                  showNotice(
                                    "Đã để lại trong Kho ước mơ để bố mẹ duyệt sau."
                                  );
                                }}
                                className="flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-2xl border border-stone-300 bg-white px-4 text-sm font-semibold text-stone-600 transition-colors hover:bg-stone-50"
                              >
                                Để sau
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                )}
              </>
            )}
          </div>
        )}

        {/* ========================================================================
         * AREA 2: SETTINGS MENU — 4 INDEPENDENT MODULE CARDS ONLY
         * ======================================================================== */}
        {view === "settings" && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                Cài đặt
              </h1>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Chọn mục bố mẹ muốn quản lý hoặc điều chỉnh
              </p>
            </div>

            <div className="space-y-3">
              {/* Module 1: Hồ sơ các bé */}
              <button
                type="button"
                onClick={() => navigateView("settings_children")}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-3xl border border-[#E5ECE0] bg-white p-4 text-left shadow-sm transition-all hover:border-[#CBE5B9] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
                    <Users className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">
                      Hồ sơ các bé ({childrenNamesSummary})
                    </h2>
                    <p className="mt-0.5 truncate text-xs font-normal text-[#64748B]">
                      Tên, avatar, tỷ lệ xu &amp; đóng băng chuỗi
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#94A3B8]" />
              </button>

              {/* Module 2: Danh sách Việc nhà */}
              <button
                type="button"
                onClick={() => navigateView("settings_tasks")}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-3xl border border-[#E5ECE0] bg-white p-4 text-left shadow-sm transition-all hover:border-[#CBE5B9] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
                    <ListTodo className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">
                      Danh sách Việc nhà
                    </h2>
                    <p className="mt-0.5 truncate text-xs font-normal text-[#64748B]">
                      {activeTaskCount} việc đang bật
                      {hiddenTaskCount > 0 ? `, ${hiddenTaskCount} việc tạm ẩn` : ""}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#94A3B8]" />
              </button>

              {/* Module 3: Kho ước mơ & Phần thưởng */}
              <button
                type="button"
                onClick={() => navigateView("settings_goals")}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-3xl border border-[#E5ECE0] bg-white p-4 text-left shadow-sm transition-all hover:border-[#CBE5B9] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFF1E6] text-[#EA580C]">
                    <Gift className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">
                      Kho ước mơ &amp; Phần thưởng
                    </h2>
                    <p className="mt-0.5 truncate text-xs font-normal text-[#64748B]">
                      {activeGoalCount} mục tiêu đang để dành
                      {allPendingWishCount > 0
                        ? `, ${allPendingWishCount} chờ chốt giá`
                        : ""}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#94A3B8]" />
              </button>

              {/* Module 4: Quy tắc thưởng & chuỗi ngày */}
              <button
                type="button"
                onClick={() => navigateView("settings_rules")}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-3xl border border-[#E5ECE0] bg-white p-4 text-left shadow-sm transition-all hover:border-[#CBE5B9] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
                    <Award className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">
                      Quy tắc thưởng &amp; chuỗi ngày
                    </h2>
                    <p className="mt-0.5 truncate text-xs font-normal text-[#64748B]">
                      Thưởng ngày +{state.rewardRules.dailyBonusCoins} xu, mốc streak
                      {state.rewardRules.missedPenaltyEnabled
                        ? ` & trừ -${state.rewardRules.missedPenaltyCoins} xu`
                        : " & phạt bỏ sót"}
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#94A3B8]" />
              </button>

              {/* Module 5: Hệ thống & Bảo mật */}
              <button
                type="button"
                onClick={() => navigateView("settings_system")}
                className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-3xl border border-[#E5ECE0] bg-white p-4 text-left shadow-sm transition-all hover:border-[#CBE5B9] active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#EBF2E5] text-[#1E3D13]">
                    <ShieldCheck className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">
                      Hệ thống &amp; Bảo mật
                    </h2>
                    <p className="mt-0.5 truncate text-xs font-normal text-[#64748B]">
                      Đổi mã PIN, đồng bộ thiết bị, kiểm thử &amp; sao lưu
                    </p>
                  </div>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-[#94A3B8]" />
              </button>
            </div>
          </div>
        )}

        {/* ========================================================================
         * MODULE 1: HỒ SƠ CÁC BÉ
         * ======================================================================== */}
        {view === "settings_children" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                  Hồ sơ các bé
                </h1>
                <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                  Quản lý thông tin, hũ xu và đóng băng chuỗi ngày nghỉ
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingChild(null);
                  setChildModalOpen(true);
                }}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Thêm bé</span>
              </button>
            </div>

            <div className="space-y-3">
              {state.children.map((child) => {
                const frozen = Boolean(child.isStreakFrozen);
                return (
                  <article
                    key={child.id}
                    className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <ChildAvatar avatar={child.avatar} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h2 className="truncate text-base font-bold text-[#1E3D13]">
                              Bé {child.name}
                            </h2>
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#D4E6C8] bg-[#F2FAE9] px-2 py-0.5 text-[11px] font-semibold text-[#2F7D12]">
                              {getMascotVariantLabel(child.mascotVariant)}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs font-semibold tabular-nums text-[#D97706]">
                            {formatCoins(child.balanceCoins)}{" "}
                            <span className="font-normal text-[#64748B]">
                              (~{formatVnd(child.balanceCoins, child.coinToVndRate)})
                            </span>
                          </p>
                          <p className="mt-0.5 text-[11px] font-normal tabular-nums text-[#64748B]">
                            Quy đổi: 1 xu ={" "}
                            {child.coinToVndRate.toLocaleString("vi-VN")}đ, chuỗi{" "}
                            {child.streakDays} ngày
                          </p>
                        </div>
                      </div>
                      <MamXuMascot
                        size="sm"
                        stage="sprout"
                        variant={child.mascotVariant}
                        className="shrink-0"
                      />
                    </div>

                    {/* Freeze streak toggle right on child card */}
                    <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl bg-[#F7F9F4] px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3D13]">
                          <Snowflake className="h-3.5 w-3.5 shrink-0 text-[#0284C7]" />
                          <span>Đóng băng chuỗi (Nghỉ/Ốm)</span>
                        </p>
                        <p className="mt-0.5 text-[11px] font-normal text-[#64748B]">
                          {frozen
                            ? `Đang bảo vệ chuỗi ${child.streakDays} ngày`
                            : "Giữ chuỗi không bị mất khi nhà đi chơi hoặc bé ốm"}
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={frozen}
                        aria-label={`Đóng băng chuỗi cho bé ${child.name}`}
                        onClick={() => {
                          toggleStreakFreeze(child.id);
                          showNotice(
                            frozen
                              ? `Đã tắt đóng băng chuỗi cho bé ${child.name}.`
                              : `Đã bật đóng băng chuỗi cho bé ${child.name}!`
                          );
                        }}
                        className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                          frozen ? "bg-[#0284C7]" : "bg-[#D4E0CC]"
                        }`}
                      >
                        <span
                          className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                            frozen ? "translate-x-6" : "translate-x-1"
                          }`}
                        />
                      </button>
                    </div>

                    {/* Card actions: +/- Xu | Sửa | Xóa */}
                    <div className="mt-3 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAdjustingChild(child)}
                        className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#F5DE9B] bg-[#FFFBEB] px-2.5 text-xs font-semibold text-[#B45309] hover:bg-[#FEF3C7]"
                      >
                        <Coins className="h-3.5 w-3.5 shrink-0" />
                        <span>+/- Xu</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setEditingChild(child);
                          setChildModalOpen(true);
                        }}
                        className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[#F1F6EB] px-2.5 text-xs font-semibold text-[#1E3D13] hover:bg-[#E5ECE0]"
                      >
                        <Pencil className="h-3.5 w-3.5 shrink-0" />
                        <span>Sửa</span>
                      </button>

                      {state.children.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: "Xóa hồ sơ bé",
                              message: `Bạn chắc chắn muốn xóa hồ sơ bé "${child.name}" cùng toàn bộ việc nhà và ước mơ của bé?`,
                              confirmLabel: "Xác nhận xóa",
                              tone: "danger",
                              onConfirm: () => {
                                const res = deleteChild(child.id);
                                setConfirmDialog(null);
                                if (res.ok) showNotice(`Đã xóa hồ sơ bé ${child.name}.`);
                              },
                            })
                          }
                          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-red-50 px-3 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        )}

        {/* ========================================================================
         * MODULE 2: DANH SÁCH VIỆC NHÀ
         * ======================================================================== */}
        {view === "settings_tasks" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                  Danh sách Việc nhà
                </h1>
                <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                  Thêm, sửa, tạm ẩn hoặc xóa việc nhà cho từng bé
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingTasks(null);
                  setTaskModalOpen(true);
                }}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3.5 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Thêm việc</span>
              </button>
            </div>

            {renderSimpleChildFilter()}

            {completedRepeatableCount > 0 && (
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#E5ECE0] bg-white px-3.5 py-2.5">
                <p className="text-xs font-medium text-[#4D6345]">
                  Có {completedRepeatableCount} việc lặp lại đã xong hôm nay
                </p>
                <button
                  type="button"
                  onClick={() => {
                    resetDailyCompletedTasks(childFilterId);
                    showNotice("Đã mở lại các việc lặp cho ngày mới.");
                  }}
                  className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl bg-[#F1F6EB] px-2.5 text-xs font-semibold text-[#1E3D13] hover:bg-[#E5ECE0]"
                >
                  <RefreshCw className="h-3.5 w-3.5 shrink-0" />
                  <span>Mở lại</span>
                </button>
              </div>
            )}

            {/* 2 Clear Tabs: Việc trách nhiệm | Việc kiếm thêm */}
            <div
              role="tablist"
              aria-label="Loại việc nhà"
              className="grid grid-cols-2 gap-1.5 rounded-2xl border border-[#DCE6D5] bg-[#EBF2E5] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={taskModuleTab === "trach_nhiem"}
                onClick={() => setTaskModuleTab("trach_nhiem")}
                className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs transition-all ${
                  taskModuleTab === "trach_nhiem"
                    ? "bg-white font-bold text-[#1E3D13] shadow-xs ring-1 ring-[#EA580C]/20"
                    : "font-semibold text-[#4D6345] hover:text-[#1E3D13]"
                }`}
              >
                <Flame
                  className={`h-3.5 w-3.5 shrink-0 ${
                    taskModuleTab === "trach_nhiem" ? "text-[#EA580C]" : "text-[#7A8C72]"
                  }`}
                />
                <span>Trách nhiệm ({managedResponsibilityCards.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={taskModuleTab === "kiem_them"}
                onClick={() => setTaskModuleTab("kiem_them")}
                className={`flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2 text-xs transition-all ${
                  taskModuleTab === "kiem_them"
                    ? "bg-white font-bold text-[#1E3D13] shadow-xs ring-1 ring-[#46B11D]/25"
                    : "font-semibold text-[#4D6345] hover:text-[#1E3D13]"
                }`}
              >
                <Coins
                  className={`h-3.5 w-3.5 shrink-0 ${
                    taskModuleTab === "kiem_them" ? "text-[#F59E0B]" : "text-[#7A8C72]"
                  }`}
                />
                <span>Kiếm thêm ({managedEarnCards.length})</span>
              </button>
            </div>

            {taskModuleTab === "trach_nhiem" ? (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FFF1E6] px-2.5 py-0.5 text-[11px] font-semibold text-[#C2410C]">
                    <Flame className="h-3 w-3" />
                    <span>Giữ chuỗi ngày (0 xu)</span>
                  </span>
                </div>

                {managedResponsibilityCards.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#D6E2CE] bg-white/75 p-4 text-center text-xs text-[#64748B]">
                    Chưa có việc trách nhiệm nào.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {managedResponsibilityCards.map(renderManagedTaskCard)}
                  </div>
                )}
              </section>
            ) : (
              <section className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                    <Coins className="h-3 w-3 text-[#F59E0B]" />
                    <span>Làm thêm để thưởng xu</span>
                  </span>
                </div>

                {managedEarnCards.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-[#D6E2CE] bg-white/75 p-4 text-center text-xs text-[#64748B]">
                    Chưa có việc kiếm thêm nào.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {managedEarnCards.map(renderManagedTaskCard)}
                  </div>
                )}
              </section>
            )}
          </div>
        )}

        {/* ========================================================================
         * MODULE 3: KHO ƯỚC MƠ & PHẦN THƯỞNG
         * ======================================================================== */}
        {view === "settings_goals" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                  Kho ước mơ
                </h1>
                <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                  Quản lý món đồ bé đang để dành và đổi thưởng khi đủ xu
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setEditingGoal(null);
                  setGoalModalOpen(true);
                }}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3 text-xs font-bold text-white shadow-xs transition-all hover:bg-[#3A9616] active:scale-95"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Thêm ước mơ gợi ý</span>
              </button>
            </div>

            {renderSimpleChildFilter()}

            {/* Pending Proposals */}
            {managedPendingGoals.length > 0 && (
              <section className="space-y-2.5">
                <h2 className="text-sm font-bold text-[#B45309]">
                  Chờ chốt giá xu ({managedPendingGoals.length})
                </h2>
                {managedPendingGoals.map((goal) => {
                  const owner = getChildById(goal.childId);
                  return (
                    <article
                      key={goal.id}
                      className="rounded-3xl border border-[#F5DE9B] bg-white p-3.5 shadow-sm"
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
                              <ChildAvatar
                                avatar={owner.avatar}
                                size="xs"
                                className="h-4 w-4 ring-0"
                              />
                              <span>Bé {owner.name}</span>
                            </span>
                          )}
                          <h3 className="mt-1 truncate text-sm font-bold text-[#1E3D13]">
                            {goal.title}
                          </h3>
                        </div>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => setApprovingWish(goal)}
                          className="inline-flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[#46B11D] px-3 text-xs font-bold text-white hover:bg-[#3A9616]"
                        >
                          <Check className="h-3.5 w-3.5 shrink-0" />
                          <span>Chốt giá xu &amp; Duyệt</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmDialog({
                              title: "Xóa ước mơ đề xuất",
                              message: `Bạn chắc chắn muốn xóa ước mơ "${goal.title}"?`,
                              confirmLabel: "Xác nhận xóa",
                              tone: "danger",
                              onConfirm: () => {
                                deleteGoal(goal.id);
                                setConfirmDialog(null);
                                showNotice(`Đã xóa ước mơ "${goal.title}".`);
                              },
                            })
                          }
                          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-red-50 px-3 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          <Trash2 className="h-3.5 w-3.5 shrink-0" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </section>
            )}

            {/* Active Goals */}
            <section className="space-y-2.5">
              <h2 className="text-sm font-bold text-[#1E3D13]">
                Đang để dành ({managedActiveGoals.length})
              </h2>

              {managedActiveGoals.length === 0 ? (
                <p className="rounded-2xl border border-dashed border-[#D6E2CE] bg-white/75 p-4 text-center text-xs text-[#64748B]">
                  Chưa có mục tiêu nào đang tiết kiệm.
                </p>
              ) : (
                <div className="space-y-3">
                  {managedActiveGoals.map((goal) => {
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
                                  <ChildAvatar
                                    avatar={owner.avatar}
                                    size="xs"
                                    className="h-4 w-4 ring-0"
                                  />
                                  <span>{owner.name}</span>
                                </span>
                              )}
                              {goal.isPrimary && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EBF7E3] px-2 py-0.5 text-[11px] font-semibold text-[#2F7D12]">
                                  <Pin className="h-3 w-3" />
                                  <span>Ưu tiên</span>
                                </span>
                              )}
                            </div>

                            <h3 className="mt-1 truncate text-sm font-bold text-[#1E3D13]">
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
                        </div>

                        {canRedeem && (
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: "Xác nhận đổi thưởng",
                                message: `Trừ ${formatCoins(goal.targetCoins)} của bé ${owner?.name || ""} để đổi "${goal.title}"?`,
                                confirmLabel: "Xác nhận đổi",
                                tone: "primary",
                                onConfirm: () => {
                                  const res = redeemGoal(goal.id);
                                  setConfirmDialog(null);
                                  if (res.ok) {
                                    showNotice(
                                      `Chúc mừng! Đã đổi thưởng "${goal.title}" thành công.`
                                    );
                                  } else if (res.error) {
                                    showNotice(res.error);
                                  }
                                },
                              })
                            }
                            className="mt-3 flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#46B11D] px-4 text-xs font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
                          >
                            <Gift className="h-4 w-4 shrink-0" />
                            <span>
                              Đổi thưởng / Đã mua (-{formatCoins(goal.targetCoins)})
                            </span>
                          </button>
                        )}

                        <div className="mt-3 flex items-center gap-1.5 border-t border-[#EEF3EA] pt-2.5">
                          {!goal.isPrimary && (
                            <button
                              type="button"
                              onClick={() => {
                                setPrimaryGoal(goal.id);
                                showNotice(`Đã chọn "${goal.title}" làm mục tiêu ưu tiên.`);
                              }}
                              className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-[#DCE6D5] bg-[#F7F9F4] px-2.5 text-xs font-semibold text-[#1E3D13] hover:bg-[#EBF2E5]"
                            >
                              <Pin className="h-3.5 w-3.5 shrink-0 text-[#46B11D]" />
                              <span>Ưu tiên</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setEditingGoal(goal);
                              setGoalModalOpen(true);
                            }}
                            className="inline-flex min-h-[36px] flex-1 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-[#F1F6EB] px-2.5 text-xs font-semibold text-[#1E3D13] hover:bg-[#E5ECE0]"
                          >
                            <Pencil className="h-3.5 w-3.5 shrink-0" />
                            <span>Sửa</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDialog({
                                title: "Xóa ước mơ",
                                message: `Bạn chắc chắn muốn xóa ước mơ "${goal.title}"?`,
                                confirmLabel: "Xác nhận xóa",
                                tone: "danger",
                                onConfirm: () => {
                                  deleteGoal(goal.id);
                                  setConfirmDialog(null);
                                  showNotice(`Đã xóa ước mơ "${goal.title}".`);
                                },
                              })
                            }
                            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-red-50 px-3 text-xs font-semibold text-red-600 hover:bg-red-100"
                          >
                            <Trash2 className="h-3.5 w-3.5 shrink-0" />
                            <span>Xóa</span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Purchased Goals */}
            {managedPurchasedGoals.length > 0 && (
              <section className="space-y-2 pt-1">
                <h2 className="text-sm font-bold text-[#64748B]">
                  Đã đổi xong ({managedPurchasedGoals.length})
                </h2>
                {managedPurchasedGoals.map((goal) => {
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
                        onClick={() =>
                          setConfirmDialog({
                            title: "Xóa mục tiêu đã đổi",
                            message: `Bạn chắc chắn muốn xóa lịch sử đổi thưởng "${goal.title}"?`,
                            confirmLabel: "Xác nhận xóa",
                            tone: "danger",
                            onConfirm: () => {
                              deleteGoal(goal.id);
                              setConfirmDialog(null);
                              showNotice("Đã xóa mục tiêu đã đổi.");
                            },
                          })
                        }
                        aria-label={`Xóa mục tiêu đã đổi ${goal.title}`}
                        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#7A8C72] hover:bg-white hover:text-red-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        )}

        {/* ========================================================================
         * MODULE 4: QUY TẮC THƯỞNG & CHUỖI NGÀY
         * ======================================================================== */}
        {view === "settings_rules" && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                Quy tắc thưởng &amp; chuỗi ngày
              </h1>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Cài đặt thưởng hoàn thành ngày, mốc Streak và trừ xu nếu bỏ sót
              </p>
            </div>

            <RewardRulesCard
              rules={state.rewardRules}
              onSave={updateRewardRules}
              onNotice={showNotice}
            />
          </div>
        )}

        {/* ========================================================================
         * MODULE 5: HỆ THỐNG & BẢO MẬT
         * ======================================================================== */}
        {view === "settings_system" && (
          <div className="space-y-4">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-[#1E3D13]">
                Hệ thống &amp; Bảo mật
              </h1>
              <p className="mt-0.5 text-xs font-normal text-[#64748B]">
                Mã PIN bảo vệ, đồng bộ thiết bị, kiểm thử và sao lưu dữ liệu
              </p>
            </div>

            {/* 4A. Mã PIN & Tên ứng dụng */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 flex-1 items-center gap-2.5">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF7E3] text-[#46B11D]">
                    <KeyRound className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-base font-bold text-[#1E3D13]">
                      Mã PIN 4 số Góc Bố Mẹ
                    </h2>
                    <p className="text-xs font-normal text-[#64748B]">
                      {state.parentPin === APP_CONFIG.defaultPin
                        ? `Đang dùng mã mặc định (${APP_CONFIG.defaultPin})`
                        : "Đã đặt mã PIN riêng cho bố mẹ"}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPinModalOpen(true)}
                  className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-xl bg-[#1E3D13] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#29501B]"
                >
                  Đổi PIN
                </button>
              </div>

              <div className="mt-4 border-t border-[#EEF3EA] pt-3.5">
                <label
                  htmlFor="sys-app-name"
                  className="mb-1.5 block text-xs font-semibold text-[#1E3D13]"
                >
                  Tên hiển thị ứng dụng
                </label>
                <div className="flex gap-2">
                  <input
                    id="sys-app-name"
                    type="text"
                    value={appNameInput}
                    onChange={(e) => setAppNameInput(e.target.value)}
                    className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#D4E0CC] px-3 text-sm text-[#1E3D13] focus:border-[#46B11D] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      updateAppName(appNameInput);
                      showNotice("Đã cập nhật tên ứng dụng.");
                    }}
                    className="min-h-[42px] shrink-0 cursor-pointer whitespace-nowrap rounded-xl border border-[#D4E0CC] bg-[#F7F9F4] px-3.5 text-xs font-semibold text-[#1E3D13] hover:bg-[#EBF2E5]"
                  >
                    Lưu tên
                  </button>
                </div>
              </div>
            </section>

            {/* 4B. Cloud Sync (Vercel Storage) */}
            <CloudSyncCard onNotice={showNotice} />

            {/* 4C. Khu vực kiểm thử (Test) */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#D97706]">
                  <PartyPopper className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-bold text-[#1E3D13]">
                    Khu vực kiểm thử (Test)
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Thử nghiệm hộp quà nhận thưởng và hiệu ứng ăn mừng
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {state.children.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setTestChildId(c.id)}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full py-1 pr-3 pl-1.5 text-xs ${
                      testChildId === c.id
                        ? "bg-[#1E3D13] font-semibold text-white"
                        : "border border-[#DCE6D5] bg-[#F7F9F4] font-medium text-[#1E3D13]"
                    }`}
                  >
                    <ChildAvatar avatar={c.avatar} size="xs" className="h-5 w-5 ring-0" />
                    <span>{c.name}</span>
                  </button>
                ))}
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    const target = getChildById(testChildId) || activeChild;
                    simulateUnclaimedReward(
                      target.id,
                      10,
                      "Quà thưởng việc tốt (+10 xu)"
                    );
                    showNotice(
                      `Đã gửi hộp quà +10 xu cho bé ${target.name}! Về khu vườn để mở quà nhé.`
                    );
                  }}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-[#F5DE9B] bg-[#FFFBEB] px-3 text-xs font-bold text-[#B45309] transition-colors hover:bg-[#FEF3C7] active:scale-[0.98]"
                >
                  <Gift className="h-4 w-4 shrink-0 text-[#F59E0B]" />
                  <span>Giả lập có quà</span>
                </button>

                <button
                  type="button"
                  onClick={handleRunTestCelebration}
                  className="flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-[#46B11D] px-3 text-xs font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px]"
                >
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>Chạy thử ăn mừng</span>
                </button>
              </div>
            </section>

            {/* 4D. Sao lưu & Khôi phục JSON */}
            <section className="rounded-3xl border border-[#E5ECE0] bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#EBF7E3] text-[#46B11D]">
                  <ShieldCheck className="h-4.5 w-4.5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-[#1E3D13]">
                    Sao lưu &amp; Khôi phục dữ liệu
                  </h2>
                  <p className="text-xs font-normal text-[#64748B]">
                    Xuất hoặc nhập bản sao lưu dạng tệp JSON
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
                  className={`mt-2.5 rounded-xl px-3 py-2 text-xs font-medium ${
                    backupFeedback.type === "ok"
                      ? "bg-[#EBF7E3] text-[#2F7D12]"
                      : "bg-red-50 text-red-700"
                  }`}
                >
                  {backupFeedback.text}
                </p>
              )}
            </section>

            {/* 4E. Khu vực đặt lại dữ liệu (Tách riêng dưới cùng, màu cảnh báo dịu) */}
            <section className="space-y-3 rounded-3xl border border-red-200/80 bg-red-50/40 p-4">
              <div>
                <h2 className="text-sm font-bold text-red-800">
                  Xóa &amp; Đặt lại dữ liệu
                </h2>
                <p className="mt-0.5 text-xs font-normal leading-relaxed text-red-700/80">
                  Xóa trắng toàn bộ việc nhà, ước mơ, lịch sử và đưa xu/chuỗi của các bé
                  về 0 (giữ nguyên tên bé, mã PIN và quy tắc thưởng).
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: "Xóa trắng toàn bộ dữ liệu các bé",
                      message:
                        "Bạn chắc chắn muốn xóa hết việc nhà, ước mơ, lịch sử và đưa xu & chuỗi ngày của tất cả các bé về 0 để bắt đầu từ đầu? (Tên bé, mã PIN và quy tắc thưởng vẫn được giữ lại.)",
                      confirmLabel: "Xác nhận xóa trắng",
                      tone: "danger",
                      onConfirm: () => {
                        clearAllChildrenData();
                        setDeferredProposalIds([]);
                        setConfirmDialog(null);
                        showNotice("Đã xóa trắng toàn bộ dữ liệu các bé về 0!");
                      },
                    })
                  }
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-red-600 px-3 text-xs font-bold text-white shadow-2xs transition-colors hover:bg-red-700 active:scale-[0.98]"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" />
                  <span>Xóa trắng về 0</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setConfirmDialog({
                      title: "Khôi phục dữ liệu mẫu",
                      message:
                        "Bạn chắc chắn muốn đặt lại toàn bộ dữ liệu về dữ liệu mẫu ban đầu (bé Gạo & bé Bông)? Mọi chỉnh sửa hiện tại sẽ bị thay thế.",
                      confirmLabel: "Xác nhận đặt lại",
                      tone: "danger",
                      onConfirm: () => {
                        resetToSeedData();
                        setDeferredProposalIds([]);
                        setConfirmDialog(null);
                        showNotice("Đã khôi phục dữ liệu mẫu ban đầu.");
                      },
                    })
                  }
                  className="inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 active:scale-[0.98]"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                  <span>Về dữ liệu mẫu</span>
                </button>
              </div>
            </section>
          </div>
        )}
      </main>

      {/* ==================== ALL MODALS & 2-STEP CONFIRM ==================== */}
      <ChildFormModal
        isOpen={childModalOpen}
        editingChild={editingChild}
        onClose={() => setChildModalOpen(false)}
        onSave={(payload) => {
          if (payload.editingId) {
            updateChild(payload.editingId, {
              name: payload.name,
              avatar: payload.avatar,
              mascotVariant: payload.mascotVariant,
              coinToVndRate: payload.coinToVndRate,
            });
            showNotice(`Đã cập nhật hồ sơ bé ${payload.name}.`);
          } else {
            addChild({
              name: payload.name,
              avatar: payload.avatar,
              mascotVariant: payload.mascotVariant,
              coinToVndRate: payload.coinToVndRate,
              balanceCoins: payload.initialCoins,
            });
            showNotice(`Đã thêm hồ sơ bé ${payload.name}!`);
          }
        }}
      />

      <TaskFormModal
        isOpen={taskModalOpen}
        editingTasks={editingTasks}
        childrenList={state.children}
        defaultChildId={childFilterId}
        defaultType={taskModuleTab}
        onClose={() => setTaskModalOpen(false)}
        onSave={(payload) => {
          if (payload.editingIds.length > 0) {
            updateTaskGroup(payload.editingIds, payload.childIds, {
              title: payload.title,
              type: payload.type,
              rewardCoins: payload.rewardCoins,
              frequency: payload.frequency,
              effectiveFromDate: payload.effectiveFromDate,
            });
            showNotice("Đã cập nhật công việc.");
          } else {
            addTaskForChildren(payload.childIds, {
              title: payload.title,
              type: payload.type,
              rewardCoins: payload.rewardCoins,
              frequency: payload.frequency,
              effectiveFromDate: payload.effectiveFromDate,
            });
            const startsTomorrow = Boolean(
              payload.effectiveFromDate &&
                payload.effectiveFromDate > getActiveDayKey()
            );
            showNotice(
              startsTomorrow
                ? "Đã lưu việc mới (sẽ xuất hiện từ 06:00 sáng mai)."
                : payload.childIds.length > 1
                  ? `Đã thêm việc cho ${payload.childIds.length} bé!`
                  : "Đã thêm việc nhà mới!"
            );
          }
        }}
      />

      <GoalFormModal
        isOpen={goalModalOpen}
        editingGoal={editingGoal}
        childrenList={state.children}
        defaultChildId={childFilterId || activeChild.id}
        onClose={() => setGoalModalOpen(false)}
        onSave={(payload) => {
          if (payload.editingId) {
            updateGoal(payload.editingId, {
              childId: payload.childId,
              title: payload.title,
              targetCoins: payload.targetCoins,
              imageUrl: payload.imageUrl,
              isPrimary: payload.isPrimary,
            });
            showNotice("Đã cập nhật ước mơ.");
          } else {
            addGoal({
              childId: payload.childId,
              title: payload.title,
              targetCoins: payload.targetCoins,
              imageUrl: payload.imageUrl,
              isPrimary: payload.isPrimary,
            });
            showNotice("Đã thêm ước mơ gợi ý mới!");
          }
        }}
      />

      <ApproveWishModal
        goal={approvingWish}
        owner={approvingWish ? getChildById(approvingWish.childId) || null : null}
        onClose={() => setApprovingWish(null)}
        onApprove={(goalId, targetCoins, makePrimary) => {
          const target = approvingWish;
          const res = approveGoalProposal(goalId, targetCoins, makePrimary);
          if (res.ok && target) {
            setDeferredProposalIds((prev) => prev.filter((id) => id !== goalId));
            showNotice(`Đã chốt "${target.title}" với giá ${formatCoins(targetCoins)}!`);
          } else if (res.error) {
            showNotice(res.error);
          }
        }}
      />

      <ChangePinModal
        isOpen={pinModalOpen}
        isDefaultPin={state.parentPin === APP_CONFIG.defaultPin}
        onClose={() => setPinModalOpen(false)}
        onSubmitPin={(currentPin, newPin) => {
          const res = changeParentPin(currentPin, newPin);
          if (res.ok) {
            showNotice("Đã đổi mã PIN Góc Bố Mẹ thành công!");
          }
          return res;
        }}
      />

      <AdjustCoinsModal
        child={adjustingChild}
        history={
          adjustingChild
            ? state.history.filter((h) => h.childId === adjustingChild.id)
            : []
        }
        onClose={() => setAdjustingChild(null)}
        onAdjust={(childId, delta, note) => {
          const target = getChildById(childId);
          adjustCoins(childId, delta, note);
          showNotice(
            delta > 0
              ? `Đã cộng +${delta} xu cho bé ${target?.name || ""}.`
              : `Đã trừ ${delta} xu của bé ${target?.name || ""}.`
          );
        }}
      />

      <ConfirmDeleteModal
        isOpen={Boolean(confirmDialog)}
        title={confirmDialog?.title || "Xác nhận"}
        message={confirmDialog?.message || ""}
        confirmLabel={confirmDialog?.confirmLabel}
        tone={confirmDialog?.tone}
        onCancel={() => setConfirmDialog(null)}
        onConfirm={() => confirmDialog?.onConfirm()}
      />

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
