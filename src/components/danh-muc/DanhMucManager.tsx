"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as XLSX from "xlsx";
import { xuatExcelKeO, type ExcelColumn } from "@/lib/excel";
import { createClient } from "@/lib/supabase/client";
import { lookupTaxCode } from "@/lib/taxLookup";
import MoneyInput from "@/components/common/MoneyInput";
import ConfirmDialog from "@/components/common/ConfirmDialog";

export type FieldType = "text" | "textarea" | "select" | "tel" | "email" | "number";

export interface SelectOption {
  value: string;
  label: string;
}

export interface FieldConfig {
  key: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: SelectOption[];
  /** Show as a column in the list view. Defaults to true. */
  showInList?: boolean;
  /** Ghi chú nhỏ hiển thị dưới ô nhập trong form. */
  hint?: string;
  /**
   * Chi danh cho field type "select": ten bang de tao nhanh 1 option moi
   * (chi co cot "ten") ngay trong form, khong phai thoat ra trang Danh muc
   * rieng tao truoc roi quay lai chon (vd Nhom khach hang).
   */
  quickAddTable?: string;
}

export interface TaxLookupConfig {
  /** field key holding the tax code (mã số thuế) */
  taxField: string;
  /** field key to auto-fill with the company's registered name */
  nameField: string;
  /** field key to auto-fill with the company's registered address */
  addressField: string;
}

export type Row = Record<string, unknown> & { id: string };

interface Props {
  table: string;
  title: string;
  fields: FieldConfig[];
  initialRows: Row[];
  canEdit: boolean;
  /** Field used to mark active/inactive. Defaults to "dang_hoat_dong". */
  statusField?: string;
  statusLabels?: { active: string; inactive: string };
  /** The field to search/filter by (defaults to the first field). */
  searchField?: string;
  /** Extra fields to also match when searching (e.g. mã, mã số thuế) besides searchField. */
  extraSearchFields?: string[];
  /** Tra cứu tự động theo mã số thuế (Khách hàng, Nhà cung cấp, Đối tác thuê ngoài). */
  taxLookup?: TaxLookupConfig;
  /**
   * Danh sach cot duoc phep doc lai sau khi luu (vd "id, ho_ten, ..."). Bo
   * trong = doc het ("*"). Dung khi bang co cot bi gioi han quyen SELECT rieng
   * (vi du nhan_vien.luong_co_dinh/muc_dong_bhxh — xem migration 0039) de
   * tranh loi quyen lam hong ca thao tac luu; gia tri vua nhap van hien dung
   * tren man hinh vi duoc gop truc tiep tu form, khong can doc lai tu DB.
   */
  selectColumns?: string;
  /** Key cua 1 field type "select" dung lam bo loc rieng (vd "nhom_khach_hang_id")
   * — hien 1 dropdown "Tat ca ..." ben canh o Tim kiem, loc chinh xac theo gia
   * tri thay vi phai go dung text hien thi vao o tim kiem. */
  filterField?: string;
  /** Key cua 1 field — canh bao (bieu tuong + ghi chu) khi 2 dong tro len co
   * CUNG gia tri field nay (vd "ho_ten" o Nhan vien — tranh nham lan nhu vu
   * "Le Van Hieu" trung ten o 2 phong ban khac nhau). */
  warnDuplicateField?: string;
}

