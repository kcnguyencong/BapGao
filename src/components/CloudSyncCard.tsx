"use client";

import React, { useState } from "react";
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Link2,
  Loader2,
  RefreshCw,
  Smartphone,
  Unlink,
} from "lucide-react";
import { useAppStore } from "@/context/AppStoreContext";
import { buildFamilyInviteUrl, normalizeFamilyCode } from "@/lib/cloudSync";
import { formatHistoryDate } from "@/lib/utils";

interface CloudSyncCardProps {
  onNotice?: (message: string) => void;
}

export function CloudSyncCard({ onNotice }: CloudSyncCardProps) {
  const {
    isCloudConfigured,
    cloudProviderLabel,
    familyCode,
    syncStatus,
    syncError,
    lastSyncedAt,
    createFamilySync,
    joinFamilySync,
    disconnectFamilySync,
    syncNow,
  } = useAppStore();

  const [customCreateCode, setCustomCreateCode] = useState("");
  const [joinCodeInput, setJoinCodeInput] = useState("");
  const [busyAction, setBusyAction] = useState<"create" | "join" | "sync" | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<"code" | "link" | null>(null);
  const [confirmDisconnect, setConfirmDisconnect] = useState(false);

  const showCopied = (type: "code" | "link", msg: string) => {
    setCopiedType(type);
    onNotice?.(msg);
    setTimeout(() => setCopiedType((cur) => (cur === type ? null : cur)), 2000);
  };

  const copyText = async (text: string, type: "code" | "link", msg: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showCopied(type, msg);
    } catch {
      // Fallback for older iOS WebViews
      try {
        const area = document.createElement("textarea");
        area.value = text;
        area.style.position = "fixed";
        area.style.opacity = "0";
        document.body.appendChild(area);
        area.select();
        document.execCommand("copy");
        document.body.removeChild(area);
        showCopied(type, msg);
      } catch {
        setLocalError("Không thể tự sao chép, bố mẹ chạm giữ để copy thủ công nhé.");
      }
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setBusyAction("create");
    const res = await createFamilySync(customCreateCode);
    setBusyAction(null);
    if (!res.ok) {
      setLocalError(res.error || "Không thể tạo mã gia đình.");
      return;
    }
    setCustomCreateCode("");
    onNotice?.(`Đã bật đồng bộ gia đình! Mã của nhà mình là ${res.code}.`);
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    if (!joinCodeInput.trim()) {
      setLocalError("Vui lòng nhập mã gia đình từ máy chính.");
      return;
    }
    setBusyAction("join");
    const res = await joinFamilySync(joinCodeInput);
    setBusyAction(null);
    if (!res.ok) {
      setLocalError(res.error || "Không thể kết nối mã gia đình.");
      return;
    }
    setJoinCodeInput("");
    onNotice?.(`Đã kết nối và tải dữ liệu gia đình ${res.code}!`);
  };

  const handleSyncNow = async () => {
    setLocalError(null);
    setBusyAction("sync");
    const res = await syncNow();
    setBusyAction(null);
    if (!res.ok) {
      setLocalError(res.error || "Đồng bộ chưa thành công.");
      return;
    }
    onNotice?.("Đã đồng bộ dữ liệu mới nhất!");
  };

  const statusBadge = (() => {
    switch (syncStatus) {
      case "synced":
        return {
          text: "Đã đồng bộ",
          cls: "bg-[#EBF7E3] text-[#2B6E11]",
          dot: "bg-[#46B11D]",
        };
      case "syncing":
      case "connecting":
        return {
          text: "Đang đồng bộ",
          cls: "bg-[#FEF3C7] text-[#B45309]",
          dot: "bg-[#F59E0B] animate-pulse",
        };
      case "offline":
        return {
          text: "Ngoại tuyến",
          cls: "bg-stone-100 text-stone-600",
          dot: "bg-stone-400",
        };
      case "error":
        return {
          text: "Lỗi đồng bộ",
          cls: "bg-red-50 text-red-700",
          dot: "bg-red-500",
        };
      case "checking":
        return {
          text: "Đang kiểm tra",
          cls: "bg-[#F1F6EB] text-[#64748B]",
          dot: "bg-[#94A3B8] animate-pulse",
        };
      case "not_configured":
        return {
          text: "Chưa nối DB",
          cls: "bg-amber-50 text-amber-800",
          dot: "bg-amber-500",
        };
      default:
        return {
          text: "Chưa bật",
          cls: "bg-[#F1F6EB] text-[#64748B]",
          dot: "bg-[#94A3B8]",
        };
    }
  })();

  return (
    <section className="rounded-3xl border border-[#CBE5B9] bg-white p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span
            className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
              familyCode
                ? "bg-[#EBF7E3] text-[#46B11D]"
                : "bg-[#F1F6EB] text-[#1E3D13]"
            }`}
          >
            {syncStatus === "offline" || !isCloudConfigured ? (
              <CloudOff className="h-4 w-4" />
            ) : (
              <Cloud className="h-4 w-4" />
            )}
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-[#1E3D13]">
              Đồng bộ thiết bị
            </h2>
            <p className="text-xs font-normal text-[#64748B]">
              Điện thoại &amp; laptop dùng chung dữ liệu tự động
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusBadge.cls}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${statusBadge.dot}`} />
          <span>{statusBadge.text}</span>
        </span>
      </div>

      {/* Case 1: Checking or Vercel DB not connected yet */}
      {syncStatus === "checking" && (
        <div className="mt-3.5 flex items-center gap-2 rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] p-3.5 text-xs text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#46B11D]" />
          <span>Đang kiểm tra kết nối Vercel Storage...</span>
        </div>
      )}

      {!isCloudConfigured && syncStatus !== "checking" && (
        <div className="mt-3.5 rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] p-3.5 text-xs text-[#4D6345]">
          <p className="font-semibold text-[#1E3D13]">
            Nối database miễn phí ngay trên Vercel (3 bước gọn):
          </p>
          <ol className="mt-2 list-decimal space-y-1.5 pl-4 leading-relaxed">
            <li>
              Mở project trên <span className="font-semibold text-[#1E3D13]">Vercel</span>{" "}
              → tab <span className="font-semibold text-[#1E3D13]">Storage</span> →{" "}
              <span className="font-semibold text-[#1E3D13]">Create Database</span>.
            </li>
            <li>
              Chọn <span className="font-semibold text-[#1E3D13]">Upstash Redis</span>{" "}
              hoặc <span className="font-semibold text-[#1E3D13]">Neon (Postgres)</span>{" "}
              rồi bấm <span className="font-semibold text-[#1E3D13]">Connect</span> vào
              project này.
            </li>
            <li>
              Bấm <span className="font-semibold text-[#1E3D13]">Redeploy</span> trên
              Vercel — app tự tạo bảng, không cần chạy SQL hay copy key thủ công!
            </li>
          </ol>
        </div>
      )}

      {/* Case 2: Configured, not yet connected to a family code */}
      {isCloudConfigured && !familyCode && (
        <div className="mt-3.5 space-y-3.5">
          <form
            onSubmit={handleCreate}
            className="space-y-2.5 rounded-2xl border border-[#E5ECE0] bg-[#FAFDF8] p-3"
          >
            <p className="text-xs font-semibold text-[#1E3D13]">
              Cách 1: Bật đồng bộ từ máy này (máy chính)
            </p>
            <p className="text-[11px] font-normal text-[#64748B]">
              Đẩy toàn bộ hồ sơ, việc nhà và xu hiện tại lên đám mây dưới 1 Mã gia đình.
            </p>
            <input
              type="text"
              value={customCreateCode}
              onChange={(e) =>
                setCustomCreateCode(normalizeFamilyCode(e.target.value))
              }
              placeholder="Tên mã tùy chọn (để trống để tự tạo, VD: NHAGAO)"
              maxLength={32}
              className="min-h-[40px] w-full rounded-xl border border-[#D4E0CC] bg-white px-3 text-xs font-semibold tracking-wider text-[#1E3D13] placeholder:font-normal placeholder:tracking-normal focus:border-[#46B11D] focus:outline-none"
            />
            <button
              type="submit"
              disabled={busyAction !== null}
              className="flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#46B11D] px-4 text-xs font-bold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616] active:translate-y-[1px] disabled:opacity-60"
            >
              {busyAction === "create" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Cloud className="h-4 w-4 shrink-0" />
              )}
              <span>Tạo mã &amp; Bật đồng bộ</span>
            </button>
          </form>

          <form
            onSubmit={handleJoin}
            className="space-y-2.5 rounded-2xl border border-[#E5ECE0] bg-white p-3"
          >
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#1E3D13]">
              <Smartphone className="h-3.5 w-3.5 text-[#46B11D]" />
              <span>Cách 2: Kết nối máy này với mã đã có</span>
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) =>
                  setJoinCodeInput(normalizeFamilyCode(e.target.value))
                }
                placeholder="Nhập mã, VD: GAO-4829"
                maxLength={32}
                className="min-h-[42px] min-w-0 flex-1 rounded-xl border border-[#D4E0CC] bg-[#FAFDF8] px-3 text-sm font-bold tracking-wider uppercase text-[#1E3D13] placeholder:text-xs placeholder:font-normal placeholder:tracking-normal placeholder:normal-case focus:border-[#46B11D] focus:outline-none"
              />
              <button
                type="submit"
                disabled={busyAction !== null}
                className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1E3D13] px-4 text-xs font-bold text-white transition-all hover:bg-[#29501B] disabled:opacity-60"
              >
                {busyAction === "join" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <span>Kết nối</span>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Case 3: Connected to a family code */}
      {isCloudConfigured && familyCode && (
        <div className="mt-3.5 space-y-3">
          <div className="rounded-2xl border border-[#CBE5B9] bg-[#F4FAF0] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-[#4D6345]">
                  Mã gia đình đang đồng bộ
                </p>
                <p className="mt-0.5 truncate text-xl font-extrabold tracking-wider tabular-nums text-[#1E3D13]">
                  {familyCode}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSyncNow}
                disabled={busyAction === "sync" || syncStatus === "syncing"}
                className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-[#CBE5B9] bg-white px-3 text-xs font-semibold text-[#1E3D13] transition-colors hover:bg-[#EBF7E3] disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 shrink-0 ${
                    busyAction === "sync" || syncStatus === "syncing"
                      ? "animate-spin"
                      : ""
                  }`}
                />
                <span>Đồng bộ ngay</span>
              </button>
            </div>

            {lastSyncedAt && (
              <p className="mt-1.5 text-[11px] font-normal text-[#64748B]">
                Cập nhật gần nhất: {formatHistoryDate(lastSyncedAt)} ({cloudProviderLabel})
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                void copyText(
                  familyCode,
                  "code",
                  `Đã sao chép mã gia đình ${familyCode}!`
                )
              }
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#D4E0CC] bg-white px-3 text-xs font-semibold text-[#1E3D13] transition-colors hover:bg-[#F7F9F4]"
            >
              {copiedType === "code" ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#46B11D]" />
              ) : (
                <Copy className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>{copiedType === "code" ? "Đã chép mã" : "Sao chép mã"}</span>
            </button>

            <button
              type="button"
              onClick={() =>
                void copyText(
                  buildFamilyInviteUrl(familyCode),
                  "link",
                  "Đã sao chép link mời! Gửi qua Zalo để máy kia mở 1 chạm."
                )
              }
              className="flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-[#1E3D13] px-3 text-xs font-bold text-white transition-colors hover:bg-[#29501B]"
            >
              {copiedType === "link" ? (
                <Check className="h-3.5 w-3.5 shrink-0 text-[#86EFAC]" />
              ) : (
                <Link2 className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>
                {copiedType === "link" ? "Đã chép link" : "Sao chép link mời"}
              </span>
            </button>
          </div>

          <p className="text-[11px] leading-relaxed text-[#64748B]">
            Gửi <strong>link mời</strong> qua Zalo sang điện thoại/iPad kia, chạm mở là tự
            động đồng bộ luôn không cần gõ mã.
          </p>

          <div className="border-t border-[#EEF3EA] pt-2.5">
            {confirmDisconnect ? (
              <div className="flex items-center justify-between gap-2 rounded-2xl bg-amber-50 px-3 py-2">
                <span className="text-xs font-medium text-amber-900">
                  Ngắt đồng bộ máy này? (Dữ liệu trên máy vẫn được giữ nguyên)
                </span>
                <div className="flex shrink-0 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      disconnectFamilySync();
                      setConfirmDisconnect(false);
                      onNotice?.("Đã ngắt đồng bộ đám mây trên máy này.");
                    }}
                    className="min-h-[32px] cursor-pointer whitespace-nowrap rounded-lg bg-amber-600 px-2.5 text-xs font-bold text-white"
                  >
                    Ngắt
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDisconnect(false)}
                    className="min-h-[32px] cursor-pointer whitespace-nowrap rounded-lg bg-white px-2.5 text-xs font-medium text-stone-700"
                  >
                    Hủy
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDisconnect(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-1.5 py-1 text-xs font-medium text-[#64748B] hover:text-red-600"
              >
                <Unlink className="h-3.5 w-3.5" />
                <span>Ngắt đồng bộ trên máy này</span>
              </button>
            )}
          </div>
        </div>
      )}

      {(localError || syncError) && (
        <p
          role="alert"
          className="mt-3 rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700"
        >
          {localError || syncError}
        </p>
      )}
    </section>
  );
}
