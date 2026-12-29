import { APP_CONFIG } from "./appConfig";
import { normalizeAppState } from "./storage";
import { AppState } from "./types";

export type SyncStatus =
  | "checking"
  | "not_configured"
  | "local_only"
  | "connecting"
  | "synced"
  | "syncing"
  | "offline"
  | "error";

export interface CloudProviderStatus {
  configured: boolean;
  provider: "vercel_kv" | "vercel_postgres" | null;
  label: string;
}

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

export function isDefaultFamilyId(code?: string | null): boolean {
  if (!code) return true;
  const lower = code.trim().toLowerCase();
  return (
    lower === "family-default" ||
    lower === "bapgao" ||
    lower === "bap-gao" ||
    lower === APP_CONFIG.defaultFamilyCode.toLowerCase()
  );
}

export function normalizeFamilyCode(raw: string): string {
  const cleaned = stripVietnameseDiacritics(raw)
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9_-]/g, "")
    .slice(0, 32);
  const lower = cleaned.toLowerCase();
  if (lower === "family-default" || lower === "bapgao" || lower === "bap-gao") {
    return "family-default";
  }
  return cleaned.toUpperCase();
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

const LOCAL_ONLY_SENTINEL = "__LOCAL_ONLY__";

export function isManualLocalOnly(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(APP_CONFIG.familyCodeKey) === LOCAL_ONLY_SENTINEL;
  } catch {
    return false;
  }
}

export function loadSavedFamilyCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(APP_CONFIG.familyCodeKey);
    if (!raw || raw === LOCAL_ONLY_SENTINEL) return null;
    const check = validateFamilyCode(raw);
    return check.ok ? check.normalized : null;
  } catch {
    return null;
  }
}

export function saveFamilyCode(code: string | null, markLocalOnly = false): void {
  if (typeof window === "undefined") return;
  try {
    if (!code) {
      if (markLocalOnly) {
        window.localStorage.setItem(APP_CONFIG.familyCodeKey, LOCAL_ONLY_SENTINEL);
      } else {
        window.localStorage.removeItem(APP_CONFIG.familyCodeKey);
      }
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

const FETCH_TIMEOUT_MS = 8000;

async function fetchWithTimeout(
  input: string,
  init: RequestInit = {},
  timeoutMs = FETCH_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function checkCloudSyncStatus(): Promise<CloudProviderStatus> {
  try {
    const res = await fetchWithTimeout("/api/sync/status", {
      method: "GET",
      cache: "no-store",
    });
    if (!res.ok) {
      return { configured: false, provider: null, label: "Chưa kết nối" };
    }
    const json = (await res.json()) as Partial<CloudProviderStatus>;
    return {
      configured: Boolean(json.configured),
      provider: json.provider ?? null,
      label: typeof json.label === "string" ? json.label : "Vercel Storage",
    };
  } catch {
    return { configured: false, provider: null, label: "Chưa kết nối" };
  }
}

export async function fetchFamilyRow(
  code: string,
  since?: string | null
): Promise<{
  data: CloudFamilyRow | null;
  unchanged?: boolean;
  notFound?: boolean;
  notConfigured?: boolean;
  error?: string;
}> {
  try {
    const params = new URLSearchParams({ familyId: code, code });
    if (since) params.set("since", since);

    const res = await fetchWithTimeout(`/api/sync/family?${params.toString()}`, {
      method: "GET",
      cache: "no-store",
    });

    const json = (await res.json().catch(() => ({}))) as {
      found?: boolean;
      unchanged?: boolean;
      notConfigured?: boolean;
      data?: CloudFamilyRow;
      error?: string;
    };

    if (res.status === 503 || json.notConfigured) {
      return {
        data: null,
        notConfigured: true,
        error: json.error || "Chưa kết nối database trên Vercel Storage.",
      };
    }

    if (res.status === 404 || json.found === false) {
      return { data: null, notFound: true };
    }

    if (!res.ok) {
      return { data: null, error: json.error || "Không thể tải dữ liệu đồng bộ." };
    }

    if (json.unchanged) {
      return { data: null, unchanged: true };
    }

    if (!json.data?.state) {
      return { data: null, error: "Dữ liệu trên máy chủ không hợp lệ." };
    }

    const normalized = normalizeAppState(json.data.state);
    if (!normalized) {
      return { data: null, error: "Dữ liệu trên máy chủ không đúng định dạng." };
    }

    return {
      data: {
        code: json.data.code || code,
        state: normalized,
        updated_by: json.data.updated_by ?? null,
        updated_at: json.data.updated_at || new Date().toISOString(),
      },
      unchanged: false,
    };
  } catch {
    return {
      data: null,
      error: "Không có kết nối mạng. Dữ liệu vẫn được lưu an toàn trên máy.",
    };
  }
}

export async function createFamilyRow(
  code: string,
  state: AppState,
  clientId: string
): Promise<{
  data: CloudFamilyRow | null;
  alreadyExists?: boolean;
  error?: string;
}> {
  try {
    const res = await fetchWithTimeout("/api/sync/family", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ familyId: code, code, state, clientId }),
      cache: "no-store",
    });

    const json = (await res.json().catch(() => ({}))) as {
      alreadyExists?: boolean;
      data?: CloudFamilyRow;
      error?: string;
    };

    if (res.status === 409 || json.alreadyExists) {
      return {
        data: null,
        alreadyExists: true,
        error:
          json.error ||
          `Mã "${code}" đã có người dùng. Hãy chọn mã khác hoặc bấm "Kết nối".`,
      };
    }

    if (!res.ok || !json.data) {
      return { data: null, error: json.error || "Không thể tạo mã gia đình." };
    }

    return {
      data: {
        code: json.data.code || code,
        state: normalizeAppState(json.data.state) || state,
        updated_by: json.data.updated_by ?? clientId,
        updated_at: json.data.updated_at || new Date().toISOString(),
      },
    };
  } catch {
    return {
      data: null,
      error: "Không thể kết nối máy chủ. Kiểm tra lại mạng giúp bố mẹ nhé.",
    };
  }
}

export async function pushFamilyState(
  code: string,
  state: AppState,
  clientId: string
): Promise<{ updatedAt: string | null; error?: string }> {
  try {
    const res = await fetchWithTimeout("/api/sync/family", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ familyId: code, code, state, clientId }),
      cache: "no-store",
    });

    const json = (await res.json().catch(() => ({}))) as {
      data?: { updated_at?: string };
      error?: string;
    };

    if (!res.ok) {
      return {
        updatedAt: null,
        error: json.error || "Không thể đẩy dữ liệu lên Vercel Storage.",
      };
    }

    return {
      updatedAt: json.data?.updated_at || new Date().toISOString(),
    };
  } catch {
    return {
      updatedAt: null,
      error: "Không có kết nối mạng. Dữ liệu vẫn được lưu tạm trên máy.",
    };
  }
}

export function buildFamilyInviteUrl(code: string): string {
  if (typeof window === "undefined") return `/?family=${encodeURIComponent(code)}`;
  const url = new URL(window.location.origin);
  url.searchParams.set("family", code);
  return url.toString();
}
