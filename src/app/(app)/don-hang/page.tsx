import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth";
import { canManageDonHang } from "@/lib/permissions";
import DonHangList from "@/components/don-hang/DonHangList";
import DonHangExcelTools from "@/components/don-hang/DonHangExcelTools";
import ChiPhiPhatSinhBulkExcelTools from "@/components/don-hang/ChiPhiPhatSinhBulkExcelTools";

export default async function DonHangPage() {
  const supabase = await createClient();
  const user = await getCurrentUser();

  const [{ data: phongBanSale }, { data: phongBanHienTruong }, { data: phongBanChungTu }] = await Promise.all([
    supabase.from("phong_ban").select("id").eq("ten", "Sale").single(),
    supabase.from("phong_ban").select("id").eq("ten", "Hiện trường").single(),
    supabase.from("phong_ban").select("id").eq("ten", "Chứng từ").single(),
  ]);

  const [
    { data: rows },
    { data: khachHang },
    { data: loaiContainer },
    { data: hangHoa },
    { data: diaDiem },
    { data: saleList },
    { data: hienTruongList },
    { data: chungTuList },
    { data: loaiChiPhi },
  ] = await Promise.all([
    supabase
      .from("don_hang")
      .select(
        "*, khach_hang:khach_hang_id(ten_day_du, ten_viet_tat), hang_hoa:hang_hoa_id(ten), noi_lay:noi_lay_cont_hang_id(ten), noi_dong:noi_dong_giao_id(ten), noi_ha:noi_ha_tra_rong_id(ten), don_hang_container(so_cont), sale_phu_trach:sale_phu_trach_id(ho_ten), hien_truong_phu_trach:hien_truong_phu_trach_id(ho_ten), chung_tu_phu_trach:chung_tu_phu_trach_id(ho_ten)"
      )
      .order("created_at", { ascending: false }),
    supabase.from("khach_hang").select("id, ten_day_du, ten_viet_tat").eq("dang_hoat_dong", true).order("ten_day_du"),
    supabase.from("loai_container").select("id, ten").eq("dang_hoat_dong", true).order("ten"),
    supabase.from("hang_hoa").select("id, ten").eq("dang_hoat_dong", true).order("ten"),
    supabase.from("dia_diem").select("id, ten").eq("dang_hoat_dong", true).order("ten"),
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
    supabase.from("loai_chi_phi").select("id, ten").eq("dang_hoat_dong", true).order("ten"),
  ]);

  const canCreate = canManageDonHang(user?.phong_ban);

  // Danh dau don da co chi phi nhung chua co to khai/container. Lay theo trang
  // 1000 dong de khong bi cat ngam.
  async function donHangIdCuaBang(bang: "phat_sinh_chi_phi" | "to_khai_hai_quan") {
    const ids = new Set<string>();
    for (let tu = 0; ; tu += 1000) {
      const { data, error } = await supabase.from(bang).select("don_hang_id").order("id").range(tu, tu + 999);
      if (error) return null;
      for (const r of data ?? []) if (r.don_hang_id) ids.add(r.don_hang_id);
      if ((data ?? []).length < 1000) return ids;
    }
  }
  // Chi cac phong thay duoc TOAN BO chi phi/to khai moi danh dau (tranh bao sai do RLS).
  const [coChiPhi, coToKhai] = ["Kế toán", "Giám đốc"].includes(user?.phong_ban ?? "")
    ? await Promise.all([donHangIdCuaBang("phat_sinh_chi_phi"), donHangIdCuaBang("to_khai_hai_quan")])
    : [null, null];
  const thieuDuLieuCua = (r: { id: string; loai_kich_co: string | null; don_hang_container: unknown }) => {
    if (!coChiPhi || !coToKhai || !coChiPhi.has(r.id)) return "";
    return [
      r.loai_kich_co !== "Hàng lẻ" && ((r.don_hang_container ?? []) as unknown[]).length === 0 ? "cont" : null,
      !coToKhai.has(r.id) ? "tờ khai" : null,
    ]
      .filter(Boolean)
      .join(", ");
  };

  const exportRows = (rows ?? []).map((r) => {
    const one = <T,>(v: T | T[] | null) => (Array.isArray(v) ? v[0] : v);
    const kh = one(r.khach_hang) as { ten_day_du: string; ten_viet_tat: string | null } | null;
    const containers = (r.don_hang_container ?? []) as { so_cont: string | null }[];
    return {
      ...r,
      khach_hang_label: kh?.ten_viet_tat || kh?.ten_day_du || "",
      hang_hoa_label: one(r.hang_hoa as unknown as { ten: string }[] | { ten: string } | null)?.ten ?? "",
      noi_lay_cont_hang_label: one(r.noi_lay as unknown as { ten: string }[] | { ten: string } | null)?.ten ?? "",
      noi_dong_giao_label: one(r.noi_dong as unknown as { ten: string }[] | { ten: string } | null)?.ten ?? "",
      noi_ha_tra_rong_label: one(r.noi_ha as unknown as { ten: string }[] | { ten: string } | null)?.ten ?? "",
      so_cont_label: containers.map((c) => c.so_cont).filter(Boolean).join(", "),
      sale_phu_trach_label: one(r.sale_phu_trach as unknown as { ho_ten: string }[] | { ho_ten: string } | null)?.ho_ten ?? "",
      hien_truong_phu_trach_label: one(r.hien_truong_phu_trach as unknown as { ho_ten: string }[] | { ho_ten: string } | null)?.ho_ten ?? "",
      chung_tu_phu_trach_label: one(r.chung_tu_phu_trach as unknown as { ho_ten: string }[] | { ho_ten: string } | null)?.ho_ten ?? "",
    };
  });

  return (
    <div className="mx-auto w-[min(94%,1600px)] px-4 py-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Đơn hàng</h1>
        {canCreate && (
          <Link
            href="/don-hang/moi"
            className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm active:bg-blue-700"
          >
            + Nhập lô hàng mới
          </Link>
        )}
      </div>

      <DonHangList
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        initialRows={(rows ?? []).map((r) => ({ ...r, thieu_du_lieu: thieuDuLieuCua(r) })) as any[]}
        khachHangList={khachHang ?? []}
        saleList={saleList ?? []}
        hienTruongList={hienTruongList ?? []}
        excelTools={<>
            <DonHangExcelTools
              rows={exportRows}
              masterData={{
                khachHang: khachHang ?? [],
                loaiContainer: loaiContainer ?? [],
                hangHoa: hangHoa ?? [],
                diaDiem: diaDiem ?? [],
                saleList: saleList ?? [],
                hienTruongList: hienTruongList ?? [],
                chungTuList: chungTuList ?? [],
              }}
              canImport={canCreate}
            />

            <ChiPhiPhatSinhBulkExcelTools
              donHangList={(rows ?? []).map((r) => ({ id: r.id, so_don_hang: r.so_don_hang, ngay_len_don: r.ngay_len_don }))}
              loaiChiPhiList={loaiChiPhi ?? []}
              canImport={user?.phong_ban === "Kế toán" || user?.phong_ban === "Giám đốc"}
            />
          </>}
        canExportProfit={["Kế toán", "Giám đốc", "Sale"].includes(user?.phong_ban ?? "")}
        canImportProfit={user?.phong_ban === "Kế toán"}
        canBulkAssign={canCreate || user?.phong_ban === "Kế toán"}
      />
    </div>
  );
}