export default function DanhMucManager({
  table,
  title,
  fields,
  initialRows,
  canEdit,
  statusField = "dang_hoat_dong",
  statusLabels = { active: "Đang hoạt động", inactive: "Ngừng hoạt động" },
  searchField,
  extraSearchFields,
  taxLookup,
  selectColumns,
  filterField,
  warnDuplicateField,
}: Props) {
  const [rows, setRows] = useState<Row[]>(initialRows);
  const [query, setQuery] = useState("");
  const [filterValue, setFilterValue] = useState("");
  const [editing, setEditing] = useState<Row | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<{ success: number; errors: string[] } | null>(
    null
  );
  const [page, setPage] = useState(1);
  const pageSize = 50;
  const fileInputRef = useRef<HTMLInputElement>(null);

  const supabase = useMemo(() => createClient(), []);
  const listFields = fields.filter((f) => f.showInList !== false);
  const primaryField = searchField ?? fields[0]?.key;
  const searchFieldsAll = [primaryField, ...(extraSearchFields ?? [])];

  const filterFieldConfig = filterField ? fields.find((f) => f.key === filterField) : undefined;

  const duplicateValues = useMemo(() => {
    if (!warnDuplicateField) return new Set<string>();
    const dem = new Map<string, number>();
    for (const r of rows) {
      const v = String(r[warnDuplicateField] ?? "").trim();
      if (!v) continue;
      dem.set(v, (dem.get(v) ?? 0) + 1);
    }
    return new Set(Array.from(dem.entries()).filter(([, n]) => n > 1).map(([v]) => v));
  }, [rows, warnDuplicateField]);

  function trungTen(field: FieldConfig, row: Row) {
    return field.key === warnDuplicateField && duplicateValues.has(String(row[field.key] ?? "").trim());
  }

  const filteredRows = rows.filter((r) => {
    if (filterField && filterValue && String(r[filterField] ?? "") !== filterValue) return false;
    if (!query) return true;
    const q = query.toLowerCase();
    return searchFieldsAll.some((key) => {
      const field = fields.find((f) => f.key === key);
      const value = field?.type === "select" ? optionLabel(field, r[key]) : String(r[key] ?? "");
      return value.toLowerCase().includes(q);
    });
  });

  // Reset to page 1 when filters change
  useEffect(() => { setPage(1); }, [query, filterValue]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const pagedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  function openNew() {
    setEditing(null);
    setShowForm(true);
    setError(null);
  }

  function openEdit(row: Row) {
    setEditing(row);
    setShowForm(true);
    setError(null);
  }

  function optionLabel(field: FieldConfig, value: unknown) {
    return field.options?.find((o) => o.value === value)?.label ?? String(value ?? "");
  }

  function displayValue(field: FieldConfig, value: unknown) {
    if (field.type === "select") return optionLabel(field, value);
    if (field.type === "number" && value !== null && value !== undefined && value !== "") {
      return Number(value).toLocaleString("en-US");
    }
    return String(value ?? "—");
  }

  async function handleSubmit(formValues: Record<string, string>) {
    setSaving(true);
    setError(null);

    const payload: Record<string, unknown> = {};
    for (const f of fields) {
      payload[f.key] = formValues[f.key] === "" ? null : formValues[f.key];
    }

    if (editing) {
      const { data, error: err } = await supabase
        .from(table)
        .update(payload)
        .eq("id", editing.id)
        .select(selectColumns)
        .single();
      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
      // Gop payload vua luu de vao du du lieu tren man hinh du selectColumns co
      // loai tru vai cot (vi du luong_co_dinh) khoi ket qua doc lai.
      setRows((prev) => prev.map((r) => (r.id === editing.id ? { ...(data as unknown as Row), ...payload } : r)));
    } else {
      const { data, error: err } = await supabase
        .from(table)
        .insert({ ...payload, [statusField]: true })
        .select(selectColumns)
        .single();
      if (err) {
        setError(err.message);
        setSaving(false);
        return;
      }
      setRows((prev) => [{ ...(data as unknown as Row), ...payload }, ...prev]);
    }

    setSaving(false);
    setShowForm(false);
    setEditing(null);
  }

  async function toggleStatus(row: Row) {
    if (!canEdit) return;
    const newValue = !row[statusField];
    const { data, error: err } = await supabase
      .from(table)
      .update({ [statusField]: newValue })
      .eq("id", row.id)
      .select(selectColumns)
      .single();
    if (!err && data) {
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...(data as unknown as Row), [statusField]: newValue } : r)));
    } else if (err) {
      window.alert(err.message);
    }
  }

  // window.confirm() khong duoc trinh duyet nhung ho tro (xem HoaDonView.tsx
  // muc 5e) — thay bang ConfirmDialog.
  const [choXoa, setChoXoa] = useState<{ row: Row; label: string } | null>(null);

  function handleDelete(row: Row) {
    if (!canEdit) return;
    const primaryFieldConfig = fields.find((f) => f.key === primaryField);
    const label =
      primaryFieldConfig?.type === "select"
        ? optionLabel(primaryFieldConfig, row[primaryField])
        : String(row[primaryField] ?? "mục này");
    setChoXoa({ row, label });
  }

  async function thucHienXoa(row: Row, label: string) {
    const { error: err } = await supabase.from(table).delete().eq("id", row.id);
    if (err) {
      if (err.code === "23503") {
        window.alert(
          `Không thể xóa "${label}" vì đang được dùng ở nơi khác trong hệ thống. Hãy chuyển sang "${statusLabels.inactive}" thay vì xóa.`
        );
      } else {
        window.alert(`Không thể xóa: ${err.message}`);
      }
      return;
    }
    setRows((prev) => prev.filter((r) => r.id !== row.id));
  }

  function handleDownloadTemplate() {
    const headers = fields.map((f) => f.label);
    const ws = XLSX.utils.aoa_to_sheet([headers]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Mẫu nhập");

    const selectFields = fields.filter((f) => f.type === "select" && f.options?.length);
    if (selectFields.length > 0) {
      const guideRows: (string | undefined)[][] = [["Cột", "Giá trị hợp lệ (gõ đúng như liệt kê)"]];
      selectFields.forEach((f) => guideRows.push([f.label, f.options?.map((o) => o.label).join(", ")]));
      const wsGuide = XLSX.utils.aoa_to_sheet(guideRows);
      XLSX.utils.book_append_sheet(wb, wsGuide, "Hướng dẫn");
    }

    XLSX.writeFile(wb, `mau-nhap-${table}.xlsx`);
  }

  async function handleExportExcel() {
    const v = (x: unknown): string | number => (typeof x === "number" ? x : String(x ?? ""));
    const columns: ExcelColumn[] = [...fields.map((f) => ({ header: f.label, key: f.key, width: 16 })), { header: "Trạng thái", key: "trangThai", width: 14 }];
    const exportRows = filteredRows.map((row) => [
      ...fields.map((f) => v(f.type === "select" ? optionLabel(f, row[f.key]) : (row[f.key] ?? ""))),
      row[statusField] ? statusLabels.active : statusLabels.inactive,
    ]);
    await xuatExcelKeO(`du-lieu-${table}-${new Date().toISOString().slice(0, 10)}.xlsx`, {
      sheetName: "Dữ liệu",
      headerLines: [title.toUpperCase()],
      columns,
      rows: exportRows,
    });
  }

  async function handleImportFile(file: File) {
    setImporting(true);
    setImportSummary(null);

    const buf = await file.arrayBuffer();
    const wb = XLSX.read(buf, { type: "array" });
    const sheet = wb.Sheets[wb.SheetNames[0]];
    const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

    const normalizedFields = fields.map((f) => ({ field: f, norm: f.label.trim().toLowerCase() }));
    const records: Record<string, unknown>[] = [];
    const rowErrors: string[] = [];

    raw.forEach((rawRow, idx) => {
      const rowNum = idx + 2;
      const normalizedRow: Record<string, unknown> = {};
      for (const key of Object.keys(rawRow)) {
        normalizedRow[key.trim().toLowerCase()] = rawRow[key];
      }

      const record: Record<string, unknown> = { [statusField]: true };
      let hasError = false;

      for (const { field, norm } of normalizedFields) {
        let value = String(normalizedRow[norm] ?? "").trim();

        if (field.type === "select" && value) {
          const opt = field.options?.find((o) => o.label.trim().toLowerCase() === value.toLowerCase());
          if (!opt) {
            rowErrors.push(`Dòng ${rowNum}: giá trị "${value}" ở cột "${field.label}" không hợp lệ.`);
            hasError = true;
            continue;
          }
          value = opt.value;
        }

        if (field.required && !value) {
          rowErrors.push(`Dòng ${rowNum}: thiếu "${field.label}".`);
          hasError = true;
          continue;
        }

        record[field.key] = value === "" ? null : value;
      }

      if (!hasError) records.push(record);
    });

    if (records.length === 0) {
      setImportSummary({ success: 0, errors: rowErrors.length ? rowErrors : ["File không có dòng dữ liệu hợp lệ."] });
      setImporting(false);
      return;
    }

    const { data, error: err } = await supabase.from(table).insert(records).select(selectColumns);
    setImporting(false);

    if (err) {
      setImportSummary({ success: 0, errors: [...rowErrors, `Lỗi khi lưu vào hệ thống: ${err.message}`] });
      return;
    }

    const savedRows = ((data as unknown as Row[]) ?? []).map((d, i) => ({ ...d, ...records[i] }));
    setRows((prev) => [...savedRows, ...prev]);
    setImportSummary({ success: data?.length ?? 0, errors: rowErrors });
  }

  return (
    <div className="mx-auto w-[min(94%,1600px)] px-4 py-6">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportExcel}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
          >
            Xuất Excel
          </button>
          {canEdit && (
            <>
              <button
                onClick={handleDownloadTemplate}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700"
              >
                Tải mẫu Excel
              </button>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={importing}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
              >
                {importing ? "Đang nhập..." : "Nhập từ Excel"}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImportFile(file);
                  e.target.value = "";
                }}
              />
              <button
                onClick={openNew}
                className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm active:bg-blue-700"
              >
                + Thêm mới
              </button>
            </>
          )}
        </div>
      </div>

      {importSummary && (
        <div
          className={`mb-4 rounded-lg border p-3 text-sm ${
            importSummary.errors.length > 0
              ? "border-amber-300 bg-amber-50 text-amber-800"
              : "border-green-300 bg-green-50 text-green-800"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium">
              Đã nhập thành công {importSummary.success} dòng
              {importSummary.errors.length > 0 ? `, ${importSummary.errors.length} dòng lỗi:` : "."}
            </p>
            <button onClick={() => setImportSummary(null)} className="text-xs underline">
              Đóng
            </button>
          </div>
          {importSummary.errors.length > 0 && (
            <ul className="mt-2 list-disc space-y-0.5 pl-5">
              {importSummary.errors.map((e, i) => (
                <li key={i}>{e}</li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Tìm kiếm..."
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none sm:flex-1"
        />
        {filterFieldConfig && (
          <select
            value={filterValue}
            onChange={(e) => setFilterValue(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none sm:w-56"
          >
            <option value="">Tất cả {filterFieldConfig.label.toLowerCase()}</option>
            {(filterFieldConfig.options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Mobile: card list */}
      <div className="flex flex-col gap-3 sm:hidden">
        {pagedRows.map((row) => (
          <div
            key={row.id}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            {listFields.map((f) => (
              <div key={f.key} className="mb-1 flex justify-between gap-2 text-sm">
                <span className="text-slate-500">{f.label}</span>
                <span className="text-right font-medium text-slate-900">
                  {displayValue(f, row[f.key])}
                  {trungTen(f, row) && (
                    <span className="ml-1.5 inline-block rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-700">
                      ⚠ trùng
                    </span>
                  )}
                </span>
              </div>
            ))}
            <div className="mt-3 flex items-center justify-between">
              <button
                disabled={!canEdit}
                onClick={() => toggleStatus(row)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  row[statusField]
                    ? "bg-green-100 text-green-700"
                    : "bg-slate-200 text-slate-600"
                }`}
              >
                {row[statusField] ? statusLabels.active : statusLabels.inactive}
              </button>
              {canEdit && (
                <div className="flex gap-3">
                  <button
                    onClick={() => openEdit(row)}
                    className="text-sm font-medium text-blue-600"
                  >
                    Sửa
                  </button>
                  <button
                    onClick={() => handleDelete(row)}
                    className="text-sm font-medium text-red-600"
                  >
                    Xóa
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {pagedRows.length === 0 && (
          <p className="py-8 text-center text-sm text-slate-400">Chưa có dữ liệu.</p>
        )}
      </div>

      {/* Desktop: table */}
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 bg-white sm:block">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50 text-left text-slate-500">
            <tr>
              {listFields.map((f) => (
                <th key={f.key} className="px-4 py-3 font-medium">
                  {f.label}
                </th>
              ))}
              <th className="px-4 py-3 font-medium">Trạng thái</th>
              {canEdit && <th className="sticky right-0 bg-slate-50 px-4 py-3 shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]"></th>}
            </tr>
          </thead>
          <tbody>
            {pagedRows.map((row) => (
              <tr key={row.id} className="border-t border-slate-100 hover:bg-slate-50">
                {listFields.map((f) => (
                  <td key={f.key} className="px-4 py-3 text-slate-800">
                    {displayValue(f, row[f.key])}
                    {trungTen(f, row) && (
                      <span
                        title="Có nhân viên/dòng khác trùng giá trị này — kiểm tra để tránh nhầm lẫn khi chọn trong bộ lọc."
                        className="ml-1.5 inline-block rounded-full bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-700"
                      >
                        ⚠ trùng
                      </span>
                    )}
                  </td>
                ))}
                <td className="px-4 py-3">
                  <button
                    disabled={!canEdit}
                    onClick={() => toggleStatus(row)}
                    className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                      row[statusField]
                        ? "bg-green-100 text-green-700"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {row[statusField] ? statusLabels.active : statusLabels.inactive}
                  </button>
                </td>
                {canEdit && (
                  <td className="sticky right-0 bg-white px-4 py-3 text-right shadow-[-6px_0_6px_-6px_rgba(0,0,0,0.15)]">
                    <div className="flex justify-end gap-3">
                      <button
                        onClick={() => openEdit(row)}
                        className="text-sm font-medium text-blue-600"
                      >
                        Sửa
                      </button>
                      <button
                        onClick={() => handleDelete(row)}
                        className="text-sm font-medium text-red-600"
                      >
                        Xóa
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {pagedRows.length === 0 && (
              <tr>
                <td colSpan={listFields.length + 2} className="px-4 py-8 text-center text-slate-400">
                  Chưa có dữ liệu.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {filteredRows.length > pageSize && (
        <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
          <span>
            Hiển thị {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredRows.length)} / {filteredRows.length}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
            >
              Trước
            </button>
            <span className="px-2 py-1.5">Trang {page}/{totalPages}</span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
            >
              Sau
            </button>
          </div>
        </div>
      )}

      {showForm && (
        <FormModal
          fields={fields}
          initial={editing}
          saving={saving}
          error={error}
          taxLookup={taxLookup}
          onCancel={() => {
            setShowForm(false);
            setEditing(null);
            setError(null);
          }}
          onSubmit={handleSubmit}
        />
      )}

      {choXoa && (
        <ConfirmDialog
          title={`Xóa hẳn "${choXoa.label}"?`}
          message="Thao tác này không thể hoàn tác."
          confirmLabel="Xóa"
          danger
          onCancel={() => setChoXoa(null)}
          onConfirm={() => {
            const { row, label } = choXoa;
            setChoXoa(null);
            void thucHienXoa(row, label);
          }}
        />
      )}
    </div>
  );
}

export function FormModal({
  fields,
  initial,
  prefill,
  saving,
  error,
  taxLookup,
  onCancel,
  onSubmit,
}: {
  fields: FieldConfig[];
  initial: Row | null;
  /** Dien san 1 vai truong luc TAO MOI (vd chu nguoi dung da go o o tim kiem
   * ben ngoai truoc khi bam "+") — khac voi `initial`, khong lam doi tieu de
   * modal thanh "Sửa thông tin". */
  prefill?: Record<string, string>;
  saving: boolean;
  error: string | null;
  taxLookup?: TaxLookupConfig;
  onCancel: () => void;
  onSubmit: (values: Record<string, string>) => void;
}) {
  const [values, setValues] = useState<Record<string, string>>(() => {
    const v: Record<string, string> = {};
    for (const f of fields) {
      v[f.key] = initial ? String(initial[f.key] ?? "") : (prefill?.[f.key] ?? "");
    }
    return v;
  });
  const [lookingUp, setLookingUp] = useState(false);
  const [lookupMsg, setLookupMsg] = useState<string | null>(null);
  const [extraOptions, setExtraOptions] = useState<Record<string, SelectOption[]>>({});
  const [quickAddKey, setQuickAddKey] = useState<string | null>(null);
  const [quickAddText, setQuickAddText] = useState("");
  const [quickAddSaving, setQuickAddSaving] = useState(false);
  const [quickAddError, setQuickAddError] = useState<string | null>(null);

  function set(key: string, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleQuickAdd(f: FieldConfig) {
    if (!f.quickAddTable || !quickAddText.trim()) return;
    setQuickAddSaving(true);
    setQuickAddError(null);
    const supabase = createClient();
    const { data, error: err } = await supabase.from(f.quickAddTable).insert({ ten: quickAddText.trim() }).select("id, ten").single();
    setQuickAddSaving(false);
    if (err) {
      setQuickAddError(err.message);
      return;
    }
    const opt = { value: data.id as string, label: data.ten as string };
    setExtraOptions((prev) => ({ ...prev, [f.key]: [...(prev[f.key] ?? []), opt] }));
    set(f.key, opt.value);
    setQuickAddKey(null);
    setQuickAddText("");
  }

  async function handleTaxBlur() {
    if (!taxLookup) return;
    const code = values[taxLookup.taxField]?.trim();
    if (!code || !/^\d{10}(\d{3})?$/.test(code)) return;

    setLookingUp(true);
    setLookupMsg(null);
    const result = await lookupTaxCode(code);
    setLookingUp(false);

    if (!result || !result.name) {
      setLookupMsg("Không tìm thấy thông tin cho mã số thuế này — vui lòng nhập tay.");
      return;
    }
    setValues((prev) => ({
      ...prev,
      [taxLookup.nameField]: result.name || prev[taxLookup.nameField],
      [taxLookup.addressField]: result.address || prev[taxLookup.addressField],
    }));
    setLookupMsg("Đã tự động điền tên và địa chỉ — anh kiểm tra lại trước khi lưu.");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    // FormModal duoc goi tu ben trong 1 form khac (vi du nut "+" o
    // QuickAddSelect trong DonHangForm) nen <form> o day co the nam long
    // trong <form> ngoai ve mat REACT TREE (props/children), du DOM thuc te
    // da duoc tach ra qua createPortal ben duoi. stopPropagation() o day
    // chan dung React synthetic event bubble len form ngoai theo cay React
    // (portal khong lam mat lien ket nay) — thieu dong nay thi form ngoai
    // van bi submit theo (mat du lieu dang nhap).
    e.stopPropagation();
    onSubmit(values);
  }

  // Nested <form> that trong DOM (form ngoai chua form nay) khong chi sai
  // HTML ma con lam TRINH DUYET tu xu ly submit event nhu mot native form
  // submission binh thuong, KHONG qua duoc React synthetic event system —
  // nghia la ca preventDefault() lan stopPropagation() o tren deu khong
  // chay toi (da kiem chung truc tiep bang repro doc lap, khong chi doc
  // code). createPortal ra document.body giai quyet tan goc: form nay
  // khong con la con chau DOM cua form ngoai nua nen khong con "nested
  // form" that su, React synthetic event lai hoat dong binh thuong.
  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 sm:items-center">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full overflow-y-auto rounded-t-2xl bg-white p-5 shadow-xl sm:max-w-lg sm:rounded-2xl"
      >
        <h2 className="mb-4 text-lg font-semibold text-slate-900">
          {initial ? "Sửa thông tin" : "Thêm mới"}
        </h2>

        <div className="flex flex-col gap-4">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                {f.label}
                {f.required && <span className="text-red-500"> *</span>}
              </label>
              {f.type === "textarea" ? (
                <textarea
                  required={f.required}
                  value={values[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  rows={3}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              ) : f.type === "select" ? (
                <>
                  <div className="flex gap-2">
                    <select
                      required={f.required}
                      value={values[f.key]}
                      onChange={(e) => set(f.key, e.target.value)}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">-- Chọn --</option>
                      {[...(f.options ?? []), ...(extraOptions[f.key] ?? [])].map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                    {f.quickAddTable && (
                      <button
                        type="button"
                        onClick={() => {
                          setQuickAddKey(quickAddKey === f.key ? null : f.key);
                          setQuickAddText("");
                          setQuickAddError(null);
                        }}
                        title={`Thêm ${f.label.toLowerCase()} mới`}
                        className="shrink-0 rounded-lg border border-slate-300 px-3 text-sm font-medium text-blue-600 hover:bg-blue-50"
                      >
                        +
                      </button>
                    )}
                  </div>
                  {quickAddKey === f.key && (
                    <div className="mt-2 flex gap-2">
                      <input
                        autoFocus
                        value={quickAddText}
                        onChange={(e) => setQuickAddText(e.target.value)}
                        placeholder={`Tên ${f.label.toLowerCase()} mới`}
                        className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            handleQuickAdd(f);
                          }
                        }}
                      />
                      <button
                        type="button"
                        disabled={quickAddSaving || !quickAddText.trim()}
                        onClick={() => handleQuickAdd(f)}
                        className="shrink-0 rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white disabled:opacity-60"
                      >
                        {quickAddSaving ? "Đang lưu..." : "Lưu"}
                      </button>
                    </div>
                  )}
                  {quickAddKey === f.key && quickAddError && <p className="mt-1 text-xs text-red-600">{quickAddError}</p>}
                </>
              ) : f.type === "number" ? (
                <MoneyInput
                  required={f.required}
                  value={values[f.key]}
                  onChange={(v) => set(f.key, v)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              ) : (
                <input
                  type={f.type}
                  required={f.required}
                  value={values[f.key]}
                  onChange={(e) => set(f.key, e.target.value)}
                  onBlur={taxLookup?.taxField === f.key ? handleTaxBlur : undefined}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-blue-500 focus:outline-none"
                />
              )}
              {f.hint && !(taxLookup?.taxField === f.key && (lookingUp || lookupMsg)) && (
                <p className="mt-1 text-xs text-slate-400">{f.hint}</p>
              )}
              {taxLookup?.taxField === f.key && lookingUp && (
                <p className="mt-1 text-xs text-slate-400">Đang tra cứu...</p>
              )}
              {taxLookup?.taxField === f.key && lookupMsg && !lookingUp && (
                <p className="mt-1 text-xs text-slate-500">{lookupMsg}</p>
              )}
            </div>
          ))}
        </div>

        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}

        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {saving ? "Đang lưu..." : "Lưu"}
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
