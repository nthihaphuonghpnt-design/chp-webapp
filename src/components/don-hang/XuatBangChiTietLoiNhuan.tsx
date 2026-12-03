"use client";

import ExcelJS from "exceljs";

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

function thinBorder(cell: ExcelJS.Cell) {
  cell.border = {
    top: { style: "thin" },
    left: { style: "thin" },
    bottom: { style: "thin" },
    right: { style: "thin" },
  };
}

function yellow(cell: ExcelJS.Cell) {
  cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } };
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
      { width: 22 }, { width: 12 }, { width: 14 }, { width: 14 },
      { width: 22 }, { width: 14 }, { width: 16 }, { width: 16 },
    ];

    const fmt = (n: number) => (n ? Math.round(n).toLocaleString("en-US") : "-");

    // Row 1: Title
    ws.mergeCells("A1:H1");
    const title = ws.getCell("A1");
    title.value = "BẢNG CHI TIẾT LỢI NHUẬN";
    title.font = { bold: true, size: 16 };
    title.alignment = { horizontal: "center", vertical: "middle" };
    thinBorder(title);

    // Row 2: Company + STK
    ws.mergeCells("A2:F2");
    const cty = ws.getCell("A2");
    cty.value = "CTY CHÂU HOÀNG PHÁT";
    cty.font = { bold: true, size: 14 };
    cty.alignment = { horizontal: "center" };
    thinBorder(cty);
    const stk = ws.getCell("G2");
    stk.value = "STK no. 108287683930";
    yellow(stk);
    thinBorder(stk);
    ws.getCell("H2").value = "";
    thinBorder(ws.getCell("H2"));

    // Row 3: file no
    ws.getCell("G3").value = "file no. " + soDonHang;
    thinBorder(ws.getCell("G3"));

    // Row 4: buy / sell headers
    ws.getCell("A4").value = "buy :";
    ws.getCell("B4").value = "PHÂN LOẠI";
    ws.getCell("C4").value = "SỐ HĐ CHI HỘ";
    ws.getCell("D4").value = "VNĐ";
    ws.getCell("E4").value = "sell :";
    ws.getCell("F4").value = "VNĐ";
    ["A4","B4","C4","D4","E4","F4"].forEach(c => {
      const cell = ws.getCell(c);
      cell.font = { bold: true };
      thinBorder(cell);
    });

    // Row 5: OPS / CS
    ws.getCell("E5").value = "OPS";
    yellow(ws.getCell("E5"));
    ws.getCell("F5").value = ops || "";
    yellow(ws.getCell("F5"));
    thinBorder(ws.getCell("E5"));
    thinBorder(ws.getCell("F5"));
    ws.getCell("E6").value = "CS";
    ws.getCell("F6").value = cs || "";
    thinBorder(ws.getCell("E6"));
    thinBorder(ws.getCell("F6"));

    // Row 7: section headers
    ws.mergeCells("A7:D7");
    ws.getCell("A7").value = "CHI PHÍ LÀM HÀNG";
    ws.getCell("A7").font = { bold: true };
    ws.getCell("A7").alignment = { horizontal: "center" };
    thinBorder(ws.getCell("A7"));
    ws.mergeCells("E7:F7");
    ws.getCell("E7").value = "THU KHÁCH HÀNG";
    ws.getCell("E7").font = { bold: true };
    ws.getCell("E7").alignment = { horizontal: "center" };
    thinBorder(ws.getCell("E7"));

    // Data rows starting from row 8
    const rowsData = [
      ["Cước Vận Chuyển", "Nội bộ", "", fmt(cuocBuy), "Cước Vận Chuyển", fmt(cuocSell)],
      ["Phí Nâng", "Chi hộ", "", fmt(phiNangBuy), "Phí Nâng", fmt(phiNangSell)],
      ["Phí Hạ", "Chi hộ", "", fmt(phiHaBuy), "Phí Hạ", fmt(phiHaSell)],
      ["Phí khác", "Nội bộ", "", fmt(phiKhacBuy), "Phí khác", fmt(phiKhacSell)],
    ];

    rowsData.forEach((row, idx) => {
      const r = 8 + idx;
      row.forEach((val, c) => {
        const cell = ws.getCell(r, c + 1);
        cell.value = val;
        thinBorder(cell);
        if (c === 3 || c === 5) cell.alignment = { horizontal: "right" };
      });
    });

    // Totals row 12
    ws.getCell("A12").value = "TONG CONG";
    ws.getCell("D12").value = fmt(tongBuy);
    ws.getCell("E12").value = "TONG CONG";
    ws.getCell("F12").value = fmt(tongSell);
    ["A12","D12","E12","F12"].forEach(c => {
      const cell = ws.getCell(c);
      cell.font = { bold: true };
      thinBorder(cell);
    });
    ws.getCell("G12").value = "COMMS";
    thinBorder(ws.getCell("G12"));

    // GIAO NHAN
    ws.getCell("A13").value = "GIAO NHẬN:";
    ws.getCell("D13").value = fmt(tongBuy);
    thinBorder(ws.getCell("A13"));
    thinBorder(ws.getCell("D13"));

    // Profit
    ws.mergeCells("G14:G15");
    ws.getCell("G14").value = "profit (lợi nhuận):";
    ws.getCell("G14").alignment = { vertical: "middle" };
    ws.getCell("H14").value = fmt(loiNhuan);
    ws.getCell("H14").font = { bold: true, color: { argb: "FF0000FF" } };
    thinBorder(ws.getCell("G14"));
    thinBorder(ws.getCell("H14"));

    // Bottom sections
    ws.mergeCells("A16:D17");
    ws.getCell("A16").value = "SAO MÂY";
    ws.getCell("A16").alignment = { horizontal: "center", vertical: "middle" };
    thinBorder(ws.getCell("A16"));

    ws.getCell("E16").value = "hang tau";
    thinBorder(ws.getCell("E16"));

    ws.getCell("G16").value = "GN UNG";
    thinBorder(ws.getCell("G16"));
    ws.getCell("H16").value = "-";
    thinBorder(ws.getCell("H16"));

    ws.getCell("G17").value = "CHI PHI GN";
    thinBorder(ws.getCell("G17"));
    ws.getCell("H17").value = fmt(tongBuy);
    thinBorder(ws.getCell("H17"));

    ws.getCell("G18").value = "GN NỢ";
    thinBorder(ws.getCell("G18"));
    ws.getCell("H18").value = `(${fmt(tongBuy)})`;
    thinBorder(ws.getCell("H18"));

    // Description
    ws.getCell("A20").value = "Description (tên hàng hóa) :";
    ws.mergeCells("E20:F20");
    ws.getCell("E20").value = hangHoa || "";
    ws.getCell("E20").font = { bold: true };
    ws.getCell("G20").value = "Ký Tên Và Đóng Dấu";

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
