import { GHI_CHU_IMPORT_LOI_NHUAN, type DongLoiNhuan } from "./bangChiTietLoiNhuan";
import type { PhatSinhChiPhi, DonThueNgoai, ChiPhiGiaoNhan, PhuThu } from "@/types/database";

export function lapDongBangLoiNhuan(
  gia: number | null,
  loaiChiPhiList: { id: string; ten: string }[],
  chiPhiHopLe: Pick<PhatSinhChiPhi, "ghi_chu" | "loai_chi_phi_id" | "chi_ho" | "so_chung_tu_goc" | "so_tien_da_chi" | "gia_ban_sell">[],
  thueNgoaiHopLe: Pick<DonThueNgoai, "noi_dung" | "loai_dich_vu_thue" | "chi_ho" | "so_tien_da_chi" | "gia_ban_sell">[],
  chiPhiGiaoNhanRows: Pick<ChiPhiGiaoNhan, "loai" | "thanh_tien">[],
  phuThuRows: Pick<PhuThu, "loai_phu_thu" | "thanh_tien">[],
): DongLoiNhuan[] {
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
      const ten = row.noi_dung || row.loai_dich_vu_thue || "Dịch vụ thuê ngoài";
      return { tenBuy: ten, tenSell: ten, chiHo: row.chi_ho, soHoaDon: "",
        buy: row.so_tien_da_chi, sell: row.gia_ban_sell ?? (row.chi_ho ? row.so_tien_da_chi : null) };
    }),
    ...chiPhiGiaoNhanRows.map((row) => ({
      tenBuy: row.loai || "Chi phí giao nhận", tenSell: "", chiHo: false, soHoaDon: "",
      buy: row.thanh_tien, sell: null,
    })),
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
