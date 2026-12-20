"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payroll, payrollReports, PayrollSettings, TimesheetReport } from "../../../lib/payroll";

const NOW = new Date();
const CODE_LEGEND = ["Р", "П", "О", "Н", "Б", "М", "Г", "Д"];

function Timesheets() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [month, setMonth] = useState(NOW.getMonth() + 1);
  const [report, setReport] = useState<TimesheetReport | null>(null);
  const [settings, setSettings] = useState<PayrollSettings | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    payroll.settings().then(setSettings).catch(() => {});
  }, []);

  const load = useCallback(async () => {
    setError("");
    try {
      setReport(await payrollReports.timesheet(year, month));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);

  return (
    <div>
      <style>{`@media print { @page { size: A4 landscape; margin: 1cm; } }`}</style>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.timesheets")}</h1>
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
          <button className="btn btn-primary" onClick={() => window.print()} disabled={!report}>
            {t("payroll.print")}
          </button>
        </div>
      </div>
      {error && <div className="error-text no-print">{error}</div>}
      {report && (
        <div className="print-sheet">
          <div className="print-head">
            <div>
              <strong>{settings?.payroll_name || t("payroll.form76_title")}</strong>
              <div>{t("payroll.eik")}: {settings?.eik}</div>
            </div>
            <div>
              <strong>{t("payroll.form76_title")}</strong>
              <div>
                {t(`payroll.month.${month}`)} {year} · {t("payroll.work_days")}: {report.work_days}
              </div>
            </div>
          </div>
          <div className="muted no-print" style={{ marginBottom: 8 }}>
            {CODE_LEGEND.map((c) => `${c}=${t(`payroll.code.${c}`)}`).join(" · ")}
          </div>
          <table className="print-lines" style={{ fontSize: 11 }}>
            <thead>
              <tr>
                <th>{t("payroll.employee")}</th>
                <th>{t("payroll.position")}</th>
                {Array.from({ length: report.days_in_month }, (_, i) => (
                  <th key={i}>{i + 1}</th>
                ))}
                <th>Р</th>
                <th>О</th>
                <th>Б</th>
                <th>Н</th>
                <th>Др</th>
              </tr>
            </thead>
            <tbody>
              {report.rows.map((r) => (
                <tr key={r.employee_id}>
                  <td>{r.employee_number} {r.employee_name}</td>
                  <td>{r.position}</td>
                  {r.days.map((code, i) => (
                    <td key={i} style={{ textAlign: "center" }}>{code}</td>
                  ))}
                  <td className="r">{r.worked_days}</td>
                  <td className="r">{r.paid_leave_days}</td>
                  <td className="r">{r.sick_days}</td>
                  <td className="r">{r.unpaid_days}</td>
                  <td className="r">{r.other_days}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ marginTop: 24 }}>
            {t("payroll.prepared_by")}: _______________ &nbsp;&nbsp; {t("payroll.manager")}: _______________
          </p>
        </div>
      )}
    </div>
  );
}

export default function PayrollTimesheetsPage() {
  return (
    <RequireAuth>
      <Timesheets />
    </RequireAuth>
  );
}
