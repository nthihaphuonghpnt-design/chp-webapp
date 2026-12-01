import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { canManageDonHang } from "@/lib/permissions";
import DonHangForm from "@/components/don-hang/DonHangForm";
import type { DonHang } from "@/types/database";

export default async function DonHangSuaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const user = await getCurrentUser();

  // O "Khach xuat HD dich vu" chi hien khi da chay migration 0129.
  const { error: chuaCoCotDichVu } = await supabase.from("don_hang").select("khach_hang_dich_vu_id").limit(1);

  if (!canManageDonHang(user?.phong_ban)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-10 text-center">
        <p className="text-slate-600">Bạn không có quyền sửa đơn hàng.</p>
      </div>
    );
  }

  const [{ data: phongBanSale }, { data: phongBanHienTruong }, { data: phongBanChungTu }] = await Promise.all([
    supabase.from("phong_ban").select("id").eq("ten", "Sale").single(),
    supabase.from("phong_ban").select("id").eq("ten", "Hiện trường").single(),
    supabase.from("phong_ban").select("id").eq("ten", "Chứng từ").single(),
  ]);

  const [
    { data: order },
    { data: khachHang },
    { data: nhomKhachHang },
    { data: loaiContainer },
    { data: hangHoa },
    { data: diaDiem },
    { data: saleList },
    { data: hienTruongList },
    { data: chungTuList },
  ] = await Promise.all([
    supabase.from("don_hang").select("*").eq("id", id).single(),
    supabase
      .from("khach_hang")
      .select("id, ten_day_du, ten_viet_tat, nhom_khach_hang_id, nhom_khach_hang:nhom_khach_hang_id(ten)")
      .eq("dang_hoat_dong", true)
      .order("ten_day_du"),
    supabase.from("nhom_khach_hang").select("*").eq("dang_hoat_dong", true).order("ten"),
    supabase.from("loai_container").select("id, ten").eq("dang_hoat_dong", true).order("ten"),
    supabase.from("hang_hoa").select("id, ten").eq("dang_hoat_dong", true).order("ten"),
    supabase.from("dia_diem").select("id, ten, ma_dia_diem, dia_chi, khu_vuc").eq("dang_hoat_dong", true).order("ten"),
    supabase
      .from("nhan_vien")
      .select("id, ten:ho_ten")
      .eq("phong_ban_id", phongBanSale?.id ?? "")
      .eq("dang_lam_viec", true)
      .order("ho_ten"),
    supabase
      .from("nhan_vien")
      .select("id, ten:ho_ten")
      .eq("phong_ban_id", phongBanHienTruong?.id ?? "")
      .eq("dang_lam_viec", true)
      .order("ho_ten"),
    supabase
      .from("nhan_vien")
      .select("id, ten:ho_ten")
      .eq("phong_ban_id", phongBanChungTu?.id ?? "")
      .eq("dang_lam_viec", true)
      .order("ho_ten"),
  ]);

  if (!order) notFound();

  return (
    <div className="mx-auto w-[min(94%,1600px)] px-4 py-6">
      <h1 className="mb-4 text-xl font-semibold text-slate-900">Sửa đơn hàng {order.so_don_hang}</h1>
      <DonHangForm
        initial={order as DonHang}
        masterData={{
          khachHang: (khachHang ?? []).map((k) => {
            const nhom = Array.isArray(k.nhom_khach_hang) ? k.nhom_khach_hang[0] : k.nhom_khach_hang;
            return { id: k.id, ten_day_du: k.ten_day_du, ten_viet_tat: k.ten_viet_tat, nhom_khach_hang_id: k.nhom_khach_hang_id, nhom_khach_hang_ten: nhom?.ten ?? null };
          }),
          nhomKhachHang: nhomKhachHang ?? [],
          coKhachDichVu: !chuaCoCotDichVu,
          loaiContainer: loaiContainer ?? [],
          hangHoa: hangHoa ?? [],
          diaDiem: diaDiem ?? [],
          saleList: saleList ?? [],
          hienTruongList: hienTruongList ?? [],
          chungTuList: chungTuList ?? [],
        }}
        currentUserId={user?.id}
        currentPhongBan={user?.phong_ban}
      />
    </div>
  );
}
