"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { createClient } from "@/lib/supabase/client";
import { chuanHoaNhan, docBangLoiNhuan, GHI_CHU_IMPORT_LOI_NHUAN, type DongLoiNhuan } from "@/lib/bangChiTietLoiNhuan";

interface Props {
  donHangId: string;
  soDonHang: string;
  ngayLenDon: string;
  nguoiNhapId: string;
  loaiChiPhi: { id: string; ten: string; ma: string }[];
  dongHienCo: DongLoiNhuan[];
}

export default function ImportBangChiTietLoiNhuan({ donHangId, soDonHang, ngayLenDon, nguoiNhapId, loaiChiPhi, dongHienCo }: Props) {
  const router = useRouter();
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const [preview, setPreview] = useState<DongLoiNhuan[] | null>(null);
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
      const wb = XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheets = wb.SheetNames.map((name) => XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], {
        header: 1, range: 0, defval: "",
      }));
      const profitSheets = sheets.filter((rows) => rows.some((row) =>
        row.some((cell) => chuanHoaNhan(String(cell)) === "bang chi tiet loi nhuan")));
      if (profitSheets.length !== 1) throw new Error("File phải có đúng một sheet Bảng chi tiết lợi nhuận.");
      const [rows] = profitSheets;
      // Keep invoice formatting (including leading zeros) while retaining numeric amounts.
      const sheet = wb.Sheets[wb.SheetNames[sheets.indexOf(rows)]];
      for (let index = 0; index < rows.length; index++) {
        if (typeof rows[index][2] === "number") rows[index][2] = sheet[`C${index + 1}`]?.w ?? rows[index][2];
      }
      setPreview(docBangLoiNhuan(rows, soDonHang));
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
      const { data: alreadyImported, error: queryError } = await supabase.from("phat_sinh_chi_phi")
        .select("id").eq("don_hang_id", donHangId)
        .like("ghi_chu", `${GHI_CHU_IMPORT_LOI_NHUAN}%`).limit(1);
      if (queryError) throw new Error(queryError.message);
      if (alreadyImported?.length) throw new Error("Đơn này đã có chi phí nhập từ bảng lợi nhuận. Hãy đối chiếu các dòng đã nhập trước khi nhập lại.");
      if (preview.some((row) => dongHienCo.some((old) =>
        (row.buy ?? 0) === (old.buy ?? 0) && (row.sell ?? 0) === (old.sell ?? 0) && row.chiHo === old.chiHo &&
        (row.soHoaDon ? row.soHoaDon === old.soHoaDon :
          chuanHoaNhan(row.tenBuy || row.tenSell) === chuanHoaNhan(old.tenBuy || old.tenSell))))) {
        throw new Error("File có khoản tiền trùng với chi phí hiện có của đơn. Hãy đối chiếu và bỏ dòng đã nhập trong Excel.");
      }

      const records = await Promise.all(preview.map(async (row, index) => {
        const ten = chuanHoaNhan((row.tenBuy || row.tenSell).replace(/\s*\([^()]*\)\s*$/, ""));
        const ma = ({ "cuoc van chuyen": "TR003", "phi nang": "CT001", "phi ha": "CT002" } as Record<string, string>)[ten];
        const loai = loaiChiPhi.find((cp) => chuanHoaNhan(cp.ten) === ten)
          ?? loaiChiPhi.find((cp) => cp.ma === ma);
        // Stable IDs make simultaneous confirmations for the same order collide atomically.
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`chp-loi-nhuan:${donHangId}:${index}`)));
        const hex = Array.from(hash.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
        const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
        return {
          id,
          don_hang_id: donHangId,
          loai_chi_phi_id: loai?.id ?? null,
          so_tien_da_chi: row.buy,
          gia_ban_sell: row.sell,
          chi_ho: row.chiHo,
          noi_bo: !row.chiHo,
          so_chung_tu_goc: row.soHoaDon || null,
          ngay_phat_sinh: ngayLenDon,
          nguoi_nhap_id: nguoiNhapId,
          ghi_chu: GHI_CHU_IMPORT_LOI_NHUAN + JSON.stringify([row.tenBuy, row.tenSell, index]),
          trang_thai: "Nháp",
        };
      }));
      const { error: saveError } = await supabase.from("phat_sinh_chi_phi").insert(records);
      if (saveError) throw new Error(saveError.code === "23505" ? "Đơn này đã có lần nhập bảng lợi nhuận. Hãy đối chiếu dữ liệu đã nhập." : saveError.message);
      setPreview(null);
      setMessage(`Đã nhập ${records.length} dòng chi phí ở trạng thái Nháp.`);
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
                {row.soHoaDon && ` · HĐ ${row.soHoaDon}`} · Chi {row.buy?.toLocaleString("vi-VN") ?? "—"} · Thu {row.sell?.toLocaleString("vi-VN") ?? "—"}
              </li>
            ))}
          </ul>
          <button type="button" onClick={handleConfirm} disabled={loading} className="mt-3 rounded bg-blue-600 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-60">
            {loading ? "Đang lưu..." : "Xác nhận nhập chi phí"}
          </button>
        </div>
      )}
    </div>
  );
}
