"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { NGUOI_TRA_LOI_NHUAN, docBangLoiNhuan, docDoiChieuBangLoiNhuan, type DongLoiNhuan } from "@/lib/bangChiTietLoiNhuan";
import { docCacSheetLoiNhuan, doiChieuNguoiTra, luuBangLoiNhuan } from "@/lib/nhapBangChiTietLoiNhuan";

interface Props {
  donHangId: string;
  soDonHang: string;
  ngayLenDon: string;
  nguoiNhapId: string;
  opsId?: string | null;
  loaiChiPhi: { id: string; ten: string; ma: string }[];
  dongHienCo: DongLoiNhuan[];
}

export default function ImportBangChiTietLoiNhuan({ donHangId, soDonHang, ngayLenDon, nguoiNhapId, opsId, loaiChiPhi, dongHienCo }: Props) {
  const router = useRouter();
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<DongLoiNhuan[] | null>(null);
  const [doiChieu, setDoiChieu] = useState<ReturnType<typeof docDoiChieuBangLoiNhuan>>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    setMessage("");
    setPreview(null);
    setLoading(true);
    try {
      const sheets = docCacSheetLoiNhuan(await file.arrayBuffer());
      if (sheets.length !== 1) throw new Error("File phải có đúng một sheet Bảng chi tiết lợi nhuận.");
      setDoiChieu(docDoiChieuBangLoiNhuan(sheets[0].rows));
      const rows = docBangLoiNhuan(sheets[0].rows, soDonHang);
      const doiTac = await doiChieuNguoiTra(createClient(), rows, opsId);
      setPreview(rows.map((row) => ({ ...row, tenBenThuBa: doiTac.get(row.maBenThuBa?.trim() ?? "")?.ten })));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không đọc được file Excel.");
    } finally {
      setLoading(false);
    }
  }

  async function handleConfirm() {
    if (!preview || busy.current) return;
    busy.current = true;
    setLoading(true);
    setError("");
    try {
      const supabase = createClient();
      const count = await luuBangLoiNhuan(supabase,
        { donHangId, ngayLenDon, nguoiNhapId, opsId, loaiChiPhi, dongHienCo }, preview);
      setPreview(null);
      setMessage(`Đã nhập ${count} dòng chi phí ở trạng thái Nháp.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lỗi khi lưu dữ liệu.");
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-sm">
      <label className="block font-medium text-slate-700">
        Nhập Bảng chi tiết lợi nhuận từ Excel
        <input type="file" accept=".xlsx,.xls" onChange={handleFile} disabled={loading} className="mt-2 block text-sm" />
      </label>
      {error && <p role="alert" className="mt-2 text-red-600">{error}</p>}
      {message && <p role="status" className="mt-2 text-green-700">{message}</p>}
      {preview && (
        <div className="mt-3 rounded bg-white p-3 shadow-sm">
          <p className="font-medium">Xem trước {preview.length} dòng sẽ thêm vào đơn {soDonHang}</p>
          <ul className="mt-1 list-disc pl-5 text-xs">
            {preview.map((row, index) => (
              <li key={index}>
                {row.tenBuy || row.tenSell} · {row.chiHo ? "Chi hộ" : "Nội bộ"}
                {row.nguoiTra && ` · ${NGUOI_TRA_LOI_NHUAN[row.nguoiTra]}`}{row.maBenThuBa && ` · ${row.maBenThuBa}${row.tenBenThuBa ? ` – ${row.tenBenThuBa}` : ""}`}
                {row.soHoaDon && ` · HĐ ${row.soHoaDon}`} · Chi {row.buy?.toLocaleString("vi-VN") ?? "—"} · Thu {row.sell?.toLocaleString("vi-VN") ?? "—"}
              </li>
            ))}
          </ul>
          {doiChieu.length > 0 && <p className="mt-2 text-xs text-slate-600">
            Đối chiếu (tham khảo): {doiChieu.map(({ label, value }) => `${label} ${value.toLocaleString("vi-VN")}`).join(" · ")}
          </p>}
          <button type="button" onClick={handleConfirm} disabled={loading} className="mt-3 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60">
            {loading ? "Đang lưu..." : "Xác nhận nhập chi phí"}
          </button>
        </div>
      )}
    </div>
  );
}
