"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nhapLoiNhuanHangLoat, xuatLoiNhuanHangLoat } from "@/app/(app)/don-hang/bang-loi-nhuan-actions";
import { docBangLoiNhuan, docDoiChieuBangLoiNhuan, docSoDonBangLoiNhuan, type DongLoiNhuan } from "@/lib/bangChiTietLoiNhuan";
import { docCacSheetLoiNhuan } from "@/lib/nhapBangChiTietLoiNhuan";
import { taiLogoCongTy, taiWorkbook, taoWorkbook } from "@/lib/excel";
import { themBangChiTietLoiNhuan } from "@/lib/xuatBangChiTietLoiNhuan";

interface LoNhap {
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

export default function BangLoiNhuanHangLoat({ selected, canImport }: { selected: string[]; canImport: boolean }) {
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

  async function handleExport() {
    await run("Đang xuất", async () => {
      setLoiXuat([]);
      const wb = taoWorkbook();
      const logo = await taiLogoCongTy();
      const errors: string[] = [];
      for (let i = 0; i < selected.length; i += batchSize) {
        setWorking(`Đang xuất ${i}/${selected.length} lô`);
        const batch = selected.slice(i, i + batchSize);
        try {
          for (const result of await xuatLoiNhuanHangLoat(batch)) {
            if (!result.bang) {
              errors.push(`${result.ma} · ${result.error}`);
              continue;
            }
            const safeName = result.ma.replace(/[\\/?*:[\]]/g, "-").slice(0, 31) || "Lợi nhuận";
            const sheetName = wb.getWorksheet(safeName) ? `${safeName.slice(0, 23)}-${wb.worksheets.length + 1}` : safeName;
            themBangChiTietLoiNhuan(wb, result.bang, sheetName, logo);
          }
        } catch (error) {
          errors.push(`${batch.join(", ")} · ${errorMessage(error)}`);
        }
      }
      setLoiXuat(errors);
      if (wb.worksheets.length) await taiWorkbook(wb, "bang-chi-tiet-loi-nhuan-hang-loat.xlsx");
      setThongBao(`Đã xuất ${wb.worksheets.length}/${selected.length} lô.`);
    });
  }

  async function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (!files.length) return;
    await run("Đang đọc Excel", async () => {
      setLoNhap([]);
      const entries: LoNhap[] = [];
      for (const file of files) {
        try {
          const sheets = docCacSheetLoiNhuan(await file.arrayBuffer());
          if (!sheets.length) throw new Error("Không tìm thấy sheet Bảng chi tiết lợi nhuận.");
          for (const sheet of sheets) {
            const source = `${file.name} / ${sheet.name}`;
            let ma = "";
            try {
              ma = docSoDonBangLoiNhuan(sheet.rows);
              entries.push({ source, ma, rows: docBangLoiNhuan(sheet.rows, ma), doiChieu: docDoiChieuBangLoiNhuan(sheet.rows) });
            } catch (error) {
              entries.push({ source, ma, rows: [], error: errorMessage(error) });
            }
          }
        } catch (error) {
          entries.push({ source: file.name, ma: "", rows: [], error: errorMessage(error) });
        }
      }
      const counts = new Map<string, number>();
      for (const lo of entries) if (lo.ma) counts.set(lo.ma, (counts.get(lo.ma) ?? 0) + 1);
      const candidates = entries.filter((lo) => {
        if ((counts.get(lo.ma) ?? 0) > 1) lo.error = "Mã lô xuất hiện nhiều lần trong các bảng đã chọn.";
        return !lo.error;
      });

      for (let i = 0; i < candidates.length; i += batchSize) {
        const batch = candidates.slice(i, i + batchSize);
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
      for (let i = 0; i < sanSang.length; i += batchSize) {
        const batch = sanSang.slice(i, i + batchSize);
        setWorking(`Đang nhập ${i}/${sanSang.length} lô`);
        const results = await nhapLoiNhuanHangLoat(batch.map(({ ma, rows }) => ({ ma, rows })), true)
          .catch((error: unknown) => batch.map(({ ma }) => ({ ma, error: errorMessage(error) })));
        const outcomes = new Map(results.map((r) => [r.ma, r.error]));
        saved += results.filter((r) => !r.error).length;
        setLoNhap((previous) => previous.map((lo) => {
          const error = outcomes.get(lo.ma);
          return error === undefined ? lo : { ...lo, error, saved: !error };
        }));
      }
      setThongBao(`Đã lưu Nháp ${saved}/${sanSang.length} lô.`);
      if (saved) router.refresh();
    });
  }

  return (
    <section className="mb-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" className={buttonClass} disabled={!selected.length || !!working} onClick={handleExport}>
          Xuất bảng lợi nhuận ({selected.length} lô)
        </button>
        {canImport && (
          <label className="flex flex-wrap items-center gap-2">
            Nhập bảng lợi nhuận hàng loạt
            <input type="file" multiple accept=".xlsx,.xls" disabled={!!working} onChange={handleFiles} />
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
                <td className={`p-2 ${lo.error ? "text-red-700" : "text-emerald-700"}`}>{lo.error || (lo.saved ? "Đã lưu Nháp" : "Có thể nhập")}</td>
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
