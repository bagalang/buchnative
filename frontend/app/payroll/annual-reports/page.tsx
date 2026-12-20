"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payrollExports, AnnualRow } from "../../../lib/payroll";

const NOW = new Date();

function AnnualReports() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [rows, setRows] = useState<AnnualRow[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await payrollExports.annualReports(year);
      setRows(data.rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year]);

  useEffect(() => {
    load();
  }, [load]);

  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);

  return (
    <div>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.annual_reports")}</h1>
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
      {rows.length === 0 && !error && (
        <div className="card content muted no-print">{t("payroll.annual_empty")}</div>
      )}
      {rows.map((r) => (
        <div key={r.employee_id} className="print-sheet" style={{ marginBottom: 16 }}>
          <div className="print-head">
            <div>
              <strong>{r.name}</strong>
              <div>{t("payroll.egn")}: {r.egn}</div>
            </div>
            <div>
              <strong>{t("payroll.annual_title")}</strong>
              <div>{year}</div>
            </div>
          </div>
          <table className="print-lines">
            <thead>
              <tr>
                <th>{t("payroll.month_label")}</th>
                <th>{t("payroll.days")}</th>
                <th>{t("payroll.gross")}</th>
                <th>{t("payroll.insurance_base")}</th>
                <th>{t("payroll.employee_insurance")}</th>
                <th>{t("payroll.tax_base")}</th>
                <th>{t("payroll.income_tax")}</th>
                <th>{t("payroll.net")}</th>
              </tr>
            </thead>
            <tbody>
              {r.months.map((m) => (
                <tr key={m.month}>
                  <td>{t(`payroll.month.${m.month}`)}</td>
                  <td className="r">{m.worked_days}</td>
                  <td className="r">{m.gross_pay}</td>
                  <td className="r">{m.insurance_base}</td>
                  <td className="r">{m.employee_insurance}</td>
                  <td className="r">{m.tax_base}</td>
                  <td className="r">{m.income_tax}</td>
                  <td className="r">{m.net_pay}</td>
                </tr>
              ))}
              <tr>
                <td><strong>{t("payroll.recap")}</strong></td>
                <td className="r"><strong>{r.totals.worked_days}</strong></td>
                <td className="r"><strong>{r.totals.gross_pay}</strong></td>
                <td className="r"><strong>{r.totals.insurance_base}</strong></td>
                <td className="r"><strong>{r.totals.employee_insurance}</strong></td>
                <td className="r"><strong>{r.totals.tax_base}</strong></td>
                <td className="r"><strong>{r.totals.income_tax}</strong></td>
                <td className="r"><strong>{r.totals.net_pay}</strong></td>
              </tr>
            </tbody>
          </table>
        </div>
      ))}
    </div>
  );
}

export default function PayrollAnnualReportsPage() {
  return (
    <RequireAuth>
      <AnnualReports />
    </RequireAuth>
  );
}
