import { APP_CONFIG } from "./appConfig";
import { createSeedState } from "./seedData";
import {
  AppState,
  AvatarId,
  ChildProfile,
  DailySnapshotEntry,
  GoalItem,
  GoalStatus,
  HistoryItem,
  RewardRulesConfig,
  StreakRewardRule,
} from "./types";
import { normalizeMascotVariant } from "./mascotVariants";
import {
  createId,
  daysBetweenDateKeys,
  DEFAULT_REWARD_RULES,
  DEFAULT_STREAK_REWARDS,
  formatShortVietnameseDate,
  getActiveDayKey,
  getLocalDateKey,
  getSnapshotKey,
  getYesterdayDateKey,
  isAfterSixAm,
  isTaskScheduledForDate,
} from "./utils";

function normalizeRewardRules(raw: unknown): RewardRulesConfig {
  if (!raw || typeof raw !== "object") {
    return {
      ...DEFAULT_REWARD_RULES,
      streakRewards: DEFAULT_STREAK_REWARDS.map((r) => ({ ...r })),
    };
  }
  const obj = raw as Record<string, unknown>;
  const dailyBonusCoins =
    typeof obj.dailyBonusCoins === "number" && Number.isFinite(obj.dailyBonusCoins)
      ? Math.max(0, Math.round(obj.dailyBonusCoins))
      : DEFAULT_REWARD_RULES.dailyBonusCoins;
  const missedPenaltyEnabled = Boolean(obj.missedPenaltyEnabled);
  const missedPenaltyCoins =
    typeof obj.missedPenaltyCoins === "number" && Number.isFinite(obj.missedPenaltyCoins)
      ? Math.max(0, Math.round(obj.missedPenaltyCoins))
      : DEFAULT_REWARD_RULES.missedPenaltyCoins;

  let streakRewards: StreakRewardRule[] = DEFAULT_STREAK_REWARDS.map((r) => ({ ...r }));
  if (Array.isArray(obj.streakRewards) && obj.streakRewards.length > 0) {
    const parsed = obj.streakRewards
      .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
      .map((r) => ({
        days:
          typeof r.days === "number" && Number.isFinite(r.days)
            ? Math.max(1, Math.round(r.days))
            : 0,
        bonusCoins:
          typeof r.bonusCoins === "number" && Number.isFinite(r.bonusCoins)
            ? Math.max(0, Math.round(r.bonusCoins))
            : 0,
      }))
      .filter((r) => r.days > 0)
      .sort((a, b) => a.days - b.days);
    if (parsed.length > 0) {
      streakRewards = parsed;
    }
  }

  return {
    dailyBonusCoins,
    streakRewards,
    missedPenaltyEnabled,
    missedPenaltyCoins,
  };
}

function normalizeDailySnapshots(
  raw: unknown,
  validChildIds: Set<string>
): Record<string, DailySnapshotEntry> {
  if (!raw || typeof raw !== "object") return {};
  const obj = raw as Record<string, unknown>;
  const result: Record<string, DailySnapshotEntry> = {};

  for (const [key, val] of Object.entries(obj)) {
    if (!val || typeof val !== "object") continue;
    const entry = val as Record<string, unknown>;
    const childId = typeof entry.childId === "string" ? entry.childId : "";
    const date =
      typeof entry.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(entry.date)
        ? entry.date
        : "";
    if (!childId || !date || !validChildIds.has(childId)) continue;
    const taskIds = Array.isArray(entry.taskIds)
      ? Array.from(
          new Set(
            entry.taskIds.filter((id): id is string => typeof id === "string" && Boolean(id))
          )
        )
      : [];
    const normalizedKey = getSnapshotKey(childId, date);
    result[normalizedKey] = {
      childId,
      date,
      taskIds,
      createdAt:
        typeof entry.createdAt === "string" ? entry.createdAt : new Date().toISOString(),
    };
    void key;
  }

  return result;
}

