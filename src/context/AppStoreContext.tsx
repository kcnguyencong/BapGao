"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { APP_CONFIG } from "@/lib/appConfig";
import { createSeedState, getTodayKey } from "@/lib/seedData";
import { loadStateFromStorage, normalizeAppState, saveStateToStorage } from "@/lib/storage";
import {
  AppState,
  AvatarId,
  ChildProfile,
  GoalItem,
  HistoryItem,
  TaskFrequency,
  TaskItem,
  TaskType,
} from "@/lib/types";
import {
  createId,
  getYesterdayDateKey,
  isResponsibilityScheduledToday,
  STREAK_MILESTONES,
} from "@/lib/utils";

interface TaskInput {
  childId: string;
  title: string;
  type: TaskType;
  rewardCoins: number;
  frequency: TaskFrequency;
}

interface GoalInput {
  childId: string;
  title: string;
  targetCoins: number;
  imageUrl: string;
  isPrimary?: boolean;
}

interface ChildInput {
  name: string;
  avatar: AvatarId;
  coinToVndRate: number;
  balanceCoins?: number;
}

interface AppStoreContextValue {
  state: AppState;
  activeChild: ChildProfile;
  isHydrated: boolean;
  // Multi-child actions
  setActiveChildId: (childId: string) => void;
  addChild: (input: ChildInput) => ChildProfile;
  updateChild: (
    childId: string,
    updates: { name?: string; avatar?: AvatarId; coinToVndRate?: number }
  ) => void;
  deleteChild: (childId: string) => { ok: boolean; error?: string };
  updateAppName: (appName: string) => void;
  // Child task actions
  markTaskWaitingApproval: (taskId: string) => {
    streakIncremented: boolean;
    newStreakDays: number;
    milestoneReward?: { days: number; coins: number };
  };
  undoTaskWaitingApproval: (taskId: string) => void;
  // Streak Freeze (Parent)
  toggleStreakFreeze: (childId: string) => void;
  // Parent approval actions
  approveTask: (taskId: string) => void;
  approveAllPendingTasks: (childIdFilter?: string | null) => number;
  rejectTask: (taskId: string) => void;
  resetDailyCompletedTasks: (childIdFilter?: string | null) => void;
  // Task CRUD
  addTask: (input: TaskInput) => void;
  addTaskForChildren: (
    childIds: string[],
    input: Omit<TaskInput, "childId">
  ) => void;
  updateTask: (taskId: string, input: TaskInput) => void;
  deleteTask: (taskId: string) => void;
  // Multi-goal Wishlist actions
  proposeGoal: (input: { childId: string; title: string; imageUrl: string }) => void;
  approveGoalProposal: (
    goalId: string,
    targetCoins: number,
    makePrimary?: boolean
  ) => { ok: boolean; error?: string };
  rejectGoalProposal: (goalId: string) => void;
  setPrimaryGoal: (goalId: string) => void;
  addGoal: (input: GoalInput) => void;
  updateGoal: (goalId: string, input: GoalInput) => void;
  deleteGoal: (goalId: string) => void;
  redeemGoal: (goalId: string) => { ok: boolean; error?: string };
  // Deferred rewards celebration
  claimUnclaimedRewards: (childId: string) => void;
  simulateUnclaimedReward: (childId: string, amount?: number, taskTitle?: string) => void;
  // Coins, PIN & Backup
  adjustCoins: (childId: string, delta: number, note: string) => void;
  changeParentPin: (currentPin: string, newPin: string) => { ok: boolean; error?: string };
  verifyParentPin: (pin: string) => boolean;
  exportStateJson: () => string;
  importStateJson: (jsonText: string) => { ok: boolean; error?: string };
  resetToSeedData: () => void;
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

function enforceSinglePrimary(goals: GoalItem[], childId: string, preferredGoalId?: string): GoalItem[] {
  const childActive = goals.filter((g) => g.childId === childId && g.status === "active");
  if (childActive.length === 0) {
    return goals.map((g) => (g.childId === childId ? { ...g, isPrimary: false } : g));
  }

  let primaryId = preferredGoalId;
  if (!primaryId || !childActive.some((g) => g.id === primaryId)) {
    const existing = childActive.find((g) => g.isPrimary);
    primaryId = existing ? existing.id : childActive[0].id;
  }

  return goals.map((g) => {
    if (g.childId !== childId) return g;
    return {
      ...g,
      isPrimary: g.status === "active" && g.id === primaryId,
    };
  });
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => createSeedState());
  const [isHydrated, setIsHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadStateFromStorage();
    setState(loaded);
    setIsHydrated(true);
  }, []);

  useEffect(() => {
    if (!isHydrated) return;
    saveStateToStorage(state);
  }, [state, isHydrated]);

  const activeChild =
    state.children.find((c) => c.id === state.activeChildId) || state.children[0];

  const setActiveChildId = useCallback((childId: string) => {
    setState((prev) => {
      if (!prev.children.some((c) => c.id === childId)) return prev;
      return { ...prev, activeChildId: childId };
    });
  }, []);

  const addChild = useCallback((input: ChildInput): ChildProfile => {
    const newChild: ChildProfile = {
      id: createId("child"),
      name: input.name.trim() || "Bé mới",
      avatar: input.avatar || "meo",
      balanceCoins: Math.max(0, Math.round(input.balanceCoins || 0)),
      streakDays: 0,
      coinToVndRate: Math.max(100, Math.round(input.coinToVndRate || APP_CONFIG.defaultCoinToVndRate)),
      lastStreakDate: null,
      isStreakFrozen: false,
      lastStreakMilestoneRewarded: 0,
      streakWasBrokenNotice: false,
      unclaimedRewards: [],
    };
    setState((prev) => ({
      ...prev,
      children: [...prev.children, newChild],
    }));
    return newChild;
  }, []);

  const updateChild = useCallback(
    (
      childId: string,
      updates: { name?: string; avatar?: AvatarId; coinToVndRate?: number }
    ) => {
      setState((prev) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === childId
            ? {
                ...c,
                name: updates.name !== undefined ? updates.name.trim() || c.name : c.name,
                avatar: updates.avatar ?? c.avatar,
                coinToVndRate:
                  updates.coinToVndRate !== undefined
                    ? Math.max(100, Math.round(updates.coinToVndRate))
                    : c.coinToVndRate,
              }
            : c
        ),
      }));
    },
    []
  );

  const deleteChild = useCallback(
    (childId: string): { ok: boolean; error?: string } => {
      if (state.children.length <= 1) {
        return { ok: false, error: "Cần giữ lại ít nhất 1 hồ sơ bé." };
      }
      setState((prev) => {
        if (prev.children.length <= 1) return prev;
        const remainingChildren = prev.children.filter((c) => c.id !== childId);
        const nextActiveId =
          prev.activeChildId === childId ? remainingChildren[0].id : prev.activeChildId;
        return {
          ...prev,
          activeChildId: nextActiveId,
          children: remainingChildren,
          tasks: prev.tasks.filter((t) => t.childId !== childId),
          goals: prev.goals.filter((g) => g.childId !== childId),
          history: prev.history.filter((h) => h.childId !== childId),
        };
      });
      return { ok: true };
    },
    [state.children.length]
  );

  const updateAppName = useCallback((appName: string) => {
    setState((prev) => ({
      ...prev,
      appName: appName.trim() || APP_CONFIG.defaultAppName,
    }));
  }, []);

  const markTaskWaitingApproval = useCallback(
    (
      taskId: string
    ): {
      streakIncremented: boolean;
      newStreakDays: number;
      milestoneReward?: { days: number; coins: number };
    } => {
      const today = getTodayKey();
      const yesterday = getYesterdayDateKey();

      // Compute return metadata from current state snapshot
      const targetTask = state.tasks.find((t) => t.id === taskId);
      const currentChild = targetTask
        ? state.children.find((c) => c.id === targetTask.childId)
        : undefined;

      let result: {
        streakIncremented: boolean;
        newStreakDays: number;
        milestoneReward?: { days: number; coins: number };
      } = {
        streakIncremented: false,
        newStreakDays: currentChild?.streakDays ?? 0,
      };

      if (targetTask && targetTask.status === "chua_lam" && currentChild) {
        const nextTasksPreview = state.tasks.map((t) =>
          t.id === taskId ? { ...t, status: "cho_duyet" as const } : t
        );
        const scheduledToday = nextTasksPreview.filter(
          (t) => t.childId === currentChild.id && isResponsibilityScheduledToday(t)
        );
        const allScheduledDone =
          targetTask.type === "trach_nhiem" &&
          scheduledToday.length > 0 &&
          scheduledToday.every((t) => t.status === "cho_duyet" || t.status === "hoan_thanh");

        if (allScheduledDone && currentChild.lastStreakDate !== today) {
          let nextStreak: number;
          if (currentChild.lastStreakDate === yesterday) {
            nextStreak = currentChild.streakDays + 1;
          } else if (currentChild.isStreakFrozen) {
            nextStreak = currentChild.streakDays + 1;
          } else {
            nextStreak = 1;
          }
          const milestone = [...STREAK_MILESTONES]
            .reverse()
            .find(
              (m) => nextStreak >= m.days && m.days > (currentChild.lastStreakMilestoneRewarded || 0)
            );
          result = {
            streakIncremented: true,
            newStreakDays: nextStreak,
            milestoneReward: milestone,
          };
        }
      }

      setState((prev) => {
        const task = prev.tasks.find((t) => t.id === taskId);
        if (!task || task.status !== "chua_lam") return prev;

        const updatedTasks = prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: "cho_duyet" as const } : t
        );

        if (task.type !== "trach_nhiem") {
          return { ...prev, tasks: updatedTasks };
        }

        const child = prev.children.find((c) => c.id === task.childId);
        if (!child || child.lastStreakDate === today) {
          return { ...prev, tasks: updatedTasks };
        }

        const scheduledToday = updatedTasks.filter(
          (t) => t.childId === child.id && isResponsibilityScheduledToday(t)
        );
        const allScheduledDone =
          scheduledToday.length > 0 &&
          scheduledToday.every((t) => t.status === "cho_duyet" || t.status === "hoan_thanh");

        if (!allScheduledDone) {
          return { ...prev, tasks: updatedTasks };
        }

        let nextStreak: number;
        let nextFrozen = child.isStreakFrozen;
        if (child.lastStreakDate === yesterday) {
          nextStreak = child.streakDays + 1;
        } else if (child.isStreakFrozen) {
          // Protected by freeze: preserve streak and add +1, auto-unfreeze now that child is back!
          nextStreak = child.streakDays + 1;
          nextFrozen = false;
        } else {
          nextStreak = 1;
        }

        // Check milestone reward (7 -> +10 xu, 14 -> +20 xu, 30 -> +50 xu)
        const hitMilestone = [...STREAK_MILESTONES]
          .reverse()
          .find((m) => nextStreak >= m.days && m.days > (child.lastStreakMilestoneRewarded || 0));

        const nextHistory = [...prev.history];
        const nextUnclaimed = [...(child.unclaimedRewards || [])];
        let nextBalance = child.balanceCoins;
        let nextMilestoneRewarded = child.lastStreakMilestoneRewarded || 0;

        if (hitMilestone) {
          const rewardTitle = `Thưởng chuỗi ${hitMilestone.days} ngày chăm chỉ!`;
          nextBalance += hitMilestone.coins;
          nextMilestoneRewarded = hitMilestone.days;
          nextUnclaimed.push({
            id: createId("rew"),
            taskTitle: rewardTitle,
            amount: hitMilestone.coins,
          });
          nextHistory.unshift({
            id: createId("hist"),
            childId: child.id,
            title: rewardTitle,
            coinsDelta: hitMilestone.coins,
            type: "thuong_viec",
            createdAt: new Date().toISOString(),
          });
        }

        return {
          ...prev,
          tasks: updatedTasks,
          children: prev.children.map((c) =>
            c.id === child.id
              ? {
                  ...c,
                  balanceCoins: nextBalance,
                  streakDays: nextStreak,
                  prevStreakDays: c.streakDays,
                  prevStreakDate: c.lastStreakDate,
                  lastStreakDate: today,
                  isStreakFrozen: nextFrozen,
                  lastStreakMilestoneRewarded: nextMilestoneRewarded,
                  streakWasBrokenNotice: false,
                  unclaimedRewards: nextUnclaimed,
                }
              : c
          ),
          history: nextHistory.slice(0, 200),
        };
      });

      return result;
    },
    [state.tasks, state.children]
  );

  const undoTaskWaitingApproval = useCallback((taskId: string) => {
    const today = getTodayKey();
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || target.status !== "cho_duyet") return prev;

      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: "chua_lam" as const } : t
      );

      // Roll back provisional today streak if undoing a scheduled responsibility task
      const shouldRollback =
        target.type === "trach_nhiem" && isResponsibilityScheduledToday(target);

      const updatedChildren = shouldRollback
        ? prev.children.map((c) => {
            if (c.id !== target.childId || c.lastStreakDate !== today) return c;
            return {
              ...c,
              streakDays:
                c.prevStreakDays !== undefined
                  ? c.prevStreakDays
                  : Math.max(0, c.streakDays - 1),
              lastStreakDate: c.prevStreakDate !== undefined ? c.prevStreakDate : null,
              prevStreakDays: undefined,
              prevStreakDate: undefined,
            };
          })
        : prev.children;

      return {
        ...prev,
        children: updatedChildren,
        tasks: updatedTasks,
      };
    });
  }, []);

  const toggleStreakFreeze = useCallback((childId: string) => {
    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) =>
        c.id === childId
          ? {
              ...c,
              isStreakFrozen: !c.isStreakFrozen,
              streakWasBrokenNotice: !c.isStreakFrozen ? false : c.streakWasBrokenNotice,
            }
          : c
      ),
    }));
  }, []);

  const approveTask = useCallback((taskId: string) => {
    const today = getTodayKey();
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || target.status !== "cho_duyet") return prev;

      const earnedCoins = target.type === "kiem_them" ? Math.max(0, target.rewardCoins) : 0;
      const shouldIncrementTaskStreak = target.lastCompletedDate !== today;

      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: "hoan_thanh" as const,
              streak: shouldIncrementTaskStreak ? (t.streak || 0) + 1 : t.streak || 1,
              lastCompletedDate: today,
            }
          : t
      );

      const updatedChildren = prev.children.map((c) => {
        if (c.id !== target.childId) return c;
        return {
          ...c,
          balanceCoins: c.balanceCoins + earnedCoins,
          unclaimedRewards: [
            ...(c.unclaimedRewards || []),
            {
              id: createId("rew"),
              taskTitle: target.title,
              amount: earnedCoins,
            },
          ],
        };
      });

      const newHistoryEntry: HistoryItem = {
        id: createId("hist"),
        childId: target.childId,
        title: target.title,
        coinsDelta: earnedCoins,
        type: target.type === "kiem_them" ? "thuong_viec" : "trach_nhiem",
        createdAt: new Date().toISOString(),
      };

      return {
        ...prev,
        children: updatedChildren,
        tasks: updatedTasks,
        history: [newHistoryEntry, ...prev.history].slice(0, 200),
      };
    });
  }, []);

  const approveAllPendingTasks = useCallback((childIdFilter?: string | null) => {
    const today = getTodayKey();
    let approvedCount = 0;

    setState((prev) => {
      const pending = prev.tasks.filter(
        (t) =>
          t.status === "cho_duyet" && (!childIdFilter || t.childId === childIdFilter)
      );
      if (pending.length === 0) return prev;
      approvedCount = pending.length;

      const coinsByChild: Record<string, number> = {};
      const rewardsByChild: Record<string, { id: string; taskTitle: string; amount: number }[]> = {};
      const newHistory: HistoryItem[] = [];
      const nowIso = new Date().toISOString();

      const updatedTasks = prev.tasks.map((t) => {
        if (t.status !== "cho_duyet") return t;
        if (childIdFilter && t.childId !== childIdFilter) return t;
        const coins = t.type === "kiem_them" ? Math.max(0, t.rewardCoins) : 0;
        coinsByChild[t.childId] = (coinsByChild[t.childId] || 0) + coins;
        if (!rewardsByChild[t.childId]) rewardsByChild[t.childId] = [];
        rewardsByChild[t.childId].push({
          id: createId("rew"),
          taskTitle: t.title,
          amount: coins,
        });
        newHistory.push({
          id: createId("hist"),
          childId: t.childId,
          title: t.title,
          coinsDelta: coins,
          type: t.type === "kiem_them" ? "thuong_viec" : "trach_nhiem",
          createdAt: nowIso,
        });
        const shouldIncrementStreak = t.lastCompletedDate !== today;
        return {
          ...t,
          status: "hoan_thanh" as const,
          streak: shouldIncrementStreak ? (t.streak || 0) + 1 : t.streak || 1,
          lastCompletedDate: today,
        };
      });

      const updatedChildren = prev.children.map((c) => {
        const earned = coinsByChild[c.id] || 0;
        const newRewards = rewardsByChild[c.id] || [];
        if (earned === 0 && newRewards.length === 0) return c;
        return {
          ...c,
          balanceCoins: c.balanceCoins + earned,
          unclaimedRewards: [...(c.unclaimedRewards || []), ...newRewards],
        };
      });

      return {
        ...prev,
        children: updatedChildren,
        tasks: updatedTasks,
        history: [...newHistory, ...prev.history].slice(0, 200),
      };
    });

    return approvedCount;
  }, []);

  const rejectTask = useCallback((taskId: string) => {
    const today = getTodayKey();
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || target.status !== "cho_duyet") return prev;

      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: "chua_lam" as const } : t
      );

      // If parent rejects a responsibility task from today and today's streak was provisionally added, roll back 1 day
      const shouldRollback =
        target.type === "trach_nhiem" && isResponsibilityScheduledToday(target);

      const updatedChildren = shouldRollback
        ? prev.children.map((c) => {
            if (c.id !== target.childId || c.lastStreakDate !== today) return c;
            return {
              ...c,
              streakDays:
                c.prevStreakDays !== undefined
                  ? c.prevStreakDays
                  : Math.max(0, c.streakDays - 1),
              lastStreakDate: c.prevStreakDate !== undefined ? c.prevStreakDate : null,
              prevStreakDays: undefined,
              prevStreakDate: undefined,
            };
          })
        : prev.children;

      return {
        ...prev,
        children: updatedChildren,
        tasks: updatedTasks,
      };
    });
  }, []);

  const resetDailyCompletedTasks = useCallback((childIdFilter?: string | null) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (childIdFilter && t.childId !== childIdFilter) return t;
        return t.status === "hoan_thanh" && t.frequency !== "mot_lan"
          ? { ...t, status: "chua_lam" }
          : t;
      }),
    }));
  }, []);

  const addTask = useCallback((input: TaskInput) => {
    const newTask: TaskItem = {
      id: createId("task"),
      childId: input.childId,
      title: input.title.trim(),
      type: input.type,
      rewardCoins: input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0,
      frequency: input.frequency,
      status: "chua_lam",
      streak: 0,
    };
    setState((prev) => ({
      ...prev,
      tasks: [...prev.tasks, newTask],
    }));
  }, []);

  const addTaskForChildren = useCallback(
    (childIds: string[], input: Omit<TaskInput, "childId">) => {
      const uniqueIds = Array.from(new Set(childIds)).filter(Boolean);
      if (uniqueIds.length === 0) return;
      const rewardCoins =
        input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0;
      const cleanTitle = input.title.trim();

      const newTasks: TaskItem[] = uniqueIds.map((childId, idx) => ({
        id: `${createId("task")}-${idx}`,
        childId,
        title: cleanTitle,
        type: input.type,
        rewardCoins,
        frequency: input.frequency,
        status: "chua_lam",
        streak: 0,
      }));

      setState((prev) => ({
        ...prev,
        tasks: [...prev.tasks, ...newTasks],
      }));
    },
    []
  );

  const updateTask = useCallback((taskId: string, input: TaskInput) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              childId: input.childId,
              title: input.title.trim(),
              type: input.type,
              rewardCoins:
                input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0,
              frequency: input.frequency,
            }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, []);

  const proposeGoal = useCallback(
    (input: { childId: string; title: string; imageUrl: string }) => {
      const proposed: GoalItem = {
        id: createId("goal"),
        childId: input.childId,
        title: input.title.trim(),
        targetCoins: 0,
        imageUrl: input.imageUrl || APP_CONFIG.presetGoalImages[0].url,
        status: "pending_approval",
        isPrimary: false,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        goals: [proposed, ...prev.goals],
      }));
    },
    []
  );

  const approveGoalProposal = useCallback(
    (
      goalId: string,
      targetCoins: number,
      makePrimary = false
    ): { ok: boolean; error?: string } => {
      const cleanCoins = Math.round(targetCoins);
      if (!Number.isFinite(cleanCoins) || cleanCoins < 1) {
        return { ok: false, error: "Số xu mục tiêu phải từ 1 xu trở lên." };
      }

      setState((prev) => {
        const target = prev.goals.find((g) => g.id === goalId);
        if (!target) return prev;
        const updated = prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                targetCoins: cleanCoins,
                status: "active" as const,
                isPrimary: makePrimary || g.isPrimary,
              }
            : g
        );
        return {
          ...prev,
          goals: enforceSinglePrimary(
            updated,
            target.childId,
            makePrimary ? goalId : undefined
          ),
        };
      });

      return { ok: true };
    },
    []
  );

  const rejectGoalProposal = useCallback((goalId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  }, []);

  const setPrimaryGoal = useCallback((goalId: string) => {
    setState((prev) => {
      const target = prev.goals.find((g) => g.id === goalId);
      if (!target || target.status !== "active") return prev;
      return {
        ...prev,
        goals: enforceSinglePrimary(prev.goals, target.childId, goalId),
      };
    });
  }, []);

  const addGoal = useCallback((input: GoalInput) => {
    const newId = createId("goal");
    const newGoal: GoalItem = {
      id: newId,
      childId: input.childId,
      title: input.title.trim(),
      targetCoins: Math.max(1, Math.round(input.targetCoins)),
      imageUrl: input.imageUrl || APP_CONFIG.presetGoalImages[0].url,
      status: "active",
      isPrimary: Boolean(input.isPrimary),
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      goals: enforceSinglePrimary(
        [newGoal, ...prev.goals],
        input.childId,
        input.isPrimary ? newId : undefined
      ),
    }));
  }, []);

  const updateGoal = useCallback((goalId: string, input: GoalInput) => {
    setState((prev) => {
      const existing = prev.goals.find((g) => g.id === goalId);
      if (!existing) return prev;
      const oldChildId = existing.childId;
      let nextGoals = prev.goals.map((g) =>
        g.id === goalId
          ? {
              ...g,
              childId: input.childId,
              title: input.title.trim(),
              targetCoins: Math.max(1, Math.round(input.targetCoins)),
              imageUrl: input.imageUrl || g.imageUrl,
            }
          : g
      );
      if (oldChildId !== input.childId) {
        nextGoals = enforceSinglePrimary(nextGoals, oldChildId);
      }
      nextGoals = enforceSinglePrimary(
        nextGoals,
        input.childId,
        input.isPrimary ? goalId : undefined
      );
      return { ...prev, goals: nextGoals };
    });
  }, []);

  const deleteGoal = useCallback((goalId: string) => {
    setState((prev) => {
      const existing = prev.goals.find((g) => g.id === goalId);
      if (!existing) return prev;
      const filtered = prev.goals.filter((g) => g.id !== goalId);
      return {
        ...prev,
        goals: enforceSinglePrimary(filtered, existing.childId),
      };
    });
  }, []);

  const redeemGoal = useCallback(
    (goalId: string): { ok: boolean; error?: string } => {
      const targetGoal = state.goals.find((g) => g.id === goalId);
      if (!targetGoal) return { ok: false, error: "Không tìm thấy mục tiêu." };
      if (targetGoal.status !== "active") {
        return { ok: false, error: "Mục tiêu này chưa sẵn sàng để đổi thưởng." };
      }
      const owner = state.children.find((c) => c.id === targetGoal.childId);
      if (!owner || owner.balanceCoins < targetGoal.targetCoins) {
        return { ok: false, error: "Bé chưa đủ xu để đổi mục tiêu này." };
      }

      const nowIso = new Date().toISOString();
      setState((prev) => {
        const g = prev.goals.find((item) => item.id === goalId);
        const child = g ? prev.children.find((c) => c.id === g.childId) : undefined;
        if (!g || !child || g.status !== "active" || child.balanceCoins < g.targetCoins) {
          return prev;
        }
        const updatedGoals = prev.goals.map((item) =>
          item.id === goalId
            ? { ...item, status: "purchased" as const, isPrimary: false, purchasedAt: nowIso }
            : item
        );
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === child.id
              ? { ...c, balanceCoins: c.balanceCoins - g.targetCoins }
              : c
          ),
          goals: enforceSinglePrimary(updatedGoals, child.id),
          history: [
            {
              id: createId("hist"),
              childId: child.id,
              title: `Đổi thưởng: ${g.title}`,
              coinsDelta: -g.targetCoins,
              type: "doi_thuong" as const,
              createdAt: nowIso,
            },
            ...prev.history,
          ].slice(0, 200),
        };
      });
      return { ok: true };
    },
    [state.goals, state.children]
  );

  const claimUnclaimedRewards = useCallback((childId: string) => {
    setState((prev) => ({
      ...prev,
      children: prev.children.map((c) =>
        c.id === childId ? { ...c, unclaimedRewards: [] } : c
      ),
    }));
  }, []);

  const simulateUnclaimedReward = useCallback(
    (childId: string, amount = 10, taskTitle = "Quà thưởng việc tốt từ bố mẹ") => {
      const cleanAmount = Math.max(1, Math.round(amount));
      setState((prev) => {
        const targetChild = prev.children.find((c) => c.id === childId);
        if (!targetChild) return prev;
        return {
          ...prev,
          children: prev.children.map((c) =>
            c.id === childId
              ? {
                  ...c,
                  balanceCoins: c.balanceCoins + cleanAmount,
                  unclaimedRewards: [
                    ...(c.unclaimedRewards || []),
                    {
                      id: createId("rew"),
                      taskTitle,
                      amount: cleanAmount,
                    },
                  ],
                }
              : c
          ),
          history: [
            {
              id: createId("hist"),
              childId,
              title: taskTitle,
              coinsDelta: cleanAmount,
              type: "thuong_viec" as const,
              createdAt: new Date().toISOString(),
            },
            ...prev.history,
          ].slice(0, 200),
        };
      });
    },
    []
  );

  const adjustCoins = useCallback((childId: string, delta: number, note: string) => {
    const cleanDelta = Math.round(delta);
    if (cleanDelta === 0) return;

    setState((prev) => {
      const child = prev.children.find((c) => c.id === childId);
      if (!child) return prev;
      const nextBalance = Math.max(0, child.balanceCoins + cleanDelta);
      const actualDelta = nextBalance - child.balanceCoins;
      if (actualDelta === 0) return prev;

      const label =
        note.trim() || (actualDelta > 0 ? "Bố mẹ thưởng thêm xu" : "Bố mẹ điều chỉnh giảm xu");

      return {
        ...prev,
        children: prev.children.map((c) =>
          c.id === childId ? { ...c, balanceCoins: nextBalance } : c
        ),
        history: [
          {
            id: createId("hist"),
            childId,
            title: label,
            coinsDelta: actualDelta,
            type: "dieu_chinh" as const,
            createdAt: new Date().toISOString(),
          },
          ...prev.history,
        ].slice(0, 200),
      };
    });
  }, []);

  const verifyParentPin = useCallback(
    (pin: string) => pin === state.parentPin,
    [state.parentPin]
  );

  const changeParentPin = useCallback(
    (currentPin: string, newPin: string): { ok: boolean; error?: string } => {
      if (currentPin !== state.parentPin) {
        return { ok: false, error: "Mã PIN hiện tại chưa đúng." };
      }
      if (!/^\d{4}$/.test(newPin)) {
        return { ok: false, error: "Mã PIN mới phải gồm đúng 4 chữ số." };
      }
      setState((prev) => ({ ...prev, parentPin: newPin }));
      return { ok: true };
    },
    [state.parentPin]
  );

  const exportStateJson = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importStateJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      const normalized = normalizeAppState(parsed);
      if (!normalized) {
        return {
          ok: false,
          error: "Tệp sao lưu không đúng định dạng của Mầm Xu.",
        };
      }
      setState(normalized);
      return { ok: true };
    } catch {
      return { ok: false, error: "Không thể đọc tệp JSON. Vui lòng kiểm tra lại." };
    }
  }, []);

  const resetToSeedData = useCallback(() => {
    setState(createSeedState());
  }, []);

  return (
    <AppStoreContext.Provider
      value={{
        state,
        activeChild,
        isHydrated,
        setActiveChildId,
        addChild,
        updateChild,
        deleteChild,
        updateAppName,
        markTaskWaitingApproval,
        undoTaskWaitingApproval,
        toggleStreakFreeze,
        approveTask,
        approveAllPendingTasks,
        rejectTask,
        resetDailyCompletedTasks,
        addTask,
        addTaskForChildren,
        updateTask,
        deleteTask,
        proposeGoal,
        approveGoalProposal,
        rejectGoalProposal,
        setPrimaryGoal,
        addGoal,
        updateGoal,
        deleteGoal,
        redeemGoal,
        claimUnclaimedRewards,
        simulateUnclaimedReward,
        adjustCoins,
        changeParentPin,
        verifyParentPin,
        exportStateJson,
        importStateJson,
        resetToSeedData,
      }}
    >
      {children}
    </AppStoreContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error("useAppStore must be used inside AppStoreProvider");
  }
  return ctx;
}
