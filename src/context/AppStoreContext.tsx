"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { APP_CONFIG } from "@/lib/appConfig";
import {
  checkCloudSyncStatus,
  CloudFamilyRow,
  createFamilyRow,
  fetchFamilyRow,
  generateFamilyCode,
  getOrCreateClientId,
  isManualLocalOnly,
  loadLastSyncedAt,
  loadPendingSyncFlag,
  loadSavedFamilyCode,
  pushFamilyState,
  saveFamilyCode,
  saveLastSyncedAt,
  savePendingSyncFlag,
  SyncStatus,
  validateFamilyCode,
} from "@/lib/cloudSync";
import { createSeedState, getTodayKey } from "@/lib/seedData";
import { loadStateFromStorage, normalizeAppState, saveStateToStorage } from "@/lib/storage";
import {
  AppState,
  AvatarId,
  ChildProfile,
  DailySnapshotEntry,
  GoalItem,
  HistoryItem,
  MascotVariant,
  RewardRulesConfig,
  TaskFrequency,
  TaskItem,
  TaskType,
} from "@/lib/types";
import { normalizeMascotVariant } from "@/lib/mascotVariants";
import {
  createId,
  getActiveDayKey,
  getDailySnapshotTasksForChild,
  getSnapshotKey,
  getYesterdayDateKey,
  isTaskScheduledForDate,
} from "@/lib/utils";

