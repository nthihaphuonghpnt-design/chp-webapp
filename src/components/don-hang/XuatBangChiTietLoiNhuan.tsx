"use client";

import ExcelJS from "exceljs";
import { taiLogoCongTy, CONG_TY } from "@/lib/excel";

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

function setBorder(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: "thin" },
    left: { style: "thin" },
    bottom: { style: "thin" },
    right: { style: "thin" },
  };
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
    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet("Lợi nhuận");

    ws.columns = [
      { width: 22 },
      { width: 14 },
      { width: 16 },
      { width: 16 },
      { width: 22 },
      { width: 16 },
      { width: 16 },
      { width: 20 },
    ];

    const fmt = (n: number) => (n ? Math.round(n).toLocaleString("en-US") : "-");

    // Title
    ws.mergeCells("A1:F1");
    const title = ws.getCell("A1");
    title.value = "BẢNG CHI TIẾT LỢI NHUẬN";
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: "center" };

    // Company + STK
    ws.mergeCells("A3:D3");
    ws.getCell("A3").value = "CTY CHÂU HOÀNG PHÁT";
    ws.getCell("A3").font = { bold: true, size: 12 };
    ws.getCell("G3").value = "STK no. 108287683930";
    ws.getCell("G3").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } };
    ws.getCell("G4").value = "file no. " + soDonHang;

    // Buy / Sell header
    ws.getCell("A6").value = "buy :";
    ws.getCell("B6").value = "PHÂN LOẠI";
    ws.getCell("C6").value = "SỐ HĐ CHI HỘ";
    ws.getCell("D6").value = "VNĐ";
    ws.getCell("E6").value = "sell :";
    ws.getCell("F6").value = "VNĐ";
    ["A6", "B6", "C6", "D6", "E6", "F6"].forEach((c) => {
      const cell = ws.getCell(c);
      cell.font = { bold: true };
      setBorder(cell);
    });

    // Right side info
    ws.getCell("G6").value = "OPS:";
    ws.getCell("H6").value = ops || "";
    ws.getCell("G7").value = "CS:";
    ws.getCell("H7").value = cs || "";
    ws.getCell("G8").value = "Số tờ khai:";
    ws.getCell("H8").value = soToKhai || "";
    ws.getCell("G9").value = "Số cont:";
    ws.getCell("H9").value = soCont || "";
    ws.getCell("G10").value = "Số bill:";
    ws.getCell("H10").value = soBill || "";

    // Data rows
    const dataRows = [
      ["Cước Vận Chuyển", "Nội bộ", "", fmt(cuocBuy), "Cước Vận Chuyển", fmt(cuocSell)],
      ["Phí Nâng", "Chi hộ", "", fmt(phiNangBuy), "Phí Nâng", fmt(phiNangSell)],
      ["Phí Hạ", "Chi hộ", "", fmt(phiHaBuy), "Phí Hạ", fmt(phiHaSell)],
      ["Phí khác", "Nội bộ", "", fmt(phiKhacBuy), "Phí khác", fmt(phiKhacSell)],
    ];

    dataRows.forEach((row, i) => {
      const r = 8 + i;
      row.forEach((val, col) => {
        const cell = ws.getCell(r, col + 1);
        cell.value = val;
        setBorder(cell);
      });
    });

    // Totals
    const totalRow = 13;
    ws.getCell(totalRow, 1).value = "TỔNG CỘNG";
    ws.getCell(totalRow, 4).value = fmt(tongBuy);
    ws.getCell(totalRow, 5).value = "TỔNG CỘNG";
    ws.getCell(totalRow, 6).value = fmt(tongSell);
    [1, 4, 5, 6].forEach((c) => {
      const cell = ws.getCell(totalRow, c);
      cell.font = { bold: true };
      setBorder(cell);
    });

    ws.getCell(14, 1).value = "GIAO NHẬN:";
    ws.getCell(14, 4).value = fmt(tongBuy);
    setBorder(ws.getCell(14, 1));
    setBorder(ws.getCell(14, 4));

    ws.getCell(15, 7).value = "profit (lợi nhuận):";
    ws.getCell(15, 8).value = fmt(loiNhuan);
    ws.getCell(15, 8).font = { bold: true, color: { argb: "FF0000FF" } };

    // Description
    ws.getCell(17, 1).value = "Description (tên hàng hóa) :";
    ws.mergeCells("B17:D17");
    ws.getCell("B17").value = hangHoa || "";

    ws.getCell(19, 7).value = "Ký Tên Và Đóng Dấu";

    // Download
    const buf = await wb.xlsx.writeBuffer();
    const blob = new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bang-chi-tiet-loi-nhuan-${soDonHang}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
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
