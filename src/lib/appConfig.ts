export const APP_CONFIG = {
  defaultAppName: "Mầm Xu",
  shortName: "Mầm Xu",
  storageKey: "mam_xu_state_v2",
  legacyStorageKey: "heo_dat_nhiem_vu_state_v1",
  parentSessionKey: "heo_dat_parent_unlocked",
  defaultPin: "1234",
  defaultCoinToVndRate: 1000,
  presetGoalImages: [
    { id: "lego", label: "Bộ Lego", url: "/images/lego-city.svg" },
    { id: "bike", label: "Xe đạp", url: "/images/goal-bike.svg" },
    { id: "books", label: "Sách truyện", url: "/images/goal-books.svg" },
    { id: "art", label: "Bộ vẽ màu", url: "/images/goal-art.svg" },
  ],
} as const;
