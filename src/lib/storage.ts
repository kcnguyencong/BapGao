import { APP_CONFIG } from "./appConfig";
import { createSeedState, getTodayKey } from "./seedData";
import { AppState, AvatarId, ChildProfile, GoalItem, GoalStatus } from "./types";
import { daysBetweenDateKeys, getYesterdayDateKey } from "./utils";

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
      lastResetDate: typeof obj.lastResetDate === "string" ? obj.lastResetDate : getTodayKey(),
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

export function normalizeDailyTasks(state: AppState): AppState {
  const today = getTodayKey();
  const isNewDay = state.lastResetDate !== today;

  const updatedTasks = isNewDay
    ? state.tasks.map((task) => {
        if (task.frequency === "hang_ngay" && task.status === "hoan_thanh") {
          return { ...task, status: "chua_lam" as const };
        }
        return task;
      })
    : state.tasks;

  // Auto-check broken streaks on open: if > 1 day since lastStreakDate and not frozen -> reset to 0
  const updatedChildren = state.children.map((child) => {
    if (child.streakDays > 0 && child.lastStreakDate && !child.isStreakFrozen) {
      const gap = daysBetweenDateKeys(child.lastStreakDate, today);
      if (gap > 1) {
        return {
          ...child,
          streakDays: 0,
          prevStreakDate: null,
          prevStreakDays: undefined,
          streakWasBrokenNotice: true,
        };
      }
    }
    if (isNewDay && child.lastStreakDate !== today) {
      return {
        ...child,
        prevStreakDate: null,
        prevStreakDays: undefined,
      };
    }
    return child;
  });

  return {
    ...state,
    children: updatedChildren,
    tasks: updatedTasks,
    lastResetDate: today,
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
