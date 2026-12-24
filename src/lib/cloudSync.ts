import { APP_CONFIG } from "./appConfig";
import { normalizeAppState } from "./storage";
import { getSupabaseClient } from "./supabase";
import { AppState } from "./types";

export const FAMILIES_TABLE = "mam_xu_families";

export type SyncStatus =
  | "not_configured"
  | "local_only"
  | "connecting"
  | "synced"
  | "syncing"
  | "offline"
  | "error";

export interface CloudFamilyRow {
  code: string;
  state: AppState;
  updated_by: string | null;
  updated_at: string;
}

function stripVietnameseDiacritics(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

export function normalizeFamilyCode(raw: string): string {
  return stripVietnameseDiacritics(raw)
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "-")
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 32);
}

export function validateFamilyCode(raw: string): {
  ok: boolean;
  normalized: string;
  error?: string;
} {
  const normalized = normalizeFamilyCode(raw);
  if (normalized.length < 4) {
    return {
      ok: false,
      normalized,
      error: "Mã gia đình cần ít nhất 4 ký tự (chữ không dấu hoặc số).",
    };
  }
  if (normalized.length > 32) {
    return {
      ok: false,
      normalized: normalized.slice(0, 32),
      error: "Mã gia đình tối đa 32 ký tự.",
    };
  }
  return { ok: true, normalized };
}

export function generateFamilyCode(childNameHint?: string): string {
  const cleanedHint = childNameHint
    ? normalizeFamilyCode(childNameHint).replace(/[^A-Z]/g, "").slice(0, 4)
    : "";
  const prefix = cleanedHint.length >= 2 ? cleanedHint : "MAM";
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}-${digits}`;
}

export function getOrCreateClientId(): string {
  if (typeof window === "undefined") return "server";
  try {
    const existing = window.localStorage.getItem(APP_CONFIG.clientIdKey);
    if (existing && existing.length >= 6) return existing;
    const generated = `dev_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(APP_CONFIG.clientIdKey, generated);
    return generated;
  } catch {
    return `dev_${Math.random().toString(36).slice(2, 10)}`;
  }
}

export function loadSavedFamilyCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(APP_CONFIG.familyCodeKey);
    if (!raw) return null;
    const check = validateFamilyCode(raw);
    return check.ok ? check.normalized : null;
  } catch {
    return null;
  }
}

export function saveFamilyCode(code: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!code) {
      window.localStorage.removeItem(APP_CONFIG.familyCodeKey);
    } else {
      window.localStorage.setItem(APP_CONFIG.familyCodeKey, code);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadPendingSyncFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(APP_CONFIG.pendingSyncKey) === "1";
  } catch {
    return false;
  }
}

export function savePendingSyncFlag(pending: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (pending) {
      window.localStorage.setItem(APP_CONFIG.pendingSyncKey, "1");
    } else {
      window.localStorage.removeItem(APP_CONFIG.pendingSyncKey);
    }
  } catch {
    // Ignore storage errors
  }
}

export function loadLastSyncedAt(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(APP_CONFIG.lastSyncedAtKey) || null;
  } catch {
    return null;
  }
}

export function saveLastSyncedAt(iso: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (!iso) {
      window.localStorage.removeItem(APP_CONFIG.lastSyncedAtKey);
    } else {
      window.localStorage.setItem(APP_CONFIG.lastSyncedAtKey, iso);
    }
  } catch {
    // Ignore storage errors
  }
}

function mapSupabaseError(err: { code?: string; message?: string } | null | undefined): string {
  if (!err) return "Không thể kết nối máy chủ đồng bộ.";
  const code = err.code || "";
  const msg = err.message || "";
  if (code === "42P01" || code === "PGRST205" || msg.includes("mam_xu_families")) {
    return "Chưa tạo bảng dữ liệu trên Supabase. Hãy chạy file supabase/schema.sql trong SQL Editor.";
  }
  if (code === "23505") {
    return "Mã gia đình này đã tồn tại.";
  }
  if (msg.toLowerCase().includes("fetch") || msg.toLowerCase().includes("network")) {
    return "Không có kết nối mạng. Dữ liệu vẫn được lưu an toàn trên máy.";
  }
  return `Lỗi đồng bộ: ${msg || code || "Không xác định"}`;
}

