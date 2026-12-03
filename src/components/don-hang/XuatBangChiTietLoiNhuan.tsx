"use client";

import { xuatExcelKeO, type ExcelColumn, CONG_TY_HEADER_LINES, taiLogoCongTy } from "@/lib/excel";

interface Props {
  soDonHang: string;
  khachHang: string;
  hangHoa?: string;
  ops?: string;
  cs?: string;
  soToKhai?: string;
  soCont?: string;
  soBill?: string;
  tongBuy: number;
  tongSell: number;
  loiNhuan: number;
  cuocBuy?: number;
  cuocSell?: number;
  phiNangBuy?: number;
  phiNangSell?: number;
  phiHaBuy?: number;
  phiHaSell?: number;
  phiKhacBuy?: number;
  phiKhacSell?: number;
}

export default function XuatBangChiTietLoiNhuan({
  soDonHang,
  khachHang,
  hangHoa,
  ops,
  cs,
  soToKhai,
  soCont,
  soBill,
  tongBuy,
  tongSell,
  loiNhuan,
  cuocBuy = 0,
  cuocSell = 0,
  phiNangBuy = 0,
  phiNangSell = 0,
  phiHaBuy = 0,
  phiHaSell = 0,
  phiKhacBuy = 0,
  phiKhacSell = 0,
}: Props) {
  async function handleExport() {
    const logo = await taiLogoCongTy();

    const columns: ExcelColumn[] = [
      { header: "", key: "a", width: 24 },
      { header: "", key: "b", width: 14 },
      { header: "", key: "c", width: 18 },
      { header: "", key: "d", width: 16 },
      { header: "", key: "e", width: 22 },
      { header: "", key: "f", width: 16 },
      { header: "", key: "g", width: 18 },
      { header: "", key: "h", width: 20 },
    ];

    const fmt = (n: number) => (n ? Math.round(n).toLocaleString("en-US") : "-");

    const rows: (string | number)[][] = [
      ["BẢNG CHI TIẾT LỢI NHUẬN", "", "", "", "", "", "", ""],
      ["", "", "", "", "", "", "STK no. 108287683930", ""],
      ["CTY CHÂU HOÀNG PHÁT", "", "", "", "", "", "file no. " + soDonHang, ""],
      ["", "", "", "", "", "", "", ""],
      ["buy :", "PHÂN LOẠI", "SỐ HĐ CHI HỘ", "VNĐ", "sell :", "VNĐ", "OPS:", ops || ""],
      ["", "", "", "", "", "", "CS:", cs || ""],
      ["", "", "", "", "", "", "Số tờ khai:", soToKhai || ""],
      ["", "", "", "", "", "", "Số cont:", soCont || ""],
      ["", "", "", "", "", "", "Số bill:", soBill || ""],
      ["", "", "", "", "", "", "", ""],
      ["Cước Vận Chuyển", "Nội bộ", "", fmt(cuocBuy), "Cước Vận Chuyển", fmt(cuocSell), "", ""],
      ["Phí Nâng", "Chi hộ", "", fmt(phiNangBuy), "Phí Nâng", fmt(phiNangSell), "", ""],
      ["Phí Hạ", "Chi hộ", "", fmt(phiHaBuy), "Phí Hạ", fmt(phiHaSell), "", ""],
      ["Phí khác", "Nội bộ", "", fmt(phiKhacBuy), "Phí khác", fmt(phiKhacSell), "", ""],
      ["", "", "", "", "", "", "", ""],
      ["TỔNG CỘNG", "", "", fmt(tongBuy), "TỔNG CỘNG", fmt(tongSell), "COMMS", ""],
      ["GIAO NHẬN:", "", "", fmt(tongBuy), "", "", "profit (lợi nhuận):", fmt(loiNhuan)],
      ["", "", "", "", "", "", "", ""],
      ["Description (tên hàng hóa) :", hangHoa || "", "", "", "", "", "", ""],
      ["", "", "", "", "", "", "Ký Tên Và Đóng Dấu", ""],
    ];

    await xuatExcelKeO(`bang-chi-tiet-loi-nhuan-${soDonHang}.xlsx`, {
      sheetName: "Lợi nhuận",
      headerLines: [
        ...CONG_TY_HEADER_LINES,
        { text: "BẢNG CHI TIẾT LỢI NHUẬN", bold: true, size: 14, align: "center" },
      ],
      logo: logo ? { data: logo.data, extension: logo.extension, rows: 5, cols: 3 } : undefined,
      columns,
      rows,
    });
  }

  return (
    <button
      onClick={handleExport}
      className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
    >
      Xuất Bảng chi tiết lợi nhuận
    </button>
  );
}