function ensurePrimaryGoalPerChild(children: ChildProfile[], goals: GoalItem[]): GoalItem[] {
  const result = goals.map((g) => ({ ...g }));
  for (const child of children) {
    const childActive = result.filter(
      (g) => g.childId === child.id && g.status === "active"
    );
    if (childActive.length === 0) continue;
    const primaries = childActive.filter((g) => g.isPrimary);
    if (primaries.length === 0) {
      childActive[0].isPrimary = true;
    } else if (primaries.length > 1) {
      primaries.slice(1).forEach((g) => {
        g.isPrimary = false;
      });
    }
  }
  return result.map((g) => (g.status !== "active" ? { ...g, isPrimary: false } : g));
}

export function normalizeAppState(raw: unknown): AppState | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  if (typeof obj.parentPin !== "string" || !/^\d{4}$/.test(obj.parentPin)) {
    return null;
  }

  // Case 1: V2 multi-child format
  if (Array.isArray(obj.children) && obj.children.length > 0) {
    if (!Array.isArray(obj.tasks) || !Array.isArray(obj.goals) || !Array.isArray(obj.history)) {
      return null;
    }

    const validChildren: ChildProfile[] = obj.children
      .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === "object"))
      .map((c, idx) => ({
        id: typeof c.id === "string" && c.id ? c.id : `child-${idx + 1}`,
        name: typeof c.name === "string" && c.name.trim() ? c.name.trim() : `Bé ${idx + 1}`,
        avatar: (typeof c.avatar === "string" ? c.avatar : "gao") as AvatarId,
        mascotVariant: normalizeMascotVariant(c.mascotVariant ?? c.mascot_variant),
        balanceCoins:
          typeof c.balanceCoins === "number" && Number.isFinite(c.balanceCoins)
            ? Math.max(0, Math.round(c.balanceCoins))
            : 0,
        streakDays:
          typeof c.streakDays === "number" && Number.isFinite(c.streakDays)
            ? Math.max(0, Math.round(c.streakDays))
            : 0,
        coinToVndRate:
          typeof c.coinToVndRate === "number" && c.coinToVndRate >= 100
            ? Math.round(c.coinToVndRate)
            : APP_CONFIG.defaultCoinToVndRate,
        lastStreakDate:
          typeof c.lastStreakDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.lastStreakDate)
            ? c.lastStreakDate
            : typeof c.streakDays === "number" && c.streakDays > 0 && c.lastStreakDate === undefined
              ? getYesterdayDateKey()
              : null,
        prevStreakDate:
          typeof c.prevStreakDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.prevStreakDate)
            ? c.prevStreakDate
            : null,
        prevStreakDays:
          typeof c.prevStreakDays === "number" && Number.isFinite(c.prevStreakDays)
            ? Math.max(0, Math.round(c.prevStreakDays))
            : undefined,
        isStreakFrozen: Boolean(c.isStreakFrozen),
        lastStreakMilestoneRewarded:
          typeof c.lastStreakMilestoneRewarded === "number" &&
          Number.isFinite(c.lastStreakMilestoneRewarded)
            ? Math.max(0, Math.round(c.lastStreakMilestoneRewarded))
            : 0,
        lastDailyBonusDate:
          typeof c.lastDailyBonusDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.lastDailyBonusDate)
            ? c.lastDailyBonusDate
            : null,
        lastPenaltyDate:
          typeof c.lastPenaltyDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(c.lastPenaltyDate)
            ? c.lastPenaltyDate
            : null,
        streakWasBrokenNotice: Boolean(c.streakWasBrokenNotice),
        unclaimedRewards: Array.isArray(c.unclaimedRewards)
          ? c.unclaimedRewards
              .filter((r): r is Record<string, unknown> => Boolean(r && typeof r === "object"))
              .map((r, rIdx) => ({
                id: typeof r.id === "string" && r.id ? r.id : `rew-${rIdx + 1}`,
                taskTitle: typeof r.taskTitle === "string" ? r.taskTitle : "Phần thưởng",
                amount:
                  typeof r.amount === "number" && Number.isFinite(r.amount)
                    ? Math.max(0, Math.round(r.amount))
                    : 0,
              }))
          : [],
      }));

    if (validChildren.length === 0) return null;

    const firstChildId = validChildren[0].id;
    const activeChildId =
      typeof obj.activeChildId === "string" &&
      validChildren.some((c) => c.id === obj.activeChildId)
        ? obj.activeChildId
        : firstChildId;

    const normalizedGoals: GoalItem[] = obj.goals
      .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === "object"))
      .map((g, idx) => {
        let status: GoalStatus = "active";
        if (
          g.status === "pending_approval" ||
          g.status === "active" ||
          g.status === "purchased"
        ) {
          status = g.status;
        } else if (g.isPurchased === true) {
          status = "purchased";
        }
        return {
          id: typeof g.id === "string" && g.id ? g.id : `goal-${idx + 1}`,
          childId:
            typeof g.childId === "string" && validChildren.some((c) => c.id === g.childId)
              ? g.childId
              : firstChildId,
          title: typeof g.title === "string" ? g.title : "Mục tiêu",
          targetCoins:
            typeof g.targetCoins === "number" && Number.isFinite(g.targetCoins)
              ? Math.max(0, Math.round(g.targetCoins))
              : 0,
          imageUrl:
            typeof g.imageUrl === "string" && g.imageUrl
              ? g.imageUrl
              : APP_CONFIG.presetGoalImages[0].url,
          status,
          isPrimary: Boolean(g.isPrimary) && status === "active",
          purchasedAt: typeof g.purchasedAt === "string" ? g.purchasedAt : undefined,
          createdAt: typeof g.createdAt === "string" ? g.createdAt : undefined,
        };
      });

    const normalizedTasks = obj.tasks
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === "object"))
      .map((t, idx) => ({
        id: typeof t.id === "string" && t.id ? t.id : `task-${idx + 1}`,
        groupId: typeof t.groupId === "string" && t.groupId ? t.groupId : undefined,
        childId:
          typeof t.childId === "string" && validChildren.some((c) => c.id === t.childId)
            ? t.childId
            : firstChildId,
        title: typeof t.title === "string" ? t.title : "Việc nhà",
        type: (t.type === "trach_nhiem" ? "trach_nhiem" : "kiem_them") as
          | "trach_nhiem"
          | "kiem_them",
        rewardCoins:
          typeof t.rewardCoins === "number" && Number.isFinite(t.rewardCoins)
            ? Math.max(0, Math.round(t.rewardCoins))
            : 0,
        frequency: (t.frequency === "cuoi_tuan" || t.frequency === "mot_lan"
          ? t.frequency
          : "hang_ngay") as "hang_ngay" | "cuoi_tuan" | "mot_lan",
        status: (t.status === "cho_duyet" || t.status === "hoan_thanh"
          ? t.status
          : "chua_lam") as "chua_lam" | "cho_duyet" | "hoan_thanh",
        streak:
          typeof t.streak === "number" && Number.isFinite(t.streak)
            ? Math.max(0, Math.round(t.streak))
            : 0,
        lastCompletedDate:
          typeof t.lastCompletedDate === "string" ? t.lastCompletedDate : undefined,
        isHidden: Boolean(t.isHidden),
        effectiveFromDate:
          typeof t.effectiveFromDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(t.effectiveFromDate)
            ? t.effectiveFromDate
            : null,
      }));

    const normalizedHistory = obj.history
      .filter((h): h is Record<string, unknown> => Boolean(h && typeof h === "object"))
      .map((h, idx) => ({
        id: typeof h.id === "string" && h.id ? h.id : `hist-${idx + 1}`,
        childId:
          typeof h.childId === "string" && validChildren.some((c) => c.id === h.childId)
            ? h.childId
            : firstChildId,
        title: typeof h.title === "string" ? h.title : "Cập nhật xu",
        coinsDelta:
          typeof h.coinsDelta === "number" && Number.isFinite(h.coinsDelta)
            ? Math.round(h.coinsDelta)
            : 0,
        type: (h.type === "thuong_viec" ||
        h.type === "trach_nhiem" ||
        h.type === "dieu_chinh" ||
        h.type === "doi_thuong"
          ? h.type
          : "dieu_chinh") as "thuong_viec" | "trach_nhiem" | "dieu_chinh" | "doi_thuong",
        createdAt: typeof h.createdAt === "string" ? h.createdAt : new Date().toISOString(),
      }));

    const validChildIds = new Set(validChildren.map((c) => c.id));
    const rewardRules = normalizeRewardRules(obj.rewardRules);
    const dailySnapshots = normalizeDailySnapshots(obj.dailySnapshots, validChildIds);

    return normalizeDailyTasks({
      version: 2,
      appName:
        typeof obj.appName === "string" &&
        obj.appName.trim() &&
        obj.appName !== "Heo Đất Nhiệm Vụ"
          ? obj.appName.trim()
          : APP_CONFIG.defaultAppName,
      parentPin: obj.parentPin,
      activeChildId,
      children: validChildren,
      tasks: normalizedTasks,
      goals: ensurePrimaryGoalPerChild(validChildren, normalizedGoals),
      history: normalizedHistory,
      rewardRules,
      dailySnapshots,
      lastResetDate:
        typeof obj.lastResetDate === "string" ? obj.lastResetDate : getActiveDayKey(),
    });
  }

  // Case 2: Backwards-compatible migration from V1 single-child JSON backup
  if (obj.childProfile && typeof obj.childProfile === "object") {
    const p = obj.childProfile as Record<string, unknown>;
    if (
      typeof p.name === "string" &&
      typeof p.balanceCoins === "number" &&
      Array.isArray(obj.tasks) &&
      Array.isArray(obj.goals) &&
      Array.isArray(obj.history)
    ) {
      const migratedChildId = "child-gao";
      const maxStreak = (obj.tasks as Record<string, unknown>[]).reduce(
        (m, t) => Math.max(m, typeof t.streak === "number" ? t.streak : 0),
        0
      );
      return normalizeAppState({
        version: 2,
        appName: obj.appName,
        parentPin: obj.parentPin,
        activeChildId: migratedChildId,
        children: [
          {
            id: migratedChildId,
            name: p.name,
            avatar: p.avatar || "gao",
            balanceCoins: p.balanceCoins,
            streakDays: maxStreak,
            coinToVndRate:
              typeof p.coinToVndRate === "number"
                ? p.coinToVndRate
                : APP_CONFIG.defaultCoinToVndRate,
          },
        ],
        tasks: (obj.tasks as Record<string, unknown>[]).map((t) => ({
          ...t,
          childId: migratedChildId,
        })),
        goals: (obj.goals as Record<string, unknown>[]).map((g, idx) => ({
          ...g,
          childId: migratedChildId,
          status: g.isPurchased ? "purchased" : "active",
          isPrimary: !g.isPurchased && idx === 0,
        })),
        history: (obj.history as Record<string, unknown>[]).map((h) => ({
          ...h,
          childId: migratedChildId,
        })),
        lastResetDate: obj.lastResetDate,
      });
    }
  }

  return null;
}

