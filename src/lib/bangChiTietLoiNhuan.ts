export interface DongLoiNhuan {
  tenBuy: string;
  tenSell: string;
  chiHo: boolean;
  soHoaDon: string;
  buy: number | null;
  sell: number | null;
}

export const GHI_CHU_IMPORT_LOI_NHUAN = "Import từ Bảng chi tiết lợi nhuận - ";

export function chuanHoaNhan(value: string) {
  return value.trim().toLowerCase().normalize("NFD")
    .replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/\s+/g, " ");
}

function docTien(value: unknown, o: string): number | null {
  if (typeof value === "number" && Number.isSafeInteger(value)) return value;
  const text = String(value ?? "").trim();
  if (!text || /^[-–—]$/.test(text)) return null;
  const signed = text.replace(/^\((.*)\)$/, "-$1");
  if (/^-?(?:\d+|\d{1,3}(?:\.\d{3})+|\d{1,3}(?:,\d{3})+)$/.test(signed)) {
    const amount = Number(signed.replace(/[.,]/g, ""));
    if (Number.isSafeInteger(amount)) return amount;
  }
  throw new Error(`Số tiền tại ô ${o} không hợp lệ.`);
}

export function docSoDonBangLoiNhuan(data: unknown[][]) {
  const labels = data.flatMap((row) => row.map((cell) => String(cell ?? "").trim()))
    .filter((cell) => /^file\s*no\.?\s*[:.]?\s*/i.test(cell));
  const fileNo = labels[0]?.replace(/^file\s*no\.?\s*[:.]?\s*/i, "").trim();
  if (labels.length !== 1 || !fileNo) throw new Error("Bảng phải có đúng một file no. hợp lệ.");
  return fileNo.toUpperCase();
}

export function docBangLoiNhuan(data: unknown[][], soDonHang: string): DongLoiNhuan[] {
  const text = (r: unknown[], c: number) => String(r[c] ?? "").trim();
  const fileNo = docSoDonBangLoiNhuan(data);
  if (fileNo !== soDonHang.trim().toUpperCase()) {
    throw new Error(`File no. ${fileNo} không khớp với đơn ${soDonHang}.`);
  }
  const start = data.findIndex((row) => chuanHoaNhan(text(row, 0)) === "chi phi lam hang"
    && chuanHoaNhan(text(row, 4)) === "thu khach hang");
  const end = data.findIndex((row, index) => index > start
    && chuanHoaNhan(text(row, 0)) === "tong cong" && chuanHoaNhan(text(row, 4)) === "tong cong");
  if (start < 0 || end < 0) throw new Error("Không tìm thấy bảng chi phí, thu khách hàng và dòng tổng cộng theo mẫu.");
  const rows: DongLoiNhuan[] = [];
  for (let i = start + 1; i < end; i++) {
    const row = data[i];
    const buy = docTien(row[3], `D${i + 1}`);
    const sell = docTien(row[5], `F${i + 1}`);
    if (!buy && !sell) continue;
    const tenBuy = text(row, 0);
    const tenSell = text(row, 4);
    const phanLoai = chuanHoaNhan(text(row, 1));
    if ((buy && !tenBuy) || (sell && !tenSell) || (phanLoai !== "chi ho" && phanLoai !== "noi bo")) {
      throw new Error(`Dòng ${i + 1} thiếu tên phí hoặc phân loại Chi hộ/Nội bộ.`);
    }
    rows.push({ tenBuy, tenSell, chiHo: phanLoai === "chi ho", soHoaDon: text(row, 2), buy, sell });
  }
  if (!rows.length) throw new Error("File không có dòng chi phí hoặc khoản thu để nhập.");
  return rows;
}
