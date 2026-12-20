"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payrollReports, VacationBalance } from "../../../lib/payroll";

const NOW = new Date();

function Vacations() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [rows, setRows] = useState<VacationBalance[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await payrollReports.vacations(year);
      setRows(data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);
  const sum = (key: "entitled_days" | "used_days" | "remaining_days") =>
    rows.reduce((acc, r) => acc + Number(r[key]), 0).toFixed(2);

  return (
    <div>
      <style>{`@media print { @page { size: A4 landscape; margin: 1cm; } }`}</style>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.vacations")}</h1>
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
          <strong>{t("payroll.vacations_title")}</strong>
          <div>{year}</div>
        </div>
        <div className="muted no-print" style={{ marginBottom: 8 }}>{t("payroll.vacations_note")}</div>
        <table className="print-lines">
          <thead>
            <tr>
              <th>№</th>
              <th>{t("payroll.employee")}</th>
              <th>{t("payroll.position")}</th>
              <th>{t("payroll.hire_date")}</th>
              <th>{t("payroll.dismissal_date")}</th>
              <th>{t("payroll.vac_annual")}</th>
              <th>{t("payroll.vac_months")}</th>
              <th>{t("payroll.vac_entitled")}</th>
              <th>{t("payroll.vac_used")}</th>
              <th>{t("payroll.vac_remaining")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.employee_id}>
                <td>{r.employee_number}</td>
                <td>{r.employee_name}</td>
                <td>{r.position}</td>
                <td>{r.hire_date}</td>
                <td>{r.dismissal_date || "—"}</td>
                <td className="r">{r.annual_days}</td>
                <td className="r">{r.employed_months}</td>
                <td className="r">{r.entitled_days}</td>
                <td className="r">{r.used_days}</td>
                <td className="r" style={Number(r.remaining_days) < 0 ? { color: "red" } : undefined}>
                  {r.remaining_days}
                </td>
              </tr>
            ))}
            <tr>
              <td colSpan={7}><strong>{t("payroll.recap")}</strong></td>
              <td className="r"><strong>{sum("entitled_days")}</strong></td>
              <td className="r"><strong>{sum("used_days")}</strong></td>
              <td className="r"><strong>{sum("remaining_days")}</strong></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PayrollVacationsPage() {
  return (
    <RequireAuth>
      <Vacations />
    </RequireAuth>
  );
}
