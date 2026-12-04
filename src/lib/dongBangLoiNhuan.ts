import { GHI_CHU_IMPORT_LOI_NHUAN, type DongLoiNhuan } from "./bangChiTietLoiNhuan";
import type { PhatSinhChiPhi, DonThueNgoai, ChiPhiGiaoNhan, PhuThu } from "@/types/database";

type DongThanhToan = Pick<PhatSinhChiPhi, "nguon_thanh_toan" | "phuong_thuc_thanh_toan" | "so_tien_da_thanh_toan" | "doi_tac_thue_ngoai_id">;

function thongTinNguoiTra(row: DongThanhToan & { nha_cung_cap_id?: string | null }): Partial<DongLoiNhuan> {
  const maBenThuBa = row.nha_cung_cap_id ? `NCC:${row.nha_cung_cap_id}` :
    row.doi_tac_thue_ngoai_id ? `DT:${row.doi_tac_thue_ngoai_id}` : undefined;
  const nguon = row.nguon_thanh_toan ?? row.phuong_thuc_thanh_toan;
  if (nguon === "Tạm ứng nhân viên") return { nguoiTra: "ops", maBenThuBa };
  if (nguon === "Tiền mặt" || nguon === "Tài khoản công ty") {
    return { nguoiTra: nguon === "Tiền mặt" ? "cash" : "bank", maBenThuBa, daTra: row.so_tien_da_thanh_toan ?? 0 };
  }
  return { maBenThuBa, nguoiTra: maBenThuBa && !row.so_tien_da_thanh_toan ? "vendor" : undefined };
}

export function lapDongBangLoiNhuan(
  gia: number | null,
  loaiChiPhiList: { id: string; ten: string }[],
  chiPhiHopLe: (Pick<PhatSinhChiPhi, "ghi_chu" | "loai_chi_phi_id" | "chi_ho" | "so_chung_tu_goc" | "so_tien_da_chi" | "gia_ban_sell" | "nha_cung_cap_id"> & DongThanhToan)[],
  thueNgoaiHopLe: (Pick<DonThueNgoai, "noi_dung" | "loai_dich_vu_thue" | "chi_ho" | "so_tien_da_chi" | "gia_ban_sell"> & DongThanhToan)[],
  phuThuRows: Pick<PhuThu, "loai_phu_thu" | "thanh_tien">[],
  nhaCungCap: { id: string; ten: string }[] = [],
  doiTac: { id: string; ten: string }[] = [],
): DongLoiNhuan[] {
  const tenDoiTac = new Map<string, string>([
    ...nhaCungCap.map(({ id, ten }) => [`NCC:${id}`, ten] as const),
    ...doiTac.map(({ id, ten }) => [`DT:${id}`, ten] as const),
  ]);
  function nguoiTra(row: DongThanhToan & { nha_cung_cap_id?: string | null }) {
    const fields = thongTinNguoiTra(row);
    return { ...fields, tenBenThuBa: fields.maBenThuBa ? tenDoiTac.get(fields.maBenThuBa) : undefined };
  }

  const tenLoaiChiPhi = new Map(loaiChiPhiList.map((loai) => [loai.id, loai.ten]));
  const dongLoiNhuanChiPhi = chiPhiHopLe.map((row) => {
    const ghiChuNhap = row.ghi_chu?.startsWith(GHI_CHU_IMPORT_LOI_NHUAN)
      ? row.ghi_chu.slice(GHI_CHU_IMPORT_LOI_NHUAN.length) : undefined;
    const ten = (row.loai_chi_phi_id && tenLoaiChiPhi.get(row.loai_chi_phi_id))
      || ghiChuNhap || row.ghi_chu || "Phí khác";
    let tenBuy = ten;
    let tenSell = ten;
    let thuTu = Number.MAX_SAFE_INTEGER;
    if (ghiChuNhap?.startsWith("[")) {
      try {
        const labels: unknown = JSON.parse(ghiChuNhap);
        if (Array.isArray(labels) && typeof labels[0] === "string" && typeof labels[1] === "string") {
          [tenBuy, tenSell] = labels;
          if (Number.isSafeInteger(labels[2])) thuTu = labels[2];
        }
      } catch {
        // Bản nhập cũ lưu tên phí dưới dạng văn bản.
      }
    }
    return {
      thuTu,
      dong: {
        ...nguoiTra(row),
        tenBuy, tenSell, chiHo: row.chi_ho,
        soHoaDon: row.so_chung_tu_goc ?? "",
        buy: row.so_tien_da_chi,
        sell: row.gia_ban_sell ?? (row.chi_ho && !ghiChuNhap ? row.so_tien_da_chi : null),
      },
    };
  }).sort((a, b) => a.thuTu - b.thuTu);
  const dongLoiNhuan: DongLoiNhuan[] = [
    ...dongLoiNhuanChiPhi.map(({ dong }) => dong),
    ...thueNgoaiHopLe.map((row) => {
      const thanhToan = nguoiTra(row);
      const noiDung = row.noi_dung?.trim();
      const tenDichVu = thanhToan.tenBenThuBa && noiDung
        ? noiDung.replace(/\s+[-–—|]\s+([^|]+)$/, (match, tail: string) =>
            tail.trim().toLocaleLowerCase("vi") === thanhToan.tenBenThuBa?.trim().toLocaleLowerCase("vi") ? "" : match)
        : noiDung;
      const ten = tenDichVu || row.loai_dich_vu_thue || "Dịch vụ thuê ngoài";
      return { ...thanhToan, tenBuy: ten, tenSell: ten, chiHo: row.chi_ho, soHoaDon: "",
        buy: row.so_tien_da_chi, sell: row.gia_ban_sell ?? (row.chi_ho ? row.so_tien_da_chi : null) };
    }),
    ...phuThuRows.map((row) => ({
      tenBuy: "", tenSell: row.loai_phu_thu || "Phụ thu", chiHo: false, soHoaDon: "",
      buy: null, sell: row.thanh_tien,
    })),
  ].filter((row) => row.buy || row.sell);
  if (gia && !dongLoiNhuan.some((row) => !row.chiHo && row.sell)) {
    dongLoiNhuan.push({ tenBuy: "", tenSell: "Giá bán đơn hàng", chiHo: false, soHoaDon: "", buy: null, sell: gia });
  }

  return dongLoiNhuan;
}

