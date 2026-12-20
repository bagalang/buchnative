"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { downloadFile } from "../../../lib/api";
import {
  payroll,
  payrollExports,
  DeclOverview,
  PayrollRun,
  PayrollRunDetail,
  monthLabel,
} from "../../../lib/payroll";

const NOW = new Date();

function Runs() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [month, setMonth] = useState(NOW.getMonth() + 1);
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [detail, setDetail] = useState<PayrollRunDetail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<DeclOverview | null>(null);

  const loadRuns = useCallback(async () => {
    try {
      setRuns(await payroll.runs());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    loadRuns();
  }, [loadRuns]);

  const openDetail = async (r: PayrollRun) => {
    setError("");
    try {
      setDetail(await payroll.runDetail(r.year, r.month));
      setYear(r.year);
      setMonth(r.month);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCalculate = async () => {
    setBusy(true);
    setError("");
    try {
      setDetail(await payroll.calculate(year, month));
      await loadRuns();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handleStatus = async (status: string) => {
    if (!detail) return;
    setError("");
    try {
      await payroll.setRunStatus(detail.run.id, status);
      setDetail(await payroll.runDetail(detail.run.year, detail.run.month));
      await loadRuns();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async () => {
    if (!detail || !window.confirm(t("common.confirmDelete"))) return;
    try {
      await payroll.deleteRun(detail.run.id);
      setDetail(null);
      await loadRuns();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const showPreview = async () => {
    if (!detail) return;
    setError("");
    try {
      setPreview(await payrollExports.d1Preview(detail.run.year, detail.run.month));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePost = async (unpost = false) => {
    if (!detail) return;
    setError("");
    try {
      if (unpost) await payrollExports.unpostRun(detail.run.id);
      else await payrollExports.postRun(detail.run.id);
      setDetail(await payroll.runDetail(detail.run.year, detail.run.month));
      await loadRuns();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);
  const status = detail?.run.status;
  const posted = (detail?.run.journal_entry_id ?? 0) > 0;

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.runs")}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <select className="select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{t(`payroll.month.${i + 1}`)}</option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={handleCalculate} disabled={busy}>
            {t("payroll.calculate")}
          </button>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.period")}</th>
              <th>{t("payroll.status_label")}</th>
              <th>{t("payroll.employees")}</th>
              <th>{t("payroll.gross_total")}</th>
              <th>{t("payroll.net_total")}</th>
              <th>{t("payroll.employer_cost_total")}</th>
            </tr>
          </thead>
          <tbody>
            {runs.map((r) => (
              <tr
                key={r.id}
                onClick={() => openDetail(r)}
                style={{ cursor: "pointer" }}
                className={detail?.run.id === r.id ? "row-active" : ""}
              >
                <td>{monthLabel(r.year, r.month)}</td>
                <td>{t(`payroll.status.${r.status}`)}</td>
                <td>{r.employees_count}</td>
                <td>{r.total_gross}</td>
                <td>{r.total_net}</td>
                <td>{r.total_employer_cost}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {detail && (
        <div className="card">
          <div className="page-head">
            <h3 className="section-title">
              {monthLabel(detail.run.year, detail.run.month)} — {t(`payroll.status.${detail.run.status}`)}
            </h3>
            <div style={{ display: "flex", gap: 8 }}>
              {status === "draft" && (
                <>
                  <button className="btn btn-success" onClick={() => handleStatus("approved")}>
                    {t("payroll.approve")}
                  </button>
                  <button className="btn" onClick={handleDelete}>
                    {t("common.delete")}
                  </button>
                </>
              )}
              {status === "approved" && !posted && (
                <>
                  <button className="btn" onClick={() => handleStatus("draft")}>
                    {t("payroll.to_draft")}
                  </button>
                  <button className="btn btn-success" onClick={() => handleStatus("paid")}>
                    {t("payroll.mark_paid")}
                  </button>
                </>
              )}
              {status === "paid" && !posted && (
                <button className="btn" onClick={() => handleStatus("approved")}>
                  {t("payroll.to_approved")}
                </button>
              )}
              {(status === "approved" || status === "paid") && !posted && (
                <button className="btn btn-primary" onClick={() => handlePost(false)}>
                  {t("payroll.post")}
                </button>
              )}
              {posted && (
                <button className="btn" onClick={() => handlePost(true)}>
                  {t("payroll.unpost")}
                </button>
              )}
              <button className="btn" onClick={showPreview}>
                {t("payroll.d1_preview")}
              </button>
              <button
                className="btn"
                onClick={() =>
                  downloadFile(
                    payrollExports.d1Url(detail.run.year, detail.run.month),
                    `dec1-${detail.run.year}-${detail.run.month}.txt`
                  )
                }
              >
                {t("payroll.d1")}
              </button>
              <button
                className="btn"
                onClick={() =>
                  downloadFile(
                    payrollExports.d6Url(detail.run.year, detail.run.month),
                    `dec6-${detail.run.year}-${detail.run.month}.txt`
                  )
                }
              >
                {t("payroll.d6")}
              </button>
              <button
                className="btn"
                onClick={() =>
                  downloadFile(
                    payrollExports.d6TaxUrl(detail.run.year, detail.run.month),
                    `dec6tax-${detail.run.year}-${detail.run.month}.txt`
                  )
                }
              >
                {t("payroll.d6_tax")}
              </button>
            </div>
          </div>
          {posted && (
            <div className="muted" style={{ marginBottom: 8 }}>
              {t("payroll.posted_entry")}: №{detail.run.journal_entry_id}
            </div>
          )}
          <table className="table">
            <thead>
              <tr>
                <th>{t("payroll.name")}</th>
                <th>{t("payroll.base_pay")}</th>
                <th>{t("payroll.seniority_pay")}</th>
                <th>{t("payroll.leave_pay")}</th>
                <th>{t("payroll.sick_pay")}</th>
                <th>{t("payroll.bonus")}</th>
                <th>{t("payroll.night_pay")}</th>
                <th>{t("payroll.overtime_pay")}</th>
                <th>{t("payroll.gross")}</th>
                <th>{t("payroll.employee_insurance")}</th>
                <th>{t("payroll.income_tax")}</th>
                <th>{t("payroll.other_deductions")}</th>
                <th>{t("payroll.garnishment")}</th>
                <th>{t("payroll.net")}</th>
              </tr>
            </thead>
            <tbody>
              {detail.results.map((r) => (
                <tr key={r.id}>
                  <td>{r.employee_name}</td>
                  <td>{r.base_pay}</td>
                  <td>{r.seniority_pay}</td>
                  <td>{r.leave_pay}</td>
                  <td>{r.sick_pay}</td>
                  <td>{r.bonus}</td>
                  <td>{r.night_pay}</td>
                  <td>{r.overtime_pay}</td>
                  <td>{r.gross_pay}</td>
                  <td>{r.employee_insurance}</td>
                  <td>{r.income_tax}</td>
                  <td>{r.other_deductions}</td>
                  <td>{r.garnishment}</td>
                  <td>{r.net_pay}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {preview && (
        <div className="modal-backdrop" onClick={() => setPreview(null)}>
          <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{t("payroll.d1_preview")}</h2>
            {preview.issues.map((issue, i) => (
              <div key={i} className="error-text">{issue}</div>
            ))}
            <div className="muted" style={{ marginBottom: 8 }}>
              {t("payroll.persons")}: {preview.valid_count}/{preview.count}
            </div>
            <table className="table">
              <thead>
                <tr>
                  <th>{t("payroll.name")}</th>
                  <th>{t("payroll.egn")}</th>
                  <th>{t("payroll.gross")}</th>
                  <th>{t("payroll.employee_insurance")}</th>
                  <th>{t("payroll.income_tax")}</th>
                  <th>{t("payroll.valid")}</th>
                </tr>
              </thead>
              <tbody>
                {preview.persons.map((p) => (
                  <tr key={p.employee_id}>
                    <td>{p.name}</td>
                    <td>{p.egn}</td>
                    <td>{p.gross}</td>
                    <td>{p.employee_insurance}</td>
                    <td>{p.income_tax}</td>
                    <td>{p.valid ? "✓" : p.issues.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="form-actions">
              <button className="btn" onClick={() => setPreview(null)}>
                {t("common.close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PayrollRunsPage() {
  return (
    <RequireAuth>
      <Runs />
    </RequireAuth>
  );
}
