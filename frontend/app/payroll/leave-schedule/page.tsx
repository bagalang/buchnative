"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payrollReports, LeaveScheduleRow } from "../../../lib/payroll";

const NOW = new Date();

function LeaveSchedule() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [rows, setRows] = useState<LeaveScheduleRow[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await payrollReports.leaveSchedule(year);
      setRows(data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);
  const monthSum = (m: number) => rows.reduce((acc, r) => acc + r.months[m], 0);

  return (
    <div>
      <style>{`@media print { @page { size: A4 landscape; margin: 1cm; } }`}</style>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.leave_schedule")}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => window.print()} disabled={rows.length === 0}>
            {t("payroll.print")}
          </button>
        </div>
      </div>
      {error && <div className="error-text no-print">{error}</div>}
      <div className="print-sheet">
        <div className="print-head">
          <strong>{t("payroll.leave_schedule_title")}</strong>
          <div>{year}</div>
        </div>
        <div className="muted no-print" style={{ marginBottom: 8 }}>{t("payroll.leave_schedule_note")}</div>
        <table className="print-lines">
          <thead>
            <tr>
              <th>№</th>
              <th>{t("payroll.employee")}</th>
              <th>{t("payroll.position")}</th>
              {Array.from({ length: 12 }, (_, i) => (
                <th key={i}>{t(`payroll.month.${i + 1}`).slice(0, 3)}</th>
              ))}
              <th>{t("payroll.sol_total")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.employee_id}>
                <td>{r.employee_number}</td>
                <td>{r.employee_name}</td>
                <td>{r.position}</td>
                {r.months.map((days, i) => (
                  <td key={i} className="r" style={days > 0 ? { color: "#1d4ed8", fontWeight: 600 } : undefined}>
                    {days > 0 ? days : ""}
                  </td>
                ))}
                <td className="r"><strong>{r.total_days}</strong></td>
              </tr>
            ))}
            <tr>
              <td colSpan={3}><strong>{t("payroll.recap")}</strong></td>
              {Array.from({ length: 12 }, (_, i) => (
                <td key={i} className="r"><strong>{monthSum(i) || ""}</strong></td>
              ))}
              <td className="r">
                <strong>{rows.reduce((acc, r) => acc + r.total_days, 0)}</strong>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PayrollLeaveSchedulePage() {
  return (
    <RequireAuth>
      <LeaveSchedule />
    </RequireAuth>
  );
}
