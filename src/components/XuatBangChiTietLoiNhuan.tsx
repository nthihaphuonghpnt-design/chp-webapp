"use client";

import { useState } from "react";
import { taiLogoCongTy, taiWorkbook } from "@/lib/excel";
import { taoBangChiTietLoiNhuan, type BangLoiNhuan } from "@/lib/xuatBangChiTietLoiNhuan";

export default function XuatBangChiTietLoiNhuan(data: BangLoiNhuan) {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleExport() {
    setError("");
    setLoading(true);
    try {
      await taiWorkbook(taoBangChiTietLoiNhuan(data, await taiLogoCongTy()), `bang-chi-tiet-loi-nhuan-${data.soDonHang}.xlsx`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không xuất được file Excel.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={handleExport} disabled={loading}
        className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
        {loading ? "Đang xuất Excel..." : "Xuất Bảng chi tiết lợi nhuận"}
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-600">{error}</p>}
    </div>
  );
}
