export type AvatarId = "gao" | "be_gai" | "meo" | "gau" | "tho" | "khung_long";

export type MascotVariant =
  | "default"
  | "rat"
  | "ox"
  | "tiger"
  | "cat"
  | "dragon"
  | "snake"
  | "horse"
  | "goat"
  | "monkey"
  | "rooster"
  | "dog"
  | "pig";

export type TaskType = "trach_nhiem" | "kiem_them";

export type TaskFrequency = "hang_ngay" | "cuoi_tuan" | "mot_lan";

export type TaskStatus = "chua_lam" | "cho_duyet" | "hoan_thanh";

export type GoalStatus = "pending_approval" | "active" | "purchased";

export type HistoryType =
  | "thuong_viec"
  | "trach_nhiem"
  | "dieu_chinh"
  | "doi_thuong";

export interface StreakRewardRule {
  days: number;
  bonusCoins: number;
}

export interface RewardRulesConfig {
  dailyBonusCoins: number;
  streakRewards: StreakRewardRule[];
  missedPenaltyEnabled: boolean;
  missedPenaltyCoins: number;
}

export interface DailySnapshotEntry {
  childId: string;
  date: string; // YYYY-MM-DD
  taskIds: string[];
  createdAt: string;
}

export interface UnclaimedReward {
  id: string;
  taskTitle: string;
  amount: number;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatar: AvatarId;
  mascotVariant: MascotVariant;
  balanceCoins: number;
  streakDays: number;
  coinToVndRate: number;
  lastStreakDate: string | null;
  prevStreakDate?: string | null;
  prevStreakDays?: number;
  isStreakFrozen: boolean;
  lastStreakMilestoneRewarded: number;
  lastDailyBonusDate?: string | null;
  lastPenaltyDate: string | null;
  streakWasBrokenNotice?: boolean;
  unclaimedRewards: UnclaimedReward[];
}

export interface TaskItem {
  id: string;
  groupId?: string;
  childId: string;
  title: string;
  type: TaskType;
  rewardCoins: number;
  frequency: TaskFrequency;
  status: TaskStatus;
  streak: number;
  lastCompletedDate?: string;
  isHidden?: boolean;
  effectiveFromDate: string | null;
}

export interface GoalItem {
  id: string;
  childId: string;
  title: string;
  targetCoins: number;
  imageUrl: string;
  status: GoalStatus;
  isPrimary: boolean;
  purchasedAt?: string;
  createdAt?: string;
}

export interface HistoryItem {
  id: string;
  childId: string;
  title: string;
  coinsDelta: number;
  type: HistoryType;
  createdAt: string;
}

export interface AppState {
  version: number;
  appName: string;
  parentPin: string;
  activeChildId: string;
  children: ChildProfile[];
  tasks: TaskItem[];
  goals: GoalItem[];
  history: HistoryItem[];
  rewardRules: RewardRulesConfig;
  dailySnapshots: Record<string, DailySnapshotEntry>;
  lastResetDate: string;
}
