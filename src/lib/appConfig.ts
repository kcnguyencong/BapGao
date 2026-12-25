export const APP_CONFIG = {
  defaultAppName: "Mầm Xu",
  shortName: "Mầm Xu",
  defaultFamilyCode:
    (process.env.NEXT_PUBLIC_DEFAULT_FAMILY_CODE || "family-default").trim() ||
    "family-default",
  storageKey: "mam_xu_state_v2",
  legacyStorageKey: "heo_dat_nhiem_vu_state_v1",
  parentSessionKey: "heo_dat_parent_unlocked",
  familyCodeKey: "mam_xu_family_code_v1",
  clientIdKey: "mam_xu_client_id_v1",
  pendingSyncKey: "mam_xu_pending_sync_v1",
  lastSyncedAtKey: "mam_xu_last_synced_at_v1",
  defaultPin: "1234",
  defaultCoinToVndRate: 1000,
  presetGoalImages: [
    { id: "lego", label: "Bộ Lego", url: "/images/lego-city.svg" },
    { id: "bike", label: "Xe đạp", url: "/images/goal-bike.svg" },
    { id: "books", label: "Sách truyện", url: "/images/goal-books.svg" },
    { id: "art", label: "Bộ vẽ màu", url: "/images/goal-art.svg" },
  ],
} as const;
