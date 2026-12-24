export type AvatarId = "gao" | "be_gai" | "meo" | "gau" | "tho" | "khung_long";

export type TaskType = "trach_nhiem" | "kiem_them";

export type TaskFrequency = "hang_ngay" | "cuoi_tuan" | "mot_lan";

export type TaskStatus = "chua_lam" | "cho_duyet" | "hoan_thanh";

export type GoalStatus = "pending_approval" | "active" | "purchased";

export type HistoryType =
  | "thuong_viec"
  | "trach_nhiem"
  | "dieu_chinh"
  | "doi_thuong";

export interface UnclaimedReward {
  id: string;
  taskTitle: string;
  amount: number;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatar: AvatarId;
  balanceCoins: number;
  streakDays: number;
  coinToVndRate: number;
  lastStreakDate: string | null;
  prevStreakDate?: string | null;
  prevStreakDays?: number;
  isStreakFrozen: boolean;
  lastStreakMilestoneRewarded: number;
  streakWasBrokenNotice?: boolean;
  unclaimedRewards: UnclaimedReward[];
}

export interface TaskItem {
  id: string;
  childId: string;
  title: string;
  type: TaskType;
  rewardCoins: number;
  frequency: TaskFrequency;
  status: TaskStatus;
  streak: number;
  lastCompletedDate?: string;
  isHidden?: boolean;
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
  lastResetDate: string;
}
