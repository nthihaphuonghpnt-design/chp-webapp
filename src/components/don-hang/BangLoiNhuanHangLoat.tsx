"use client";

import { useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { docDonHangExcel, ketHopThongTinLoExcel, IMPORT_COLUMNS, type MasterData } from "@/lib/donHangExcel";
import { useRouter } from "next/navigation";
import { nhapLoiNhuanHangLoat, xuatLoiNhuanHangLoat } from "@/app/(app)/don-hang/bang-loi-nhuan-actions";
import { docBangLoiNhuan, docDoiChieuBangLoiNhuan, docSoDonBangLoiNhuan, type DongLoiNhuan } from "@/lib/bangChiTietLoiNhuan";
import { docCacSheetLoiNhuan, doiChieuNguoiTra } from "@/lib/nhapBangChiTietLoiNhuan";
import { taiLogoCongTy, taiWorkbook, taoWorkbook } from "@/lib/excel";
import { themBangChiTietLoiNhuan } from "@/lib/xuatBangChiTietLoiNhuan";

interface LoNhap {
  donMoi?: { record: Record<string, unknown>; containers: string[] };
  doiTac?: { code: string; ten: string }[];
  source: string;
  ma: string;
  rows: DongLoiNhuan[];
  error?: string;
  saved?: boolean;
  doiChieu?: ReturnType<typeof docDoiChieuBangLoiNhuan>;
}

const buttonClass = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium disabled:opacity-50";
const format = new Intl.NumberFormat("vi-VN");
const batchSize = 8;
const errorMessage = (error: unknown) => error instanceof Error ? error.message : "Vui lòng thử lại.";

export default function BangLoiNhuanHangLoat({
  selected, canImport, canExportProfit, canImportProfit, orderRows, masterData,
}: {
  selected: string[];
  canImport: boolean;
  canExportProfit: boolean;
  canImportProfit: boolean;
  orderRows: Record<string, unknown>[];
  masterData: MasterData;
}) {
  const router = useRouter();
  const busy = useRef(false);
  const [working, setWorking] = useState("");
  const [loNhap, setLoNhap] = useState<LoNhap[]>([]);
  const [thongBao, setThongBao] = useState("");
  const [loiXuat, setLoiXuat] = useState<string[]>([]);
  const sanSang = loNhap.filter((lo) => !lo.error && !lo.saved);

  async function run(label: string, action: () => Promise<void>) {
    if (busy.current) return;
    busy.current = true;
    setWorking(label);
    setThongBao("");
    try {
      await action();
    } catch (error) {
      setThongBao(errorMessage(error));
    } finally {
      busy.current = false;
      setWorking("");
    }
  }

  function themSheetDonHang(wb: ReturnType<typeof taoWorkbook>, orders: Record<string, unknown>[]) {
    const sheet = wb.addWorksheet("Đơn hàng");
    sheet.addRow(IMPORT_COLUMNS.map((col) => col.header)).font = { bold: true };
    for (const order of orders) {
      sheet.addRow(IMPORT_COLUMNS.map(({ key }) => {
        const value = key === "so_cont_ban_dau" ? order.so_cont_label
          : order[key.replace("_id", "_label")] ?? order[key];
        return typeof value === "number" ? value : String(value ?? "");
      }));
    }
    for (const column of sheet.columns) column.width = 22;
    for (const [index, item] of IMPORT_COLUMNS.entries()) {
      if (item.kind === "text" || item.kind === "containerList") sheet.getColumn(index + 1).numFmt = "@";
    }
  }

  async function handleTemplate() {
    await run("Đang tạo mẫu", async () => {
      const wb = taoWorkbook();
      if (canImportProfit) {
        themBangChiTietLoiNhuan(wb, { soDonHang: "MA_LO", khachHang: "", rows: [],
          tamUng: 0, thuongCs: 0, thuongOps: 0, giaoNhanDaTra: 0, opsDaTra: 0 }, "Mẫu lợi nhuận", await taiLogoCongTy());
      }
      themSheetDonHang(wb, []);
      const guide = wb.addWorksheet("Hướng dẫn");
      guide.getColumn(1).width = 115;
      guide.addRows([
        ["Trên sheet Đơn hàng, nhập khách hàng theo danh mục và ngày lên đơn (yyyy-mm-dd)."],
        ["Nếu có sheet lợi nhuận, nhập cùng một mã ở Số đơn hàng và file no. của sheet đó."],
        ["Có thể để trống số đơn hàng khi chỉ tạo đơn và không nhập chi phí kèm theo."],
        ["Khách hàng: " + masterData.khachHang.map((k) => k.ten_viet_tat || k.ten_day_du).join(", ")],
        ["Hàng hóa: " + masterData.hangHoa.map((h) => h.ten).join(", ")],
        ["Số container: nhập các số container cách nhau bằng dấu phẩy."],
        ["Lợi nhuận: cột I chọn người trả, cột J nhập mã đối tác, cột K ghi số đã trả."],
      ]);
      await taiWorkbook(wb, "mau-don-hang-va-loi-nhuan.xlsx");
    });
  }

  async function handleExport() {
    await run("Đang xuất", async () => {
      setLoiXuat([]);
      const wb = taoWorkbook();
      const logo = await taiLogoCongTy();
      const errors: string[] = [];
      const orders = selected.length ? orderRows.filter((row) => selected.includes(String(row.so_don_hang))) : orderRows;
      const codes = orders.map((row) => String(row.so_don_hang));
      for (let i = 0; canExportProfit && i < codes.length; i += batchSize) {
        setWorking(`Đang xuất ${i}/${codes.length} lô`);
        const batch = codes.slice(i, i + batchSize);
        try {
          for (const result of await xuatLoiNhuanHangLoat(batch)) {
            if (!result.bang) {
              errors.push(`${result.ma} · ${result.error}`);
              continue;
            }
            const safeName = result.ma.replace(/[\\/?*:[\]]/g, "-").slice(0, 31) || "Lợi nhuận";
            const sheetName = safeName.toLowerCase() === "đơn hàng" || wb.getWorksheet(safeName) ? `${safeName.slice(0, 23)}-${wb.worksheets.length + 1}` : safeName;
            themBangChiTietLoiNhuan(wb, result.bang, sheetName, logo);
          }
        } catch (error) {
          errors.push(`${batch.join(", ")} · ${errorMessage(error)}`);
        }
      }
      themSheetDonHang(wb, orders);
      setLoiXuat(errors);
      if (orders.length) await taiWorkbook(wb, "don-hang-va-loi-nhuan.xlsx");
      setThongBao(`Đã xuất ${orders.length} đơn hàng${canExportProfit ? `, ${wb.worksheets.length - 1} bảng lợi nhuận` : ""}.`);
    });
  }

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    await run("Đang đọc Excel", async () => {
      setLoNhap([]);
      const entries: LoNhap[] = [];
      const danhSachDon = new Map<string, NonNullable<LoNhap["donMoi"]>>();
      const codesOnFile = new Set<string>();
      const sheetTheoMa = new Map<string, unknown[][]>();
      const existing = new Set(orderRows.map((row) => String(row.so_don_hang).toUpperCase()));
      const supabase = createClient();
      for (const file of files) {
        try {
          const buffer = await file.arrayBuffer();
          const parsed = docDonHangExcel(buffer, masterData);
          for (const error of parsed.errors) entries.push({ ma: "", source: file.name, rows: [], error });
          for (const [index, record] of parsed.records.entries()) {
            const ma = String(record.so_don_hang ?? "").trim().toUpperCase();
            const donMoi = { record: { ...record, so_don_hang: ma || null }, containers: parsed.containerListsByRecord[index] };
            if (!ma) entries.push({ ma: "", source: file.name, rows: [], donMoi });
            else if (danhSachDon.has(ma)) codesOnFile.add(ma);
            else danhSachDon.set(ma, donMoi);
          }
          const sheets = docCacSheetLoiNhuan(buffer);
          if (!sheets.length && !parsed.records.length && !parsed.errors.length) throw new Error("Không tìm thấy dữ liệu đơn hàng hoặc bảng lợi nhuận.");
          for (const sheet of sheets) {
            const source = `${file.name} / ${sheet.name}`;
            let ma = "";
            try {
              if (!canImportProfit) throw new Error("Chỉ Kế toán được nhập bảng lợi nhuận.");
              ma = docSoDonBangLoiNhuan(sheet.rows);
              const rows = docBangLoiNhuan(sheet.rows, ma, true);
              if (sheetTheoMa.has(ma)) codesOnFile.add(ma);
              else sheetTheoMa.set(ma, sheet.rows);
              if (rows.length) entries.push({ source, ma, rows, doiChieu: docDoiChieuBangLoiNhuan(sheet.rows) });
            } catch (error) {
              entries.push({ source, ma, rows: [], error: errorMessage(error) });
            }
          }
        } catch (error) {
          entries.push({ source: file.name, ma: "", rows: [], error: errorMessage(error) });
        }
      }
      for (const [ma, donGoc] of danhSachDon) {
        const sheet = sheetTheoMa.get(ma);
        const donMoi = sheet ? ketHopThongTinLoExcel(donGoc, sheet) : donGoc;
        const linked = entries.filter((entry) => entry.ma === ma);
        const error = codesOnFile.has(ma) ? "Mã đơn bị trùng trong các sheet Excel." : undefined;
        if (linked.length) {
          for (const item of linked) {
            item.error = item.error || error;
            if (!existing.has(ma)) {
              item.donMoi = donMoi;
              item.rows = item.rows.filter((row) => row.tenSell !== "Giá bán đơn hàng" || row.buy != null || row.sell !== donMoi.record.gia);
            }
          }
        } else if (error || !existing.has(ma)) entries.push({ ma, source: "Đơn hàng", rows: [], donMoi, error });
      }
      const counts = new Map<string, number>();
      for (const lo of entries) if (lo.ma) counts.set(lo.ma, (counts.get(lo.ma) ?? 0) + 1);
      const candidates = entries.filter((lo) => {
        if (codesOnFile.has(lo.ma) || (counts.get(lo.ma) ?? 0) > 1) lo.error = "Mã lô xuất hiện nhiều lần trong các bảng đã chọn.";
        return !lo.error;
      });

      for (const item of candidates.filter((entry) => entry.donMoi && entry.rows.length)) {
        try {
          const matches = await doiChieuNguoiTra(supabase, item.rows, item.donMoi?.record.hien_truong_phu_trach_id as string | undefined);
          item.doiTac = [...matches].map(([code, match]) => ({ code, ten: match.ten }));
        } catch (error) {
          item.error = errorMessage(error);
        }
      }
      const existingOrders = candidates.filter((item) => !item.donMoi);
      for (let i = 0; i < existingOrders.length; i += batchSize) {
        const batch = existingOrders.slice(i, i + batchSize);
        setWorking(`Đang đối chiếu ${i}/${candidates.length} lô`);
        try {
          const results = await nhapLoiNhuanHangLoat(batch.map(({ ma, rows }) => ({ ma, rows })), false);
          for (const [index, result] of results.entries()) {
            batch[index].error = result.error;
            batch[index].doiTac = result.doiTac;
          }
        } catch (error) {
          for (const item of batch) item.error = errorMessage(error);
        }
      }
      setLoNhap(entries);
    });
  }

  async function handleConfirm() {
    await run("Đang nhập", async () => {
      let saved = 0;
      let taoMoi = 0;
      const supabase = createClient();
      for (const [position, item] of sanSang.entries()) {
        setWorking(`Đang nhập ${position + 1}/${sanSang.length} lô`);
        let ma = item.ma;
        let error = "";
        let daTaoDon = false;
        try {
          if (item.donMoi) {
            const { data, error } = await supabase.rpc("tao_don_hang_excel", {
              p_record: item.donMoi.record, p_containers: item.donMoi.containers,
            });
            if (error) throw new Error(error.message);
            ma = String(data);
            daTaoDon = true;
            taoMoi++;
          }
          if (item.rows.length) {
            const [result] = await nhapLoiNhuanHangLoat([{ ma, rows: item.rows }], true);
            if (result.error) throw new Error(result.error);
          }
          saved++;
        } catch (err) {
          error = (daTaoDon ? "Đã tạo đơn, chưa lưu chi phí. " : "") + errorMessage(err);
        }
        setLoNhap((previous) => previous.map((lo) => lo === item ? { ...lo, ma, error, saved: !error } : lo));
      }
      setThongBao(`Đã xử lý ${saved}/${sanSang.length} lô.`);
      if (saved || taoMoi) router.refresh();
    });
  }

  return (
    <section className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={buttonClass} disabled={!orderRows.length || !!working} onClick={handleExport}>
          Xuất Excel
        </button>
        {canImport && <button type="button" className={buttonClass} disabled={!!working} onClick={handleTemplate}>Tải Excel mẫu</button>}
        {canImport && (
          <label className={`${buttonClass} cursor-pointer focus-within:ring-2 focus-within:ring-blue-500`}>
            Nhập Excel
            <input className="sr-only" type="file" multiple accept=".xlsx,.xls" disabled={!!working} onChange={handleFiles} />
          </label>
        )}
      </div>
      {canImport && <p className="mt-2 text-xs text-slate-600">
        Cột I chọn người trả. Cột J nhập mã số thuế hoặc mã NCC/đối tác thuê ngoài khi có. Với công ty trả, cột K để trống là trả đủ, nhập 0 nếu chưa trả.
      </p>}
      {(working || thongBao) && <p className="mt-2" role="status">{working || thongBao}</p>}
      {loiXuat.length > 0 && <ul className="mt-2 list-disc pl-5 text-red-700">
        {loiXuat.map((error) => <li key={error}>{error}</li>)}
      </ul>}
      {loNhap.length > 0 && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full bg-white text-left">
            <thead><tr className="border-b text-slate-600">
              <th className="p-2">Mã lô / nguồn</th><th className="p-2 text-right">Số dòng</th>
              <th className="p-2 text-right">Tổng chi</th><th className="p-2 text-right">Tổng thu</th>
              <th className="p-2">Kết quả kiểm tra</th>
            </tr></thead>
            <tbody>{loNhap.map((lo, index) => (
              <tr key={index} className="border-b border-slate-200">
                <td className="p-2">
                  <strong>{lo.ma}</strong><div className="text-xs text-slate-500">{lo.source}</div>
                  {lo.doiTac?.map(({ code, ten }) => <div key={code} className="text-xs">{code} · {ten}</div>)}
                  {!!lo.doiChieu?.length && <details className="mt-1 text-xs text-slate-600">
                    <summary>Đối chiếu (tham khảo)</summary>
                    <dl>{lo.doiChieu.map(({ label, value }) => (
                      <div key={label} className="flex justify-between gap-3"><dt>{label}</dt><dd>{format.format(value)}</dd></div>
                    ))}</dl>
                  </details>}
                </td>
                <td className="p-2 text-right">{lo.rows.length || "—"}</td>
                <td className="p-2 text-right">{lo.rows.length ? format.format(lo.rows.reduce((sum, r) => sum + (r.buy ?? 0), 0)) : "—"}</td>
                <td className="p-2 text-right">{lo.rows.length ? format.format(lo.rows.reduce((sum, r) => sum + (r.sell ?? 0), 0)) : "—"}</td>
                <td className={`p-2 ${lo.error ? "text-red-700" : "text-emerald-700"}`}>{lo.error || (lo.saved ? (lo.rows.length ? "Đã lưu chi phí Nháp" : "Đã tạo đơn") : lo.donMoi ? "Tạo đơn mới" : "Có thể nhập chi phí")}</td>
              </tr>
            ))}</tbody>
          </table>
          {sanSang.length > 0 && <button type="button" disabled={!!working} onClick={handleConfirm}
            className="mt-3 rounded-lg bg-blue-600 px-3 py-2 font-medium text-white disabled:opacity-50">
            Xác nhận nhập {sanSang.length} lô hợp lệ
          </button>}
        </div>
      )}
    </section>
  );
}
