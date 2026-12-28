import { APP_CONFIG } from "./appConfig";
import { AppState, DailySnapshotEntry, TaskItem } from "./types";
import {
  DEFAULT_REWARD_RULES,
  getActiveDayKey,
  getLocalDateKey,
  getSnapshotKey,
  getYesterdayDateKey,
  isTaskScheduledForDate,
} from "./utils";

export function getTodayKey(): string {
  return getLocalDateKey();
}

export function createSeedState(): AppState {
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  const activeDayKey = getActiveDayKey();
  const yesterdayKey = getYesterdayDateKey();

  const seedTasks: TaskItem[] = [
    // Việc của Gạo
    {
      id: "task-gao-1",
      childId: "child-gao",
      title: "Đánh răng & rửa mặt",
      type: "trach_nhiem",
      rewardCoins: 0,
      frequency: "hang_ngay",
      status: "chua_lam",
      streak: 5,
      effectiveFromDate: null,
    },
    {
      id: "task-gao-2",
      childId: "child-gao",
      title: "Dọn bàn học & cặp sách",
      type: "trach_nhiem",
      rewardCoins: 0,
      frequency: "hang_ngay",
      status: "chua_lam",
      streak: 3,
      effectiveFromDate: null,
    },
    {
      id: "task-gao-3",
      childId: "child-gao",
      title: "Phụ mẹ nhặt rau dọn cơm",
      type: "kiem_them",
      rewardCoins: 5,
      frequency: "hang_ngay",
      status: "chua_lam",
      streak: 2,
      effectiveFromDate: null,
    },
    {
      id: "task-gao-4",
      childId: "child-gao",
      title: "Quét nhà & tưới cây",
      type: "kiem_them",
      rewardCoins: 10,
      frequency: "cuoi_tuan",
      status: "chua_lam",
      streak: 1,
      effectiveFromDate: null,
    },
    // Việc của Bông
    {
      id: "task-bong-1",
      childId: "child-bong",
      title: "Cất đồ chơi gọn gàng",
      type: "trach_nhiem",
      rewardCoins: 0,
      frequency: "hang_ngay",
      status: "chua_lam",
      streak: 2,
      effectiveFromDate: null,
    },
    {
      id: "task-bong-2",
      childId: "child-bong",
      title: "Tự mặc quần áo buổi sáng",
      type: "trach_nhiem",
      rewardCoins: 0,
      frequency: "hang_ngay",
      status: "chua_lam",
      streak: 2,
      effectiveFromDate: null,
    },
    {
      id: "task-bong-3",
      childId: "child-bong",
      title: "Xếp dép ngay ngắn lên kệ",
      type: "kiem_them",
      rewardCoins: 5,
      frequency: "hang_ngay",
      status: "chua_lam",
      streak: 1,
      effectiveFromDate: null,
    },
    {
      id: "task-bong-4",
      childId: "child-bong",
      title: "Phụ mẹ gấp khăn nhỏ",
      type: "kiem_them",
      rewardCoins: 5,
      frequency: "cuoi_tuan",
      status: "chua_lam",
      streak: 0,
      effectiveFromDate: null,
    },
  ];

  const seedSnapshots: Record<string, DailySnapshotEntry> = {};
  for (const childId of ["child-gao", "child-bong"]) {
    seedSnapshots[getSnapshotKey(childId, activeDayKey)] = {
      childId,
      date: activeDayKey,
      taskIds: seedTasks
        .filter((t) => t.childId === childId && isTaskScheduledForDate(t, activeDayKey))
        .map((t) => t.id),
      createdAt: new Date(now).toISOString(),
    };
  }

  return {
    version: 2,
    appName: APP_CONFIG.defaultAppName,
    parentPin: APP_CONFIG.defaultPin,
    activeChildId: "child-gao",
    children: [
      {
        id: "child-gao",
        name: "Gạo",
        avatar: "gao",
        mascotVariant: "default",
        balanceCoins: 65,
        streakDays: 5,
        coinToVndRate: APP_CONFIG.defaultCoinToVndRate,
        lastStreakDate: yesterdayKey,
        isStreakFrozen: false,
        lastStreakMilestoneRewarded: 0,
        lastDailyBonusDate: null,
        lastPenaltyDate: null,
        streakWasBrokenNotice: false,
        unclaimedRewards: [],
      },
      {
        id: "child-bong",
        name: "Bông",
        avatar: "be_gai",
        mascotVariant: "default",
        balanceCoins: 30,
        streakDays: 2,
        coinToVndRate: APP_CONFIG.defaultCoinToVndRate,
        lastStreakDate: yesterdayKey,
        isStreakFrozen: false,
        lastStreakMilestoneRewarded: 0,
        lastDailyBonusDate: null,
        lastPenaltyDate: null,
        streakWasBrokenNotice: false,
        unclaimedRewards: [],
      },
    ],
    tasks: seedTasks,
    goals: [
      // Mục tiêu của Gạo
      {
        id: "goal-gao-lego",
        childId: "child-gao",
        title: "Bộ Lego thành phố",
        targetCoins: 150,
        imageUrl: "/images/lego-city.svg",
        status: "active",
        isPrimary: true,
        createdAt: new Date(now - 5 * dayMs).toISOString(),
      },
      {
        id: "goal-gao-doremon",
        childId: "child-gao",
        title: "Truyện Doremon tập mới",
        targetCoins: 45,
        imageUrl: "/images/goal-books.svg",
        status: "active",
        isPrimary: false,
        createdAt: new Date(now - 2 * dayMs).toISOString(),
      },
      {
        id: "goal-gao-bike",
        childId: "child-gao",
        title: "Xe đạp thể thao",
        targetCoins: 0,
        imageUrl: "/images/goal-bike.svg",
        status: "pending_approval",
        isPrimary: false,
        createdAt: new Date(now - 3 * 60 * 60 * 1000).toISOString(),
      },
      // Mục tiêu của Bông
      {
        id: "goal-bong-art",
        childId: "child-bong",
        title: "Bộ màu vẽ sáng tạo",
        targetCoins: 60,
        imageUrl: "/images/goal-art.svg",
        status: "active",
        isPrimary: true,
        createdAt: new Date(now - 3 * dayMs).toISOString(),
      },
      {
        id: "goal-bong-books",
        childId: "child-bong",
        title: "Truyện cổ tích tranh màu",
        targetCoins: 40,
        imageUrl: "/images/goal-books.svg",
        status: "active",
        isPrimary: false,
        createdAt: new Date(now - dayMs).toISOString(),
      },
    ],
    history: [
      {
        id: "hist-gao-3",
        childId: "child-gao",
        title: "Phụ mẹ nhặt rau dọn cơm",
        coinsDelta: 5,
        type: "thuong_viec",
        createdAt: new Date(now - 5 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "hist-gao-2",
        childId: "child-gao",
        title: "Quét nhà & tưới cây",
        coinsDelta: 10,
        type: "thuong_viec",
        createdAt: new Date(now - dayMs).toISOString(),
      },
      {
        id: "hist-gao-1",
        childId: "child-gao",
        title: "Tiền tiết kiệm ban đầu của Gạo",
        coinsDelta: 50,
        type: "dieu_chinh",
        createdAt: new Date(now - 3 * dayMs).toISOString(),
      },
      {
        id: "hist-bong-2",
        childId: "child-bong",
        title: "Xếp dép ngay ngắn lên kệ",
        coinsDelta: 5,
        type: "thuong_viec",
        createdAt: new Date(now - 6 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: "hist-bong-1",
        childId: "child-bong",
        title: "Tiền tiết kiệm ban đầu của Bông",
        coinsDelta: 25,
        type: "dieu_chinh",
        createdAt: new Date(now - 2 * dayMs).toISOString(),
      },
    ],
    rewardRules: {
      ...DEFAULT_REWARD_RULES,
      streakRewards: DEFAULT_REWARD_RULES.streakRewards.map((r) => ({ ...r })),
    },
    dailySnapshots: seedSnapshots,
    lastResetDate: activeDayKey,
  };
}
