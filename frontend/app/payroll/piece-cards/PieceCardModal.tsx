"use client";

import { FormEvent, useState } from "react";
import { useI18n } from "../../../components/I18nProvider";
import { payrollTime, PayrollEmployee, PieceCard, PieceLine } from "../../../lib/payroll";

export function PieceCardModal({
  editing,
  employees,
  defaultYear,
  defaultMonth,
  onClose,
  onSaved,
}: {
  editing: PieceCard | null;
  employees: PayrollEmployee[];
  defaultYear: number;
  defaultMonth: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [employeeId, setEmployeeId] = useState(editing ? String(editing.employee_id) : "");
  const [year, setYear] = useState(editing?.year ?? defaultYear);
  const [month, setMonth] = useState(editing?.month ?? defaultMonth);
  const [lines, setLines] = useState<PieceLine[]>(
    editing?.lines?.length ? editing.lines : [{ operation: "", quantity: "0", rate: "0" }]
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const setLine = (i: number, field: keyof PieceLine, value: string) =>
    setLines((prev) => prev.map((l, j) => (j === i ? { ...l, [field]: value } : l)));

  const total = lines.reduce((acc, l) => acc + (Number(l.quantity.replace(",", ".")) || 0) * (Number(l.rate.replace(",", ".")) || 0), 0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { employee_id: Number(employeeId), year, month, lines };
      if (editing) await payrollTime.updatePieceCard(editing.id, payload);
      else await payrollTime.createPieceCard(payload);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">
          {editing ? t("common.edit") : t("common.create")} — {t("payroll.piece_cards")}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label className="label">{t("payroll.employee")} *</label>
              <select
                className="select"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                required
                disabled={!!editing}
              >
                <option value="">—</option>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.full_name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.month_label")}</label>
              <select className="select" value={month} onChange={(e) => setMonth(Number(e.target.value))} disabled={!!editing}>
                {Array.from({ length: 12 }, (_, i) => (
                  <option key={i + 1} value={i + 1}>{t(`payroll.month.${i + 1}`)}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.year")}</label>
              <input className="input" type="number" value={year} onChange={(e) => setYear(Number(e.target.value))} disabled={!!editing} />
            </div>
          </div>
          <table className="table" style={{ marginTop: 12 }}>
            <thead>
              <tr>
                <th>{t("payroll.piece_operation")}</th>
                <th>{t("payroll.piece_quantity")}</th>
                <th>{t("payroll.piece_rate")}</th>
                <th>{t("payroll.amount")}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={i}>
                  <td>
                    <input className="input" value={l.operation} onChange={(e) => setLine(i, "operation", e.target.value)} />
                  </td>
                  <td>
                    <input className="input" value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value)} />
                  </td>
                  <td>
                    <input className="input" value={l.rate} onChange={(e) => setLine(i, "rate", e.target.value)} />
                  </td>
                  <td>{((Number(l.quantity.replace(",", ".")) || 0) * (Number(l.rate.replace(",", ".")) || 0)).toFixed(2)}</td>
                  <td>
                    <button type="button" className="btn btn-sm" onClick={() => setLines(lines.filter((_, j) => j !== i))}>
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="form-actions" style={{ justifyContent: "space-between" }}>
            <button
              type="button"
              className="btn"
              onClick={() => setLines([...lines, { operation: "", quantity: "0", rate: "0" }])}
            >
              {t("payroll.piece_add_line")}
            </button>
            <strong>{t("payroll.piece_total")}: {total.toFixed(2)}</strong>
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              {t("common.cancel")}
            </button>
            <button className="btn btn-primary" disabled={saving || !employeeId}>
              {t("common.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
