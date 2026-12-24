import { NextRequest, NextResponse } from "next/server";
import { validateFamilyCode } from "@/lib/cloudSync";
import { dbCreateFamily, dbGetFamily, dbUpsertFamily, getDbProviderInfo } from "@/lib/serverDb";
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

export async function GET(req: NextRequest) {
  if (!getDbProviderInfo().configured) {
    return notConfiguredResponse();
  }

  const rawCode = req.nextUrl.searchParams.get("code") || "";
  const since = req.nextUrl.searchParams.get("since");
  const check = validateFamilyCode(rawCode);
  if (!check.ok) {
    return NextResponse.json(
      { error: check.error || "Mã gia đình không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const result = await dbGetFamily(check.normalized, since);
    if (!result.found) {
      return NextResponse.json(
        { found: false, error: `Không tìm thấy mã gia đình "${check.normalized}".` },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    if (result.unchanged) {
      return NextResponse.json(
        { found: true, unchanged: true },
        { status: 200, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { found: true, unchanged: false, data: result.row },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi đọc dữ liệu từ Vercel DB.";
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

  let body: { code?: string; state?: unknown; clientId?: string };
  try {
    body = (await req.json()) as { code?: string; state?: unknown; clientId?: string };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const check = validateFamilyCode(body.code || "");
  if (!check.ok) {
    return NextResponse.json(
      { error: check.error || "Mã gia đình không hợp lệ." },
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
      check.normalized,
      normalizedState,
      body.clientId || "unknown"
    );
    if (!created.created) {
      return NextResponse.json(
        {
          alreadyExists: true,
          error: `Mã "${check.normalized}" đã có người dùng. Hãy chọn mã khác hoặc bấm "Kết nối".`,
        },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { data: created.row },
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

  let body: { code?: string; state?: unknown; clientId?: string };
  try {
    body = (await req.json()) as { code?: string; state?: unknown; clientId?: string };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const check = validateFamilyCode(body.code || "");
  if (!check.ok) {
    return NextResponse.json(
      { error: check.error || "Mã gia đình không hợp lệ." },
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
      check.normalized,
      normalizedState,
      body.clientId || "unknown"
    );
    return NextResponse.json(
      { data: row },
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