export function tongGiaoNhanBangLoiNhuan(
  opsId: string | null,
  csId: string | null,
  chiPhi: Pick<PhatSinhChiPhi, "so_tien_da_chi" | "so_tien_da_thanh_toan" | "tinh_trang_thanh_toan" | "nguon_thanh_toan" | "nguoi_nhap_id">[],
  giaoNhan: Pick<ChiPhiGiaoNhan, "nhan_vien_id" | "thanh_tien">[],
) {
  let giaoNhanDaTra = 0;
  let opsDaTra = 0;
  for (const row of chiPhi) {
    const tuTienUng = row.nguon_thanh_toan === "Tạm ứng nhân viên";
    const daTra = tuTienUng ? row.so_tien_da_chi ?? 0
      : row.so_tien_da_thanh_toan ?? (row.tinh_trang_thanh_toan === "Đã đủ" ? row.so_tien_da_chi ?? 0 : 0);
    giaoNhanDaTra += daTra;
    if (tuTienUng && opsId && row.nguoi_nhap_id === opsId) opsDaTra += daTra;
  }
  const thuong = (id: string | null) => id
    ? giaoNhan.reduce((sum, row) => sum + (row.nhan_vien_id === id ? row.thanh_tien ?? 0 : 0), 0)
    : 0;
  return { giaoNhanDaTra, opsDaTra, thuongCs: thuong(csId), thuongOps: opsId === csId ? 0 : thuong(opsId) };
}

export function thongTinHangBangLoiNhuan(
  kichCo: string | null, soKg: number | null, soKien: number | null, soLuong: number | null,
  containers: { so_cont: string | null }[],
) {
  const soCont = containers.map((row) => row.so_cont).filter(Boolean);
  return kichCo === "Hàng lẻ"
    ? { soLuongHang: soKien, chiTietHang: soKg }
    : { soLuongHang: soLuong ?? (soCont.length || null), chiTietHang: soCont.join(", ") };
}