export async function fetchFamilyRow(
  code: string
): Promise<{ data: CloudFamilyRow | null; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { data: null, error: "Chưa cấu hình máy chủ Supabase." };
  }

  const { data, error } = await supabase
    .from(FAMILIES_TABLE)
    .select("code, state, updated_by, updated_at")
    .eq("code", code)
    .maybeSingle();

  if (error) {
    return { data: null, error: mapSupabaseError(error) };
  }
  if (!data) {
    return { data: null };
  }

  const normalized = normalizeAppState(data.state);
  if (!normalized) {
    return { data: null, error: "Dữ liệu trên máy chủ không hợp lệ." };
  }

  return {
    data: {
      code: data.code,
      state: normalized,
      updated_by: data.updated_by ?? null,
      updated_at: data.updated_at,
    },
  };
}

export async function createFamilyRow(
  code: string,
  state: AppState,
  clientId: string
): Promise<{ data: CloudFamilyRow | null; alreadyExists?: boolean; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { data: null, error: "Chưa cấu hình máy chủ Supabase." };
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from(FAMILIES_TABLE)
    .insert({
      code,
      state,
      updated_by: clientId,
      updated_at: nowIso,
    })
    .select("code, state, updated_by, updated_at")
    .single();

  if (error) {
    if (error.code === "23505") {
      return {
        data: null,
        alreadyExists: true,
        error: `Mã "${code}" đã có người dùng. Hãy chọn mã khác hoặc bấm "Kết nối mã có sẵn".`,
      };
    }
    return { data: null, error: mapSupabaseError(error) };
  }

  return {
    data: {
      code: data.code,
      state: normalizeAppState(data.state) || state,
      updated_by: data.updated_by ?? clientId,
      updated_at: data.updated_at || nowIso,
    },
  };
}

export async function pushFamilyState(
  code: string,
  state: AppState,
  clientId: string
): Promise<{ updatedAt: string | null; error?: string }> {
  const supabase = getSupabaseClient();
  if (!supabase) {
    return { updatedAt: null, error: "Chưa cấu hình máy chủ Supabase." };
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from(FAMILIES_TABLE)
    .upsert(
      {
        code,
        state,
        updated_by: clientId,
        updated_at: nowIso,
      },
      { onConflict: "code" }
    )
    .select("updated_at")
    .single();

  if (error) {
    return { updatedAt: null, error: mapSupabaseError(error) };
  }

  return { updatedAt: data?.updated_at || nowIso };
}

export function subscribeFamilyChanges(
  code: string,
  onRemoteUpdate: (row: CloudFamilyRow) => void,
  onChannelStatus?: (status: string) => void
): () => void {
  const supabase = getSupabaseClient();
  if (!supabase) return () => {};

  const channel = supabase
    .channel(`mam_xu_family_${code}_${Math.random().toString(36).slice(2, 7)}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: FAMILIES_TABLE,
        filter: `code=eq.${code}`,
      },
      (payload) => {
        const record = payload.new as
          | {
              code?: string;
              state?: unknown;
              updated_by?: string | null;
              updated_at?: string;
            }
          | undefined;
        if (!record || !record.state) return;
        const normalized = normalizeAppState(record.state);
        if (!normalized) return;
        onRemoteUpdate({
          code: record.code || code,
          state: normalized,
          updated_by: record.updated_by ?? null,
          updated_at: record.updated_at || new Date().toISOString(),
        });
      }
    )
    .subscribe((status) => {
      onChannelStatus?.(status);
    });

  return () => {
    void supabase.removeChannel(channel);
  };
}

export function buildFamilyInviteUrl(code: string): string {
  if (typeof window === "undefined") return `/?family=${encodeURIComponent(code)}`;
  const url = new URL(window.location.origin);
  url.searchParams.set("family", code);
  return url.toString();
}
