import * as XLSX from "xlsx";

interface Option {
  id: string;
  ten: string;
}

export interface MasterData {
  khachHang: { id: string; ten_day_du: string; ten_viet_tat: string | null }[];
  loaiContainer: Option[];
  hangHoa: Option[];
  diaDiem: Option[];
  saleList: Option[];
  hienTruongList: Option[];
  chungTuList: Option[];
}

const LOAI_DON_HANG = ["Xuất", "Nhập", "Khác"];
const LOAI_KICH_CO = ["20'", "40'", "45'", "Hàng lẻ"];
const DVT = ["Cont", "Chuyến", "Kiện", "Khối", "Tấn", "Kg", "2x20"];

// Cac cot co the nhap/xuat, theo dung thu tu B1
export const IMPORT_COLUMNS = [
  { header: "Số đơn hàng (để trống sẽ tự đặt số)", key: "so_don_hang", kind: "text" },
  { header: "Khách hàng *", key: "khach_hang_id", kind: "khachHang", required: true },
  { header: "Sale phụ trách", key: "sale_phu_trach_id", kind: "nhanVien", listKey: "saleList" },
  { header: "Hiện trường phụ trách", key: "hien_truong_phu_trach_id", kind: "nhanVien", listKey: "hienTruongList" },
  { header: "Chứng từ phụ trách", key: "chung_tu_phu_trach_id", kind: "nhanVien", listKey: "chungTuList" },
  { header: "Loại đơn hàng", key: "loai_don_hang", kind: "fixed", options: LOAI_DON_HANG },
  { header: "Loại kích cỡ", key: "loai_kich_co", kind: "fixed", options: LOAI_KICH_CO },
  { header: "Đơn vị tính", key: "dvt", kind: "fixed", options: DVT },
  { header: "Số lượng", key: "so_luong", kind: "number" },
  { header: "Số kiện (hàng lẻ)", key: "so_kien", kind: "number" },
  { header: "Số kg (hàng lẻ)", key: "so_kg", kind: "number" },
  { header: "Thông tin tàu", key: "thong_tin_tau", kind: "text" },
  { header: "Số vận đơn/booking", key: "so_bl_bk", kind: "text" },
  { header: "Số container", key: "so_cont_ban_dau", kind: "containerList" },
  { header: "Hàng hóa", key: "hang_hoa_id", kind: "hangHoa" },
  { header: "Kích thước", key: "kich_thuoc", kind: "text" },
  { header: "Nơi lấy cont/hàng", key: "noi_lay_cont_hang_id", kind: "diaDiem" },
  { header: "Nơi đóng/giao", key: "noi_dong_giao_id", kind: "diaDiem" },
  { header: "Nơi hạ/trả rỗng", key: "noi_ha_tra_rong_id", kind: "diaDiem" },
  { header: "Ngày lên đơn * (yyyy-mm-dd)", key: "ngay_len_don", kind: "date", required: true },
  { header: "Ngày vận chuyển (yyyy-mm-dd)", key: "ngay_van_chuyen", kind: "date" },
  { header: "Hạn lệnh ngày (yyyy-mm-dd)", key: "han_lenh_ngay", kind: "date" },
  { header: "Hạn lệnh giờ (hh:mm)", key: "han_lenh_gio", kind: "text" },
  { header: "Ghi chú vận chuyển", key: "ghi_chu_van_chuyen", kind: "text" },
  { header: "Giá bán", key: "gia", kind: "number" },
] as const;

function excelDateToIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value ?? "").trim();
}

function findByName(list: { id: string; ten: string }[], name: string) {
  return list.find((o) => o.ten.trim().toLowerCase() === name.trim().toLowerCase());
}


export function donHangExcelHeader(header: string) {
  return header.replace(/\s*\*.*$/, "").replace(/\s*\(.*\)$/, "");
}

