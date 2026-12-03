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
      for (const [index, col] of [[2, "C"], [9, "J"]] as const) {
        if (typeof rows[i][index] === "number") rows[i][index] = sheet[`${col}${i + 1}`]?.w ?? rows[i][index];
      }
    }
    return [{ name, rows }];
  });
}

export interface ThongTinNhapLoiNhuan {
  donHangId: string;
  ngayLenDon: string;
  nguoiNhapId: string;
  opsId?: string | null;
  loaiChiPhi: { id: string; ten: string; ma: string }[];
  dongHienCo: DongLoiNhuan[];
}

export async function doiChieuNguoiTra(
  supabase: ReturnType<typeof createClient>,
  preview: DongLoiNhuan[],
  opsId?: string | null,
) {
  const ids = new Map<string, { nha_cung_cap_id: string | null; doi_tac_thue_ngoai_id: string | null; ten: string }>();
  const codes = [...new Set(preview.map((row) => row.maBenThuBa?.trim()).filter((code): code is string => !!code))];
  for (const row of preview) {
    if (row.nguoiTra === "ops" && !opsId) throw new Error("Lô chưa gán nhân viên hiện trường.");
    if (row.nguoiTra === "vendor" && !row.maBenThuBa?.trim()) throw new Error("Dòng bên thứ ba thiếu mã đối tác.");
    if (row.daTra != null && (!Number.isSafeInteger(row.daTra) || row.daTra < 0 ||
      (row.nguoiTra === "ops" ? row.daTra !== row.buy : row.nguoiTra !== "cash" && row.nguoiTra !== "bank" && !!row.daTra))) {
      throw new Error("Số tiền đã trả không hợp lệ với nguồn thanh toán.");
    }
  }
  for (const code of codes) {
    const parts = /^(NCC|DT):(.+)$/i.exec(code);
    const value = parts ? parts[2].trim() : code;
    const kind = parts?.[1].toUpperCase();
    if (!/^(?:[0-9]{10}(?:-?[0-9]{3})?|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i.test(value)) {
      throw new Error(`Mã "${code}" phải là mã số thuế hoặc mã ID trong danh mục.`);
    }
    const col = /^[0-9a-f]{8}-/i.test(value) ? "id" : "ma_so_thue";
    const [ncc, dt] = await Promise.all([
      kind === "DT" ? { data: [], error: null } : supabase.from("nha_cung_cap").select("id, ten").eq(col, value).eq("dang_hoat_dong", true).limit(2),
      kind === "NCC" ? { data: [], error: null } : supabase.from("doi_tac_thue_ngoai").select("id, ten").eq(col, value).eq("dang_hoat_dong", true).limit(2),
    ]);
    if (ncc.error || dt.error) throw new Error(ncc.error?.message ?? dt.error?.message);
    if ((ncc.data?.length ?? 0) + (dt.data?.length ?? 0) !== 1) {
      throw new Error(`Mã "${code}" không tồn tại, đã ngừng hoạt động hoặc bị trùng. Dùng tiền tố NCC: hoặc DT: để chỉ rõ danh mục.`);
    }
    ids.set(code, { nha_cung_cap_id: ncc.data?.[0]?.id ?? null, doi_tac_thue_ngoai_id: dt.data?.[0]?.id ?? null, ten: ncc.data?.[0]?.ten ?? dt.data?.[0]?.ten ?? "" });
  }
  return ids;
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
  { donHangId, ngayLenDon, nguoiNhapId, opsId, loaiChiPhi, dongHienCo }: ThongTinNhapLoiNhuan,
  preview: DongLoiNhuan[],
) {
  await kiemTraNhapBangLoiNhuan(supabase, donHangId, dongHienCo, preview);

  const benThuBa = await doiChieuNguoiTra(supabase, preview, opsId);
  const records = await Promise.all(preview.map(async (row, index) => {
    const ten = chuanHoaNhan((row.tenBuy || row.tenSell).replace(/\s*\([^()]*\)\s*$/, ""));
    const ma = ({ "cuoc van chuyen": "TR003", "phi nang": "CT001", "phi ha": "CT002" } as Record<string, string>)[ten];
    const loai = loaiChiPhi.find((cp) => chuanHoaNhan(cp.ten) === ten)
      ?? loaiChiPhi.find((cp) => cp.ma === ma);
    // Stable IDs make simultaneous confirmations for the same order collide atomically.
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`chp-loi-nhuan:${donHangId}:${index}`)));
    const hex = Array.from(hash.slice(0, 16), (byte) => byte.toString(16).padStart(2, "0")).join("");
    const id = `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20, 32)}`;
    const nguon = row.nguoiTra === "ops" ? "Tạm ứng nhân viên"
      : row.nguoiTra === "cash" ? "Tiền mặt" : row.nguoiTra === "bank" ? "Tài khoản công ty" : null;
    const daTra = row.nguoiTra === "cash" || row.nguoiTra === "bank" ? row.daTra ?? Math.max(row.buy ?? 0, 0)
      : row.nguoiTra === "ops" ? Math.max(row.buy ?? 0, 0) : 0;
    // Chỉ lưu dự kiến trả bằng tiền công ty. Trigger Sổ quỹ chạy khi có
    // phương thức và số đã trả, nên hai cột đó chỉ được ghi khi duyệt.
    const ctyTra = nguon === "Tiền mặt" || nguon === "Tài khoản công ty";
    const daTraKhiNhap = ctyTra ? 0 : daTra;
    const doiTac = benThuBa.get(row.maBenThuBa?.trim() ?? "");
    return {
      id,
      nha_cung_cap_id: doiTac?.nha_cung_cap_id ?? null,
      doi_tac_thue_ngoai_id: doiTac?.doi_tac_thue_ngoai_id ?? null,
      nguon_thanh_toan: nguon,
      so_tien_da_thanh_toan: daTraKhiNhap,
      tinh_trang_thanh_toan: daTraKhiNhap <= 0 ? "Chưa thanh toán" : daTraKhiNhap < (row.buy ?? 0) ? "Một phần" : "Đã đủ",
      phuong_thuc_thanh_toan: null,
      don_hang_id: donHangId,
      loai_chi_phi_id: loai?.id ?? null,
      so_tien_da_chi: row.buy,
      gia_ban_sell: row.sell,
      chi_ho: row.chiHo,
      noi_bo: !row.chiHo,
      so_chung_tu_goc: row.soHoaDon || null,
      ngay_phat_sinh: ngayLenDon,
      nguoi_nhap_id: row.nguoiTra === "ops" ? opsId : nguoiNhapId,
      ghi_chu: GHI_CHU_IMPORT_LOI_NHUAN + JSON.stringify(ctyTra ? [row.tenBuy, row.tenSell, index, daTra] : [row.tenBuy, row.tenSell, index]),
      trang_thai: "Nháp",
    };
  }));
  const { error: saveError } = await supabase.from("phat_sinh_chi_phi").insert(records);
  if (saveError) throw new Error(saveError.code === "23505" ? "Đơn này đã có lần nhập bảng lợi nhuận. Hãy đối chiếu dữ liệu đã nhập." : saveError.message);
  return records.length;
}
