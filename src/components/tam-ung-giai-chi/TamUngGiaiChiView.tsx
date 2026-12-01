"use client";

import { useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as XLSX from "xlsx";
import { taoWorkbook, themSheetKeO, taiWorkbook, type ExcelColumn } from "@/lib/excel";
import { createClient } from "@/lib/supabase/client";
import { khoangThangVietNam } from "@/lib/ngayVietNam";
import MoneyInput from "@/components/common/MoneyInput";
import SearchableSelect from "@/components/common/SearchableSelect";
import ConfirmDialog from "@/components/common/ConfirmDialog";

interface ChotSoDu {
  id: string;
  nhan_vien_id: string;
  ngay_ap_dung: string;
  so_du: number;
  ghi_chu: string | null;
}

interface NhanVien {
  id: string;
  ho_ten: string;
}

interface DonHangOpt {
  id: string;
  so_don_hang: string;
}

interface SoQuyRow {
  id: string;
  loai_so: string;
  loai_giao_dich: "Thu" | "Chi";
  so_tien: number;
  ngay: string;
  nguon_id: string;
}

interface KhachHangOpt {
  id: string;
  ten_day_du: string;
  nhom_khach_hang_ten?: string | null;
}

function khOptionLabel(k: KhachHangOpt) {
  return k.nhom_khach_hang_ten ? `${k.ten_day_du} — (${k.nhom_khach_hang_ten})` : k.ten_day_du;
}

interface Row {
  id: string;
  loai: "Tạm ứng" | "Giải chi";
  ngay_thuc_hien: string;
  doi_tuong: "Nhân viên" | "Tài xế" | "Khách hàng";
  nhan_vien_id: string | null;
  ten_tai_xe: string | null;
  khach_hang_id: string | null;
  lan: number | null;
  so_tien: number;
  phuong_thuc: string | null;
  muc_tam_ung_toi_da: number | null;
  so_phieu: string | null;
  ghi_chu: string | null;
  trang_thai: "Đề nghị" | "Đã duyệt" | "Từ chối";
  nguoi_de_nghi_id: string | null;
  don_hang_id: string | null;
  tam_ung_goc_id: string | null;
  /** Chi dung khi loai=Giai chi va doi_tuong=Nhan vien/Tai xe: true = cong
   * ty tra THEM cho nguoi do vi hien truong chi vuot tam ung (tien ra quy),
   * khac voi nghia mac dinh (false) la nguoi do hoan lai tam ung du (tien
   * vao quy). Xem migration 0165. */
  bu_chi_vuot: boolean;
  updated_at: string;
  nhan_vien: { ho_ten: string } | { ho_ten: string }[] | null;
  nguoi_de_nghi: { ho_ten: string } | { ho_ten: string }[] | null;
  don_hang: { so_don_hang: string } | { so_don_hang: string }[] | null;
  khach_hang: { ten_day_du: string } | { ten_day_du: string }[] | null;
}

function one<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? v[0] ?? null : v;
}

function doiTuongTen(row: Row) {
  if (row.doi_tuong === "Tài xế") return row.ten_tai_xe ?? "—";
  if (row.doi_tuong === "Khách hàng") return one(row.khach_hang)?.ten_day_du ?? "—";
  return one(row.nhan_vien)?.ho_ten ?? "—";
}

const TRANG_THAI_COLOR: Record<string, string> = {
  "Đề nghị": "bg-amber-100 text-amber-700",
  "Đã duyệt": "bg-green-100 text-green-700",
  "Từ chối": "bg-red-100 text-red-700",
};

function monthRange() {
  return khoangThangVietNam();
}

const TAM_UNG_SELECT_COLS =
  "*, nhan_vien:nhan_vien_id(ho_ten), nguoi_de_nghi:nguoi_de_nghi_id(ho_ten), don_hang:don_hang_id(so_don_hang), khach_hang:khach_hang_id(ten_day_du)";

function taoPayload(values: Record<string, string>): Record<string, unknown> {
  return {
    loai: values.loai,
    ngay_thuc_hien: values.ngay_thuc_hien,
    doi_tuong: values.doi_tuong,
    nhan_vien_id: values.doi_tuong === "Nhân viên" ? values.nhan_vien_id || null : null,
    ten_tai_xe: values.doi_tuong === "Tài xế" ? values.ten_tai_xe || null : null,
    khach_hang_id: values.doi_tuong === "Khách hàng" ? values.khach_hang_id || null : null,
    lan: values.lan ? Number(values.lan) : null,
    so_tien: Number(values.so_tien),
    muc_tam_ung_toi_da: values.muc_tam_ung_toi_da ? Number(values.muc_tam_ung_toi_da) : null,
    so_phieu: values.so_phieu || null,
    ghi_chu: values.ghi_chu || null,
    trang_thai: values.trang_thai || "Đề nghị",
    don_hang_id: values.don_hang_id || null,
    tam_ung_goc_id: values.tam_ung_goc_id || null,
    phuong_thuc: values.phuong_thuc || null,
    bu_chi_vuot: values.bu_chi_vuot === "true",
  };
}

/** Nut "Ung tien nhanh" o trang chi tiet don: mo hop thoai de nghi tam ung ngay tai cho. */
export function UngTienNhanhButton({
  donHang,
  nhanVien,
}: {
  donHang: DonHangOpt;
  nhanVien: NhanVien;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mo, setMo] = useState(false);
  const [daGui, setDaGui] = useState(false);
  const dangLuu = useRef(false);

  async function luu(values: Record<string, string>) {
    if (dangLuu.current) return;
    dangLuu.current = true;
    const { error } = await supabase.from("tam_ung_giai_chi").insert({ ...taoPayload(values), nguoi_de_nghi_id: nhanVien.id });
    dangLuu.current = false;
    if (error) {
      window.alert(error.message);
      return;
    }
    setMo(false);
    setDaGui(true);
    router.refresh();
  }

  return (
    <>
      {daGui && <span className="ml-auto text-xs text-green-700">Đã gửi đề nghị tạm ứng.</span>}
      <button
        type="button"
        onClick={() => {
          setDaGui(false);
          setMo(true);
        }}
        className={`rounded-lg border border-blue-200 px-2.5 py-1 text-sm font-medium text-blue-600 ${daGui ? "" : "ml-auto"}`}
      >
        + Ứng tiền nhanh
      </button>
      {mo && (
        <TamUngForm
          initial={null}
          proposing
          khachTamUngMode={false}
          giaiChiPrefill={{ nhan_vien_id: nhanVien.id, don_hang_id: donHang.id, tam_ung_goc_id: "", so_tien: "", ghi_chu: "" }}
          nhanVienList={[nhanVien]}
          donHangList={[donHang]}
          khachHangList={[]}
          currentUserId={nhanVien.id}
          onCancel={() => setMo(false)}
          onSave={luu}
        />
      )}
    </>
  );
}

/** Nut "Bu chi vuot tam ung" o trang chi tiet don: khi 1 nguoi hien truong
 * chi vuot so da tam ung cho lo nay (con lai am), ghi nhan ngay 1 dong Giai
 * chi (bu_chi_vuot=true, nguoc chieu voi Giai chi mac dinh) coi nhu cong ty
 * tra them tien cho nguoi do — khong cho "Con lai" am treo ma khong co ghi
 * so. Da duyet thang (khong qua "De nghi") vi day la Ke toan/Giam doc ghi
 * nhan lai 1 khoan da thuc chi, khong phai de nghi cho tuong lai. */