export function docDonHangExcel(buffer: ArrayBuffer, masterData: MasterData) {
  const wb = XLSX.read(buffer, { type: "array", cellDates: true });
  const name = ["Đơn hàng", "Mẫu nhập đơn hàng"].find((sheet) => wb.SheetNames.includes(sheet)) ?? wb.SheetNames[0];
  if (!name) return { records: [], containerListsByRecord: [], errors: [] };
  const data = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, defval: "" });
  const header = data.findIndex((row) => row.some((v) => /^khách hàng(?: \*)?$/i.test(String(v).trim()))
    && row.some((v) => /^ngày lên đơn/i.test(String(v).trim())));
  if (header < 0) return { records: [], containerListsByRecord: [], errors: [] };
  const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[name], { range: header, defval: "" });
  const records: Record<string, unknown>[] = [];
  const containerListsByRecord: string[][] = [];
  const errors: string[] = [];

  raw.forEach((rawRow, idx) => {
    if (Object.values(rawRow).every((value) => value == null || String(value).trim() === "")) return;
    const rowNum = idx + 2;
    const normalized: Record<string, unknown> = {};
    for (const key of Object.keys(rawRow)) {
      normalized[key.trim().toLowerCase()] = rawRow[key];
    }

    const record: Record<string, unknown> = {};
    let containerList: string[] = [];
    let hasError = false;

    for (const col of IMPORT_COLUMNS) {
      const normHeader = col.header.trim().toLowerCase();
      const rawValue = normalized[normHeader] ?? normalized[donHangExcelHeader(col.header).toLowerCase()];
      const value = typeof rawValue === "string" ? rawValue.trim() : rawValue;

      if (col.kind === "containerList") {
        if (!value) continue;
        containerList = String(value)
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
      } else if (col.kind === "khachHang") {
        if (!value) {
          if (col.required) { errors.push(`Dòng ${rowNum}: thiếu Khách hàng.`); hasError = true; }
          continue;
        }
        const match = masterData.khachHang.find(
          (k) => (k.ten_viet_tat || k.ten_day_du).trim().toLowerCase() === String(value).trim().toLowerCase()
            || k.ten_day_du.trim().toLowerCase() === String(value).trim().toLowerCase()
        );
        if (!match) { errors.push(`Dòng ${rowNum}: không tìm thấy khách hàng "${value}".`); hasError = true; continue; }
        record[col.key] = match.id;
      } else if (col.kind === "hangHoa" || col.kind === "diaDiem") {
        if (!value) continue;
        const list = col.kind === "hangHoa" ? masterData.hangHoa : masterData.diaDiem;
        const match = findByName(list, String(value));
        if (!match) { errors.push(`Dòng ${rowNum}: không tìm thấy "${value}" ở cột "${col.header}".`); hasError = true; continue; }
        record[col.key] = match.id;
      } else if (col.kind === "nhanVien") {
        if (!value) continue;
        const list = masterData[col.listKey as "saleList" | "hienTruongList" | "chungTuList"];
        const match = findByName(list, String(value));
        if (!match) { errors.push(`Dòng ${rowNum}: không tìm thấy "${value}" ở cột "${col.header}".`); hasError = true; continue; }
        record[col.key] = match.id;
      } else if (col.kind === "fixed") {
        if (!value) continue;
        const opt = col.options?.find((o) => o.toLowerCase() === String(value).toLowerCase());
        if (!opt) { errors.push(`Dòng ${rowNum}: giá trị "${value}" không hợp lệ ở cột "${col.header}".`); hasError = true; continue; }
        record[col.key] = opt;
      } else if (col.kind === "date") {
        const iso = value ? excelDateToIso(value) : "";
        if (!iso) {
          if ("required" in col && col.required) { errors.push(`Dòng ${rowNum}: thiếu "${col.header}".`); hasError = true; }
          continue;
        }
        record[col.key] = iso;
      } else if (col.kind === "number") {
        if (value != null && value !== "" && !Number.isFinite(Number(value))) {
          errors.push(`Dòng ${rowNum}: số không hợp lệ ở cột "${col.header}".`); hasError = true;
        } else record[col.key] = value === "" || value === undefined ? null : Number(value);
      } else {
        record[col.key] = value === "" ? null : value;
      }
    }

    if (!hasError) {
      records.push(record);
      containerListsByRecord.push(containerList);
    }
  });
  return { records, containerListsByRecord, errors };
}

export function ketHopThongTinLoExcel(
  don: { record: Record<string, unknown>; containers: string[] },
  sheet: unknown[][],
) {
  const label = (value: unknown) => String(value ?? "").trim().toLowerCase();
  const tau = sheet.find((row) => label(row[4]) === "thông tin tàu");
  const bill = sheet.find((row) => label(row[4]) === "số bill của lô");
  const hang = sheet.find((row) => label(row[0]).startsWith("description (tên hàng hóa)"));
  const record = { ...don.record };
  if (!record.thong_tin_tau && tau?.[5]) record.thong_tin_tau = String(tau[5]).trim();
  if (!record.so_bl_bk && bill?.[5]) record.so_bl_bk = String(bill[5]).trim();
  const soLuong = typeof hang?.[4] === "number" ? hang[4] : null;
  const chiTiet = hang?.[5];
  if (record.loai_kich_co === "Hàng lẻ") {
    if (record.so_kien == null && soLuong != null) record.so_kien = soLuong;
    if (record.so_kg == null && typeof chiTiet === "number") record.so_kg = chiTiet;
    return { record, containers: don.containers };
  }
  const containers = don.containers.length ? don.containers
    : String(chiTiet ?? "").split(",").map((code) => code.trim()).filter((code) => /^[A-Z]{4}[0-9]{7}$/i.test(code));
  if (record.so_luong == null && soLuong != null && (containers.length || record.dvt === "Cont")) {
    record.so_luong = soLuong;
  }
  return { record, containers };
}