export function normalizeDailyTasks(state: AppState, now = new Date()): AppState {
  const afterSix = isAfterSixAm(now);
  const todayKey = getLocalDateKey(now);
  const yesterdayKey = getYesterdayDateKey(now);
  const activeDayKey = getActiveDayKey(now);
  const isNewDay = afterSix && state.lastResetDate !== todayKey;

  // 1. Reset repeatable completed tasks when rolling into a new day (after 06:00)
  const updatedTasks = isNewDay
    ? state.tasks.map((task) => {
        if (task.frequency === "hang_ngay" && task.status === "hoan_thanh") {
          return { ...task, status: "chua_lam" as const };
        }
        if (task.frequency === "cuoi_tuan" && task.status === "hoan_thanh") {
          return { ...task, status: "chua_lam" as const };
        }
        return task;
      })
    : state.tasks;

  // 2. Missed-day penalty & broken-streak evaluation (runs after 06:00 for yesterday)
  const rules = normalizeRewardRules(state.rewardRules);
  const penaltyHistory: HistoryItem[] = [];
  const existingSnapshots = state.dailySnapshots || {};

  const updatedChildren = state.children.map((child) => {
    let nextChild = { ...child };

    if (afterSix && !nextChild.isStreakFrozen) {
      // Check missed responsibility penalty for yesterday (only once per day, never negative)
      const shouldCheckYesterdayPenalty =
        rules.missedPenaltyEnabled &&
        rules.missedPenaltyCoins > 0 &&
        nextChild.lastPenaltyDate !== yesterdayKey &&
        nextChild.lastStreakDate !== yesterdayKey;

      if (shouldCheckYesterdayPenalty) {
        const yestSnap = existingSnapshots[getSnapshotKey(nextChild.id, yesterdayKey)];
        let hadYesterdayResponsibility = false;

        if (yestSnap) {
          const yestSet = new Set(yestSnap.taskIds);
          hadYesterdayResponsibility = state.tasks.some(
            (t) =>
              t.childId === nextChild.id &&
              t.type === "trach_nhiem" &&
              !t.isHidden &&
              yestSet.has(t.id)
          );
        } else if (state.lastResetDate && state.lastResetDate <= yesterdayKey) {
          hadYesterdayResponsibility = state.tasks.some(
            (t) =>
              t.childId === nextChild.id &&
              t.type === "trach_nhiem" &&
              isTaskScheduledForDate(t, yesterdayKey)
          );
        }

        if (hadYesterdayResponsibility) {
          const deduct = Math.min(nextChild.balanceCoins, rules.missedPenaltyCoins);
          nextChild = {
            ...nextChild,
            balanceCoins: Math.max(0, nextChild.balanceCoins - deduct),
            lastPenaltyDate: yesterdayKey,
          };
          penaltyHistory.push({
            id: createId("hist"),
            childId: nextChild.id,
            title: `Bỏ sót việc trách nhiệm ngày ${formatShortVietnameseDate(yesterdayKey)}`,
            coinsDelta: -deduct,
            type: "dieu_chinh",
            createdAt: now.toISOString(),
          });
        }
      }

      // Auto-check broken streaks on open: if > 1 day since lastStreakDate and not frozen -> reset to 0
      if (nextChild.streakDays > 0 && nextChild.lastStreakDate) {
        const gap = daysBetweenDateKeys(nextChild.lastStreakDate, todayKey);
        if (gap > 1) {
          nextChild = {
            ...nextChild,
            streakDays: 0,
            prevStreakDate: null,
            prevStreakDays: undefined,
            streakWasBrokenNotice: true,
          };
        }
      }
    }

    if (isNewDay && nextChild.lastStreakDate !== todayKey) {
      nextChild = {
        ...nextChild,
        prevStreakDate: null,
        prevStreakDays: undefined,
      };
    }

    return nextChild;
  });

  // 3. Create dailySnapshot ONCE per child for activeDayKey (created automatically after 06:00,
  // or fallback if a brand-new install opens before 06:00 with no snapshot at all)
  const nextSnapshots: Record<string, DailySnapshotEntry> = {};
  for (const [k, snap] of Object.entries(existingSnapshots)) {
    // Keep snapshots from the last 14 days only
    if (daysBetweenDateKeys(snap.date, todayKey) <= 14) {
      nextSnapshots[k] = snap;
    }
  }

  for (const child of updatedChildren) {
    const snapKey = getSnapshotKey(child.id, activeDayKey);
    if (!nextSnapshots[snapKey]) {
      nextSnapshots[snapKey] = {
        childId: child.id,
        date: activeDayKey,
        taskIds: updatedTasks
          .filter((t) => t.childId === child.id && isTaskScheduledForDate(t, activeDayKey))
          .map((t) => t.id),
        createdAt: now.toISOString(),
      };
    }
  }

  return {
    ...state,
    children: updatedChildren,
    tasks: updatedTasks,
    rewardRules: rules,
    dailySnapshots: nextSnapshots,
    history:
      penaltyHistory.length > 0
        ? [...penaltyHistory, ...state.history].slice(0, 200)
        : state.history,
    lastResetDate: afterSix ? todayKey : state.lastResetDate || activeDayKey,
  };
}

export function loadStateFromStorage(): AppState {
  if (typeof window === "undefined") {
    return createSeedState();
  }
  try {
    const raw = window.localStorage.getItem(APP_CONFIG.storageKey);
    if (!raw) {
      const seed = createSeedState();
      window.localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw);
    const normalized = normalizeAppState(parsed);
    if (!normalized) {
      const seed = createSeedState();
      window.localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(seed));
      return seed;
    }
    return normalized;
  } catch {
    return createSeedState();
  }
}

export function saveStateToStorage(state: AppState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APP_CONFIG.storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
