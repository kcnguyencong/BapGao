import { NextRequest, NextResponse } from "next/server";
import { validateFamilyCode } from "@/lib/cloudSync";
import { createSeedState } from "@/lib/seedData";
import {
  dbCreateFamily,
  dbDeleteFamily,
  dbGetFamilyMeta,
  dbUpdateFamilyMeta,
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
    { error: "Chưa kết nối database trên Vercel Storage.", notConfigured: true },
    { status: 503, headers: NO_STORE_HEADERS }
  );
}

export async function GET(req: NextRequest) {
  if (!getDbProviderInfo().configured) return notConfiguredResponse();

  const rawId =
    req.nextUrl.searchParams.get("familyId") || req.nextUrl.searchParams.get("id");
  const familyId = resolveCanonicalFamilyId(rawId);

  try {
    const meta = await dbGetFamilyMeta(familyId);
    if (!meta) {
      return NextResponse.json(
        { found: false, familyId, error: `Không tìm thấy gia đình "${familyId}".` },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { found: true, family: meta },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Lỗi đọc thông tin gia đình.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function POST(req: NextRequest) {
  if (!getDbProviderInfo().configured) return notConfiguredResponse();

  let body: {
    familyId?: string;
    id?: string;
    name?: string;
    pinCode?: string;
    state?: unknown;
  };
  try {
    body = (await req.json()) as {
      familyId?: string;
      id?: string;
      name?: string;
      pinCode?: string;
      state?: unknown;
    };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const rawId = body.familyId || body.id;
  if (rawId && resolveCanonicalFamilyId(rawId) !== DEFAULT_FAMILY_ID) {
    const check = validateFamilyCode(rawId);
    if (!check.ok) {
      return NextResponse.json(
        { error: check.error || "Mã gia đình không hợp lệ." },
        { status: 400, headers: NO_STORE_HEADERS }
      );
    }
  }
  const familyId = resolveCanonicalFamilyId(rawId);

  const baseState = body.state ? normalizeAppState(body.state) : createSeedState();
  if (!baseState) {
    return NextResponse.json(
      { error: "Cấu trúc dữ liệu không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }
  if (body.name?.trim()) {
    baseState.appName = body.name.trim();
  }
  if (body.pinCode && /^\d{4}$/.test(body.pinCode)) {
    baseState.parentPin = body.pinCode;
  }

  try {
    const created = await dbCreateFamily(familyId, baseState, "api-families");
    if (!created.created) {
      return NextResponse.json(
        { alreadyExists: true, familyId, error: `Gia đình "${familyId}" đã tồn tại.` },
        { status: 409, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { familyId, updatedAt: created.row?.updated_at },
      { status: 201, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể tạo gia đình.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function PUT(req: NextRequest) {
  if (!getDbProviderInfo().configured) return notConfiguredResponse();

  let body: { familyId?: string; id?: string; name?: string; pinCode?: string };
  try {
    body = (await req.json()) as {
      familyId?: string;
      id?: string;
      name?: string;
      pinCode?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Dữ liệu gửi lên không hợp lệ." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  const familyId = resolveCanonicalFamilyId(body.familyId || body.id);
  try {
    const res = await dbUpdateFamilyMeta(familyId, {
      name: body.name,
      pinCode: body.pinCode,
    });
    if (!res.updated) {
      return NextResponse.json(
        { error: `Không tìm thấy gia đình "${familyId}".` },
        { status: 404, headers: NO_STORE_HEADERS }
      );
    }
    return NextResponse.json(
      { updated: true, familyId: res.familyId, updatedAt: res.updatedAt },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể cập nhật gia đình.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}

export async function DELETE(req: NextRequest) {
  if (!getDbProviderInfo().configured) return notConfiguredResponse();

  const rawId =
    req.nextUrl.searchParams.get("familyId") || req.nextUrl.searchParams.get("id");
  const confirm = req.nextUrl.searchParams.get("confirm") === "true";
  const familyId = resolveCanonicalFamilyId(rawId);

  if (familyId === DEFAULT_FAMILY_ID && !confirm) {
    return NextResponse.json(
      { error: "Cần truyền ?confirm=true để xóa gia đình mặc định." },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const res = await dbDeleteFamily(familyId);
    return NextResponse.json(
      { deleted: res.deleted, familyId: res.familyId },
      { status: 200, headers: NO_STORE_HEADERS }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : "Không thể xóa gia đình.";
    return NextResponse.json(
      { error: message },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
