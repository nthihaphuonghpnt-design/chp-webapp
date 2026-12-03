"use server";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { lapDongBangLoiNhuan } from "@/lib/dongBangLoiNhuan";
import { kiemTraNhapBangLoiNhuan, luuBangLoiNhuan } from "@/lib/nhapBangChiTietLoiNhuan";
import { PHAT_SINH_CHI_PHI_SAFE_COLS, DON_THUE_NGOAI_SAFE_COLS, ghepGiaBanChiPhi, ghepGiaBanThueNgoai } from "@/lib/giaBan";
import { doanhThuVoiFallbackGiaDonHang, tongPhanLoaiChiPhi } from "@/lib/baoCao";
import type { BangLoiNhuan } from "@/lib/xuatBangChiTietLoiNhuan";
import type { DongLoiNhuan } from "@/lib/bangChiTietLoiNhuan";

type Client = Awaited<ReturnType<typeof createClient>>;

async function layDanhMuc(supabase: Client) {
  const { data, error } = await supabase.from("loai_chi_phi").select("id, ten, ma:ma_loai_chi_phi").eq("dang_hoat_dong", true);
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function layLo(supabase: Client, soDonHang: string, danhMuc: Awaited<ReturnType<typeof layDanhMuc>>) {
  const { data: order, error } = await supabase.from("don_hang").select(
    "id, so_don_hang, ngay_len_don, gia, hien_truong_phu_trach_id, sale_phu_trach_id, khach_hang:khach_hang_id(ten_day_du, ten_viet_tat), hang_hoa:hang_hoa_id(ten), ops:hien_truong_phu_trach_id(ho_ten), cs:chung_tu_phu_trach_id(ho_ten)",
  ).eq("so_don_hang", soDonHang).maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) throw new Error("Không tìm thấy đơn hàng.");

  const queries = await Promise.all([
    supabase.from("phat_sinh_chi_phi").select(PHAT_SINH_CHI_PHI_SAFE_COLS).eq("don_hang_id", order.id).neq("trang_thai", "Từ chối").order("created_at", { ascending: false }),
    supabase.from("don_thue_ngoai").select(DON_THUE_NGOAI_SAFE_COLS).eq("don_hang_id", order.id).neq("trang_thai", "Từ chối").order("created_at", { ascending: false }),
    supabase.from("chi_phi_giao_nhan").select("loai, thanh_tien").eq("don_hang_id", order.id).order("created_at", { ascending: false }),
    supabase.from("phu_thu").select("loai_phu_thu, thanh_tien").eq("don_hang_id", order.id).order("created_at", { ascending: false }),
  ]);
  for (const result of queries) if (result.error) throw new Error(result.error.message);
  const [cp, tn, gn, pt] = queries;
  const [chiPhi, thueNgoai] = await Promise.all([
    ghepGiaBanChiPhi(supabase, cp.data ?? []),
    ghepGiaBanThueNgoai(supabase, tn.data ?? []),
  ]);
  const giaoNhan = gn.data ?? [];
  const phuThu = pt.data ?? [];
  const rows = lapDongBangLoiNhuan(order.gia, danhMuc, chiPhi, thueNgoai, giaoNhan, phuThu);
  return { order, rows, chiPhi, thueNgoai, giaoNhan, phuThu };
}

function one<T>(value: T | T[] | null) {
  return Array.isArray(value) ? value[0] : value;
}

