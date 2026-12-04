"use server";

import { getCurrentUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { lapDongBangLoiNhuan, thongTinHangBangLoiNhuan, tongGiaoNhanBangLoiNhuan } from "@/lib/dongBangLoiNhuan";
import { doiChieuNguoiTra, kiemTraNhapBangLoiNhuan, luuBangLoiNhuan } from "@/lib/nhapBangChiTietLoiNhuan";
import { PHAT_SINH_CHI_PHI_SAFE_COLS, DON_THUE_NGOAI_SAFE_COLS, ghepGiaBanChiPhi, ghepGiaBanThueNgoai } from "@/lib/giaBan";
import type { BangLoiNhuan } from "@/lib/xuatBangChiTietLoiNhuan";
import type { DongLoiNhuan } from "@/lib/bangChiTietLoiNhuan";

type Client = Awaited<ReturnType<typeof createClient>>;

async function layDanhMuc(supabase: Client) {
  const { data, error } = await supabase.from("loai_chi_phi").select("id, ten, ma:ma_loai_chi_phi").eq("dang_hoat_dong", true);
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function layLo(
  supabase: Client, soDonHang: string, danhMuc: Awaited<ReturnType<typeof layDanhMuc>>,
  nhaCungCap?: { id: string; ten: string }[], doiTac?: { id: string; ten: string }[],
) {
  const { data: order, error } = await supabase.from("don_hang").select(
    "id, so_don_hang, ngay_len_don, gia, hien_truong_phu_trach_id, chung_tu_phu_trach_id, so_bl_bk, thong_tin_tau, so_luong, so_kg, so_kien, loai_kich_co, don_hang_container(so_cont), khach_hang:khach_hang_id(ten_day_du, ten_viet_tat), hang_hoa:hang_hoa_id(ten), ops:hien_truong_phu_trach_id(ho_ten), cs:chung_tu_phu_trach_id(ho_ten)",
  ).eq("so_don_hang", soDonHang).maybeSingle();
  if (error) throw new Error(error.message);
  if (!order) throw new Error("Không tìm thấy đơn hàng.");

  const queries = await Promise.all([
    supabase.from("phat_sinh_chi_phi").select(PHAT_SINH_CHI_PHI_SAFE_COLS).eq("don_hang_id", order.id).neq("trang_thai", "Từ chối").order("created_at", { ascending: false }),
    supabase.from("don_thue_ngoai").select(DON_THUE_NGOAI_SAFE_COLS).eq("don_hang_id", order.id).neq("trang_thai", "Từ chối").order("created_at", { ascending: false }),
    supabase.from("chi_phi_giao_nhan").select("nhan_vien_id, thanh_tien").eq("don_hang_id", order.id).order("created_at", { ascending: false }),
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
  const rows = lapDongBangLoiNhuan(order.gia, danhMuc, chiPhi, thueNgoai, phuThu, nhaCungCap, doiTac);
  return { order, rows, chiPhi, thueNgoai, giaoNhan };
}

function one<T>(value: T | T[] | null) {
  return Array.isArray(value) ? value[0] : value;
}

export async function xuatLoiNhuanHangLoat(soDonHang: string[]) {
  const user = await getCurrentUser();
  if (!user || !["Kế toán", "Giám đốc", "Sale"].includes(user.phong_ban)) throw new Error("Bạn không có quyền xuất bảng lợi nhuận.");
  const supabase = await createClient();
  const [danhMuc, ncc, dt] = await Promise.all([
    layDanhMuc(supabase),
    supabase.from("nha_cung_cap").select("id, ten"),
    supabase.from("doi_tac_thue_ngoai").select("id, ten"),
  ]);
  if (ncc.error || dt.error) throw new Error(ncc.error?.message ?? dt.error?.message);
  return Promise.all(soDonHang.map(async (ma) => {
    try {
      const { order, rows, chiPhi, thueNgoai, giaoNhan } = await layLo(supabase, ma, danhMuc, ncc.data ?? [], dt.data ?? []);
      const ops = one(order.ops)?.ho_ten;
      const khachHang = one(order.khach_hang);
      let tamUng = 0;
      if (order.hien_truong_phu_trach_id) {
        const { data, error } = await supabase.from("tam_ung_giai_chi").select("so_tien").eq("don_hang_id", order.id)
          .eq("nhan_vien_id", order.hien_truong_phu_trach_id).eq("trang_thai", "Đã duyệt").or("loai.eq.Tạm ứng,bu_chi_vuot.eq.true");
        if (error) throw new Error(error.message);
        tamUng = (data ?? []).reduce((sum, r) => sum + (r.so_tien ?? 0), 0);
      }
      const bang: BangLoiNhuan = { soDonHang: order.so_don_hang, khachHang: khachHang?.ten_viet_tat || khachHang?.ten_day_du || "",
        hangHoa: one(order.hang_hoa)?.ten, ops, cs: one(order.cs)?.ho_ten, giaoNhan: ops, tamUng, rows,
        soBill: order.so_bl_bk ?? undefined,
        thongTinTau: order.thong_tin_tau,
        ...thongTinHangBangLoiNhuan(order.loai_kich_co, order.so_kg, order.so_kien, order.so_luong, order.don_hang_container ?? []),
        ...tongGiaoNhanBangLoiNhuan(order.hien_truong_phu_trach_id, order.chung_tu_phu_trach_id, [...chiPhi, ...thueNgoai], giaoNhan) };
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
          donHangId: order.id, ngayLenDon: order.ngay_len_don, nguoiNhapId: user.id, opsId: order.hien_truong_phu_trach_id, loaiChiPhi: danhMuc, dongHienCo,
        }, rows);
      } else {
        await kiemTraNhapBangLoiNhuan(supabase, order.id, dongHienCo, rows);
        const doiTac = await doiChieuNguoiTra(supabase, rows, order.hien_truong_phu_trach_id);
        return { ma, error: "", doiTac: [...doiTac].map(([code, record]) => ({ code, ten: record.ten })) };
      }
      return { ma, error: "" };
    } catch (error) {
      return { ma, error: error instanceof Error ? error.message : "Không xử lý được lô." };
    }
  }));
}
