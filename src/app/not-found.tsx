import Link from "next/link";
import { Sprout } from "lucide-react";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-[#F7F9F4] px-6 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EBF7E3] text-[#46B11D]">
        <Sprout className="h-7 w-7" />
      </div>
      <h1 className="mt-4 text-xl font-extrabold text-[#1E3D13]">Không tìm thấy trang này</h1>
      <p className="mt-1.5 text-sm text-[#5C6E55]">
        Trang bạn mở không tồn tại. Quay lại góc của bé để tiếp tục tưới mầm nhé!
      </p>
      <Link
        href="/"
        className="mt-5 inline-flex min-h-[46px] items-center justify-center rounded-2xl bg-[#46B11D] px-5 text-sm font-extrabold text-white shadow-[0_3px_0_0_#2F8211] transition-all hover:bg-[#3A9616]"
      >
        Về trang chính
      </Link>
    </main>
  );
}
