"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { xuatExcelKeO, CONG_TY_HEADER_LINES, taiLogoCongTy, type ExcelColumn } from "@/lib/excel";
import { IMPORT_COLUMNS, docDonHangExcel, type MasterData } from "@/lib/donHangExcel";
import { createClient } from "@/lib/supabase/client";

export default function DonHangExcelTools({
  rows,
  masterData,
  canImport,
}: {
  rows: Record<string, unknown>[];
  masterData: MasterData;
  canImport: boolean;
}) {
  const supabase = createClient();
  const [importing, setImporting] = useState(false);
  const [summary, setSummary] = useState<{ success: number; errors: string[] } | null>(null);

  function handleDownloadTemplate() {
    const headers = IMPORT_COLUMNS.map((c) => c.header);
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mẫu nhập đơn hàng");

    const guideRows: (string | undefined)[][] = [["Cột", "Giá trị hợp lệ"]];
    guideRows.push(["Khách hàng", masterData.khachHang.map((k) => k.ten_viet_tat || k.ten_day_du).join(", ")]);
    guideRows.push(["Sale phụ trách", masterData.saleList.map((s) => s.ten).join(", ")]);
    guideRows.push(["Hiện trường phụ trách", masterData.hienTruongList.map((s) => s.ten).join(", ")]);
    guideRows.push(["Chứng từ phụ trách", masterData.chungTuList.map((s) => s.ten).join(", ")]);
    guideRows.push(["Loại đơn hàng", "Xuất, Nhập, Khác"]);
    guideRows.push(["Loại kích cỡ", "20', 40', 45', Hàng lẻ"]);
    guideRows.push(["Đơn vị tính", "Cont, Chuyến, Kiện, Khối, Tấn, Kg, 2x20"]);
    guideRows.push(["Hàng hóa", masterData.hangHoa.map((o) => o.ten).join(", ")]);
    guideRows.push(["Nơi lấy/đóng/hạ", masterData.diaDiem.map((o) => o.ten).join(", ")]);
    guideRows.push(["Ngày tháng", "Gõ theo định dạng yyyy-mm-dd, ví dụ 2026-08-25"]);
    guideRows.push(["Số container", "Nếu có nhiều container, gõ cách nhau bởi dấu phẩy, ví dụ: SEGU1234567, MSKU7654321"]);
    guideRows.push(["Số đơn hàng", "Để trống thì hệ thống tự đặt số theo đúng Ngày lên đơn. Nếu lô cũ đã có sẵn số quen thuộc (VD CHPNK2607008), gõ đúng số đó vào đây để giữ nguyên — và dùng đúng số này khi nhập file chi phí ở bước sau."]);
    const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
    XLSX.utils.book_append_sheet(wb, wsGuide, "Hướng dẫn");

    XLSX.writeFile(wb, "mau-nhap-don-hang.xlsx");
  }

  async function handleExportExcel() {
    const columns: ExcelColumn[] = [
      { header: "Số đơn hàng", key: "soDonHang", width: 14 },
      { header: "Số container", key: "soCont", width: 16 },
      ...IMPORT_COLUMNS.filter((col) => col.kind !== "containerList" && col.key !== "so_don_hang").map((col) => ({
        header: col.header.replace(/\s*\*.*$/, "").replace(/\s*\(.*\)$/, ""),
        key: col.key,
        width: 16,
      })),
      { header: "Trạng thái", key: "trangThai", width: 14 },
      { header: "OPS xác nhận", key: "ops", width: 12 },
      { header: "CS xác nhận", key: "cs", width: 12 },
    ];
    const v = (x: unknown): string | number => (typeof x === "number" ? x : String(x ?? ""));
    const exportRows = rows.map((row) => [
      v(row.so_don_hang),
      v(row.so_cont_label ?? ""),
      ...IMPORT_COLUMNS.filter((col) => col.kind !== "containerList" && col.key !== "so_don_hang").map((col) => v(row[col.key.replace("_id", "_label")] ?? row[col.key] ?? "")),
      v(row.trang_thai),
      row.ops_xac_nhan ? "Có" : "Không",
      row.cs_xac_nhan ? "Có" : "Không",
    ]);
    const logo = await taiLogoCongTy();
    await xuatExcelKeO(`don-hang-${new Date().toISOString().slice(0, 10)}.xlsx`, {
      sheetName: "Đơn hàng",
      logo: logo ?? undefined,
      headerLines: [...CONG_TY_HEADER_LINES, "", { text: "DANH SÁCH ĐƠN HÀNG", bold: true, size: 12 }],
      columns,
      rows: exportRows,
    });
  }

  async function handleImportFile(file: File) {
    setImporting(true);
    setSummary(null);

    const buf = await file.arrayBuffer();

    const {
      data: { user },
    } = await supabase.auth.getUser();
    const { data: nv } = await supabase.from("nhan_vien").select("id").eq("auth_user_id", user?.id).single();

    const { records, containerListsByRecord, errors } = docDonHangExcel(buf, masterData);
    for (const record of records) record.nguoi_tao_id = nv?.id;

    if (records.length === 0) {
      setSummary({ success: 0, errors: errors.length ? errors : ["File không có dòng dữ liệu hợp lệ."] });
      setImporting(false);
      return;
    }

    const { data, error: err } = await supabase.from("don_hang").insert(records).select();

    if (err) {
      setImporting(false);
      setSummary({ success: 0, errors: [...errors, `Lỗi khi lưu: ${err.message}`] });
      return;
    }

    // Moi don hang vua tao, kem theo dung danh sach container cua dong Excel
    // tuong ung (cung thu tu voi records/containerListsByRecord) — tach moi
    // so container thanh 1 dong rieng trong don_hang_container, giong het
    // cach lam o form tao 1 don hang.
    const containerRows = (data ?? []).flatMap((row, i) =>
      (containerListsByRecord[i] ?? []).map((so_cont) => ({ don_hang_id: row.id, so_cont }))
    );
    if (containerRows.length > 0) {
      const { error: contErr } = await supabase.from("don_hang_container").insert(containerRows);
      if (contErr) errors.push(`Lỗi khi lưu số container: ${contErr.message}`);
    }

    setImporting(false);
    setSummary({ success: data?.length ?? 0, errors });
    if (data && data.length > 0) {
      setTimeout(() => window.location.reload(), 1500);
    }
  }

  return (
    <div className="mb-4">
      <div className="flex flex-wrap gap-2">
        <button onClick={handleExportExcel} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">
          Xuất Excel
        </button>
        {canImport && (
          <>
            <button onClick={handleDownloadTemplate} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">
              Tải mẫu Excel
            </button>
            <label className="cursor-pointer rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700">
              {importing ? "Đang nhập..." : "Nhập từ Excel"}
              <input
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

      {summary && (
        <div
          className={`mt-3 rounded-lg border p-3 text-sm ${
            summary.errors.length > 0 ? "border-amber-300 bg-amber-50 text-amber-800" : "border-green-300 bg-green-50 text-green-800"
          }`}
        >
          <p className="font-medium">
            Đã nhập thành công {summary.success} đơn hàng
            {summary.errors.length > 0 ? `, ${summary.errors.length} dòng lỗi:` : "."}
          </p>
          {summary.success > 0 && <p className="text-xs">Đang tải lại danh sách...</p>}
          {summary.errors.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5">
              {summary.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
