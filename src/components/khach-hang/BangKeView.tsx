"use client";

import { Fragment, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import SearchableSelect from "@/components/common/SearchableSelect";
import ConfirmDialog from "@/components/common/ConfirmDialog";
import { xuatExcelKeO, CONG_TY_HEADER_LINES, taiLogoCongTy, type ExcelColumn } from "@/lib/excel";
import { PHAT_SINH_CHI_PHI_SAFE_COLS, DON_THUE_NGOAI_SAFE_COLS } from "@/lib/giaBan";

interface KhachHang {
  id: string;
  ten_day_du: string;
  ten_viet_tat: string | null;
  nhom_khach_hang_ten?: string | null;
}
/** Kem ten nhom (vd Apple Trans) de chon dung phap nhan, tranh nham giua cac cong ty con cung nhom. */
function khOptionLabel(k: KhachHang) {
  const ten = k.ten_viet_tat || k.ten_day_du;
  return k.nhom_khach_hang_ten ? `${ten} — (${k.nhom_khach_hang_ten})` : ten;
}
interface KhachHangChiTiet {
  id: string;
  ten_day_du: string;
  ten_viet_tat: string | null;
  dia_chi: string | null;
  ma_so_thue: string | null;
  nguoi_lien_he: string | null;
  dien_thoai: string | null;
  email: string | null;
}
interface DonHangOpt {
  id: string;
  so_don_hang: string;
  ngay_len_don: string;
  ngay_van_chuyen: string | null;
  loai_don_hang: string | null;
  loai_kich_co: string | null;
  dvt: string | null;
  so_luong: number | null;
  so_bl_bk: string | null;
  so_lo: string | null;
  hang_hoa: { ten: string } | { ten: string }[] | null;
  bien_so: string[];
  so_to_khai: string[];
  so_cont: string[];
  /** So hoa don DA co cho don nay (qua hoa_don_don_hang) — co the van con dong
   * chua gan hoa_don_id rieng (vd hoa don tao tu wizard "Them hoa don" khong
   * chon tung dong), nen KHONG dung de loai don khoi bang, chi de canh bao
   * tranh xuat trung (P1 muc 4). */
  hoa_don_hien_co: string[];
  khach_dich_vu?: { id: string; ten: string };
}

interface ChiPhiRow {
  id: string;
  don_hang_id: string;
  so_tien_da_chi: number | null;
  gia_ban_sell: number | null;
  vat_percent: number | null;
  chi_ho: boolean;
  so_chung_tu_goc: string | null;
  trang_thai: string;
  ngay_phat_sinh: string;
  don_hang: { so_don_hang: string } | { so_don_hang: string }[] | null;
  loai_chi_phi: { ten: string } | { ten: string }[] | null;
}
interface PhuThuRow {
  id: string;
  don_hang_id: string;
  loai_phu_thu: string | null;
  thanh_tien: number | null;
  created_at: string;
  don_hang: { so_don_hang: string } | { so_don_hang: string }[] | null;
}
interface ThueNgoaiRow {
  id: string;
  don_hang_id: string;
  loai_dich_vu_thue: string | null;
  gia_ban_sell: number | null;
  so_tien_da_chi: number | null;
  chi_ho: boolean;
  trang_thai: string;
  ngay_thue: string;
  don_hang: { so_don_hang: string } | { so_don_hang: string }[] | null;
}

function one<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? v[0] ?? null : v;
}

/** Bo cac muc khong co gia tri, gop toi da `soMoiDong` muc "Nhan: gia_tri" moi dong. */
function gopDongThongTin(muc: { nhan: string; gia_tri: string | null | undefined }[], soMoiDong: number): string[] {
  const conLai = muc.filter((m) => m.gia_tri && m.gia_tri.trim().length > 0).map((m) => `${m.nhan}: ${m.gia_tri}`);
  const dong: string[] = [];
  for (let i = 0; i < conLai.length; i += soMoiDong) {
    dong.push(conLai.slice(i, i + soMoiDong).join("    ·    "));
  }
  return dong;
}