export async function xuatLoiNhuanHangLoat(soDonHang: string[]) {
  const user = await getCurrentUser();
  if (!user || !["Kế toán", "Giám đốc", "Sale"].includes(user.phong_ban)) throw new Error("Bạn không có quyền xuất bảng lợi nhuận.");
  const supabase = await createClient();
  const danhMuc = await layDanhMuc(supabase);
  const dinhPhi = soDonHang.length ? await supabase.rpc("tong_dinh_phi_theo_thang") : { data: [], error: null };
  if (dinhPhi.error) throw new Error(dinhPhi.error.message);
  const dinhPhiRows = (dinhPhi.data ?? []) as { thang_nam: string; so_tien: number }[];
  return Promise.all(soDonHang.map(async (ma) => {
    try {
      const { order, rows, chiPhi, thueNgoai, giaoNhan, phuThu } = await layLo(supabase, ma, danhMuc);
      const ops = one(order.ops)?.ho_ten;
      const khachHang = one(order.khach_hang);
      let hoaHong = 0;
      if (order.sale_phu_trach_id) {
        const thang = order.ngay_len_don.slice(0, 7);
        const [year, month] = thang.split("-").map(Number);
        const sau = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 10);
        const { count, error } = await supabase.from("don_hang").select("id", { count: "exact", head: true })
          .gte("ngay_len_don", `${thang}-01`).lt("ngay_len_don", sau);
        if (error) throw new Error(error.message);
        const phanBo = count ? dinhPhiRows.filter((d) => d.thang_nam === thang)
          .reduce((sum, d) => sum + (d.so_tien ?? 0), 0) / count : 0;
        const noiBo = thueNgoai.filter((r) => !r.chi_ho);
        const { doanhThu, chiPhiThuc } = tongPhanLoaiChiPhi(chiPhi);
        const thu = doanhThuVoiFallbackGiaDonHang(doanhThu + phuThu.reduce((sum, r) => sum + (r.thanh_tien ?? 0), 0)
          + noiBo.reduce((sum, r) => sum + (r.gia_ban_sell ?? 0), 0), order.gia);
        hoaHong = (thu - chiPhiThuc - giaoNhan.reduce((sum, r) => sum + (r.thanh_tien ?? 0), 0)
          - noiBo.reduce((sum, r) => sum + (r.so_tien_da_chi ?? 0), 0) - phanBo) * 0.4;
      }
      let tamUng = 0;
      if (order.hien_truong_phu_trach_id) {
        const { data, error } = await supabase.from("tam_ung_giai_chi").select("so_tien").eq("don_hang_id", order.id)
          .eq("nhan_vien_id", order.hien_truong_phu_trach_id).eq("trang_thai", "Đã duyệt").or("loai.eq.Tạm ứng,bu_chi_vuot.eq.true");
        if (error) throw new Error(error.message);
        tamUng = (data ?? []).reduce((sum, r) => sum + (r.so_tien ?? 0), 0);
      }
      const bang: BangLoiNhuan = { soDonHang: order.so_don_hang, khachHang: khachHang?.ten_viet_tat || khachHang?.ten_day_du || "",
        hangHoa: one(order.hang_hoa)?.ten, ops, cs: one(order.cs)?.ho_ten, giaoNhan: ops, tamUng, hoaHong, rows };
      return { ma, bang };
    } catch (error) {
      return { ma, error: error instanceof Error ? error.message : "Không đọc được dữ liệu lô." };
    }
  }));
}

export async function nhapLoiNhuanHangLoat(cacLo: { ma: string; rows: DongLoiNhuan[] }[], luu: boolean) {
  const user = await getCurrentUser();
  if (user?.phong_ban !== "Kế toán") throw new Error("Chỉ Kế toán được nhập bảng lợi nhuận.");
  const supabase = await createClient();
  const danhMuc = await layDanhMuc(supabase);
  return Promise.all(cacLo.map(async ({ ma, rows }) => {
    try {
      if (!rows.length) throw new Error("Bảng không có dòng chi phí.");
      const { order, rows: dongHienCo } = await layLo(supabase, ma, danhMuc);
      if (luu) {
        await luuBangLoiNhuan(supabase, {
          donHangId: order.id, ngayLenDon: order.ngay_len_don, nguoiNhapId: user.id, loaiChiPhi: danhMuc, dongHienCo,
        }, rows);
      } else {
        await kiemTraNhapBangLoiNhuan(supabase, order.id, dongHienCo, rows);
      }
      return { ma, error: "" };
    } catch (error) {
      return { ma, error: error instanceof Error ? error.message : "Không xử lý được lô." };
    }
  }));
}
