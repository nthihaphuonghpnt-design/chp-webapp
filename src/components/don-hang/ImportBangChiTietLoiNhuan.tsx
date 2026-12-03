"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/client";

interface Props {
  donHangId: string;
  onImported?: () => void;
}

export default function ImportBangChiTietLoiNhuan({ donHangId, onImported }: Props) {
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setLoading(true);

    try {
      const buf = await file.arrayBuffer();
      const wb = XLSX.read(buf, { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" }) as string[][];

      let extracted = {
        cuocBuy: 0,
        cuocSell: 0,
        phiNangBuy: 0,
        phiNangSell: 0,
        phiHaBuy: 0,
        phiHaSell: 0,
        phiKhacBuy: 0,
        phiKhacSell: 0,
      };

      for (const row of data) {
        const cells = row.map((c) => String(c).trim().toLowerCase());
        const raw = row.map((c) => String(c).trim());

        const getNum = (idx: number) => {
          const v = raw[idx] || "";
          return Number(v.replace(/[^\d.-]/g, "")) || 0;
        };

        if (cells.some((c) => c.includes("cước vận chuyển") || c.includes("cuoc van chuyen"))) {
          extracted.cuocBuy = getNum(3) || extracted.cuocBuy;
          extracted.cuocSell = getNum(5) || extracted.cuocSell;
        }
        if (cells.some((c) => c.includes("phí nâng") || c.includes("phi nang"))) {
          extracted.phiNangBuy = getNum(3) || extracted.phiNangBuy;
          extracted.phiNangSell = getNum(5) || extracted.phiNangSell;
        }
        if (cells.some((c) => c.includes("phí hạ") || c.includes("phi ha"))) {
          extracted.phiHaBuy = getNum(3) || extracted.phiHaBuy;
          extracted.phiHaSell = getNum(5) || extracted.phiHaSell;
        }
        if (cells.some((c) => c.includes("phí khác") || c.includes("phi khac"))) {
          extracted.phiKhacBuy = getNum(3) || extracted.phiKhacBuy;
          extracted.phiKhacSell = getNum(5) || extracted.phiKhacSell;
        }
      }

      setPreview(extracted);
    } catch (err: any) {
      setError(err.message || "Không đọc được file Excel");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!preview) return;
    setLoading(true);
    setError(null);

    try {
      const records = [
        { loai: "Cước Vận Chuyển", so_tien_da_chi: preview.cuocBuy, gia_ban_sell: preview.cuocSell, chi_ho: false },
        { loai: "Phí Nâng", so_tien_da_chi: preview.phiNangBuy, gia_ban_sell: preview.phiNangSell, chi_ho: true },
        { loai: "Phí Hạ", so_tien_da_chi: preview.phiHaBuy, gia_ban_sell: preview.phiHaSell, chi_ho: true },
        { loai: "Phí khác", so_tien_da_chi: preview.phiKhacBuy, gia_ban_sell: preview.phiKhacSell, chi_ho: false },
      ].filter((r) => r.so_tien_da_chi > 0 || r.gia_ban_sell > 0);

      for (const r of records) {
        const { error } = await supabase.from("phat_sinh_chi_phi").insert({
          don_hang_id: donHangId,
          so_tien_da_chi: r.so_tien_da_chi || null,
          gia_ban_sell: r.gia_ban_sell || null,
          chi_ho: r.chi_ho,
          ghi_chu: `Import từ Bảng chi tiết lợi nhuận - ${r.loai}`,
          trang_thai: "Nháp",
        });
        if (error) throw error;
      }

      setPreview(null);
      onImported?.();
      alert("Đã import thành công. Vui lòng kiểm tra phần Chi phí phát sinh.");
    } catch (err: any) {
      setError(err.message || "Lỗi khi lưu dữ liệu");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm">
      <p className="mb-2 font-medium text-slate-700">Import Bảng chi tiết lợi nhuận từ Excel</p>
      <input
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFile}
        disabled={loading}
        className="text-sm"
      />
      {error && <p className="mt-2 text-red-600">{error}</p>}
      {preview && (
        <div className="mt-3 rounded bg-white p-3 shadow-sm">
          <p className="font-medium">Xem trước:</p>
          <ul className="mt-1 list-disc pl-5 text-xs">
            <li>Cước: Buy {preview.cuocBuy.toLocaleString()} / Sell {preview.cuocSell.toLocaleString()}</li>
            <li>Phí Nâng: Buy {preview.phiNangBuy.toLocaleString()} / Sell {preview.phiNangSell.toLocaleString()}</li>
            <li>Phí Hạ: Buy {preview.phiHaBuy.toLocaleString()} / Sell {preview.phiHaSell.toLocaleString()}</li>
            <li>Phí khác: Buy {preview.phiKhacBuy.toLocaleString()} / Sell {preview.phiKhacSell.toLocaleString()}</li>
          </ul>
          <button
            onClick={handleConfirm}
            disabled={loading}
            className="mt-3 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60"
          >
            {loading ? "Đang lưu..." : "Xác nhận import vào đơn hàng này"}
          </button>
        </div>
      )}
    </div>
  );
}
