"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payrollExports, SelfInsuredRow } from "../../../lib/payroll";

const NOW = new Date();

function SelfInsured() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [rows, setRows] = useState<SelfInsuredRow[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const data = await payrollExports.selfInsured(year);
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
      <div className="page-head">
        <h1 className="page-title">{t("payroll.self_insured")}</h1>
        <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card">
        {rows.length === 0 ? (
          <div className="content muted">{t("payroll.sol_empty")}</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t("payroll.name")}</th>
                <th>{t("payroll.egn")}</th>
                <th>{t("payroll.sol_coverage")}</th>
                <th>{t("payroll.sol_base")}</th>
                <th>{t("payroll.sol_doo")}</th>
                <th>{t("payroll.sol_dzpo")}</th>
                <th>{t("payroll.sol_zov")}</th>
                <th>{t("payroll.sol_total")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.employee_id}>
                  <td>
                    <details>
                      <summary style={{ cursor: "pointer" }}>
                        {r.name}
                        {r.rate_warning && <span className="error-text"> ⚠ {t("payroll.sol_rate_warning")}</span>}
                      </summary>
                      <table className="table" style={{ marginTop: 8 }}>
                        <thead>
                          <tr>
                            <th>{t("payroll.month_label")}</th>
                            <th>{t("payroll.sol_doo")}</th>
                            <th>{t("payroll.sol_dzpo")}</th>
                            <th>{t("payroll.sol_zov")}</th>
                            <th>{t("payroll.sol_total")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {r.months.map((m) => (
                            <tr key={m.month}>
                              <td>{t(`payroll.month.${m.month}`)}</td>
                              <td>{m.doo}</td>
                              <td>{m.dzpo}</td>
                              <td>{m.zov}</td>
                              <td>{m.total}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </details>
                  </td>
                  <td>{r.egn}</td>
                  <td>{t(`payroll.sol_cov.${r.coverage}`)}</td>
                  <td>{r.base}</td>
                  <td>{r.annual_doo}</td>
                  <td>{r.annual_dzpo}</td>
                  <td>{r.annual_zov}</td>
                  <td><strong>{r.annual_total}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export default function PayrollSelfInsuredPage() {
  return (
    <RequireAuth>
      <SelfInsured />
    </RequireAuth>
  );
}