interface TaskInput {
  childId: string;
  title: string;
  type: TaskType;
  rewardCoins: number;
  frequency: TaskFrequency;
  effectiveFromDate?: string | null;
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
  mascotVariant?: MascotVariant;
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
    updates: {
      name?: string;
      avatar?: AvatarId;
      mascotVariant?: MascotVariant;
      coinToVndRate?: number;
    }
  ) => void;
  deleteChild: (childId: string) => { ok: boolean; error?: string };
  updateAppName: (appName: string) => void;
  updateRewardRules: (updates: Partial<RewardRulesConfig>) => void;
  // Child task actions
  markTaskWaitingApproval: (taskId: string) => {
    streakIncremented: boolean;
    newStreakDays: number;
    dailyBonusCoins?: number;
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
  updateTaskGroup: (
    existingTaskIds: string[],
    targetChildIds: string[],
    input: Omit<TaskInput, "childId">
  ) => void;
  toggleTaskHidden: (taskId: string) => void;
  toggleTasksHidden: (taskIds: string[]) => void;
  deleteTask: (taskId: string) => void;
  deleteTasks: (taskIds: string[]) => void;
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
  clearAllChildrenData: () => void;
  resetToSeedData: () => void;
  // Cloud Sync (Multi-device via Vercel Storage API)
  isCloudConfigured: boolean;
  cloudProviderLabel: string;
  familyCode: string | null;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  cloudBanner: string | null;
  dismissCloudBanner: () => void;
  createFamilySync: (
    customCode?: string
  ) => Promise<{ ok: boolean; code?: string; error?: string }>;
  joinFamilySync: (
    rawCode: string
  ) => Promise<{ ok: boolean; code?: string; error?: string }>;
  disconnectFamilySync: () => void;
  enableDefaultFamilySync: () => void;
  forcePushToCloud: () => Promise<{ ok: boolean; error?: string }>;
  syncNow: () => Promise<{ ok: boolean; error?: string }>;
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

  // Cloud sync state (detected dynamically from /api/sync/status)
  const [isCloudConfigured, setIsCloudConfigured] = useState(false);
  const [cloudProviderLabel, setCloudProviderLabel] = useState("Vercel Storage");
  const [familyCode, setFamilyCode] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("checking");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [cloudBanner, setCloudBanner] = useState<string | null>(null);
  const [localEditTick, setLocalEditTick] = useState(0);

  const stateRef = useRef<AppState>(state);
  const clientIdRef = useRef<string>("");
  const lastAppliedRemoteAtRef = useRef<string | null>(null);
  const pushTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipNextAutoSyncRef = useRef<boolean>(false);
  const isFetchingRef = useRef<boolean>(false);
  const localEditSeqRef = useRef<number>(0);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Wrap state updates that mutate shared family data (marks them for cloud push)
  const commitLocalState = useCallback(
    (updater: AppState | ((prev: AppState) => AppState)) => {
      localEditSeqRef.current += 1;
      savePendingSyncFlag(true);
      setState(updater);
      setLocalEditTick((n) => n + 1);
    },
    []
  );

  const applyRemoteRow = useCallback((row: CloudFamilyRow, ignoreOwnEcho = true) => {
    if (ignoreOwnEcho && row.updated_by && row.updated_by === clientIdRef.current) {
      return;
    }
    if (
      lastAppliedRemoteAtRef.current &&
      row.updated_at &&
      row.updated_at < lastAppliedRemoteAtRef.current
    ) {
      return;
    }

    lastAppliedRemoteAtRef.current = row.updated_at;
    saveLastSyncedAt(row.updated_at);
    savePendingSyncFlag(false);
    setLastSyncedAt(row.updated_at);
    setSyncStatus("synced");
    setSyncError(null);

    setState((prev) => {
      const preservedActiveChildId = row.state.children.some(
        (c) => c.id === prev.activeChildId
      )
        ? prev.activeChildId
        : row.state.activeChildId;
      return {
        ...row.state,
        activeChildId: preservedActiveChildId,
      };
    });
  }, []);

  // Hydrate from localStorage + detect Vercel Storage + handle ?family=CODE invite link
  useEffect(() => {
    let cancelled = false;
    clientIdRef.current = getOrCreateClientId();
    const loaded = loadStateFromStorage();
    setState(loaded);
    stateRef.current = loaded;

    const savedSyncedAt = loadLastSyncedAt();
    if (savedSyncedAt) {
      setLastSyncedAt(savedSyncedAt);
    }

    const savedCode = loadSavedFamilyCode();
    let inviteCode: string | null = null;
    try {
      const params = new URLSearchParams(window.location.search);
      const rawParam = params.get("family");
      if (rawParam) {
        const checked = validateFamilyCode(rawParam);
        if (checked.ok) {
          inviteCode = checked.normalized;
        }
        // Clean URL without reload
        params.delete("family");
        const remaining = params.toString();
        const nextUrl =
          window.location.pathname +
          (remaining ? `?${remaining}` : "") +
          window.location.hash;
        window.history.replaceState({}, "", nextUrl);
      }
    } catch {
      // Ignore URL parsing issues
    }

    setIsHydrated(true);

    void (async () => {
      const providerInfo = await checkCloudSyncStatus();
      if (cancelled) return;

      setIsCloudConfigured(providerInfo.configured);
      setCloudProviderLabel(providerInfo.label);

      if (!providerInfo.configured) {
        setSyncStatus("not_configured");
        if (inviteCode) {
          setCloudBanner(
            "Chưa kết nối database trên Vercel Storage nên chưa thể đồng bộ mã gia đình."
          );
        }
        return;
      }

      if (inviteCode) {
        const targetCode = inviteCode;
        setSyncStatus("connecting");
        const res = await fetchFamilyRow(targetCode);
        if (cancelled) return;
        if (res.error) {
          setSyncStatus("error");
          setSyncError(res.error);
          setCloudBanner(res.error);
          if (savedCode) setFamilyCode(savedCode);
          return;
        }
        if (!res.data) {
          setSyncStatus(savedCode ? "synced" : "local_only");
          setCloudBanner(
            `Không tìm thấy mã gia đình "${targetCode}". Kiểm tra lại mã nhé!`
          );
          if (savedCode) setFamilyCode(savedCode);
          return;
        }
        saveFamilyCode(targetCode);
        skipNextAutoSyncRef.current = true;
        applyRemoteRow(res.data, false);
        setFamilyCode(targetCode);
        setCloudBanner(`Đã kết nối đồng bộ gia đình ${targetCode}!`);
      } else if (savedCode) {
        setFamilyCode(savedCode);
      } else if (!isManualLocalOnly()) {
        // Zero-setup single-family auto-sync: automatically connect every device to default family code
        const defaultCode = APP_CONFIG.defaultFamilyCode;
        saveFamilyCode(defaultCode);
        setFamilyCode(defaultCode);
      } else {
        setSyncStatus("local_only");
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [applyRemoteRow]);

  useEffect(() => {
    if (!isHydrated) return;
    saveStateToStorage(state);
  }, [state, isHydrated]);

  // Debounced auto-push on local mutations
  useEffect(() => {
    if (!isHydrated || !isCloudConfigured || !familyCode || localEditTick === 0) {
      return;
    }

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      savePendingSyncFlag(true);
      setSyncStatus("offline");
      setSyncError(null);
      return;
    }

    savePendingSyncFlag(true);
    setSyncStatus("syncing");
    setSyncError(null);

    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current);
    }

    const activeCode = familyCode;
    const seqWhenScheduled = localEditSeqRef.current;
    pushTimerRef.current = setTimeout(() => {
      pushTimerRef.current = null;
      void (async () => {
        const res = await pushFamilyState(activeCode, stateRef.current, clientIdRef.current);
        if (res.error || !res.updatedAt) {
          const offline = typeof navigator !== "undefined" && !navigator.onLine;
          setSyncStatus(offline ? "offline" : "error");
          setSyncError(offline ? null : res.error || "Không thể đẩy dữ liệu lên máy chủ.");
          return;
        }
        lastAppliedRemoteAtRef.current = res.updatedAt;
        // Only clear pending flag if no newer local edits happened while this push was in-flight
        if (localEditSeqRef.current === seqWhenScheduled) {
          savePendingSyncFlag(false);
          setSyncStatus("synced");
        }
        saveLastSyncedAt(res.updatedAt);
        setLastSyncedAt(res.updatedAt);
        setSyncError(null);
      })();
    }, 180);

    return () => {
      if (pushTimerRef.current) {
        clearTimeout(pushTimerRef.current);
        pushTimerRef.current = null;
      }
    };
  }, [localEditTick, familyCode, isHydrated, isCloudConfigured]);

  // Live polling (every 4s while visible using lightweight timestamp delta) + focus/visibility/online re-sync
  useEffect(() => {
    if (!isHydrated || !isCloudConfigured || !familyCode) return;

    let cancelled = false;
    const activeCode = familyCode;

    const performPullOrFlush = async (showConnecting = false, useDelta = false) => {
      if (cancelled || isFetchingRef.current || pushTimerRef.current) return;
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncStatus("offline");
        return;
      }

      isFetchingRef.current = true;
      try {
        if (showConnecting) {
          setSyncStatus("connecting");
        }

        // If this device had offline edits queued, push them first
        if (loadPendingSyncFlag()) {
          const seqBeforePush = localEditSeqRef.current;
          const pushRes = await pushFamilyState(activeCode, stateRef.current, clientIdRef.current);
          if (cancelled) return;
          if (!pushRes.error && pushRes.updatedAt) {
            lastAppliedRemoteAtRef.current = pushRes.updatedAt;
            if (localEditSeqRef.current === seqBeforePush) {
              savePendingSyncFlag(false);
              setSyncStatus("synced");
            }
            saveLastSyncedAt(pushRes.updatedAt);
            setLastSyncedAt(pushRes.updatedAt);
            setSyncError(null);
            return;
          }
        }

        const seqBeforeFetch = localEditSeqRef.current;
        const since = useDelta ? lastAppliedRemoteAtRef.current : null;
        const fetchRes = await fetchFamilyRow(activeCode, since);
        if (cancelled) return;

        // Never overwrite local edits made while the fetch was in-flight
        if (localEditSeqRef.current !== seqBeforeFetch || loadPendingSyncFlag()) {
          return;
        }

        if (fetchRes.error) {
          const offline = typeof navigator !== "undefined" && !navigator.onLine;
          setSyncStatus(offline ? "offline" : "error");
          setSyncError(offline ? null : fetchRes.error);
          return;
        }

        if (fetchRes.unchanged) {
          setSyncStatus("synced");
          setSyncError(null);
          return;
        }

        if (fetchRes.data) {
          applyRemoteRow(fetchRes.data, false);
        } else if (fetchRes.notFound) {
          // Row does not exist on server yet — push current local snapshot
          const pushRes = await pushFamilyState(activeCode, stateRef.current, clientIdRef.current);
          if (cancelled) return;
          if (!pushRes.error && pushRes.updatedAt) {
            lastAppliedRemoteAtRef.current = pushRes.updatedAt;
            savePendingSyncFlag(false);
            saveLastSyncedAt(pushRes.updatedAt);
            setLastSyncedAt(pushRes.updatedAt);
            setSyncStatus("synced");
            setSyncError(null);
          }
        }
      } finally {
        isFetchingRef.current = false;
      }
    };

    if (skipNextAutoSyncRef.current) {
      skipNextAutoSyncRef.current = false;
    } else {
      void performPullOrFlush(true, false);
    }

    const handleResume = () => {
      if (document.visibilityState === "visible") {
        void performPullOrFlush(false, true);
      }
    };
    const handleOnline = () => {
      void performPullOrFlush(false, true);
    };
    const handleOffline = () => {
      setSyncStatus("offline");
    };

    window.addEventListener("focus", handleOnline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    document.addEventListener("visibilitychange", handleResume);

    // Lightweight 4-second delta poll while visible (returns ~35 bytes when unchanged)
    const pollTimer = setInterval(() => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        void performPullOrFlush(false, true);
      }
    }, 4000);

    return () => {
      cancelled = true;
      window.removeEventListener("focus", handleOnline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      document.removeEventListener("visibilitychange", handleResume);
      clearInterval(pollTimer);
    };
  }, [familyCode, isHydrated, isCloudConfigured, applyRemoteRow]);

  const dismissCloudBanner = useCallback(() => setCloudBanner(null), []);

  const createFamilySync = useCallback(
    async (
      customCode?: string
    ): Promise<{ ok: boolean; code?: string; error?: string }> => {
      if (!isCloudConfigured) {
        return {
          ok: false,
          error: "Chưa kết nối database trên Vercel Storage.",
        };
      }

      const raw =
        customCode && customCode.trim()
          ? customCode
          : generateFamilyCode(stateRef.current.children[0]?.name);
      const checked = validateFamilyCode(raw);
      if (!checked.ok) {
        return { ok: false, error: checked.error };
      }

      setSyncStatus("connecting");
      setSyncError(null);

      // If user didn't pass a custom code, retry once if random collision occurs
      let codeToTry = checked.normalized;
      let res = await createFamilyRow(codeToTry, stateRef.current, clientIdRef.current);
      if (res.alreadyExists && (!customCode || !customCode.trim())) {
        codeToTry = generateFamilyCode(stateRef.current.children[0]?.name);
        res = await createFamilyRow(codeToTry, stateRef.current, clientIdRef.current);
      }

      if (res.error || !res.data) {
        setSyncStatus(familyCode ? "error" : "local_only");
        setSyncError(res.error || "Không thể tạo mã gia đình.");
        return { ok: false, error: res.error || "Không thể tạo mã gia đình." };
      }

      lastAppliedRemoteAtRef.current = res.data.updated_at;
      saveFamilyCode(res.data.code);
      savePendingSyncFlag(false);
      saveLastSyncedAt(res.data.updated_at);
      setLastSyncedAt(res.data.updated_at);
      setSyncStatus("synced");
      setSyncError(null);
      skipNextAutoSyncRef.current = true;
      setFamilyCode(res.data.code);

      return { ok: true, code: res.data.code };
    },
    [isCloudConfigured, familyCode]
  );

  const joinFamilySync = useCallback(
    async (
      rawCode: string
    ): Promise<{ ok: boolean; code?: string; error?: string }> => {
      if (!isCloudConfigured) {
        return {
          ok: false,
          error: "Chưa kết nối database trên Vercel Storage.",
        };
      }

      const checked = validateFamilyCode(rawCode);
      if (!checked.ok) {
        return { ok: false, error: checked.error };
      }

      setSyncStatus("connecting");
      setSyncError(null);

      const res = await fetchFamilyRow(checked.normalized);
      if (res.error) {
        setSyncStatus(familyCode ? "error" : "local_only");
        setSyncError(res.error);
        return { ok: false, error: res.error };
      }
      if (!res.data) {
        setSyncStatus(familyCode ? "synced" : "local_only");
        return {
          ok: false,
          error: `Không tìm thấy mã gia đình "${checked.normalized}". Kiểm tra lại mã trên máy chính nhé!`,
        };
      }

      saveFamilyCode(res.data.code);
      skipNextAutoSyncRef.current = true;
      applyRemoteRow(res.data, false);
      setFamilyCode(res.data.code);

      return { ok: true, code: res.data.code };
    },
    [isCloudConfigured, familyCode, applyRemoteRow]
  );

  const disconnectFamilySync = useCallback(() => {
    if (pushTimerRef.current) {
      clearTimeout(pushTimerRef.current);
    }
    saveFamilyCode(null, true);
    savePendingSyncFlag(false);
    setFamilyCode(null);
    setSyncStatus(isCloudConfigured ? "local_only" : "not_configured");
    setSyncError(null);
  }, [isCloudConfigured]);

  const enableDefaultFamilySync = useCallback(() => {
    if (!isCloudConfigured) return;
    const defaultCode = APP_CONFIG.defaultFamilyCode;
    saveFamilyCode(defaultCode);
    setSyncError(null);
    setFamilyCode(defaultCode);
  }, [isCloudConfigured]);

  const forcePushToCloud = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const targetCode = familyCode || APP_CONFIG.defaultFamilyCode;
    if (!isCloudConfigured) {
      return { ok: false, error: "Chưa kết nối database trên Vercel Storage." };
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      return { ok: false, error: "Thiết bị đang ngoại tuyến (không có mạng)." };
    }
    setSyncStatus("syncing");
    setSyncError(null);
    const pushRes = await pushFamilyState(targetCode, stateRef.current, clientIdRef.current);
    if (pushRes.error || !pushRes.updatedAt) {
      setSyncStatus("error");
      setSyncError(pushRes.error || "Không thể đẩy dữ liệu lên máy chủ.");
      return { ok: false, error: pushRes.error };
    }
    lastAppliedRemoteAtRef.current = pushRes.updatedAt;
    saveFamilyCode(targetCode);
    savePendingSyncFlag(false);
    saveLastSyncedAt(pushRes.updatedAt);
    setLastSyncedAt(pushRes.updatedAt);
    setSyncStatus("synced");
    if (familyCode !== targetCode) {
      skipNextAutoSyncRef.current = true;
      setFamilyCode(targetCode);
    }
    return { ok: true };
  }, [isCloudConfigured, familyCode]);

  const syncNow = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (!isCloudConfigured || !familyCode) {
      return { ok: false, error: "Chưa bật đồng bộ gia đình." };
    }
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      return { ok: false, error: "Thiết bị đang ngoại tuyến (không có mạng)." };
    }

    setSyncStatus("syncing");
    setSyncError(null);

    if (loadPendingSyncFlag()) {
      const pushRes = await pushFamilyState(familyCode, stateRef.current, clientIdRef.current);
      if (pushRes.error || !pushRes.updatedAt) {
        setSyncStatus("error");
        setSyncError(pushRes.error || "Lỗi khi đồng bộ.");
        return { ok: false, error: pushRes.error };
      }
      lastAppliedRemoteAtRef.current = pushRes.updatedAt;
      savePendingSyncFlag(false);
      saveLastSyncedAt(pushRes.updatedAt);
      setLastSyncedAt(pushRes.updatedAt);
      setSyncStatus("synced");
      return { ok: true };
    }

    const fetchRes = await fetchFamilyRow(familyCode);
    if (fetchRes.error) {
      setSyncStatus("error");
      setSyncError(fetchRes.error);
      return { ok: false, error: fetchRes.error };
    }

    if (fetchRes.data) {
      applyRemoteRow(fetchRes.data, false);
      return { ok: true };
    }

    const pushRes = await pushFamilyState(familyCode, stateRef.current, clientIdRef.current);
    if (pushRes.error || !pushRes.updatedAt) {
      setSyncStatus("error");
      setSyncError(pushRes.error || "Lỗi khi đồng bộ.");
      return { ok: false, error: pushRes.error };
    }
    lastAppliedRemoteAtRef.current = pushRes.updatedAt;
    savePendingSyncFlag(false);
    saveLastSyncedAt(pushRes.updatedAt);
    setLastSyncedAt(pushRes.updatedAt);
    setSyncStatus("synced");
    return { ok: true };
  }, [isCloudConfigured, familyCode, applyRemoteRow]);

  const activeChild =
    state.children.find((c) => c.id === state.activeChildId) || state.children[0];

  const setActiveChildId = useCallback((childId: string) => {
    setState((prev) => {
      if (!prev.children.some((c) => c.id === childId)) return prev;
      return { ...prev, activeChildId: childId };
    });
  }, []);

  const addChild = useCallback((input: ChildInput): ChildProfile => {
    const activeDayKey = getActiveDayKey();
    const newChild: ChildProfile = {
      id: createId("child"),
      name: input.name.trim() || "Bé mới",
      avatar: input.avatar || "meo",
      mascotVariant: normalizeMascotVariant(input.mascotVariant),
      balanceCoins: Math.max(0, Math.round(input.balanceCoins || 0)),
      streakDays: 0,
      coinToVndRate: Math.max(0, Math.round(input.coinToVndRate ?? APP_CONFIG.defaultCoinToVndRate)),
      lastStreakDate: null,
      isStreakFrozen: false,
      lastStreakMilestoneRewarded: 0,
      lastDailyBonusDate: null,
      lastPenaltyDate: null,
      streakWasBrokenNotice: false,
      unclaimedRewards: [],
    };
    commitLocalState((prev) => ({
      ...prev,
      children: [...prev.children, newChild],
      dailySnapshots: {
        ...(prev.dailySnapshots || {}),
        [getSnapshotKey(newChild.id, activeDayKey)]: {
          childId: newChild.id,
          date: activeDayKey,
          taskIds: [],
          createdAt: new Date().toISOString(),
        },
      },
    }));
    return newChild;
  }, [commitLocalState]);

  const updateChild = useCallback(
    (
      childId: string,
      updates: {
        name?: string;
        avatar?: AvatarId;
        mascotVariant?: MascotVariant;
        coinToVndRate?: number;
      }
    ) => {
      commitLocalState((prev) => ({
        ...prev,
        children: prev.children.map((c) =>
          c.id === childId
            ? {
                ...c,
                name: updates.name !== undefined ? updates.name.trim() || c.name : c.name,
                avatar: updates.avatar ?? c.avatar,
                mascotVariant:
                  updates.mascotVariant !== undefined
                    ? normalizeMascotVariant(updates.mascotVariant)
                    : c.mascotVariant,
                coinToVndRate:
                  updates.coinToVndRate !== undefined
                    ? Math.max(0, Math.round(updates.coinToVndRate))
                    : c.coinToVndRate,
              }
            : c
        ),
      }));
    },
    [commitLocalState]
  );

  const deleteChild = useCallback(
    (childId: string): { ok: boolean; error?: string } => {
      if (state.children.length <= 1) {
        return { ok: false, error: "Cần giữ lại ít nhất 1 hồ sơ bé." };
      }
      commitLocalState((prev) => {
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

  const updateAppName = useCallback(
    (appName: string) => {
      commitLocalState((prev) => ({
        ...prev,
        appName: appName.trim() || APP_CONFIG.defaultAppName,
      }));
    },
    [commitLocalState]
  );

  const updateRewardRules = useCallback(
    (updates: Partial<RewardRulesConfig>) => {
      commitLocalState((prev) => {
        const current = prev.rewardRules;
        const nextDailyBonus =
          updates.dailyBonusCoins !== undefined
            ? Math.max(0, Math.round(updates.dailyBonusCoins))
            : current.dailyBonusCoins;
        const nextPenaltyEnabled =
          updates.missedPenaltyEnabled !== undefined
            ? Boolean(updates.missedPenaltyEnabled)
            : current.missedPenaltyEnabled;
        const nextPenaltyCoins =
          updates.missedPenaltyCoins !== undefined
            ? Math.max(0, Math.round(updates.missedPenaltyCoins))
            : current.missedPenaltyCoins;
        const nextStreakRewards =
          updates.streakRewards !== undefined
            ? updates.streakRewards
                .map((r) => ({
                  days: Math.max(1, Math.round(r.days)),
                  bonusCoins: Math.max(0, Math.round(r.bonusCoins)),
                }))
                .sort((a, b) => a.days - b.days)
            : current.streakRewards;

        return {
          ...prev,
          rewardRules: {
            dailyBonusCoins: nextDailyBonus,
            streakRewards: nextStreakRewards,
            missedPenaltyEnabled: nextPenaltyEnabled,
            missedPenaltyCoins: nextPenaltyCoins,
          },
        };
      });
    },
    [commitLocalState]
  );

  const markTaskWaitingApproval = useCallback(
    (
      taskId: string
    ): {
      streakIncremented: boolean;
      newStreakDays: number;
      dailyBonusCoins?: number;
      milestoneReward?: { days: number; coins: number };
    } => {
      const activeDay = getActiveDayKey();
      const yesterday = getYesterdayDateKey();

      // Compute return metadata from current state snapshot
      const targetTask = state.tasks.find((t) => t.id === taskId);
      const currentChild = targetTask
        ? state.children.find((c) => c.id === targetTask.childId)
        : undefined;

      let result: {
        streakIncremented: boolean;
        newStreakDays: number;
        dailyBonusCoins?: number;
        milestoneReward?: { days: number; coins: number };
      } = {
        streakIncremented: false,
        newStreakDays: currentChild?.streakDays ?? 0,
      };

      if (targetTask && targetTask.status === "chua_lam" && currentChild) {
        const previewState: AppState = {
          ...state,
          tasks: state.tasks.map((t) =>
            t.id === taskId ? { ...t, status: "cho_duyet" as const } : t
          ),
        };
        const snapshotResp = getDailySnapshotTasksForChild(previewState, currentChild.id).filter(
          (t) => t.type === "trach_nhiem"
        );
        const allSnapshotRespDone =
          targetTask.type === "trach_nhiem" &&
          snapshotResp.length > 0 &&
          snapshotResp.every((t) => t.status === "cho_duyet" || t.status === "hoan_thanh");

        if (allSnapshotRespDone && currentChild.lastStreakDate !== activeDay) {
          let nextStreak: number;
          if (currentChild.lastStreakDate === yesterday) {
            nextStreak = currentChild.streakDays + 1;
          } else if (currentChild.isStreakFrozen) {
            nextStreak = currentChild.streakDays + 1;
          } else {
            nextStreak = 1;
          }
          const dailyBonus =
            state.rewardRules.dailyBonusCoins > 0 &&
            currentChild.lastDailyBonusDate !== activeDay
              ? state.rewardRules.dailyBonusCoins
              : undefined;
          const milestoneRule = [...state.rewardRules.streakRewards]
            .sort((a, b) => b.days - a.days)
            .find(
              (m) =>
                nextStreak >= m.days &&
                m.days > (currentChild.lastStreakMilestoneRewarded || 0) &&
                m.bonusCoins > 0
            );
          result = {
            streakIncremented: true,
            newStreakDays: nextStreak,
            dailyBonusCoins: dailyBonus,
            milestoneReward: milestoneRule
              ? { days: milestoneRule.days, coins: milestoneRule.bonusCoins }
              : undefined,
          };
        }
      }

      commitLocalState((prev) => {
        const task = prev.tasks.find((t) => t.id === taskId);
        if (!task || task.status !== "chua_lam") return prev;

        const updatedTasks = prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: "cho_duyet" as const } : t
        );

        if (task.type !== "trach_nhiem") {
          return { ...prev, tasks: updatedTasks };
        }

        const child = prev.children.find((c) => c.id === task.childId);
        if (!child || child.lastStreakDate === activeDay) {
          return { ...prev, tasks: updatedTasks };
        }

        const snapshotResp = getDailySnapshotTasksForChild(
          { ...prev, tasks: updatedTasks },
          child.id
        ).filter((t) => t.type === "trach_nhiem");

        const allSnapshotRespDone =
          snapshotResp.length > 0 &&
          snapshotResp.every((t) => t.status === "cho_duyet" || t.status === "hoan_thanh");

        if (!allSnapshotRespDone) {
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

        const nextHistory = [...prev.history];
        const nextUnclaimed = [...(child.unclaimedRewards || [])];
        let nextBalance = child.balanceCoins;
        let nextMilestoneRewarded = child.lastStreakMilestoneRewarded || 0;
        let nextDailyBonusDate = child.lastDailyBonusDate || null;
        const nowIso = new Date().toISOString();

        // 1. Daily Responsibility Completion Bonus -> Deferred Gift Box
        if (
          prev.rewardRules.dailyBonusCoins > 0 &&
          child.lastDailyBonusDate !== activeDay
        ) {
          const bonus = prev.rewardRules.dailyBonusCoins;
          const bonusTitle = "Thưởng xong hết việc trách nhiệm hôm nay!";
          nextBalance += bonus;
          nextDailyBonusDate = activeDay;
          nextUnclaimed.push({
            id: createId("rew"),
            taskTitle: bonusTitle,
            amount: bonus,
          });
          nextHistory.unshift({
            id: createId("hist"),
            childId: child.id,
            title: bonusTitle,
            coinsDelta: bonus,
            type: "thuong_viec",
            createdAt: nowIso,
          });
        }

        // 2. Configurable Streak Milestone Reward (7 / 14 / 30 days) -> Deferred Gift Box
        const hitMilestone = [...prev.rewardRules.streakRewards]
          .sort((a, b) => b.days - a.days)
          .find(
            (m) =>
              nextStreak >= m.days &&
              m.days > (child.lastStreakMilestoneRewarded || 0) &&
              m.bonusCoins > 0
          );

        if (hitMilestone) {
          const rewardTitle = `Thưởng chuỗi ${hitMilestone.days} ngày chăm chỉ!`;
          nextBalance += hitMilestone.bonusCoins;
          nextMilestoneRewarded = hitMilestone.days;
          nextUnclaimed.push({
            id: createId("rew"),
            taskTitle: rewardTitle,
            amount: hitMilestone.bonusCoins,
          });
          nextHistory.unshift({
            id: createId("hist"),
            childId: child.id,
            title: rewardTitle,
            coinsDelta: hitMilestone.bonusCoins,
            type: "thuong_viec",
            createdAt: nowIso,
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
                  lastStreakDate: activeDay,
                  isStreakFrozen: nextFrozen,
                  lastStreakMilestoneRewarded: nextMilestoneRewarded,
                  lastDailyBonusDate: nextDailyBonusDate,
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
    [state, commitLocalState]
  );

  const undoTaskWaitingApproval = useCallback(
    (taskId: string) => {
      const activeDay = getActiveDayKey();
      commitLocalState((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target || target.status !== "cho_duyet") return prev;

        const updatedTasks = prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: "chua_lam" as const } : t
        );

        const inTodaySnapshot = getDailySnapshotTasksForChild(prev, target.childId).some(
          (t) => t.id === target.id && t.type === "trach_nhiem"
        );

        const updatedChildren = inTodaySnapshot
          ? prev.children.map((c) => {
              if (c.id !== target.childId || c.lastStreakDate !== activeDay) return c;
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
    },
    [commitLocalState]
  );

  const toggleStreakFreeze = useCallback((childId: string) => {
    commitLocalState((prev) => ({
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
    commitLocalState((prev) => {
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

    commitLocalState((prev) => {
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

  const rejectTask = useCallback(
    (taskId: string) => {
      const activeDay = getActiveDayKey();
      commitLocalState((prev) => {
        const target = prev.tasks.find((t) => t.id === taskId);
        if (!target || target.status !== "cho_duyet") return prev;

        const updatedTasks = prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: "chua_lam" as const } : t
        );

        // If parent rejects a responsibility task from today's snapshot and today's streak was provisionally added, roll back 1 day
        const inTodaySnapshot = getDailySnapshotTasksForChild(prev, target.childId).some(
          (t) => t.id === target.id && t.type === "trach_nhiem"
        );

        const updatedChildren = inTodaySnapshot
          ? prev.children.map((c) => {
              if (c.id !== target.childId || c.lastStreakDate !== activeDay) return c;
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
    },
    [commitLocalState]
  );

  const resetDailyCompletedTasks = useCallback((childIdFilter?: string | null) => {
    commitLocalState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => {
        if (childIdFilter && t.childId !== childIdFilter) return t;
        return t.status === "hoan_thanh" && t.frequency !== "mot_lan"
          ? { ...t, status: "chua_lam" }
          : t;
      }),
    }));
  }, [commitLocalState]);

  const addTask = useCallback(
    (input: TaskInput) => {
      const activeDay = getActiveDayKey();
      const effectiveFromDate = input.effectiveFromDate ?? null;
      const newTask: TaskItem = {
        id: createId("task"),
        childId: input.childId,
        title: input.title.trim(),
        type: input.type,
        rewardCoins: input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0,
        frequency: input.frequency,
        status: "chua_lam",
        streak: 0,
        effectiveFromDate,
      };
      commitLocalState((prev) => {
        const nextSnapshots: Record<string, DailySnapshotEntry> = {
          ...(prev.dailySnapshots || {}),
        };
        // Only append immediately to today's snapshot if it's an EARN task explicitly effective today
        const applyTodayForEarn =
          newTask.type === "kiem_them" &&
          (!effectiveFromDate || effectiveFromDate <= activeDay) &&
          isTaskScheduledForDate(newTask, activeDay);

        if (applyTodayForEarn) {
          const snapKey = getSnapshotKey(newTask.childId, activeDay);
          const existing = nextSnapshots[snapKey];
          if (existing) {
            nextSnapshots[snapKey] = {
              ...existing,
              taskIds: Array.from(new Set([...existing.taskIds, newTask.id])),
            };
          } else {
            nextSnapshots[snapKey] = {
              childId: newTask.childId,
              date: activeDay,
              taskIds: [newTask.id],
              createdAt: new Date().toISOString(),
            };
          }
        }
        return {
          ...prev,
          tasks: [...prev.tasks, newTask],
          dailySnapshots: nextSnapshots,
        };
      });
    },
    [commitLocalState]
  );

  const addTaskForChildren = useCallback(
    (childIds: string[], input: Omit<TaskInput, "childId">) => {
      const uniqueIds = Array.from(new Set(childIds)).filter(Boolean);
      if (uniqueIds.length === 0) return;
      const activeDay = getActiveDayKey();
      const rewardCoins =
        input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0;
      const cleanTitle = input.title.trim();
      const effectiveFromDate = input.effectiveFromDate ?? null;
      const sharedGroupId = uniqueIds.length > 1 ? createId("tgrp") : undefined;

      const newTasks: TaskItem[] = uniqueIds.map((childId, idx) => ({
        id: `${createId("task")}-${idx}`,
        groupId: sharedGroupId,
        childId,
        title: cleanTitle,
        type: input.type,
        rewardCoins,
        frequency: input.frequency,
        status: "chua_lam",
        streak: 0,
        effectiveFromDate,
      }));

      commitLocalState((prev) => {
        const nextSnapshots: Record<string, DailySnapshotEntry> = {
          ...(prev.dailySnapshots || {}),
        };
        for (const task of newTasks) {
          const applyTodayForEarn =
            task.type === "kiem_them" &&
            (!effectiveFromDate || effectiveFromDate <= activeDay) &&
            isTaskScheduledForDate(task, activeDay);
          if (applyTodayForEarn) {
            const snapKey = getSnapshotKey(task.childId, activeDay);
            const existing = nextSnapshots[snapKey];
            if (existing) {
              nextSnapshots[snapKey] = {
                ...existing,
                taskIds: Array.from(new Set([...existing.taskIds, task.id])),
              };
            } else {
              nextSnapshots[snapKey] = {
                childId: task.childId,
                date: activeDay,
                taskIds: [task.id],
                createdAt: new Date().toISOString(),
              };
            }
          }
        }
        return {
          ...prev,
          tasks: [...prev.tasks, ...newTasks],
          dailySnapshots: nextSnapshots,
        };
      });
    },
    [commitLocalState]
  );

  const updateTask = useCallback(
    (taskId: string, input: TaskInput) => {
      const activeDay = getActiveDayKey();
      commitLocalState((prev) => {
        const existingTask = prev.tasks.find((t) => t.id === taskId);
        if (!existingTask) return prev;
        const nextEffective =
          input.effectiveFromDate !== undefined
            ? input.effectiveFromDate
            : existingTask.effectiveFromDate ?? null;

        const updatedTask: TaskItem = {
          ...existingTask,
          childId: input.childId,
          title: input.title.trim(),
          type: input.type,
          rewardCoins:
            input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0,
          frequency: input.frequency,
          effectiveFromDate: nextEffective,
        };

        const nextSnapshots: Record<string, DailySnapshotEntry> = {
          ...(prev.dailySnapshots || {}),
        };
        if (updatedTask.type === "kiem_them") {
          const snapKey = getSnapshotKey(updatedTask.childId, activeDay);
          const snap = nextSnapshots[snapKey];
          if (snap) {
            const shouldIncludeToday =
              (!nextEffective || nextEffective <= activeDay) &&
              isTaskScheduledForDate(updatedTask, activeDay);
            if (shouldIncludeToday && !snap.taskIds.includes(updatedTask.id)) {
              nextSnapshots[snapKey] = {
                ...snap,
                taskIds: [...snap.taskIds, updatedTask.id],
              };
            } else if (!shouldIncludeToday && snap.taskIds.includes(updatedTask.id)) {
              nextSnapshots[snapKey] = {
                ...snap,
                taskIds: snap.taskIds.filter((id) => id !== updatedTask.id),
              };
            }
          }
        }

        return {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === taskId ? updatedTask : t)),
          dailySnapshots: nextSnapshots,
        };
      });
    },
    [commitLocalState]
  );

  const updateTaskGroup = useCallback(
    (
      existingTaskIds: string[],
      targetChildIds: string[],
      input: Omit<TaskInput, "childId">
    ) => {
      const uniqueTargets = Array.from(new Set(targetChildIds)).filter(Boolean);
      if (uniqueTargets.length === 0) return;

      const existingIdSet = new Set(existingTaskIds);
      const activeDay = getActiveDayKey();
      const rewardCoins =
        input.type === "kiem_them" ? Math.max(1, Math.round(input.rewardCoins)) : 0;
      const cleanTitle = input.title.trim();

      commitLocalState((prev) => {
        const groupTasks = prev.tasks.filter((t) => existingIdSet.has(t.id));
        if (groupTasks.length === 0) return prev;

        const existingGroupId =
          groupTasks.find((t) => t.groupId)?.groupId ||
          (uniqueTargets.length > 1 ? createId("tgrp") : undefined);
        const groupIdToSet = uniqueTargets.length > 1 ? existingGroupId : undefined;

        const byChildId = new Map<string, TaskItem>();
        for (const t of groupTasks) {
          if (!byChildId.has(t.childId)) byChildId.set(t.childId, t);
        }

        const nextEffective =
          input.effectiveFromDate !== undefined
            ? input.effectiveFromDate
            : groupTasks[0].effectiveFromDate ?? null;

        const nextSnapshots: Record<string, DailySnapshotEntry> = {
          ...(prev.dailySnapshots || {}),
        };

        const replacementTasks: TaskItem[] = uniqueTargets.map((childId, idx) => {
          const existing = byChildId.get(childId);
          const task: TaskItem = existing
            ? {
                ...existing,
                groupId: groupIdToSet,
                title: cleanTitle,
                type: input.type,
                rewardCoins,
                frequency: input.frequency,
                effectiveFromDate: nextEffective,
              }
            : {
                id: `${createId("task")}-${idx}`,
                groupId: groupIdToSet,
                childId,
                title: cleanTitle,
                type: input.type,
                rewardCoins,
                frequency: input.frequency,
                status: "chua_lam",
                streak: 0,
                isHidden: groupTasks[0].isHidden,
                effectiveFromDate: nextEffective,
              };

          if (task.type === "kiem_them") {
            const snapKey = getSnapshotKey(task.childId, activeDay);
            const snap = nextSnapshots[snapKey];
            const shouldIncludeToday =
              (!nextEffective || nextEffective <= activeDay) &&
              isTaskScheduledForDate(task, activeDay);
            if (snap) {
              if (shouldIncludeToday && !snap.taskIds.includes(task.id)) {
                nextSnapshots[snapKey] = {
                  ...snap,
                  taskIds: [...snap.taskIds, task.id],
                };
              } else if (!shouldIncludeToday && snap.taskIds.includes(task.id)) {
                nextSnapshots[snapKey] = {
                  ...snap,
                  taskIds: snap.taskIds.filter((id) => id !== task.id),
                };
              }
            } else if (shouldIncludeToday) {
              nextSnapshots[snapKey] = {
                childId: task.childId,
                date: activeDay,
                taskIds: [task.id],
                createdAt: new Date().toISOString(),
              };
            }
          }

          return task;
        });

        // Keep original list position where the first group item appeared
        const firstIdx = prev.tasks.findIndex((t) => existingIdSet.has(t.id));
        const remaining = prev.tasks.filter((t) => !existingIdSet.has(t.id));
        const insertAt = Math.max(0, Math.min(firstIdx, remaining.length));
        const nextTasks = [
          ...remaining.slice(0, insertAt),
          ...replacementTasks,
          ...remaining.slice(insertAt),
        ];

        return {
          ...prev,
          tasks: nextTasks,
          dailySnapshots: nextSnapshots,
        };
      });
    },
    [commitLocalState]
  );

  const toggleTaskHidden = useCallback((taskId: string) => {
    commitLocalState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, isHidden: !t.isHidden } : t
      ),
    }));
  }, [commitLocalState]);

  const toggleTasksHidden = useCallback(
    (taskIds: string[]) => {
      const idSet = new Set(taskIds);
      if (idSet.size === 0) return;
      commitLocalState((prev) => {
        const group = prev.tasks.filter((t) => idSet.has(t.id));
        const allHidden = group.length > 0 && group.every((t) => t.isHidden);
        const nextHidden = !allHidden;
        return {
          ...prev,
          tasks: prev.tasks.map((t) =>
            idSet.has(t.id) ? { ...t, isHidden: nextHidden } : t
          ),
        };
      });
    },
    [commitLocalState]
  );

  const deleteTask = useCallback((taskId: string) => {
    commitLocalState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
  }, [commitLocalState]);

  const deleteTasks = useCallback(
    (taskIds: string[]) => {
      const idSet = new Set(taskIds);
      if (idSet.size === 0) return;
      commitLocalState((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => !idSet.has(t.id)),
      }));
    },
    [commitLocalState]
  );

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
      commitLocalState((prev) => ({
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

      commitLocalState((prev) => {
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
    commitLocalState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== goalId),
    }));
  }, []);

  const setPrimaryGoal = useCallback((goalId: string) => {
    commitLocalState((prev) => {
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
    commitLocalState((prev) => ({
      ...prev,
      goals: enforceSinglePrimary(
        [newGoal, ...prev.goals],
        input.childId,
        input.isPrimary ? newId : undefined
      ),
    }));
  }, []);

  const updateGoal = useCallback((goalId: string, input: GoalInput) => {
    commitLocalState((prev) => {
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
    commitLocalState((prev) => {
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
      commitLocalState((prev) => {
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
    commitLocalState((prev) => ({
      ...prev,
      children: prev.children.map((c) =>
        c.id === childId ? { ...c, unclaimedRewards: [] } : c
      ),
    }));
  }, []);

  const simulateUnclaimedReward = useCallback(
    (childId: string, amount = 10, taskTitle = "Quà thưởng việc tốt từ bố mẹ") => {
      const cleanAmount = Math.max(1, Math.round(amount));
      commitLocalState((prev) => {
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

    commitLocalState((prev) => {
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
      const expectedPin = stateRef.current.parentPin;
      const cleanCurrent = currentPin.trim();
      const cleanNew = newPin.trim();
      if (cleanCurrent !== expectedPin) {
        return {
          ok: false,
          error:
            expectedPin === APP_CONFIG.defaultPin
              ? `Mã PIN hiện tại chưa đúng (mặc định là ${APP_CONFIG.defaultPin}).`
              : "Mã PIN hiện tại chưa đúng.",
        };
      }
      if (!/^\d{4}$/.test(cleanNew)) {
        return { ok: false, error: "Mã PIN mới phải gồm đúng 4 chữ số." };
      }
      if (cleanNew === expectedPin) {
        return { ok: false, error: "Mã PIN mới đang giống với mã PIN hiện tại." };
      }
      commitLocalState((prev) => ({ ...prev, parentPin: cleanNew }));
      return { ok: true };
    },
    [commitLocalState]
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
      commitLocalState(normalized);
      return { ok: true };
    } catch {
      return { ok: false, error: "Không thể đọc tệp JSON. Vui lòng kiểm tra lại." };
    }
  }, []);

  const clearAllChildrenData = useCallback(() => {
    const activeDay = getActiveDayKey();
    const nowIso = new Date().toISOString();
    commitLocalState((prev) => {
      const resetChildren = prev.children.map((c) => ({
        ...c,
        balanceCoins: 0,
        streakDays: 0,
        lastStreakDate: null,
        prevStreakDate: null,
        prevStreakDays: undefined,
        isStreakFrozen: false,
        lastStreakMilestoneRewarded: 0,
        lastDailyBonusDate: null,
        lastPenaltyDate: null,
        streakWasBrokenNotice: false,
        unclaimedRewards: [],
      }));
      const emptySnapshots: Record<string, DailySnapshotEntry> = {};
      for (const c of resetChildren) {
        emptySnapshots[getSnapshotKey(c.id, activeDay)] = {
          childId: c.id,
          date: activeDay,
          taskIds: [],
          createdAt: nowIso,
        };
      }
      return {
        ...prev,
        children: resetChildren,
        tasks: [],
        goals: [],
        history: [],
        dailySnapshots: emptySnapshots,
        lastResetDate: activeDay,
      };
    });
  }, [commitLocalState]);

  const resetToSeedData = useCallback(() => {
    commitLocalState(createSeedState());
  }, [commitLocalState]);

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
        updateRewardRules,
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
        updateTaskGroup,
        toggleTaskHidden,
        toggleTasksHidden,
        deleteTask,
        deleteTasks,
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
        clearAllChildrenData,
        resetToSeedData,
        isCloudConfigured,
        cloudProviderLabel,
        familyCode,
        syncStatus,
        syncError,
        lastSyncedAt,
        cloudBanner,
        dismissCloudBanner,
        createFamilySync,
        joinFamilySync,
        disconnectFamilySync,
        enableDefaultFamilySync,
        forcePushToCloud,
        syncNow,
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
