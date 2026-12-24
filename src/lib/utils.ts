import {
  AppState,
  RewardRulesConfig,
  StreakRewardRule,
  TaskFrequency,
  TaskItem,
} from "./types";

export const DEFAULT_STREAK_REWARDS: StreakRewardRule[] = [
  { days: 7, bonusCoins: 10 },
  { days: 14, bonusCoins: 20 },
  { days: 30, bonusCoins: 50 },
];

export const DEFAULT_REWARD_RULES: RewardRulesConfig = {
  dailyBonusCoins: 10,
  streakRewards: DEFAULT_STREAK_REWARDS,
  missedPenaltyEnabled: false,
  missedPenaltyCoins: 5,
};

export const STREAK_MILESTONES: { days: number; coins: number }[] = [
  { days: 7, coins: 10 },
  { days: 14, coins: 20 },
  { days: 30, coins: 50 },
];

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getYesterdayDateKey(fromDate = new Date()): string {
  const copy = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate() - 1,
    12
  );
  return getLocalDateKey(copy);
}

export function getTomorrowDateKey(fromDate = new Date()): string {
  const copy = new Date(
    fromDate.getFullYear(),
    fromDate.getMonth(),
    fromDate.getDate() + 1,
    12
  );
  return getLocalDateKey(copy);
}

export function isAfterSixAm(now = new Date()): boolean {
  return now.getHours() >= 6;
}

/**
 * Active logical task day:
 * - From 06:00 onward -> today's YYYY-MM-DD
 * - Before 06:00 -> still yesterday's YYYY-MM-DD until 06:00 morning snapshot locks in
 */
export function getActiveDayKey(now = new Date()): string {
  return isAfterSixAm(now) ? getLocalDateKey(now) : getYesterdayDateKey(now);
}

export function getSnapshotKey(childId: string, dateKey: string): string {
  return `${childId}::${dateKey}`;
}

export function formatShortVietnameseDate(dateKey: string): string {
  const parts = dateKey.split("-");
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

export function daysBetweenDateKeys(olderKey: string, newerKey: string): number {
  const [oy, om, od] = olderKey.split("-").map(Number);
  const [ny, nm, nd] = newerKey.split("-").map(Number);
  if (!oy || !om || !od || !ny || !nm || !nd) return 0;
  const older = new Date(oy, om - 1, od, 12, 0, 0);
  const newer = new Date(ny, nm - 1, nd, 12, 0, 0);
  return Math.round((newer.getTime() - older.getTime()) / (24 * 60 * 60 * 1000));
}

export function isTaskScheduledForDate(task: TaskItem, dateKey: string): boolean {
  if (task.isHidden) return false;
  if (task.effectiveFromDate && task.effectiveFromDate > dateKey) return false;
  if (task.frequency === "hang_ngay") return true;
  if (task.frequency === "cuoi_tuan") {
    const [y, m, d] = dateKey.split("-").map(Number);
    if (!y || !m || !d) return false;
    const day = new Date(y, m - 1, d, 12, 0, 0).getDay();
    return day === 0 || day === 6;
  }
  return task.status !== "hoan_thanh" || task.lastCompletedDate === dateKey;
}

export function getDailySnapshotTasksForChild(
  state: AppState,
  childId: string,
  now = new Date()
): TaskItem[] {
  const activeDay = getActiveDayKey(now);
  const snapshot =
    state.dailySnapshots?.[getSnapshotKey(childId, activeDay)] ||
    state.dailySnapshots?.[getSnapshotKey(childId, getLocalDateKey(now))];

  if (snapshot) {
    const idSet = new Set(snapshot.taskIds);
    return state.tasks.filter(
      (t) => t.childId === childId && !t.isHidden && idSet.has(t.id)
    );
  }

  return state.tasks.filter(
    (t) => t.childId === childId && isTaskScheduledForDate(t, activeDay)
  );
}

/**
 * Upcoming tasks scheduled for tomorrow (or a future effectiveFromDate) so kids can
 * preview them with excitement without being able to mark them done before 06:00 tomorrow.
 */
export function getUpcomingTasksForChild(
  state: AppState,
  childId: string,
  now = new Date()
): TaskItem[] {
  const activeDay = getActiveDayKey(now);
  const todayTasks = getDailySnapshotTasksForChild(state, childId, now);
  const todayIds = new Set(todayTasks.map((t) => t.id));

  return state.tasks.filter(
    (t) =>
      t.childId === childId &&
      !t.isHidden &&
      !todayIds.has(t.id) &&
      Boolean(t.effectiveFromDate && t.effectiveFromDate > activeDay)
  );
}

export function isResponsibilityScheduledToday(task: TaskItem, now = new Date()): boolean {
  if (task.type !== "trach_nhiem") return false;
  return isTaskScheduledForDate(task, getActiveDayKey(now));
}

export function formatVndNumber(coins: number, rate: number): string {
  const amount = Math.max(0, coins) * Math.max(0, rate);
  return new Intl.NumberFormat("vi-VN").format(amount);
}

export function formatVnd(coins: number, rate: number): string {
  return `${formatVndNumber(coins, rate)}đ`;
}

export function formatCoins(coins: number): string {
  return `${new Intl.NumberFormat("vi-VN").format(coins)} xu`;
}

export function formatFrequencyLabel(freq: TaskFrequency): string {
  switch (freq) {
    case "hang_ngay":
      return "Hàng ngày";
    case "cuoi_tuan":
      return "Cuối tuần";
    case "mot_lan":
      return "Một lần";
  }
}

export function formatHistoryDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const now = new Date();
  const isSameDay =
    date.getDate() === now.getDate() &&
    date.getMonth() === now.getMonth() &&
    date.getFullYear() === now.getFullYear();

  const timeStr = date.toLocaleTimeString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  if (isSameDay) {
    return `Hôm nay, ${timeStr}`;
  }

  const dayStr = date.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${dayStr}, ${timeStr}`;
}

export function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Resize and compress a local image file to a lightweight Data URL
 * so it stores cleanly inside localStorage without blowing quota.
 */
export function compressImageFile(file: File, maxSize = 480): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Không thể đọc tệp ảnh này."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Tệp ảnh không hợp lệ."));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Trình duyệt không hỗ trợ xử lý ảnh."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.78));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