export function BuChiVuotNhanhButton({
  donHang,
  nhanVien,
  soTienConThieu,
}: {
  donHang: DonHangOpt;
  nhanVien: NhanVien;
  soTienConThieu: number;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [mo, setMo] = useState(false);
  const [daGui, setDaGui] = useState(false);
  const dangLuu = useRef(false);

  async function luu(values: Record<string, string>) {
    if (dangLuu.current) return;
    dangLuu.current = true;
    const { error } = await supabase.from("tam_ung_giai_chi").insert({ ...taoPayload(values), trang_thai: "Đã duyệt" });
    dangLuu.current = false;
    if (error) {
      window.alert(error.message);
      return;
    }
    setMo(false);
    setDaGui(true);
    router.refresh();
  }

  return (
    <>
      {daGui && <span className="text-xs text-green-700">Đã ghi nhận bù chi.</span>}
      <button
        type="button"
        onClick={() => {
          setDaGui(false);
          setMo(true);
        }}
        className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600"
      >
        + Bù chi vượt tạm ứng
      </button>
      {mo && (
        <TamUngForm
          initial={null}
          proposing={false}
          khachTamUngMode={false}
          giaiChiPrefill={{
            nhan_vien_id: nhanVien.id,
            don_hang_id: donHang.id,
            tam_ung_goc_id: "",
            so_tien: Math.round(Math.abs(soTienConThieu)).toString(),
            ghi_chu: `Bù chi vượt tạm ứng lô ${donHang.so_don_hang} cho ${nhanVien.ho_ten}`,
          }}
          forcedLoai="Giải chi"
          forcedBuChiVuot
          nhanVienList={[nhanVien]}
          donHangList={[donHang]}
          khachHangList={[]}
          currentUserId={nhanVien.id}
          onCancel={() => setMo(false)}
          onSave={luu}
        />
      )}
    </>
  );
}

export default function TamUngGiaiChiView({
  initialRows,
  nhanVienList,
  donHangList,
  khachHangList,
  daChiTheoNguoiVaLo,
  soQuyList,
  currentUserId,
  currentPhongBan,
  autoProposeDonHangId,
  chotList = [],
  tonHienTaiMap = {},
}: {
  initialRows: Row[];
  nhanVienList: NhanVien[];
  donHangList: DonHangOpt[];
  khachHangList: KhachHangOpt[];
  daChiTheoNguoiVaLo: Record<string, number>;
  soQuyList: SoQuyRow[];
  currentUserId?: string;
  currentPhongBan: string;
  /** Den tu nut "Ung tien nhanh" o trang chi tiet don hang (?don_hang_id=...) — tu mo san form de nghi tam ung voi don hang nay dien san. */
  autoProposeDonHangId?: string;
  chotList?: ChotSoDu[];
  tonHienTaiMap?: Record<string, number>;
}) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState<Row[]>(initialRows);
  // Den tu link "Ung tien nhanh" o trang don hang (?don_hang_id=...) thi tu
  // mo san form "Đề nghị tạm ứng" voi don hang dien san — khoi tao truc tiep
  // qua lazy initializer (chi tinh 1 lan luc mount) thay vi 1 effect rieng
  // goi setState, tranh cascading render luc vao trang.
  const [showForm, setShowForm] = useState(() => !!autoProposeDonHangId);
  const [editing, setEditing] = useState<Row | null>(null);
  const [proposing, setProposing] = useState(() => !!autoProposeDonHangId);
  const [khachTamUngMode, setKhachTamUngMode] = useState(false);
  // Tach rieng 2 nut cua Ke toan (truoc day gop chung 1 nut "+ Thêm (Kế
  // toán)" voi 1 dropdown "Loai" tu chon Tam ung/Giai chi — de nham lan 2
  // nghiep vu rat khac nhau). Khac null thi khoa cung gia tri "Loai" trong
  // form, giong y het cach "proposing" dang khoa "Tam ung".
  const [ketoanForcedLoai, setKetoanForcedLoai] = useState<"Tạm ứng" | "Giải chi" | null>(null);
  const [giaiChiPrefill, setGiaiChiPrefill] = useState<{
    nhan_vien_id: string;
    don_hang_id: string;
    tam_ung_goc_id: string;
    so_tien: string;
    ghi_chu: string;
  } | null>(() =>
    autoProposeDonHangId
      ? { nhan_vien_id: currentUserId ?? "", don_hang_id: autoProposeDonHangId, tam_ung_goc_id: "", so_tien: "", ghi_chu: "" }
      : null
  );
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const [showChotDauKy, setShowChotDauKy] = useState(false);
  const [xemChiTietNv, setXemChiTietNv] = useState<string | null>(null);

  async function handleChotDauKy(values: Record<string, string>) {
    const soDu = Number(values.so_du);
    if (!values.nhan_vien_id || !values.ngay_ap_dung || Number.isNaN(soDu)) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: nv } = await supabase.from("nhan_vien").select("id").eq("auth_user_id", user?.id).single();
    const { error } = await supabase.from("chot_so_du_dau_ky").insert({
      doi_tuong_loai: "tam_ung_nhan_vien",
      nhan_vien_id: values.nhan_vien_id,
      ngay_ap_dung: values.ngay_ap_dung,
      so_du: soDu,
      ghi_chu: values.ghi_chu || null,
      nguoi_chot_id: nv?.id,
    });
    if (error) {
      window.alert(error.message);
      return;
    }
    setShowChotDauKy(false);
    router.refresh();
  }

  const defaultRange = monthRange();
  const [tuNgay, setTuNgay] = useState(defaultRange.start);
  const [denNgay, setDenNgay] = useState(defaultRange.end);
  const [nhanVienFilter, setNhanVienFilter] = useState("");
  const [donHangFilter, setDonHangFilter] = useState("");

  const isKeToan = currentPhongBan === "Kế toán";
  const isGiamDoc = currentPhongBan === "Giám đốc";
  const canSeeSummary = isKeToan || isGiamDoc;
  const canGhiNhanKhachTamUng = isKeToan || currentPhongBan === "Sale";

  function personKey(row: Row) {
    if (row.doi_tuong === "Tài xế") return `tx:${row.ten_tai_xe}`;
    if (row.doi_tuong === "Khách hàng") return `kh:${row.khach_hang_id}`;
    return `nv:${row.nhan_vien_id}`;
  }

  function daChiChoLo(row: Row): number | null {
    if (!row.nhan_vien_id || !row.don_hang_id) return null;
    return daChiTheoNguoiVaLo[`${row.nhan_vien_id}:${row.don_hang_id}`] ?? 0;
  }

  /** Tong da hoan ung thuc te (cac dong Giai chi da duyet, gan voi dung dong Tam ung nay qua tam_ung_goc_id). */
  function daHoanChoTamUng(row: Row): number {
    return rows
      .filter((r) => r.tam_ung_goc_id === row.id && r.loai === "Giải chi" && r.trang_thai === "Đã duyệt")
      .reduce((s, r) => s + r.so_tien, 0);
  }

  // Chi chung tu cua 1 (nguoi, lo) chi duoc tru 1 LAN: chia cho cac khoan tam
  // ung da duyet cua dung nguoi+lo do, cu truoc; phan chi vuot don vao khoan moi nhat.
  const daChiPhanBo = useMemo(() => {
    const nhom = new Map<string, Row[]>();
    for (const r of rows) {
      if (r.loai !== "Tạm ứng" || r.trang_thai !== "Đã duyệt" || !r.nhan_vien_id || !r.don_hang_id) continue;
      const key = `${r.nhan_vien_id}:${r.don_hang_id}`;
      nhom.set(key, [...(nhom.get(key) ?? []), r]);
    }
    const ketQua = new Map<string, number>();
    for (const [key, ds] of nhom) {
      let conLai = daChiTheoNguoiVaLo[key] ?? 0;
      const sapXep = [...ds].sort((a, b) => a.ngay_thuc_hien.localeCompare(b.ngay_thuc_hien) || a.id.localeCompare(b.id));
      sapXep.forEach((r, i) => {
        const daHoan = rows
          .filter((x) => x.tam_ung_goc_id === r.id && x.loai === "Giải chi" && x.trang_thai === "Đã duyệt")
          .reduce((s, x) => s + x.so_tien, 0);
        const phan = i === sapXep.length - 1 ? conLai : Math.min(conLai, Math.max(0, r.so_tien - daHoan));
        ketQua.set(r.id, phan);
        conLai -= phan;
      });
    }
    return ketQua;
  }, [rows, daChiTheoNguoiVaLo]);

  /** Con phai hoan = tam ung - phan chi chung tu duoc phan bo - da hoan ung thuc te. */
  function conPhaiHoan(row: Row): number {
    const daChi = daChiPhanBo.get(row.id) ?? 0;
    return row.so_tien - daChi - daHoanChoTamUng(row);
  }

  function soQuyChoRow(row: Row): SoQuyRow | null {
    return soQuyList.find((s) => s.nguon_id === row.id) ?? null;
  }

  function openGiaiChiNhanh(row: Row) {
    const conLai = Math.max(0, conPhaiHoan(row));
    setEditing(null);
    setProposing(false);
    setKhachTamUngMode(false);
    setGiaiChiPrefill({
      nhan_vien_id: row.nhan_vien_id ?? "",
      don_hang_id: row.don_hang_id ?? "",
      tam_ung_goc_id: row.id,
      so_tien: conLai.toString(),
      ghi_chu: `Hoàn ứng lô ${one(row.don_hang)?.so_don_hang ?? ""} (đã tạm ứng ${row.so_tien.toLocaleString("en-US")}, còn phải hoàn ${conLai.toLocaleString("en-US")})`,
    });
    setShowForm(true);
  }

  const filteredByPerson = rows
    .filter((r) => !nhanVienFilter || r.nhan_vien_id === nhanVienFilter)
    .filter((r) => !donHangFilter || r.don_hang_id === donHangFilter);

  const detailRows = filteredByPerson.filter((r) => r.ngay_thuc_hien >= tuNgay && r.ngay_thuc_hien <= denNgay);

  const byOrderSummary = useMemo(() => {
    const map = new Map<string, { ten: string; tamUng: number; giaiChi: number }>();
    for (const r of detailRows) {
      if (r.trang_thai !== "Đã duyệt" || !r.don_hang_id) continue;
      const ten = one(r.don_hang)?.so_don_hang ?? donHangList.find((d) => d.id === r.don_hang_id)?.so_don_hang ?? "—";
      if (!map.has(r.don_hang_id)) map.set(r.don_hang_id, { ten, tamUng: 0, giaiChi: 0 });
      const s = map.get(r.don_hang_id)!;
      if (r.loai === "Tạm ứng" || r.bu_chi_vuot) s.tamUng += r.so_tien;
      else s.giaiChi += r.so_tien;
    }
    return Array.from(map.values());
  }, [detailRows, donHangList]);

  // P1 muc 7 (2026-11-26): chot gan nhat (<= tuNgay) theo tung nhan_vien_id —
  // xem giai thich o SoQuyView (tinhTonDauKy), ap dung y het logic cho "Tiền
  // đầu kỳ" cua tam ung (truoc gio cong don tu dau thoi gian nen 1 nhan vien
  // lau nam co the hien thi du 800+ trieu "dau ky" du khong con dung thuc te).
  function chotApDungChoNhanVien(nhanVienId: string | null, truocNgay: string): ChotSoDu | null {
    if (!nhanVienId) return null;
    return chotList.find((c) => c.nhan_vien_id === nhanVienId && c.ngay_ap_dung <= truocNgay) ?? null;
  }

  const summary = useMemo(() => {
    const map = new Map<string, { ten: string; nhanVienId: string | null; dauKy: number; tamUng: number; giaiChi: number }>();
    for (const r of filteredByPerson) {
      if (r.trang_thai !== "Đã duyệt") continue;
      const key = personKey(r);
      if (!map.has(key)) map.set(key, { ten: doiTuongTen(r), nhanVienId: r.doi_tuong === "Nhân viên" ? r.nhan_vien_id : null, dauKy: 0, tamUng: 0, giaiChi: 0 });
      const s = map.get(key)!;
      const chot = chotApDungChoNhanVien(s.nhanVienId, tuNgay);
      // bu_chi_vuot (cong ty tra them cho NV vi hien truong chi vuot tam
      // ung) di CUNG CHIEU voi Tam ung (tien ra, tang so du NV duoc giu),
      // khac voi Giai chi mac dinh (NV hoan tam ung du, tien vao).
      const amount = r.loai === "Tạm ứng" || r.bu_chi_vuot ? r.so_tien : -r.so_tien;
      if (r.ngay_thuc_hien < tuNgay) {
        // Da co moc chot cho nguoi nay: chi cong don TU ngay chot tro di, bo
        // qua giao dich truoc do (da gop vao so_du cua moc chot).
        if (!chot || r.ngay_thuc_hien >= chot.ngay_ap_dung) s.dauKy += amount;
      } else if (r.ngay_thuc_hien <= denNgay) {
        if (r.loai === "Tạm ứng" || r.bu_chi_vuot) s.tamUng += r.so_tien;
        else s.giaiChi += r.so_tien;
      }
    }
    // Cong them so_du cua moc chot (neu co) vao dauKy cua tung nguoi.
    for (const s of map.values()) {
      const chot = chotApDungChoNhanVien(s.nhanVienId, tuNgay);
      if (chot) s.dauKy += chot.so_du;
    }
    return Array.from(map.values()).map((s) => ({ ...s, conLai: s.dauKy + s.tamUng - s.giaiChi }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredByPerson, tuNgay, denNgay, chotList]);

  // P1 muc 7: danh sach nhan vien dang "no" tam ung (con phai hoan > 0), kem
  // ngay tam ung CU NHAT chua hoan het + so ngay qua han — de Ke toan de dang
  // thay ai can nhac/tao Phieu quyet toan, khong phai doc tung dong rieng le.
  const nhanVienDangNoTamUng = useMemo(() => {
    const map = new Map<string, { ten: string; conPhaiHoanTong: number; ngayCuNhat: string }>();
    for (const r of rows) {
      if (r.loai !== "Tạm ứng" || r.trang_thai !== "Đã duyệt" || r.doi_tuong !== "Nhân viên" || !r.nhan_vien_id) continue;
      const con = conPhaiHoan(r);
      if (con <= 0) continue;
      const key = r.nhan_vien_id;
      const ten = one(r.nhan_vien)?.ho_ten ?? "—";
      if (!map.has(key)) map.set(key, { ten, conPhaiHoanTong: 0, ngayCuNhat: r.ngay_thuc_hien });
      const s = map.get(key)!;
      s.conPhaiHoanTong += con;
      if (r.ngay_thuc_hien < s.ngayCuNhat) s.ngayCuNhat = r.ngay_thuc_hien;
    }
    const homNay = new Date().toISOString().slice(0, 10);
    return Array.from(map.entries())
      .map(([nhanVienId, s]) => ({
        nhanVienId,
        ...s,
        soNgayQuaHan: Math.floor((Date.parse(homNay) - Date.parse(s.ngayCuNhat)) / 86400000),
      }))
      .sort((a, b) => b.soNgayQuaHan - a.soNgayQuaHan);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows]);

  async function handleSave(values: Record<string, string>) {
    const payload = taoPayload(values);

    if (editing) {
      // Khoa lac quan: tranh am tham ghi de neu dong nay vua bi nguoi khac
      // (vd Ke toan duyet) sua trong luc form dang mo.
      const { data, error } = await supabase
        .from("tam_ung_giai_chi")
        .update(payload)
        .eq("id", editing.id)
        .eq("updated_at", editing.updated_at)
        .select(TAM_UNG_SELECT_COLS)
        .single();
      if (!error && data) {
        setRows((prev) => prev.map((r) => (r.id === editing.id ? (data as Row) : r)));
        setShowForm(false);
      } else if (error) {
        window.alert(
          error.code === "PGRST116"
            ? "Dữ liệu dòng này vừa bị người khác sửa. Tải lại trang để lấy bản mới nhất rồi sửa lại."
            : error.message
        );
      }
    } else {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data: nv } = await supabase.from("nhan_vien").select("id").eq("auth_user_id", user?.id).single();

      const { data, error } = await supabase
        .from("tam_ung_giai_chi")
        .insert({ ...payload, nguoi_de_nghi_id: nv?.id })
        .select(TAM_UNG_SELECT_COLS)
        .single();
      if (!error && data) {
        setRows((prev) => [data as Row, ...prev]);
        setShowForm(false);
        setProposing(false);
      } else if (error) {
        window.alert(error.message);
      }
    }
  }

  async function thucHienDuyet(row: Row, trangThai: "Đã duyệt" | "Từ chối") {
    const { data, error } = await supabase
      .from("tam_ung_giai_chi")
      .update({ trang_thai: trangThai })
      .eq("id", row.id)
      .select(TAM_UNG_SELECT_COLS)
      .single();
    if (!error && data) setRows((prev) => prev.map((r) => (r.id === row.id ? (data as Row) : r)));
    else if (error) window.alert(error.message);
  }

  // P1 muc 6 (2026-11-26): canh bao TRUOC khi duyet 1 khoan Tam ung (tao dong
  // Chi trong So quy) neu lam so du cua dung "Nguon tien" am — khong chan,
  // chi hoi xac nhan (vd ung khan cap truoc khi nop them tien vao quy).
  const [canhBaoAmQuy, setCanhBaoAmQuy] = useState<{ row: Row; soDuSauKhiDuyet: number } | null>(null);

  function handleApprove(row: Row, trangThai: "Đã duyệt" | "Từ chối") {
    if (
      trangThai === "Đã duyệt" &&
      // Tien RA: ung cho nhan vien/tai xe, hoac hoan tien cho khach.
      (row.doi_tuong === "Khách hàng" ? row.loai === "Giải chi" : row.loai === "Tạm ứng") &&
      row.phuong_thuc &&
      (row.phuong_thuc === "Tiền mặt" || row.phuong_thuc === "Tài khoản công ty")
    ) {
      const soDuHienTai = tonHienTaiMap[row.phuong_thuc] ?? 0;
      const soDuSauKhiDuyet = soDuHienTai - row.so_tien;
      if (soDuSauKhiDuyet < 0) {
        setCanhBaoAmQuy({ row, soDuSauKhiDuyet });
        return;
      }
    }
    void thucHienDuyet(row, trangThai);
  }

  // window.confirm() khong duoc trinh duyet nhung ho tro (xem HoaDonView.tsx
  // muc 5e) — thay bang ConfirmDialog.
  const [choXoa, setChoXoa] = useState<Row | null>(null);

  function handleDelete(row: Row) {
    setChoXoa(row);
  }

  async function thucHienXoa(row: Row) {
    const { error } = await supabase.from("tam_ung_giai_chi").delete().eq("id", row.id);
    if (!error) setRows((prev) => prev.filter((r) => r.id !== row.id));
    else window.alert(error.message);
  }

  async function handleExportExcel() {
    const wb = taoWorkbook();
    const chiTietCols: ExcelColumn[] = [
      { header: "Loại", key: "loai", width: 10 },
      { header: "Ngày thực hiện", key: "ngay", width: 12 },
      { header: "Đối tượng", key: "doiTuong", width: 12 },
      { header: "Tên", key: "ten", width: 18 },
      { header: "Lần", key: "lan", width: 6 },
      { header: "Số tiền", key: "soTien", width: 14 },
      { header: "Mức tạm ứng tối đa", key: "mucToiDa", width: 16 },
      { header: "Số phiếu", key: "soPhieu", width: 12 },
      { header: "Đơn hàng liên quan", key: "donHang", width: 16 },
      { header: "Trạng thái", key: "trangThai", width: 12 },
      { header: "Ghi chú", key: "ghiChu", width: 20 },
    ];
    const chiTietRows = detailRows.map((r) => [
      r.loai,
      r.ngay_thuc_hien,
      r.doi_tuong,
      doiTuongTen(r),
      r.lan ?? "",
      r.so_tien,
      r.muc_tam_ung_toi_da ?? "",
      r.so_phieu ?? "",
      one(r.don_hang)?.so_don_hang ?? "",
      r.trang_thai,
      r.ghi_chu ?? "",
    ]);
    themSheetKeO(wb, {
      sheetName: "Chi tiết",
      headerLines: [`TẠM ỨNG & GIẢI CHI — Từ ${tuNgay} đến ${denNgay}`],
      columns: chiTietCols,
      rows: chiTietRows,
    });

    if (canSeeSummary) {
      const sumCols: ExcelColumn[] = [
        { header: "Nhân viên/Tài xế", key: "ten", width: 20 },
        { header: "Tiền đầu kỳ", key: "dauKy", width: 14 },
        { header: "Tạm ứng trong kỳ", key: "tamUng", width: 16 },
        { header: "Giải chi trong kỳ", key: "giaiChi", width: 16 },
        { header: "Số dư theo phiếu ứng/giải chi", key: "conLai", width: 28 },
      ];
      const sumRows = summary.map((s) => [s.ten, s.dauKy, s.tamUng, s.giaiChi, s.conLai]);
      themSheetKeO(wb, { sheetName: "Tổng hợp", columns: sumCols, rows: sumRows });
    }
    await taiWorkbook(wb, `tam-ung-giai-chi-${tuNgay}_${denNgay}.xlsx`);
  }

  function handleDownloadTemplate() {
    const headers = [
      "Loại * (Tạm ứng/Giải chi)",
      "Ngày thực hiện (yyyy-mm-dd) *",
      "Đối tượng * (Nhân viên/Tài xế)",
      "Tên *",
      "Lần",
      "Số tiền *",
      "Số phiếu",
      "Đơn hàng liên quan (số đơn)",
      "Ghi chú",
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mẫu nhập");
    const guideRows = [
      ["Cột", "Giá trị hợp lệ"],
      ["Loại", "Tạm ứng, Giải chi"],
      ["Đối tượng", "Nhân viên, Tài xế"],
      ["Tên", "Nếu Đối tượng = Nhân viên: gõ đúng tên trong danh sách (" + nhanVienList.map((n) => n.ho_ten).join(", ") + "). Nếu = Tài xế: gõ tên tự do."],
    ];
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(guideRows), "Hướng dẫn");
    XLSX.writeFile(wb, "mau-nhap-tam-ung-giai-chi.xlsx");
  }

  async function handleImportFile(file: File) {
    setImporting(true);
    setImportMsg(null);
    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array", cellDates: true });
    const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" });

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: nv } = await supabase.from("nhan_vien").select("id").eq("auth_user_id", user?.id).single();

    const records: Record<string, unknown>[] = [];
    const errors: string[] = [];

    raw.forEach((rawRow, idx) => {
      const rowNum = idx + 2;
      const norm: Record<string, unknown> = {};
      for (const key of Object.keys(rawRow)) norm[key.trim().toLowerCase()] = rawRow[key];
      const get = (h: string) => {
        const v = norm[h.toLowerCase()];
        return v instanceof Date ? v.toISOString().slice(0, 10) : String(v ?? "").trim();
      };

      const loai = get("Loại * (Tạm ứng/Giải chi)") || get("Loại");
      if (!["Tạm ứng", "Giải chi"].includes(loai)) {
        errors.push(`Dòng ${rowNum}: Loại "${loai}" không hợp lệ.`);
        return;
      }
      const ngay = get("Ngày thực hiện (yyyy-mm-dd) *") || get("Ngày thực hiện (yyyy-mm-dd)");
      if (!ngay) {
        errors.push(`Dòng ${rowNum}: thiếu Ngày thực hiện.`);
        return;
      }
      const doiTuong = get("Đối tượng * (Nhân viên/Tài xế)") || get("Đối tượng");
      if (!["Nhân viên", "Tài xế"].includes(doiTuong)) {
        errors.push(`Dòng ${rowNum}: Đối tượng "${doiTuong}" không hợp lệ.`);
        return;
      }
      const ten = get("Tên *") || get("Tên");
      if (!ten) {
        errors.push(`Dòng ${rowNum}: thiếu Tên.`);
        return;
      }
      const soTien = get("Số tiền *") || get("Số tiền");
      if (!soTien) {
        errors.push(`Dòng ${rowNum}: thiếu Số tiền.`);
        return;
      }

      let nhanVienId: string | null = null;
      if (doiTuong === "Nhân viên") {
        const match = nhanVienList.find((n) => n.ho_ten.toLowerCase() === ten.toLowerCase());
        if (!match) {
          errors.push(`Dòng ${rowNum}: không tìm thấy nhân viên "${ten}".`);
          return;
        }
        nhanVienId = match.id;
      }

      const donHangSo = get("Đơn hàng liên quan (số đơn)");
      const donHang = donHangSo ? donHangList.find((d) => d.so_don_hang.toLowerCase() === donHangSo.toLowerCase()) : null;

      records.push({
        loai,
        ngay_thuc_hien: ngay,
        doi_tuong: doiTuong,
        nhan_vien_id: nhanVienId,
        ten_tai_xe: doiTuong === "Tài xế" ? ten : null,
        lan: get("Lần") ? Number(get("Lần")) : null,
        so_tien: Number(soTien),
        don_hang_id: donHang?.id ?? null,
        so_phieu: get("Số phiếu") || null,
        ghi_chu: get("Ghi chú") || null,
        nguoi_de_nghi_id: nv?.id,
        trang_thai: "Đề nghị",
      });
    });

    if (records.length === 0) {
      setImportMsg(errors.length ? errors.join(" | ") : "File không có dòng hợp lệ.");
      setImporting(false);
      return;
    }

    const { data, error } = await supabase
      .from("tam_ung_giai_chi")
      .insert(records)
      .select(TAM_UNG_SELECT_COLS);
    setImporting(false);
    if (error) {
      setImportMsg(`Lỗi: ${error.message}`);
      return;
    }
    setRows((prev) => [...((data as Row[]) ?? []), ...prev]);
    setImportMsg(`Đã nhập ${data?.length ?? 0} dòng${errors.length ? `, lỗi: ${errors.join(" | ")}` : "."}`);
  }

  return (
    <div className="mx-auto w-[min(94%,1600px)] px-4 py-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold text-slate-900">Tạm ứng & Giải chi</h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => {
              setEditing(null);
              setProposing(true);
              setKhachTamUngMode(false);
              setGiaiChiPrefill(null);
              setKetoanForcedLoai(null);
              setShowForm(true);
            }}
            className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm"
          >
            + Tôi đề nghị tạm ứng
          </button>
          {canGhiNhanKhachTamUng && (
            <button
              onClick={() => {
                setEditing(null);
                setProposing(false);
                setKhachTamUngMode(true);
                setGiaiChiPrefill(null);
                setKetoanForcedLoai(null);
                setShowForm(true);
              }}
              className="rounded-lg border border-purple-300 px-4 py-2.5 text-sm font-medium text-purple-700"
            >
              + Khách tạm ứng
            </button>
          )}
          {isKeToan && (
            <>
              <button
                onClick={() => {
                  setEditing(null);
                  setProposing(false);
                  setKhachTamUngMode(false);
                  setGiaiChiPrefill(null);
                  setKetoanForcedLoai("Tạm ứng");
                  setShowForm(true);
                }}
                className="rounded-lg border border-blue-300 px-4 py-2.5 text-sm font-medium text-blue-700"
              >
                + Ghi tạm ứng cho người khác (Kế toán)
              </button>
              <button
                onClick={() => {
                  setEditing(null);
                  setProposing(false);
                  setKhachTamUngMode(false);
                  setGiaiChiPrefill(null);
                  setKetoanForcedLoai("Giải chi");
                  setShowForm(true);
                }}
                className="rounded-lg border border-blue-300 px-4 py-2.5 text-sm font-medium text-blue-700"
              >
                + Thêm giải chi (Kế toán)
              </button>
            </>
          )}
        </div>
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div>
          <label className="mb-1 block text-xs text-slate-500">Từ ngày</label>
          <input type="date" value={tuNgay} onChange={(e) => setTuNgay(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs text-slate-500">Đến ngày</label>
          <input type="date" value={denNgay} onChange={(e) => setDenNgay(e.target.value)} className="rounded-lg border border-slate-300 px-2 py-1.5 text-sm" />
        </div>
        {canSeeSummary && (
          <div>
            <label className="mb-1 block text-xs text-slate-500">Nhân viên</label>
            <select value={nhanVienFilter} onChange={(e) => setNhanVienFilter(e.target.value)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm">
              <option value="">Tất cả</option>
              {nhanVienList.map((n) => (
                <option key={n.id} value={n.id}>
                  {n.ho_ten}
                </option>
              ))}
            </select>
          </div>
        )}
        <div className="w-48">
          <label className="mb-1 block text-xs text-slate-500">Đơn hàng</label>
          <SearchableSelect
            options={donHangList.map((d) => ({ value: d.id, label: d.so_don_hang }))}
            value={donHangFilter}
            onChange={setDonHangFilter}
            placeholder="Tất cả"
          />
        </div>
        <button onClick={handleExportExcel} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
          Xuất Excel
        </button>
        {isKeToan && (
          <>
            <button onClick={() => setShowChotDauKy(true)} className="rounded-lg border border-amber-300 px-3 py-1.5 text-sm font-medium text-amber-700">
              Chốt số dư đầu kỳ
            </button>
            <button onClick={handleDownloadTemplate} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
              Tải mẫu
            </button>
            <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
              {importing ? "Đang nhập..." : "Nhập Excel"}
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                disabled={importing}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImportFile(file);
                  e.target.value = "";
                }}
              />
            </label>
          </>
        )}
      </div>

      {importMsg && <p className="mb-4 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">{importMsg}</p>}

      {canSeeSummary && summary.length > 0 && (
        <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">#</th>
                <th className="px-4 py-3 font-medium">Nhân viên/Tài xế</th>
                <th className="px-4 py-3 font-medium">Tiền đầu kỳ</th>
                <th className="px-4 py-3 font-medium">Tạm ứng trong kỳ</th>
                <th className="px-4 py-3 font-medium">Giải chi trong kỳ</th>
                <th className="px-4 py-3 font-medium">Số dư theo phiếu ứng/giải chi</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((s, i) => (
                <tr key={s.ten} className="border-t border-slate-100">
                  <td className="px-4 py-2">{i + 1}</td>
                  <td className="px-4 py-2">{s.ten}</td>
                  <td className="px-4 py-2">{s.dauKy.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2">{s.tamUng.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2">{s.giaiChi.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2 font-medium">{s.conLai.toLocaleString("en-US")}</td>
                </tr>
              ))}
              <tr className="border-t border-slate-200 bg-slate-50 font-semibold">
                <td className="px-4 py-2" colSpan={2}>
                  TỔNG
                </td>
                <td className="px-4 py-2">{summary.reduce((s, r) => s + r.dauKy, 0).toLocaleString("en-US")}</td>
                <td className="px-4 py-2">{summary.reduce((s, r) => s + r.tamUng, 0).toLocaleString("en-US")}</td>
                <td className="px-4 py-2">{summary.reduce((s, r) => s + r.giaiChi, 0).toLocaleString("en-US")}</td>
                <td className="px-4 py-2">{summary.reduce((s, r) => s + r.conLai, 0).toLocaleString("en-US")}</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {canSeeSummary && summary.length > 0 && (
        <p className="-mt-4 mb-6 text-xs text-slate-500">
          <strong>Số dư theo phiếu</strong> = tiền đầu kỳ + tạm ứng − giải chi trong kỳ, <u>chưa trừ</u> chi phí đã có chứng từ nhưng chưa quyết toán.{" "}
          <strong>Còn phải hoàn</strong> (bảng dưới) = từng khoản ứng − chi phí có chứng từ của đúng lô − đã hoàn, tính trên toàn bộ thời gian. Hai số
          khác nhau là bình thường; dùng &quot;Còn phải hoàn&quot; khi đòi hoàn ứng.
        </p>
      )}

      {canSeeSummary && nhanVienDangNoTamUng.length > 0 && (
        <div className="mb-6 overflow-x-auto rounded-xl border border-amber-200 bg-amber-50/40">
          <p className="px-4 pt-3 text-xs font-medium text-amber-800">Nhân viên đang nợ tạm ứng (còn phải hoàn &gt; 0, không phụ thuộc bộ lọc ngày ở trên)</p>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                <th className="px-4 py-2 font-medium">Nhân viên</th>
                <th className="px-4 py-2 font-medium">Còn phải hoàn</th>
                <th className="px-4 py-2 font-medium">Tạm ứng cũ nhất chưa hoàn hết</th>
                <th className="px-4 py-2 font-medium">Số ngày quá hạn</th>
                <th className="px-4 py-2 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {nhanVienDangNoTamUng.map((s) => (
                <tr key={s.nhanVienId} className="border-t border-amber-100">
                  <td className="px-4 py-2">
                    {s.ten}
                    <button
                      type="button"
                      onClick={() => setXemChiTietNv((prev) => (prev === s.nhanVienId ? null : s.nhanVienId))}
                      className="ml-2 text-xs font-medium text-blue-600 hover:underline"
                    >
                      {xemChiTietNv === s.nhanVienId ? "Ẩn chi tiết" : "Chi tiết từng khoản"}
                    </button>
                  </td>
                  <td className="px-4 py-2 font-medium text-amber-800">{s.conPhaiHoanTong.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2">{s.ngayCuNhat}</td>
                  <td className="px-4 py-2">{s.soNgayQuaHan} ngày</td>
                  <td className="px-4 py-2">
                    <a href="/tam-ung-giai-chi/quyet-toan" className="text-xs font-medium text-blue-600 hover:underline">
                      Tạo phiếu quyết toán →
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {canSeeSummary && xemChiTietNv && (
        <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <p className="px-4 pt-3 text-xs font-medium text-slate-500">
            Các khoản tạm ứng đã duyệt còn số dư (dương = còn phải hoàn, âm = chi vượt) — toàn bộ thời gian. &quot;Còn phải hoàn&quot; ở bảng trên chỉ cộng các số dương. Số dư đầu kỳ đã chốt không nằm trong danh sách này.
          </p>
          <table className="w-full text-sm">
            <thead className="text-left text-slate-500">
              <tr>
                {["Ngày ứng", "Đơn hàng", "Đã ứng", "Trừ chi có chứng từ", "Đã hoàn", "Còn lại", "Ghi chú", ""].map((h, i) => (
                  <th key={i} className="px-4 py-2 font-medium">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows
                .filter((r) => r.nhan_vien_id === xemChiTietNv && r.loai === "Tạm ứng" && r.trang_thai === "Đã duyệt" && r.doi_tuong === "Nhân viên" && conPhaiHoan(r) !== 0)
                .sort((a, b) => a.ngay_thuc_hien.localeCompare(b.ngay_thuc_hien))
                .map((r) => (
                  <tr key={r.id} className="border-t border-slate-100 align-top">
                    <td className="px-4 py-2">{r.ngay_thuc_hien}</td>
                    <td className="px-4 py-2">{one(r.don_hang)?.so_don_hang ?? "(không gắn lô)"}</td>
                    <td className="px-4 py-2">{r.so_tien.toLocaleString("en-US")}</td>
                    <td className="px-4 py-2">{(daChiPhanBo.get(r.id) ?? 0).toLocaleString("en-US")}</td>
                    <td className="px-4 py-2">{daHoanChoTamUng(r).toLocaleString("en-US")}</td>
                    <td className="px-4 py-2 font-medium">{conPhaiHoan(r).toLocaleString("en-US")}</td>
                    <td className="px-4 py-2 text-xs text-slate-500">{r.ghi_chu ?? ""}</td>
                    <td className="px-4 py-2">
                      {isKeToan && (
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditing(r);
                              setProposing(false);
                              setKhachTamUngMode(false);
                              setGiaiChiPrefill(null);
                              setKetoanForcedLoai(null);
                              setShowForm(true);
                            }}
                            className="text-xs font-medium text-blue-600"
                          >
                            Sửa
                          </button>
                          <button onClick={() => handleDelete(r)} className="text-xs font-medium text-red-600">Xóa</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {canSeeSummary && byOrderSummary.length > 0 && (
        <div className="mb-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <p className="px-4 pt-3 text-xs font-medium text-slate-500">Theo đơn hàng (trong khoảng ngày đang lọc)</p>
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Đơn hàng</th>
                <th className="px-4 py-3 font-medium">Tạm ứng</th>
                <th className="px-4 py-3 font-medium">Giải chi</th>
              </tr>
            </thead>
            <tbody>
              {byOrderSummary.map((s) => (
                <tr key={s.ten} className="border-t border-slate-100">
                  <td className="px-4 py-2">{s.ten}</td>
                  <td className="px-4 py-2">{s.tamUng.toLocaleString("en-US")}</td>
                  <td className="px-4 py-2">{s.giaiChi.toLocaleString("en-US")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {detailRows.map((row) => (
          <div key={row.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-900">
                {row.loai} · {doiTuongTen(row)}
              </span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${TRANG_THAI_COLOR[row.trang_thai]}`}>{row.trang_thai}</span>
            </div>
            <p className="text-slate-500">
              {row.ngay_thuc_hien}
              {row.lan ? ` · Lần ${row.lan}` : ""} · {row.so_tien.toLocaleString("en-US")}
              {row.so_phieu ? ` · Phiếu: ${row.so_phieu}` : ""}
              {one(row.don_hang)?.so_don_hang ? ` · Đơn: ${one(row.don_hang)?.so_don_hang}` : ""}
            </p>
            {row.ghi_chu && <p className="text-slate-500">{row.ghi_chu}</p>}

            {row.loai === "Tạm ứng" && row.don_hang_id && daChiChoLo(row) !== null && (
              <p className="mt-1 text-slate-600">Đã chi (chứng từ) cho lô này: <strong>{daChiChoLo(row)!.toLocaleString("en-US")}</strong></p>
            )}
            {row.loai === "Tạm ứng" && row.trang_thai === "Đã duyệt" && (
              <p className="mt-1 text-slate-600">
                Đã hoàn ứng: <strong>{daHoanChoTamUng(row).toLocaleString("en-US")}</strong> ·{" "}
                {conPhaiHoan(row) > 0 ? (
                  <span className="font-medium text-amber-700">Còn phải hoàn: {conPhaiHoan(row).toLocaleString("en-US")}</span>
                ) : conPhaiHoan(row) < 0 ? (
                  <span className="font-medium text-red-700">Hoàn dư/chi vượt: {(-conPhaiHoan(row)).toLocaleString("en-US")}</span>
                ) : (
                  <span className="font-medium text-green-700">Đã hoàn đủ</span>
                )}
              </p>
            )}
            {row.tam_ung_goc_id && (
              <p className="mt-1 text-xs text-purple-700">
                ↳ Hoàn ứng cho khoản tạm ứng {rows.find((r) => r.id === row.tam_ung_goc_id)?.ngay_thuc_hien ?? ""}
              </p>
            )}
            {soQuyChoRow(row) && (
              <p className="mt-1 text-xs text-slate-400">
                → Sổ quỹ: {soQuyChoRow(row)!.loai_giao_dich} {soQuyChoRow(row)!.so_tien.toLocaleString("en-US")} · {soQuyChoRow(row)!.ngay} · {soQuyChoRow(row)!.loai_so}
              </p>
            )}

            <div className="mt-2 flex flex-wrap gap-3">
              {isKeToan && (
                <>
                  <button
                    onClick={() => {
                      setEditing(row);
                      setProposing(false);
                      setKhachTamUngMode(false);
                      setGiaiChiPrefill(null);
                      setKetoanForcedLoai(null);
                      setShowForm(true);
                    }}
                    className="text-xs font-medium text-blue-600"
                  >
                    Sửa
                  </button>
                  {row.trang_thai === "Đề nghị" && (
                    <>
                      <button onClick={() => handleApprove(row, "Đã duyệt")} className="text-xs font-medium text-green-600">
                        Duyệt
                      </button>
                      <button onClick={() => handleApprove(row, "Từ chối")} className="text-xs font-medium text-red-600">
                        Từ chối
                      </button>
                    </>
                  )}
                  {row.loai === "Tạm ứng" && row.trang_thai === "Đã duyệt" && (
                    <button onClick={() => openGiaiChiNhanh(row)} className="text-xs font-medium text-purple-700">
                      Ghi nhận hoàn ứng
                    </button>
                  )}
                  <button onClick={() => handleDelete(row)} className="text-xs font-medium text-red-600">
                    Xóa
                  </button>
                </>
              )}
            </div>
          </div>
        ))}
        {detailRows.length === 0 && <p className="py-8 text-center text-sm text-slate-400">Không có dữ liệu trong khoảng thời gian này.</p>}
      </div>

      {showForm && (
        <TamUngForm
          initial={editing}
          proposing={proposing}
          khachTamUngMode={khachTamUngMode}
          giaiChiPrefill={giaiChiPrefill}
          forcedLoai={ketoanForcedLoai}
          nhanVienList={nhanVienList}
          donHangList={donHangList}
          khachHangList={khachHangList}
          currentUserId={currentUserId}
          onCancel={() => setShowForm(false)}
          onSave={handleSave}
        />
      )}

      {showChotDauKy && (
        <ConfirmDialog
          title="Chốt số dư đầu kỳ — Tạm ứng nhân viên"
          message="Nhập đúng số dư tạm ứng CÒN NỢ thực tế của 1 nhân viên tại 1 ngày đã đối chiếu xong. Từ mốc này, 'Tiền đầu kỳ' của các kỳ sau sẽ tính dựa trên số đã chốt thay vì cộng dồn từ đầu."
          fields={[
            {
              key: "nhan_vien_id",
              label: "Nhân viên",
              type: "select",
              required: true,
              options: [{ value: "", label: "-- Chọn --" }, ...nhanVienList.map((n) => ({ value: n.id, label: n.ho_ten }))],
            },
            { key: "ngay_ap_dung", label: "Đúng tại ngày", type: "text", required: true, defaultValue: new Date().toISOString().slice(0, 10), placeholder: "yyyy-mm-dd" },
            { key: "so_du", label: "Số dư còn nợ thực tế", type: "text", required: true, placeholder: "VD: 5000000" },
            { key: "ghi_chu", label: "Ghi chú", type: "textarea" },
          ]}
          confirmLabel="Lưu mốc chốt"
          onCancel={() => setShowChotDauKy(false)}
          onConfirm={handleChotDauKy}
        />
      )}

      {canhBaoAmQuy && (
        <ConfirmDialog
          title="Duyệt khoản này sẽ làm quỹ âm"
          message={`Duyệt tạm ứng ${canhBaoAmQuy.row.so_tien.toLocaleString("en-US")} (${canhBaoAmQuy.row.phuong_thuc}) sẽ làm số dư còn lại ${canhBaoAmQuy.soDuSauKhiDuyet.toLocaleString("en-US")} (âm). Chỉ tiếp tục nếu chắc chắn (ví dụ ứng khẩn cấp trước khi nộp thêm tiền vào quỹ).`}
          confirmLabel="Vẫn duyệt"
          danger
          onCancel={() => setCanhBaoAmQuy(null)}
          onConfirm={() => {
            void thucHienDuyet(canhBaoAmQuy.row, "Đã duyệt");
            setCanhBaoAmQuy(null);
          }}
        />
      )}

      {choXoa && (
        <ConfirmDialog
          title="Xóa dòng này?"
          confirmLabel="Xóa"
          danger
          onCancel={() => setChoXoa(null)}
          onConfirm={() => {
            const row = choXoa;
            setChoXoa(null);
            void thucHienXoa(row);
          }}
        />
      )}
    </div>
  );
}

function TamUngForm({
  initial,
  proposing,
  khachTamUngMode,
  giaiChiPrefill,
  forcedLoai,
  forcedBuChiVuot,
  nhanVienList,
  donHangList,
  khachHangList,
  currentUserId,
  onCancel,
  onSave,
}: {
  initial: Row | null;
  proposing: boolean;
  khachTamUngMode: boolean;
  giaiChiPrefill: { nhan_vien_id: string; don_hang_id: string; tam_ung_goc_id: string; so_tien: string; ghi_chu: string } | null;
  /** Ke toan bam rieng nut "+ Thêm tạm ứng (Kế toán)" hoac "+ Thêm giải chi
   * (Kế toán)" — khoa cung "Loai" theo dung nut da bam, khong cho doi qua
   * lai giua 2 nghiep vu trong cung 1 lan mo form nua. */
  forcedLoai?: "Tạm ứng" | "Giải chi" | null;
  /** True = khoa san "Bu chi vuot tam ung" (cong ty tra them cho NV), dung
   * cho BuChiVuotNhanhButton — nguoi dung khong can tu bam chon. */
  forcedBuChiVuot?: boolean;
  nhanVienList: NhanVien[];
  donHangList: DonHangOpt[];
  khachHangList: KhachHangOpt[];
  currentUserId?: string;
  onCancel: () => void;
  onSave: (values: Record<string, string>) => void;
}) {
  const [values, setValues] = useState({
    loai: initial?.loai ?? forcedLoai ?? (proposing ? "Tạm ứng" : giaiChiPrefill ? "Giải chi" : "Tạm ứng"),
    bu_chi_vuot: (initial?.bu_chi_vuot || forcedBuChiVuot) ? "true" : "false",
    ngay_thuc_hien: initial?.ngay_thuc_hien ?? new Date().toISOString().slice(0, 10),
    doi_tuong: initial?.doi_tuong ?? (khachTamUngMode ? "Khách hàng" : "Nhân viên"),
    nhan_vien_id: initial?.nhan_vien_id ?? giaiChiPrefill?.nhan_vien_id ?? (proposing ? currentUserId ?? "" : ""),
    ten_tai_xe: initial?.ten_tai_xe ?? "",
    khach_hang_id: initial?.khach_hang_id ?? "",
    lan: initial?.lan?.toString() ?? "",
    so_tien: initial?.so_tien?.toString() ?? giaiChiPrefill?.so_tien ?? "",
    muc_tam_ung_toi_da: initial?.muc_tam_ung_toi_da?.toString() ?? "",
    so_phieu: initial?.so_phieu ?? "",
    don_hang_id: initial?.don_hang_id ?? giaiChiPrefill?.don_hang_id ?? "",
    tam_ung_goc_id: initial?.tam_ung_goc_id ?? giaiChiPrefill?.tam_ung_goc_id ?? "",
    ghi_chu: initial?.ghi_chu ?? giaiChiPrefill?.ghi_chu ?? "",
    trang_thai: initial?.trang_thai ?? (forcedBuChiVuot ? "Đã duyệt" : "Đề nghị"),
    phuong_thuc: initial?.phuong_thuc ?? "",
  });

  function set(key: keyof typeof values, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  const cls = "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-400";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(values);
        }}
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl"
      >
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          {initial
            ? "Sửa"
            : khachTamUngMode
              ? "Khách hàng tạm ứng"
              : proposing
                ? "Đề nghị tạm ứng"
                : forcedBuChiVuot
                  ? "Ghi nhận bù chi vượt tạm ứng"
                  : giaiChiPrefill
                    ? "Ghi nhận hoàn ứng"
                    : forcedLoai === "Tạm ứng"
                      ? "Ghi tạm ứng cho người khác (Kế toán)"
                      : forcedLoai === "Giải chi"
                        ? "Thêm giải chi (Kế toán)"
                        : "Thêm tạm ứng/giải chi"}
        </h2>
        {khachTamUngMode && !initial && (
          <p className="mb-3 rounded-lg bg-purple-50 p-2 text-xs text-purple-800">
            Ghi nhận khoản khách hàng ứng trước tiền để làm hàng cho 1 lô cụ thể. Chọn đúng &quot;Đơn hàng liên
            quan&quot; và &quot;Nguồn tiền&quot; (nơi nhận tiền) để khoản này được ghi Thu vào Sổ quỹ khi duyệt.
          </p>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Loại</label>
            <select disabled={proposing || khachTamUngMode || !!forcedLoai} value={values.loai} onChange={(e) => set("loai", e.target.value)} className={cls}>
              <option value="Tạm ứng">Tạm ứng</option>
              <option value="Giải chi">Giải chi</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Ngày thực hiện</label>
            <input required type="date" value={values.ngay_thuc_hien} onChange={(e) => set("ngay_thuc_hien", e.target.value)} className={cls} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Đối tượng</label>
            <select disabled={proposing || khachTamUngMode} value={values.doi_tuong} onChange={(e) => set("doi_tuong", e.target.value)} className={cls}>
              <option value="Nhân viên">Nhân viên</option>
              <option value="Tài xế">Tài xế</option>
              <option value="Khách hàng">Khách hàng</option>
            </select>
          </div>
          {values.loai === "Giải chi" && (values.doi_tuong === "Nhân viên" || values.doi_tuong === "Tài xế") && (
            <div className="flex items-center gap-2 sm:col-span-2">
              <input
                id="bu_chi_vuot"
                type="checkbox"
                disabled={!!forcedBuChiVuot}
                checked={values.bu_chi_vuot === "true"}
                onChange={(e) => set("bu_chi_vuot", e.target.checked ? "true" : "false")}
                className="h-4 w-4 rounded border-slate-300"
              />
              <label htmlFor="bu_chi_vuot" className="text-sm text-slate-700">
                Bù chi vượt tạm ứng (công ty <span className="font-medium text-red-600">trả thêm</span> cho người này, thay vì họ hoàn lại tạm ứng dư)
              </label>
            </div>
          )}
          {values.doi_tuong === "Nhân viên" ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Nhân viên</label>
              <select disabled={proposing} required value={values.nhan_vien_id} onChange={(e) => set("nhan_vien_id", e.target.value)} className={cls}>
                <option value="">-- Chọn --</option>
                {nhanVienList.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.ho_ten}
                  </option>
                ))}
              </select>
            </div>
          ) : values.doi_tuong === "Tài xế" ? (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Tên tài xế</label>
              <input required value={values.ten_tai_xe} onChange={(e) => set("ten_tai_xe", e.target.value)} className={cls} />
            </div>
          ) : (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Khách hàng</label>
              <SearchableSelect
                options={khachHangList.map((k) => ({ value: k.id, label: khOptionLabel(k) }))}
                value={values.khach_hang_id}
                onChange={(v) => set("khach_hang_id", v)}
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Lần</label>
            <input type="number" value={values.lan} onChange={(e) => set("lan", e.target.value)} className={cls} />
            <p className="mt-1 text-xs text-slate-400">Không bắt buộc. Đây là lần ứng thứ mấy cho cùng một lô (1, 2, 3…).</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Số tiền</label>
            <MoneyInput required value={values.so_tien} onChange={(v) => set("so_tien", v)} className={cls} />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Mức tạm ứng tối đa</label>
            <MoneyInput value={values.muc_tam_ung_toi_da} onChange={(v) => set("muc_tam_ung_toi_da", v)} className={cls} />
            <p className="mt-1 text-xs text-slate-400">Không bắt buộc. Chỉ để ghi chú hạn mức, hệ thống không chặn theo số này.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Số phiếu</label>
            <input value={values.so_phieu} onChange={(e) => set("so_phieu", e.target.value)} className={cls} />
            <p className="mt-1 text-xs text-slate-400">Không bắt buộc. Số trên phiếu tạm ứng/phiếu chi bằng giấy.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Nguồn tiền</label>
            <select value={values.phuong_thuc} onChange={(e) => set("phuong_thuc", e.target.value)} className={cls}>
              <option value="">-- Chọn --</option>
              <option value="Tiền mặt">Tiền mặt (gồm chi/thu qua TK cá nhân dùng làm quỹ)</option>
              <option value="Tài khoản công ty">Tài khoản công ty</option>
              {/* Chi giu cho dong cu da chon gia tri nay, khong cho chon moi. */}
              {initial?.phuong_thuc === "Chuyển khoản cá nhân (không qua quỹ)" && (
                <option value="Chuyển khoản cá nhân (không qua quỹ)">Chuyển khoản cá nhân (không qua quỹ) — giá trị cũ</option>
              )}
            </select>
            <p className="mt-1 text-xs text-slate-400">Tiền đi ra/vào quỹ nào. Để trống thì khoản này không được ghi vào Sổ quỹ.</p>
            {values.phuong_thuc === "Chuyển khoản cá nhân (không qua quỹ)" && (
              <p className="mt-1 text-xs text-amber-600">Dòng này vẫn được theo dõi công nợ tạm ứng bình thường, nhưng sẽ KHÔNG tạo giao dịch trong Sổ quỹ công ty.</p>
            )}
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium text-slate-700">Đơn hàng liên quan (tùy chọn)</label>
            <SearchableSelect
              options={donHangList.map((d) => ({ value: d.id, label: d.so_don_hang }))}
              value={values.don_hang_id}
              onChange={(v) => set("don_hang_id", v)}
            />
            {!values.don_hang_id && (
              <p className="mt-1 text-xs text-amber-600">Chưa chọn đơn hàng: khoản này sẽ không đối chiếu được với chi phí của lô. Chỉ để trống nếu không thuộc lô nào.</p>
            )}
          </div>
          {!proposing && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Trạng thái</label>
              <select disabled={forcedBuChiVuot} value={values.trang_thai} onChange={(e) => set("trang_thai", e.target.value)} className={cls}>
                <option value="Đề nghị">Đề nghị</option>
                <option value="Đã duyệt">Đã duyệt</option>
                <option value="Từ chối">Từ chối</option>
              </select>
            </div>
          )}
        </div>

        <div className="mt-3">
          <label className="mb-1 block text-sm font-medium text-slate-700">Ghi chú</label>
          <textarea rows={2} value={values.ghi_chu} onChange={(e) => set("ghi_chu", e.target.value)} className={cls} />
        </div>

        <div className="mt-6 flex gap-3">
          <button type="button" onClick={onCancel} className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700">
            Hủy
          </button>
          <button type="submit" className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white">
            Lưu
          </button>
        </div>
      </form>
    </div>
  );
}
