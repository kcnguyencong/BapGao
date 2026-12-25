import { NextRequest, NextResponse } from "next/server";
import { validateFamilyCode } from "@/lib/cloudSync";
import {
  dbCreateFamily,
  dbDeleteFamily,
  dbGetFamily,
  dbUpsertFamily,
  DEFAULT_FAMILY_ID,
  getDbProviderInfo,
  resolveCanonicalFamilyId,
} from "@/lib/serverDb";
import { normalizeAppState } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, max-age=0",
};

function notConfiguredResponse() {
  return NextResponse.json(
    {
      error: "Chưa kết nối database trên Vercel Storage.",
      notConfigured: true,
    },
    { status: 503, headers: NO_STORE_HEADERS }
  );
}

function resolveRequestFamilyId(raw?: string | null): {
  ok: boolean;
  familyId: string;
  error?: string;
} {
  if (!raw || !raw.trim()) {
    return { ok: true, familyId: DEFAULT_FAMILY_ID };
  }
  const canonical = resolveCanonicalFamilyId(raw);
  if (canonical === DEFAULT_FAMILY_ID) {
    return { ok: true, familyId: DEFAULT_FAMILY_ID };
  }
  const check = validateFamilyCode(raw);
  if (!check.ok) {
    return {
      ok: false,
      familyId: DEFAULT_FAMILY_ID,
      error: check.error || "Mã gia đình không hợp lệ.",
    };
  }
  return { ok: true, familyId: resolveCanonicalFamilyId(check.normalized) };
}

export async function GET(req: NextRequest) {
  if (!getDbProviderInfo().configured) {
    return notConfiguredResponse();
  }

  const rawId =
    req.nextUrl.searchParams.get("familyId") || req.nextUrl.searchParams.get("code");
  const since = req.nextUrl.searchParams.get("since");
  const resolved = resolveRequestFamilyId(rawId);
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await dbGetFamily(resolved.familyId, since);
    if (!result.found) {
      return NextResponse.json(
        {
          found: false,
          familyId: resolved.familyId,
          error: `Không tìm thấy mã gia đình "${resolved.familyId}".`,
        },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    if (result.unchanged) {
      return NextResponse.json(
        { found: true, unchanged: true, familyId: resolved.familyId },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      {
        found: true,
        unchanged: false,
        familyId: resolved.familyId,
        data: result.row,
      },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi đọc dữ liệu từ Neon DB.";
    return NextResponse.json(
      { error: `Lỗi máy chủ đồng bộ: ${message}` },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!getDbProviderInfo().configured) {
    return notConfiguredResponse();
  }

  let body: { familyId?: string; code?: string; state?: unknown; clientId?: string };
  try {
    body = (await req.json()) as {
      familyId?: string;
      code?: string;
      state?: unknown;
      clientId?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const resolved = resolveRequestFamilyId(body.familyId || body.code);
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const normalizedState = normalizeAppState(body.state);
  if (!normalizedState) {
    return NextResponse.json(
      { error: "Cấu trúc dữ liệu gia đình không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const created = await dbCreateFamily(
      resolved.familyId,
      normalizedState,
      body.clientId || "unknown"
    );
    if (!created.created) {
      return NextResponse.json(
        {
          alreadyExists: true,
          familyId: resolved.familyId,
          error: `Mã "${resolved.familyId}" đã có người dùng. Hãy chọn mã khác hoặc bấm "Kết nối".`,
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { familyId: resolved.familyId, data: created.row },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể tạo mã gia đình.";
    return NextResponse.json(
      { error: `Lỗi máy chủ đồng bộ: ${message}` },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!getDbProviderInfo().configured) {
    return notConfiguredResponse();
  }

  let body: { familyId?: string; code?: string; state?: unknown; clientId?: string };
  try {
    body = (await req.json()) as {
      familyId?: string;
      code?: string;
      state?: unknown;
      clientId?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const resolved = resolveRequestFamilyId(body.familyId || body.code);
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const normalizedState = normalizeAppState(body.state);
  if (!normalizedState) {
    return NextResponse.json(
      { error: "Cấu trúc dữ liệu gia đình không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const row = await dbUpsertFamily(
      resolved.familyId,
      normalizedState,
      body.clientId || "unknown"
    );
    return NextResponse.json(
      { familyId: resolved.familyId, data: row },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể lưu dữ liệu.";
    return NextResponse.json(
      { error: `Lỗi máy chủ đồng bộ: ${message}` },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!getDbProviderInfo().configured) {
    return notConfiguredResponse();
  }

  const rawId =
    req.nextUrl.searchParams.get("familyId") || req.nextUrl.searchParams.get("code");
  const confirm = req.nextUrl.searchParams.get("confirm") === "true";
  const resolved = resolveRequestFamilyId(rawId);
  if (!resolved.ok) {
    return NextResponse.json(
      { error: resolved.error },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  // Extra safeguard so the default family cannot be wiped accidentally
  if (resolved.familyId === DEFAULT_FAMILY_ID && !confirm) {
    return NextResponse.json(
      {
        error:
          "Không thể xóa gia đình mặc định khi chưa có xác nhận (?confirm=true).",
      },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await dbDeleteFamily(resolved.familyId);
    return NextResponse.json(
      { deleted: result.deleted, familyId: result.familyId },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể xóa gia đình.";
    return NextResponse.json(
      { error: `Lỗi máy chủ đồng bộ: ${message}` },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
