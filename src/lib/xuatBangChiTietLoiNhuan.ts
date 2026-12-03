import ExcelJS from "exceljs";
import type { DongLoiNhuan } from "./bangChiTietLoiNhuan";

export interface BangLoiNhuan {
  soDonHang: string;
  khachHang: string;
  hangHoa?: string;
  ops?: string;
  cs?: string;
  giaoNhan?: string;
  tamUng: number;
  hoaHong: number;
  rows: DongLoiNhuan[];
}

export function taoBangChiTietLoiNhuan(data: BangLoiNhuan) {
  const wb = new ExcelJS.Workbook();
  themBangChiTietLoiNhuan(wb, data, "Lợi nhuận");
  return wb;
}

export function themBangChiTietLoiNhuan(wb: ExcelJS.Workbook, data: BangLoiNhuan, tenSheet: string) {
  const ws = wb.addWorksheet(tenSheet, {
    views: [{ showGridLines: false }],
    pageSetup: { paperSize: 9, orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });
  ws.columns = [20, 13, 17, 12, 20, 17, 17, 15].map((width) => ({ width }));
  const totalRow = 8 + Math.max(data.rows.length, 4);
  const footer = totalRow + 5;
  ws.pageSetup.printArea = `A1:H${footer}`;

  const line = { style: "thin" as const };
  for (let r = 1; r <= footer; r++) {
    ws.getRow(r).height = r === 1 ? 44 : r === footer ? 49 : r >= 8 && r < totalRow ? 48 : 15;
    for (let c = 1; c <= 8; c++) {
      const cell = ws.getCell(r, c);
      cell.font = { name: "Times New Roman", size: 11 };
      cell.alignment = { vertical: "middle", wrapText: true };
      cell.border = { top: line, left: line, bottom: line, right: line };
    }
  }

  function put(address: string, value: ExcelJS.CellValue, options: {
    bold?: boolean; center?: boolean; size?: number; red?: boolean; yellow?: boolean;
  } = {}) {
    const cell = ws.getCell(address);
    cell.value = value;
    cell.font = { ...cell.font, bold: options.bold, size: options.size ?? 11,
      color: options.red ? { argb: "FFFF0000" } : undefined };
    if (options.center) cell.alignment = { ...cell.alignment, horizontal: "center" };
    if (options.yellow) cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFFFF00" } };
    return cell;
  }

  function money(address: string, value: ExcelJS.CellValue, bold = false, red = false) {
    const cell = put(address, value, { bold, red });
    cell.numFmt = '#,##0;(#,##0);"-"';
    cell.alignment = { ...cell.alignment, horizontal: "right" };
  }

  ws.mergeCells("A1:H1");
  put("A1", "BẢNG CHI TIẾT LỢI NHUẬN", { bold: true, center: true, size: 15 });
  ws.mergeCells("A2:F3");
  put("A2", "CTY CHÂU HOÀNG PHÁT", { bold: true, center: true, size: 14 });
  ws.mergeCells("G2:H2");
  put("G2", "STK no. 108287683930", { bold: true, yellow: true });
  ws.mergeCells("G3:H3");
  put("G3", `file no. ${data.soDonHang}`, { bold: true });
  ["buy :", "PHÂN LOẠI", "SỐ HĐ CHI HỘ", "VNĐ", "sell :", "VNĐ"].forEach((label, index) => {
    put(`${"ABCDEF"[index]}4`, label, { bold: true, center: ![0, 4].includes(index) });
  });
  put("A5", data.giaoNhan || "");
  put("A6", "GNHẬN ỨNG");
  money("D6", data.tamUng);
  put("E5", "OPS", { bold: true });
  put("F5", data.ops || "", { center: true, yellow: true });
  put("E6", "CS", { bold: true });
  put("F6", data.cs || "", { center: true });

  ws.mergeCells("A7:D7");
  ws.mergeCells("E7:F7");
  put("A7", "CHI PHÍ LÀM HÀNG", { bold: true, center: true });
  put("E7", "THU KHÁCH HÀNG", { bold: true, center: true });
  ws.mergeCells(`G4:G${totalRow - 1}`);
  ws.mergeCells(`H4:H${totalRow - 1}`);
  put("G4", "profit (lợi nhuận):", { center: true });

  const buy = data.rows.reduce((total, row) => total + (row.buy ?? 0), 0);
  const sell = data.rows.reduce((total, row) => total + (row.sell ?? 0), 0);
  data.rows.forEach((row, i) => {
    const r = i + 8;
    put(`A${r}`, row.tenBuy);
    put(`B${r}`, row.chiHo ? "Chi hộ" : "Nội bộ", { center: true });
    put(`C${r}`, row.soHoaDon, { center: true });
    money(`D${r}`, row.buy);
    put(`E${r}`, row.tenSell);
    money(`F${r}`, row.sell);
  });

  put(`A${totalRow}`, "TONG CONG");
  put(`E${totalRow}`, "TONG CONG");
  money(`D${totalRow}`, { formula: `SUM(D8:D${totalRow - 1})`, result: buy }, true);
  money(`F${totalRow}`, { formula: `SUM(F8:F${totalRow - 1})`, result: sell }, true);
  money("H4", { formula: `F${totalRow}-D${totalRow}`, result: sell - buy }, true);

  put(`A${totalRow + 1}`, "GIAO NHẬN:", { bold: true });
  money(`D${totalRow + 1}`, { formula: `D${totalRow}`, result: buy }, true);
  ws.mergeCells(`A${totalRow + 2}:D${totalRow + 2}`);
  put(`A${totalRow + 2}`, "Công ty giao dịch");
  ws.mergeCells(`E${totalRow + 2}:F${totalRow + 2}`);
  put(`E${totalRow + 2}`, "hãng tàu", { center: true });
  ws.mergeCells(`A${totalRow + 3}:D${totalRow + 4}`);
  ws.mergeCells(`E${totalRow + 3}:F${totalRow + 4}`);
  put(`A${totalRow + 3}`, data.khachHang, { bold: true, center: true });

  ws.getRow(totalRow + 3).height = 28;
  ws.getRow(totalRow + 4).height = 24;
  put(`G${totalRow}`, "COMMS", { bold: true, red: true });
  money(`H${totalRow}`, data.hoaHong || null);
  ws.mergeCells(`G${totalRow + 1}:G${totalRow + 2}`);
  ws.mergeCells(`H${totalRow + 1}:H${totalRow + 2}`);
  put(`G${totalRow + 1}`, "GN ỨNG", { center: true });
  money(`H${totalRow + 1}`, { formula: "D6", result: data.tamUng });
  put(`G${totalRow + 3}`, "CHI PHÍ GN", { bold: true, red: true, center: true });
  money(`H${totalRow + 3}`, { formula: `D${totalRow}`, result: buy }, true, true);
  put(`G${totalRow + 4}`, "GN NỢ", { center: true });
  money(`H${totalRow + 4}`, { formula: `H${totalRow + 1}-H${totalRow + 3}`, result: data.tamUng - buy });

  ws.mergeCells(`A${footer}:D${footer}`);
  ws.mergeCells(`E${footer}:F${footer}`);
  ws.mergeCells(`G${footer}:H${footer}`);
  put(`A${footer}`, "Description (tên hàng hóa) :", { center: true });
  put(`E${footer}`, data.hangHoa || "", { bold: true, center: true });
  put(`G${footer}`, "Ký Tên Và Đóng Dấu", { bold: true, center: true });
}
