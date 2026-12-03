import * as XLSX from "xlsx";
import type { createClient } from "@/lib/supabase/client";
import { chuanHoaNhan, GHI_CHU_IMPORT_LOI_NHUAN, type DongLoiNhuan } from "./bangChiTietLoiNhuan";

export function docCacSheetLoiNhuan(buffer: ArrayBuffer) {
  const wb = XLSX.read(buffer, { type: "array" });
  return wb.SheetNames.flatMap((name) => {
    const sheet = wb.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, range: 0, defval: "" });
    if (!rows.some((row) => row.some((cell) => chuanHoaNhan(String(cell)) === "bang chi tiet loi nhuan"))) return [];
    for (let i = 0; i < rows.length; i++) {
      if (typeof rows[i][2] === "number") rows[i][2] = sheet[`C${i + 1}`]?.w ?? rows[i][2];
    }
    return [{ name, rows }];
  });
}

export interface ThongTinNhapLoiNhuan {
  donHangId: string;
  ngayLenDon: string;
  nguoiNhapId: string;
  loaiChiPhi: { id: string; ten: string; ma: string }[];
  dongHienCo: DongLoiNhuan[];
}

export async function kiemTraNhapBangLoiNhuan(
  supabase: ReturnType<typeof createClient>,
  donHangId: string,
  dongHienCo: DongLoiNhuan[],
  preview: DongLoiNhuan[],
) {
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

}

export async function luuBangLoiNhuan(
  supabase: ReturnType<typeof createClient>,
  { donHangId, ngayLenDon, nguoiNhapId, loaiChiPhi, dongHienCo }: ThongTinNhapLoiNhuan,
  preview: DongLoiNhuan[],
) {
  await kiemTraNhapBangLoiNhuan(supabase, donHangId, dongHienCo, preview);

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
  return records.length;
}