export default function BangKeView({
  khachHangList,
  khachHangIdChon,
  khachHangChiTiet,
  donHangList,
  chiPhiRows: initialChiPhi,
  phuThuRows: initialPhuThu,
  thueNgoaiRows: initialThueNgoai,
  donHangChonSan = "",
  tongHopChuaXuatHD = [],
}: {
  donHangChonSan?: string;
  khachHangList: KhachHang[];
  khachHangIdChon: string;
  khachHangChiTiet: KhachHangChiTiet | null;
  donHangList: DonHangOpt[];
  chiPhiRows: ChiPhiRow[];
  phuThuRows: PhuThuRow[];
  thueNgoaiRows: ThueNgoaiRow[];
  tongHopChuaXuatHD?: { khachHangId: string; ten: string; soTien: number }[];
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [chiPhiRowsAll, setChiPhiRows] = useState<ChiPhiRow[]>(initialChiPhi);
  const [phuThuRowsAll] = useState<PhuThuRow[]>(initialPhuThu);
  const [thueNgoaiRowsAll, setThueNgoaiRows] = useState<ThueNgoaiRow[]>(initialThueNgoai);
  const [donHangFilter, setDonHangFilter] = useState(donHangChonSan);
  const [vatPercent, setVatPercent] = useState("");
  const [soHoaDon, setSoHoaDon] = useState("");
  const [dangXuat, setDangXuat] = useState(false);
  // P1 muc 4 (2026-11-26): mac dinh chi hien 6 thang gan nhat khi xem "Tat ca
  // don hang" — tranh liet ke ca dong tu 2025 nhu bao cao (vd Sao May 126
  // dong). Khi da chon 1 don cu the thi bo loc ngay (xem het dong cua don do,
  // bat ke cu bao nhieu — ke toan dang muon xem rieng 1 don thi can thay het).
  function macDinhTuNgay() {
    const d = new Date();
    d.setMonth(d.getMonth() - 6);
    return d.toISOString().slice(0, 10);
  }
  const [tuNgay, setTuNgay] = useState(macDinhTuNgay());
  const [denNgay, setDenNgay] = useState(() => new Date().toISOString().slice(0, 10));
  const locNgayDangBat = !donHangFilter;

  const [anDonDaCoHd, setAnDonDaCoHd] = useState(true);
  const donDaCoHd = new Set(donHangList.filter((d) => d.hoa_don_hien_co.length > 0).map((d) => d.id));
  // Chon 1 don cu the thi luon hien du dong cua don do.
  const hienDon = (donHangId: string) => (donHangFilter ? donHangId === donHangFilter : !anDonDaCoHd || !donDaCoHd.has(donHangId));
  const chiPhiRows = chiPhiRowsAll.filter(
    (r) => hienDon(r.don_hang_id) && (!locNgayDangBat || (r.ngay_phat_sinh >= tuNgay && r.ngay_phat_sinh <= denNgay)),
  );
  const phuThuRows = phuThuRowsAll.filter(
    (r) => hienDon(r.don_hang_id) && (!locNgayDangBat || (r.created_at.slice(0, 10) >= tuNgay && r.created_at.slice(0, 10) <= denNgay)),
  );
  const thueNgoaiRows = thueNgoaiRowsAll.filter(
    (r) => hienDon(r.don_hang_id) && (!locNgayDangBat || (r.ngay_thue >= tuNgay && r.ngay_thue <= denNgay)),
  );
  const soDonBiAn = new Set(
    [...chiPhiRowsAll, ...phuThuRowsAll, ...thueNgoaiRowsAll].map((r) => r.don_hang_id).filter((id) => donDaCoHd.has(id)),
  ).size;
  const soDongNgoaiKhoangNgay = locNgayDangBat
    ? chiPhiRowsAll.filter((r) => r.ngay_phat_sinh < tuNgay || r.ngay_phat_sinh > denNgay).length +
      phuThuRowsAll.filter((r) => r.created_at.slice(0, 10) < tuNgay || r.created_at.slice(0, 10) > denNgay).length +
      thueNgoaiRowsAll.filter((r) => r.ngay_thue < tuNgay || r.ngay_thue > denNgay).length
    : 0;

  const [chonChiPhi, setChonChiPhi] = useState<Set<string>>(new Set(initialChiPhi.map((r) => r.id)));
  const [chonPhuThu, setChonPhuThu] = useState<Set<string>>(new Set(initialPhuThu.map((r) => r.id)));
  const [chonThueNgoai, setChonThueNgoai] = useState<Set<string>>(new Set(initialThueNgoai.map((r) => r.id)));

  const khOptions = khachHangList.map((k) => ({ value: k.id, label: khOptionLabel(k) }));
  const donHangOptions = donHangList.map((d) => ({
    value: d.id,
    label: `${d.so_don_hang} · ${d.ngay_len_don}${d.loai_kich_co ? ` · ${d.so_luong ?? 1}x${d.loai_kich_co}` : ""}`,
  }));
  const donHangChon = donHangList.find((d) => d.id === donHangFilter) ?? null;
  const donHangMap = useMemo(() => new Map(donHangList.map((d) => [d.id, d])), [donHangList]);

  function chonKhachHang(id: string) {
    const params = new URLSearchParams();
    if (id) params.set("khach_hang", id);
    router.push(`/khach-hang/bang-ke?${params.toString()}`);
  }

  // gia_ban_sell khong con doc lai truc tiep duoc tu 0061 — select() chi lay
  // cac cot an toan, roi ghep lai gia_ban_sell tu chinh dong cu (khong doi
  // trong 2 thao tac nay) thay vi goi RPC round-trip.
  // Dong "Da duyet" bi khoa boi enforce_*_update (0104): sua bat ky cot nao
  // (ke ca chi_ho) deu can ly_do_sua_gan_nhat, khong thi DB tu choi im lim
  // (chi bao qua error.message, de sot mat neu khong hoi truoc) — hoi ngay
  // tai day, dung y het pattern da dung o luuSua cua ChiPhiGopSection.tsx.
  // window.prompt() khong duoc trinh duyet nhung ho tro (xem HoaDonView.tsx
  // muc 5e) — thay bang 1 ConfirmDialog dung chung, goi tiep tuc (callback)
  // voi lyDo sau khi nguoi dung xac nhan, thay vi tra ve dong bo nhu truoc.
  const [choLyDoTruocKhiSua, setChoLyDoTruocKhiSua] = useState<{ nhan: string; tiepTuc: (lyDo: string | null) => void } | null>(null);

  function suaCoLyDoNeuDaDuyet(trangThai: string, nhan: string, tiepTuc: (lyDo: string | null) => void) {
    if (trangThai !== "Đã duyệt") {
      tiepTuc(null);
      return;
    }
    setChoLyDoTruocKhiSua({ nhan, tiepTuc });
  }

  function toggleChiHo(row: ChiPhiRow) {
    suaCoLyDoNeuDaDuyet(row.trang_thai, "Chi phí phát sinh", async (lyDo) => {
      const { data, error } = await supabase
        .from("phat_sinh_chi_phi")
        .update({ chi_ho: !row.chi_ho, noi_bo: row.chi_ho, ...(lyDo ? { ly_do_sua_gan_nhat: lyDo } : {}) })
        .eq("id", row.id)
        .select(`${PHAT_SINH_CHI_PHI_SAFE_COLS}, don_hang:don_hang_id(so_don_hang), loai_chi_phi:loai_chi_phi_id(ten)`)
        .single();
      if (!error && data) {
        const rowDayDu = { ...data, gia_ban_sell: row.gia_ban_sell } as ChiPhiRow;
        setChiPhiRows((prev) => prev.map((r) => (r.id === row.id ? rowDayDu : r)));
      } else if (error) {
        window.alert(error.message);
      }
    });
  }

  function toggleThueNgoaiChiHo(row: ThueNgoaiRow) {
    suaCoLyDoNeuDaDuyet(row.trang_thai, "Thuê ngoài", async (lyDo) => {
      const { data, error } = await supabase
        .from("don_thue_ngoai")
        .update({ chi_ho: !row.chi_ho, ...(lyDo ? { ly_do_sua_gan_nhat: lyDo } : {}) })
        .eq("id", row.id)
        .select(`${DON_THUE_NGOAI_SAFE_COLS}, don_hang:don_hang_id(so_don_hang)`)
        .single();
      if (!error && data) {
        const rowDayDu = { ...data, gia_ban_sell: row.gia_ban_sell } as ThueNgoaiRow;
        setThueNgoaiRows((prev) => prev.map((r) => (r.id === row.id ? rowDayDu : r)));
      } else if (error) {
        window.alert(error.message);
      }
    });
  }

  function handleCapNhatVat(chiPhiId: string, vatMoi: string) {
    const so = vatMoi.trim() === "" ? null : Number(vatMoi);
    if (so !== null && Number.isNaN(so)) return;
    const rowCu = chiPhiRowsAll.find((r) => r.id === chiPhiId);
    // Ghi lai lich su khi sua dong "Da duyet" — cung quy tac voi
    // ChiPhiGopSection.tsx (enforce_phat_sinh_chi_phi_update, 0104): moi lan
    // sua dong da duyet deu phai co ly do, khong thi DB tu choi.
    suaCoLyDoNeuDaDuyet(rowCu?.trang_thai ?? "", "VAT %", async (lyDo) => {
      const { data, error } = await supabase
        .from("phat_sinh_chi_phi")
        .update({ vat_percent: so, ...(lyDo ? { ly_do_sua_gan_nhat: lyDo } : {}) })
        .eq("id", chiPhiId)
        .select(`${PHAT_SINH_CHI_PHI_SAFE_COLS}, don_hang:don_hang_id(so_don_hang), loai_chi_phi:loai_chi_phi_id(ten)`)
        .single();
      if (!error && data) {
        const rowDayDu = { ...data, gia_ban_sell: rowCu?.gia_ban_sell ?? null } as ChiPhiRow;
        setChiPhiRows((prev) => prev.map((r) => (r.id === chiPhiId ? rowDayDu : r)));
      } else if (error) {
        window.alert(error.message);
      }
    });
  }

  function toggle(set: Set<string>, id: string, setter: (s: Set<string>) => void) {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setter(next);
  }

  const dongChiHo = chiPhiRows.filter((r) => r.chi_ho);
  const dongGiaBan = chiPhiRows.filter((r) => !r.chi_ho);
  // Thue ngoai gio da co chi_ho (them theo yeu cau Bao Dung 2026-09-21) —
  // tach dung 2 nhom giong het Chi phi phat sinh: dong Chi ho khong tinh VAT,
  // khong tinh vao "Doanh thu chiu VAT", gom rieng vao tongChiHo.
  const thueNgoaiChiHo = thueNgoaiRows.filter((r) => r.chi_ho);
  const thueNgoaiGiaBan = thueNgoaiRows.filter((r) => !r.chi_ho);

  const tongChiHo =
    dongChiHo.filter((r) => chonChiPhi.has(r.id)).reduce((s, r) => s + (r.so_tien_da_chi ?? 0), 0) +
    thueNgoaiChiHo.filter((r) => chonThueNgoai.has(r.id)).reduce((s, r) => s + (r.so_tien_da_chi ?? 0), 0);
  const tongGiaBanChiPhi = dongGiaBan.filter((r) => chonChiPhi.has(r.id)).reduce((s, r) => s + (r.gia_ban_sell ?? 0), 0);
  const tongPhuThu = phuThuRows.filter((r) => chonPhuThu.has(r.id)).reduce((s, r) => s + (r.thanh_tien ?? 0), 0);
  const tongThueNgoai = thueNgoaiGiaBan.filter((r) => chonThueNgoai.has(r.id)).reduce((s, r) => s + (r.gia_ban_sell ?? 0), 0);
  const tongTruocThue = tongGiaBanChiPhi + tongPhuThu + tongThueNgoai;
  // Cong don VAT tung dong (giong het cach tinh o bang "Bang ke chi tiet" phia
  // tren), thay vi ap 1 ty le chung cho ca tong — de so tien hoa don luon khop
  // voi Bang ke chi tiet du khung "VAT %" duoi day co nhap hay khong.
  const vatChungNhapTay = Number(vatPercent) || 0;
  const tienVat =
    dongGiaBan
      .filter((r) => chonChiPhi.has(r.id))
      .reduce((s, r) => s + Math.round(((r.gia_ban_sell ?? 0) * (vatChungNhapTay || r.vat_percent || 0)) / 100), 0) +
    phuThuRows.filter((r) => chonPhuThu.has(r.id)).reduce((s, r) => s + Math.round(((r.thanh_tien ?? 0) * vatChungNhapTay) / 100), 0) +
    // don_thue_ngoai chua co cot vat_percent rieng tung dong (giong phu_thu) —
    // chi ap dung VAT% chung o khung "Tao hoa don"; dong Chi ho khong tinh VAT.
    thueNgoaiGiaBan.filter((r) => chonThueNgoai.has(r.id)).reduce((s, r) => s + Math.round(((r.gia_ban_sell ?? 0) * vatChungNhapTay) / 100), 0);

  const chiTietBangKe = useMemo(() => {
    const vat = Number(vatPercent) || 0;
    const rows: {
      id: string;
      loai: "chi_phi" | "phu_thu" | "thue_ngoai";
      dienGiai: string;
      donHangId: string;
      donHang: string;
      donGia: number;
      soLuong: number;
      thanhTien: number;
      vatPercent: number;
      tienVat: number;
      tongSauVat: number;
      ghiChu: string;
      coTheSuaVat: boolean;
    }[] = [];
    for (const r of chiPhiRows) {
      const soTien = r.chi_ho ? r.so_tien_da_chi ?? 0 : r.gia_ban_sell ?? 0;
      // Ưu tiên VAT% nhập tay ở khung "Tạo hóa đơn" (áp cho cả bảng); nếu chưa nhập,
      // dùng VAT% đã lưu sẵn theo từng dòng chi phí lúc tạo ở Đơn hàng.
      const vatDong = r.chi_ho ? 0 : vat || r.vat_percent || 0;
      const tienVatDong = r.chi_ho ? 0 : Math.round((soTien * vatDong) / 100);
      rows.push({
        id: r.id,
        loai: "chi_phi",
        dienGiai: one(r.loai_chi_phi)?.ten ?? "—",
        donHangId: r.don_hang_id,
        donHang: one(r.don_hang)?.so_don_hang ?? "—",
        donGia: soTien,
        soLuong: 1,
        thanhTien: soTien,
        vatPercent: vatDong,
        tienVat: tienVatDong,
        tongSauVat: soTien + tienVatDong,
        ghiChu: r.chi_ho ? "Chi hộ" : "Xuất HĐ",
        // Sua VAT ngay tai day chi co y nghia khi chua nhap VAT% chung o khung
        // Tao hoa don (vi VAT% chung se ghi de len het, sua tung dong luc do
        // se khong thay doi gi tren man hinh).
        coTheSuaVat: !r.chi_ho && !vat,
      });
    }
    for (const r of phuThuRows) {
      const soTien = r.thanh_tien ?? 0;
      const tienVatDong = Math.round((soTien * vat) / 100);
      rows.push({
        id: r.id,
        loai: "phu_thu",
        dienGiai: `Phụ thu: ${r.loai_phu_thu ?? "—"}`,
        donHangId: r.don_hang_id,
        donHang: one(r.don_hang)?.so_don_hang ?? "—",
        donGia: soTien,
        soLuong: 1,
        thanhTien: soTien,
        vatPercent: vat,
        tienVat: tienVatDong,
        tongSauVat: soTien + tienVatDong,
        ghiChu: "Xuất HĐ (Phụ thu)",
        coTheSuaVat: false, // phu_thu chua co cot vat_percent rieng trong DB
      });
    }
    for (const r of thueNgoaiRows) {
      const soTien = r.chi_ho ? r.so_tien_da_chi ?? 0 : r.gia_ban_sell ?? 0;
      const vatDong = r.chi_ho ? 0 : vat;
      const tienVatDong = r.chi_ho ? 0 : Math.round((soTien * vatDong) / 100);
      rows.push({
        id: r.id,
        loai: "thue_ngoai",
        dienGiai: `Thuê ngoài: ${r.loai_dich_vu_thue ?? "—"}`,
        donHangId: r.don_hang_id,
        donHang: one(r.don_hang)?.so_don_hang ?? "—",
        donGia: soTien,
        soLuong: 1,
        thanhTien: soTien,
        vatPercent: vatDong,
        tienVat: tienVatDong,
        tongSauVat: soTien + tienVatDong,
        ghiChu: r.chi_ho ? "Chi hộ" : "Xuất HĐ (Thuê ngoài)",
        // don_thue_ngoai chua co cot vat_percent rieng trong DB (giong phu_thu).
        coTheSuaVat: false,
      });
    }
    // Xem "Tat ca don hang" (P1 muc 4): nhom theo don hang truoc (sap xep theo
    // so don hang) de co the hien tong tung don + banner don da co hoa don;
    // trong tung nhom van giu Chi ho truoc, Xuat HD sau nhu cu.
    if (donHangFilter) {
      rows.sort((a, b) => (a.ghiChu === "Chi hộ" ? 0 : 1) - (b.ghiChu === "Chi hộ" ? 0 : 1));
    } else {
      rows.sort((a, b) => a.donHang.localeCompare(b.donHang) || (a.ghiChu === "Chi hộ" ? 0 : 1) - (b.ghiChu === "Chi hộ" ? 0 : 1));
    }
    return rows;
  }, [chiPhiRows, phuThuRows, thueNgoaiRows, vatPercent, donHangFilter]);

  // Nhom theo don hang khi xem "Tat ca don hang" (P1 muc 4) — moi nhom co
  // tong rieng + banner neu don DA CO hoa don khac (tranh xuat trung, muc 5b).
  const nhomTheoDon = useMemo(() => {
    if (donHangFilter) return null;
    const map = new Map<
      string,
      { donHangId: string; donHang: string; hoaDonHienCo: string[]; rows: typeof chiTietBangKe }
    >();
    for (const r of chiTietBangKe) {
      if (!map.has(r.donHangId)) {
        map.set(r.donHangId, { donHangId: r.donHangId, donHang: r.donHang, hoaDonHienCo: donHangMap.get(r.donHangId)?.hoa_don_hien_co ?? [], rows: [] });
      }
      map.get(r.donHangId)!.rows.push(r);
    }
    return Array.from(map.values());
  }, [chiTietBangKe, donHangFilter, donHangMap]);

  async function handleXuatExcelBangKe() {
    const khTen = khachHangList.find((k) => k.id === khachHangIdChon);

    const columns: ExcelColumn[] = [
      { header: "No", key: "no", width: 5 },
      { header: "Charge Descriptions", key: "dienGiai", width: 32 },
      { header: "Đơn hàng", key: "donHang", width: 16 },
      { header: "Đơn giá", key: "donGia", width: 14, numFmt: "#,##0" },
      { header: "SL", key: "sl", width: 6 },
      { header: "Total (trước VAT)", key: "total", width: 16, numFmt: "#,##0" },
      { header: "VAT (%)", key: "vat", width: 8 },
      { header: "Tiền VAT", key: "tienVat", width: 14, numFmt: "#,##0" },
      { header: "Total (sau VAT)", key: "tongSauVat", width: 16, numFmt: "#,##0" },
      { header: "Ghi chú", key: "ghiChu", width: 14 },
    ];

    const rows = chiTietBangKe.map((r, i) => [
      i + 1,
      r.dienGiai,
      donHangMap.get(r.donHangId)?.so_don_hang ?? "—",
      r.donGia,
      r.soLuong,
      r.thanhTien,
      r.vatPercent || "",
      r.tienVat || "",
      r.tongSauVat,
      r.ghiChu,
    ]);

    const totalRow = [
      "",
      "TỔNG CỘNG",
      "",
      "",
      "",
      chiTietBangKe.reduce((s, r) => s + r.thanhTien, 0),
      "",
      chiTietBangKe.reduce((s, r) => s + r.tienVat, 0),
      chiTietBangKe.reduce((s, r) => s + r.tongSauVat, 0),
      "",
    ];

    // Dong "Don hang" o khung thong tin chung: 1 don duoc chon thi ghi ro so + ngay,
    // con xem gop nhieu don thi liet ke danh sach so don hang lien quan.
    const donHangLienQuan = donHangChon
      ? `Đơn hàng: ${donHangChon.so_don_hang}  ·  Ngày lên đơn: ${donHangChon.ngay_len_don}`
      : (() => {
          const soDon = Array.from(new Set(chiTietBangKe.map((r) => donHangMap.get(r.donHangId)?.so_don_hang).filter(Boolean)));
          return soDon.length > 0 ? `Đơn hàng: ${soDon.join(", ")}` : "";
        })();

    // Cac thong tin rieng theo don hang (chi hien khi dang xem 1 don cu the,
    // vi khi gop nhieu don thi cac gia tri nay khac nhau giua tung don). Muc
    // nao khong co du lieu thi tu an; gop toi da 3 muc / dong cho gon.
    const donHangChiTietLines = donHangChon
      ? gopDongThongTin(
          [
            { nhan: "Loại hàng", gia_tri: one(donHangChon.hang_hoa)?.ten },
            {
              nhan: "Kích cỡ / SL",
              gia_tri:
                donHangChon.loai_kich_co || donHangChon.so_luong
                  ? `${donHangChon.so_luong ?? 1}${donHangChon.dvt ? ` ${donHangChon.dvt}` : ""}${donHangChon.loai_kich_co ? ` ${donHangChon.loai_kich_co}` : ""}`
                  : null,
            },
            { nhan: "Số BL/BK", gia_tri: donHangChon.so_bl_bk },
            { nhan: "Số tờ khai", gia_tri: donHangChon.so_to_khai?.join(", ") },
            { nhan: "Số container", gia_tri: donHangChon.so_cont?.join(", ") },
            { nhan: "Biển kiểm soát", gia_tri: donHangChon.bien_so?.join(", ") },
          ],
          3
        )
      : [];

    const ten = (khTen?.ten_viet_tat || khTen?.ten_day_du || "khach-hang").replace(/[^\p{L}\p{N}]+/gu, "-");
    const donSuffix = donHangChon ? `-${donHangChon.so_don_hang}` : "";
    const logo = await taiLogoCongTy();
    await xuatExcelKeO(`bang-ke-${ten}${donSuffix}.xlsx`, {
      sheetName: "Bảng kê",
      logo: logo ? { ...logo, cols: 2 } : undefined,
      headerLines: [
        // Cot C tro di (sau logo 2 cot A-B), hang 1-5
        ...CONG_TY_HEADER_LINES,
        "", // dong 6 trang
        // Cot B tro di, tu hang 7
        { text: "DEBIT NOTE", bold: true, color: "FFDC2626", size: 16, col: 2, align: "center" },
        "", // dong 8 trang
        { text: `Khách hàng: ${khachHangChiTiet?.ten_day_du ?? khTen?.ten_day_du ?? ""}`, col: 2 },
        { text: `Địa chỉ: ${khachHangChiTiet?.dia_chi ?? ""}`, col: 2 },
        {
          text: `MST: ${khachHangChiTiet?.ma_so_thue ?? ""}    Người liên hệ: ${khachHangChiTiet?.nguoi_lien_he ?? ""}    SĐT: ${khachHangChiTiet?.dien_thoai ?? ""}`,
          col: 2,
        },
        donHangLienQuan ? { text: donHangLienQuan, col: 2 } : "",
        ...donHangChiTietLines.map((text) => ({ text, col: 2 })),
      ],
      columns,
      rows,
      totalRow,
    });
  }

  const [choXacNhanXuatHoaDon, setChoXacNhanXuatHoaDon] = useState(false);

  // Khach xuat HD dich vu khac khach dang chon (cong ty me cua nhom) -> bat
  // buoc tach 2 hoa don: dich vu cho cong ty me, chi ho cho khach dang chon.
  const dongDuocChon = [
    ...chiPhiRows.filter((r) => chonChiPhi.has(r.id)),
    ...phuThuRows.filter((r) => chonPhuThu.has(r.id)),
    ...thueNgoaiRows.filter((r) => chonThueNgoai.has(r.id)),
  ];
  const khachDichVuDaChon = Array.from(
    new Map(
      dongDuocChon
        .map((r) => donHangMap.get(r.don_hang_id)?.khach_dich_vu)
        .filter((k): k is { id: string; ten: string } => !!k)
        .map((k) => [k.id, k]),
    ).values(),
  );
  const phaiTach = donHangList.some((d) => d.khach_dich_vu && d.khach_dich_vu.id !== khachHangIdChon);
  const [loaiXuatChon, setLoaiXuatChon] = useState<"Gộp" | "Dịch vụ" | "Chi hộ" | null>(null);
  const loaiXuat = phaiTach ? (loaiXuatChon === "Chi hộ" ? "Chi hộ" : "Dịch vụ") : (loaiXuatChon ?? "Gộp");
  const khachNhanHd =
    loaiXuat === "Dịch vụ" && khachDichVuDaChon.length === 1
      ? khachDichVuDaChon[0]
      : { id: khachHangIdChon, ten: khachHangChiTiet?.ten_viet_tat || khachHangChiTiet?.ten_day_du || "" };
  const hdTruocThue = loaiXuat === "Chi hộ" ? 0 : tongTruocThue;
  const hdVat = loaiXuat === "Chi hộ" ? 0 : tienVat;
  const hdChiHo = loaiXuat === "Dịch vụ" ? 0 : tongChiHo;
  const hdTong = hdTruocThue + hdVat + hdChiHo;

  function idDeXuat() {
    const dungLoai = (chiHo: boolean) => (loaiXuat === "Gộp" ? true : loaiXuat === "Chi hộ" ? chiHo : !chiHo);
    return {
      chiPhiIds: chiPhiRows.filter((r) => chonChiPhi.has(r.id) && dungLoai(r.chi_ho)).map((r) => r.id),
      phuThuIds: phuThuRows.filter((r) => chonPhuThu.has(r.id) && dungLoai(false)).map((r) => r.id),
      thueNgoaiIds: thueNgoaiRows.filter((r) => chonThueNgoai.has(r.id) && dungLoai(r.chi_ho)).map((r) => r.id),
    };
  }

  function handleXuatHoaDon() {
    if (!khachHangIdChon) return;
    const { chiPhiIds, phuThuIds, thueNgoaiIds } = idDeXuat();
    if (chiPhiIds.length === 0 && phuThuIds.length === 0 && thueNgoaiIds.length === 0) {
      window.alert("Chưa chọn dòng nào để xuất hóa đơn.");
      return;
    }
    if (hdTong <= 0) {
      window.alert("Tổng hóa đơn phải lớn hơn 0.");
      return;
    }
    if (loaiXuat === "Dịch vụ" && khachDichVuDaChon.length > 1) {
      window.alert("Các dòng đã chọn thuộc nhiều khách xuất hóa đơn dịch vụ khác nhau — xuất riêng từng nhóm đơn.");
      return;
    }
    setChoXacNhanXuatHoaDon(true);
  }

  async function thucHienXuatHoaDon() {
    if (!khachHangIdChon) return;
    const { chiPhiIds, phuThuIds, thueNgoaiIds } = idDeXuat();

    setDangXuat(true);

    // Gop toan bo 4 buoc ghi (tao header + gan chi phi + gan phu thu + gan
    // don hang) vao 1 RPC chay trong 1 transaction — neu buoc nao fail thi
    // Postgres tu rollback TOAN BO, khong con de lai hoa don "rong"/thieu du
    // lieu ma UI van bao thanh cong (xem migration 0068).
    const { error } = await supabase.rpc("xuat_hoa_don_tu_bang_ke", {
      p_khach_hang_id: khachNhanHd.id,
      p_so_hoa_don: soHoaDon || null,
      p_ngay_xuat: new Date().toISOString().slice(0, 10),
      p_tong_tien_truoc_thue: hdTruocThue,
      p_vat_percent: loaiXuat !== "Chi hộ" && vatPercent ? Number(vatPercent) : null,
      p_tien_vat: hdVat,
      p_tien_chi_ho: hdChiHo || 0,
      p_chi_phi_ids: chiPhiIds,
      p_phu_thu_ids: phuThuIds,
      p_thue_ngoai_ids: thueNgoaiIds,
    });

    setDangXuat(false);
    if (error) {
      window.alert(error.message ?? "Lỗi tạo hóa đơn — chưa có gì được lưu.");
      return;
    }
    router.push("/khach-hang/hoa-don");
  }

  return (
    <div className="mx-auto w-[min(94%,1600px)] px-4 py-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold text-slate-900">Bảng kê chi phí khách hàng</h1>
        <Link href="/bao-cao#cong-no-theo-lo" className="text-sm font-medium text-blue-600 hover:underline">
          Xem bảng công nợ theo lô (dịch vụ + chi hộ + đã thu) →
        </Link>
      </div>

      <div className="mb-6 flex flex-wrap gap-4">
        <div className="w-full sm:w-80">
          <label className="mb-1 block text-sm font-medium text-slate-700">Khách hàng</label>
          <SearchableSelect options={khOptions} value={khachHangIdChon} onChange={chonKhachHang} placeholder="-- Chọn khách hàng --" />
        </div>
        {khachHangIdChon && (
          <div className="w-full sm:w-80">
            <label className="mb-1 block text-sm font-medium text-slate-700">Đơn hàng (tùy chọn)</label>
            <SearchableSelect
              options={donHangOptions}
              value={donHangFilter}
              onChange={setDonHangFilter}
              placeholder="-- Tất cả đơn hàng --"
            />
          </div>
        )}
        {khachHangIdChon && locNgayDangBat && (
          <>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Từ ngày</label>
              <input type="date" value={tuNgay} onChange={(e) => setTuNgay(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Đến ngày</label>
              <input type="date" value={denNgay} onChange={(e) => setDenNgay(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
            </div>
            {soDongNgoaiKhoangNgay > 0 && (
              <div className="flex items-end">
                <button
                  onClick={() => {
                    setTuNgay("0000-01-01");
                    setDenNgay("9999-12-31");
                  }}
                  className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800"
                >
                  +{soDongNgoaiKhoangNgay} dòng ngoài khoảng ngày — bấm để xem tất cả
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {khachHangIdChon && !donHangFilter && soDonBiAn > 0 && (
        <label className="mb-4 flex items-center gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2 text-sm text-amber-800">
          <input type="checkbox" checked={anDonDaCoHd} onChange={(e) => setAnDonDaCoHd(e.target.checked)} />
          Ẩn {soDonBiAn} đơn đã có hóa đơn (còn dòng chưa gắn hóa đơn — chọn riêng từng đơn hoặc bỏ tick để xem)
        </label>
      )}

      {!khachHangIdChon && (
        <div>
          <p className="mb-2 text-sm text-slate-400">Chọn khách hàng để xem bảng kê chi phí chưa xuất hóa đơn.</p>
          {tongHopChuaXuatHD.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white">
              <p className="border-b border-slate-100 px-4 py-2 text-sm font-semibold text-slate-700">
                Khách hàng còn lô chưa xuất hóa đơn ({tongHopChuaXuatHD.length})
              </p>
              <ul className="divide-y divide-slate-100">
                {tongHopChuaXuatHD.map((r) => (
                  <li key={r.khachHangId}>
                    <button
                      onClick={() => chonKhachHang(r.khachHangId)}
                      className="flex w-full items-center justify-between px-4 py-2 text-left text-sm hover:bg-slate-50"
                    >
                      <span className="text-slate-800">{r.ten}</span>
                      <span className="font-medium text-slate-900">{r.soTien.toLocaleString("en-US")}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {khachHangIdChon && (
        <>
          <div className="mb-6 rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Bảng kê chi tiết{donHangChon ? ` — Đơn ${donHangChon.so_don_hang}` : " — Tất cả đơn hàng chưa xuất hóa đơn"}
                </h2>
                {donHangChon && (
                  <p className="text-xs text-slate-500">
                    Ngày: {donHangChon.ngay_len_don}
                    {donHangChon.loai_kich_co ? ` · Khối lượng: ${donHangChon.so_luong ?? 1} x ${donHangChon.loai_kich_co}` : ""}
                  </p>
                )}
              </div>
              <button onClick={handleXuatExcelBangKe} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
                Xuất Excel bảng kê
              </button>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-100">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-500">
                  <tr>
                    {["No", "Charge Descriptions", "Đơn hàng", "Đơn giá", "SL", "Total (trước VAT)", "VAT (%)", "Tiền VAT", "Total (sau VAT)", "Ghi chú"].map((h) => (
                      <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {nhomTheoDon
                    ? nhomTheoDon.map((nhom) => (
                        <Fragment key={nhom.donHangId}>
                          <tr className="border-t border-slate-200 bg-slate-100/80">
                            <td colSpan={10} className="px-3 py-1.5 text-xs font-semibold text-slate-700">
                              Đơn {nhom.donHang}
                              {nhom.hoaDonHienCo.length > 0 && (
                                <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                                  ⚠ Đã có hóa đơn: {nhom.hoaDonHienCo.join(", ")} — kiểm tra kỹ các dòng dưới, tránh xuất trùng
                                </span>
                              )}
                              <span className="ml-2 font-normal text-slate-500">
                                Tổng đơn: {nhom.rows.reduce((s, r) => s + r.tongSauVat, 0).toLocaleString("en-US")}
                              </span>
                            </td>
                          </tr>
                          {nhom.rows.map((r, i) => (
                            <tr key={r.id} className="border-t border-slate-100">
                              <td className="px-3 py-2">{i + 1}</td>
                              <td className="px-3 py-2">{r.dienGiai}</td>
                              <td className="px-3 py-2">{r.donHang}</td>
                              <td className="px-3 py-2">{r.donGia.toLocaleString("en-US")}</td>
                              <td className="px-3 py-2">{r.soLuong}</td>
                              <td className="px-3 py-2">{r.thanhTien.toLocaleString("en-US")}</td>
                              <td className="px-3 py-2">
                                {r.coTheSuaVat ? (
                                  <input
                                    type="number"
                                    step="any"
                                    defaultValue={r.vatPercent || ""}
                                    onBlur={(e) => {
                                      if (Number(e.target.value || 0) !== r.vatPercent) handleCapNhatVat(r.id, e.target.value);
                                    }}
                                    className="w-16 rounded border border-slate-200 px-1.5 py-1 text-sm focus:border-blue-500 focus:outline-none"
                                    title="Sửa VAT% cho riêng dòng này (ghi lại vào Chi phí phát sinh ở Đơn hàng)"
                                  />
                                ) : (
                                  r.vatPercent || ""
                                )}
                              </td>
                              <td className="px-3 py-2">{r.tienVat ? r.tienVat.toLocaleString("en-US") : ""}</td>
                              <td className="px-3 py-2 font-medium">{r.tongSauVat.toLocaleString("en-US")}</td>
                              <td className="px-3 py-2 text-xs text-slate-500">{r.ghiChu}</td>
                            </tr>
                          ))}
                        </Fragment>
                      ))
                    : chiTietBangKe.map((r, i) => (
                        <tr key={r.id} className="border-t border-slate-100">
                          <td className="px-3 py-2">{i + 1}</td>
                          <td className="px-3 py-2">{r.dienGiai}</td>
                          <td className="px-3 py-2">{r.donHang}</td>
                          <td className="px-3 py-2">{r.donGia.toLocaleString("en-US")}</td>
                          <td className="px-3 py-2">{r.soLuong}</td>
                          <td className="px-3 py-2">{r.thanhTien.toLocaleString("en-US")}</td>
                          <td className="px-3 py-2">
                            {r.coTheSuaVat ? (
                              <input
                                type="number"
                                step="any"
                                defaultValue={r.vatPercent || ""}
                                onBlur={(e) => {
                                  if (Number(e.target.value || 0) !== r.vatPercent) handleCapNhatVat(r.id, e.target.value);
                                }}
                                className="w-16 rounded border border-slate-200 px-1.5 py-1 text-sm focus:border-blue-500 focus:outline-none"
                                title="Sửa VAT% cho riêng dòng này (ghi lại vào Chi phí phát sinh ở Đơn hàng)"
                              />
                            ) : (
                              r.vatPercent || ""
                            )}
                          </td>
                          <td className="px-3 py-2">{r.tienVat ? r.tienVat.toLocaleString("en-US") : ""}</td>
                          <td className="px-3 py-2 font-medium">{r.tongSauVat.toLocaleString("en-US")}</td>
                          <td className="px-3 py-2 text-xs text-slate-500">{r.ghiChu}</td>
                        </tr>
                      ))}
                  {chiTietBangKe.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-3 py-6 text-center text-slate-400">
                        Không có dòng nào.
                      </td>
                    </tr>
                  )}
                </tbody>
                {chiTietBangKe.length > 0 && (
                  <tfoot>
                    <tr className="border-t border-slate-200 bg-slate-50 font-semibold">
                      <td className="px-3 py-2" colSpan={5}>
                        TỔNG CỘNG
                      </td>
                      <td className="px-3 py-2">{chiTietBangKe.reduce((s, r) => s + r.thanhTien, 0).toLocaleString("en-US")}</td>
                      <td className="px-3 py-2"></td>
                      <td className="px-3 py-2">{chiTietBangKe.reduce((s, r) => s + r.tienVat, 0).toLocaleString("en-US")}</td>
                      <td className="px-3 py-2">{chiTietBangKe.reduce((s, r) => s + r.tongSauVat, 0).toLocaleString("en-US")}</td>
                      <td className="px-3 py-2"></td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Cột VAT (%) của các dòng &quot;Xuất HĐ&quot; có thể sửa trực tiếp tại đây nếu quên nhập lúc tạo chi phí — sửa xong tự
              lưu về Chi phí phát sinh ở Đơn hàng. Nếu nhập VAT % chung ở khung &quot;Tạo hóa đơn&quot; bên dưới thì áp dụng cho tất
              cả các dòng (không sửa được riêng từng dòng nữa). Dòng &quot;Chi hộ&quot; không tính VAT.
            </p>
          </div>

          <Section title={`Chi hộ (thu lại đúng số tiền, không VAT) — ${dongChiHo.length + thueNgoaiChiHo.length} dòng`}>
            {dongChiHo.map((r) => (
              <RowItem
                key={r.id}
                checked={chonChiPhi.has(r.id)}
                onToggleCheck={() => toggle(chonChiPhi, r.id, setChonChiPhi)}
                label={`${one(r.loai_chi_phi)?.ten ?? "—"} · Đơn ${one(r.don_hang)?.so_don_hang ?? "—"}${r.so_chung_tu_goc ? ` · CT gốc: ${r.so_chung_tu_goc}` : ""}`}
                amount={r.so_tien_da_chi ?? 0}
                actionLabel="Chuyển sang Giá bán"
                onAction={() => toggleChiHo(r)}
              />
            ))}
            {thueNgoaiChiHo.map((r) => (
              <RowItem
                key={r.id}
                checked={chonThueNgoai.has(r.id)}
                onToggleCheck={() => toggle(chonThueNgoai, r.id, setChonThueNgoai)}
                label={`Thuê ngoài: ${r.loai_dich_vu_thue ?? "—"} · Đơn ${one(r.don_hang)?.so_don_hang ?? "—"}`}
                amount={r.so_tien_da_chi ?? 0}
                actionLabel="Chuyển sang Giá bán"
                onAction={() => toggleThueNgoaiChiHo(r)}
              />
            ))}
            {dongChiHo.length === 0 && thueNgoaiChiHo.length === 0 && <p className="text-sm text-slate-400">Không có dòng chi hộ nào.</p>}
          </Section>

          <Section title={`Giá bán / dịch vụ nội bộ (chịu VAT) — ${dongGiaBan.length + phuThuRows.length + thueNgoaiGiaBan.length} dòng`}>
            {dongGiaBan.map((r) => (
              <RowItem
                key={r.id}
                checked={chonChiPhi.has(r.id)}
                onToggleCheck={() => toggle(chonChiPhi, r.id, setChonChiPhi)}
                label={`${one(r.loai_chi_phi)?.ten ?? "—"} · Đơn ${one(r.don_hang)?.so_don_hang ?? "—"}`}
                amount={r.gia_ban_sell ?? 0}
                actionLabel="Chuyển sang Chi hộ"
                onAction={() => toggleChiHo(r)}
              />
            ))}
            {phuThuRows.map((r) => (
              <RowItem
                key={r.id}
                checked={chonPhuThu.has(r.id)}
                onToggleCheck={() => toggle(chonPhuThu, r.id, setChonPhuThu)}
                label={`Phụ thu: ${r.loai_phu_thu ?? "—"} · Đơn ${one(r.don_hang)?.so_don_hang ?? "—"}`}
                amount={r.thanh_tien ?? 0}
              />
            ))}
            {thueNgoaiGiaBan.map((r) => (
              <RowItem
                key={r.id}
                checked={chonThueNgoai.has(r.id)}
                onToggleCheck={() => toggle(chonThueNgoai, r.id, setChonThueNgoai)}
                label={`Thuê ngoài: ${r.loai_dich_vu_thue ?? "—"} · Đơn ${one(r.don_hang)?.so_don_hang ?? "—"}`}
                amount={r.gia_ban_sell ?? 0}
                actionLabel="Chuyển sang Chi hộ"
                onAction={() => toggleThueNgoaiChiHo(r)}
              />
            ))}
            {dongGiaBan.length === 0 && phuThuRows.length === 0 && thueNgoaiGiaBan.length === 0 && (
              <p className="text-sm text-slate-400">Không có dòng giá bán nào.</p>
            )}
          </Section>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Tạo hóa đơn từ các dòng đã chọn</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Số hóa đơn</label>
                <input
                  value={soHoaDon}
                  onChange={(e) => setSoHoaDon(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">VAT %</label>
                <input
                  type="number"
                  step="any"
                  value={vatPercent}
                  onChange={(e) => setVatPercent(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Loại hóa đơn</label>
                <select
                  value={loaiXuat}
                  onChange={(e) => setLoaiXuatChon(e.target.value as "Gộp" | "Dịch vụ" | "Chi hộ")}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {!phaiTach && <option value="Gộp">Gộp (dịch vụ + chi hộ)</option>}
                  <option value="Dịch vụ">Chỉ dịch vụ</option>
                  <option value="Chi hộ">Chỉ chi hộ</option>
                </select>
              </div>
            </div>
            <p className="mt-2 text-sm text-slate-700">
              Xuất cho: <strong>{khachNhanHd.ten}</strong>
              {phaiTach && <span className="ml-1 text-xs text-slate-500">(khách thuộc nhóm: dịch vụ và chi hộ phải xuất thành 2 hóa đơn)</span>}
            </p>

            <div className="mt-4 space-y-1 text-sm text-slate-600">
              <p>Tổng giá bán trước thuế: <strong>{hdTruocThue.toLocaleString("en-US")}</strong></p>
              <p>Tiền VAT: <strong>{hdVat.toLocaleString("en-US")}</strong></p>
              <p>Tổng chi hộ: <strong>{hdChiHo.toLocaleString("en-US")}</strong></p>
              <p className="text-base font-semibold text-slate-900">Tổng cộng hóa đơn: {hdTong.toLocaleString("en-US")}</p>
            </div>

            <button
              onClick={handleXuatHoaDon}
              disabled={dangXuat}
              className="mt-4 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
            >
              {dangXuat ? "Đang xuất..." : "Xuất hóa đơn"}
            </button>
          </div>
        </>
      )}

      {choXacNhanXuatHoaDon && (
        <ConfirmDialog
          title="Xuất hóa đơn"
          message={`Xuất hóa đơn ${loaiXuat} cho ${khachNhanHd.ten} với tổng cộng ${hdTong.toLocaleString("en-US")}?`}
          confirmLabel="Xuất hóa đơn"
          onCancel={() => setChoXacNhanXuatHoaDon(false)}
          onConfirm={() => {
            setChoXacNhanXuatHoaDon(false);
            void thucHienXuatHoaDon();
          }}
        />
      )}

      {choLyDoTruocKhiSua && (
        <ConfirmDialog
          title={`Sửa "${choLyDoTruocKhiSua.nhan}" đã duyệt`}
          message="Dòng này đã duyệt — phải nhập lý do khi đổi Chi hộ/Giá bán/VAT."
          fields={[{ key: "ly_do", label: "Lý do sửa", type: "textarea", required: true, placeholder: "Bắt buộc" }]}
          confirmLabel="Lưu"
          onCancel={() => setChoLyDoTruocKhiSua(null)}
          onConfirm={(values) => {
            const tiepTuc = choLyDoTruocKhiSua.tiepTuc;
            setChoLyDoTruocKhiSua(null);
            tiepTuc(values.ly_do);
          }}
        />
      )}
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4">
      <h2 className="mb-3 text-sm font-semibold text-slate-900">{title}</h2>
      <div className="flex flex-col gap-2">{children}</div>
    </div>
  );
}

function RowItem({
  checked,
  onToggleCheck,
  label,
  amount,
  actionLabel,
  onAction,
}: {
  checked: boolean;
  onToggleCheck: () => void;
  label: string;
  amount: number;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 p-2 text-sm">
      <label className="flex flex-1 items-center gap-2">
        <input type="checkbox" checked={checked} onChange={onToggleCheck} />
        <span className="text-slate-700">{label}</span>
      </label>
      <span className="font-medium text-slate-900">{amount.toLocaleString("en-US")}</span>
      {onAction && (
        <button type="button" onClick={onAction} className="text-xs font-medium text-blue-600 underline">
          {actionLabel}
        </button>
      )}
    </div>
  );
}
