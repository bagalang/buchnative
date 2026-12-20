"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import {
  payroll,
  payrollExports,
  AnnualRow,
  PayrollEmployee,
  PayrollSettings,
} from "../../../lib/payroll";

const NOW = new Date();
type Kind = "service_note" | "income" | "insurance" | "service";

function Certificates() {
  const { t } = useI18n();
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [settings, setSettings] = useState<PayrollSettings | null>(null);
  const [annual, setAnnual] = useState<AnnualRow[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [year, setYear] = useState(NOW.getFullYear());
  const [kind, setKind] = useState<Kind>("service_note");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [emps, s] = await Promise.all([payroll.employees(), payroll.settings()]);
      setEmployees(emps);
      setSettings(s);
      if (!employeeId && emps.length > 0) setEmployeeId(String(emps[0].id));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    payrollExports
      .annualReports(year)
      .then((d) => setAnnual(d.rows))
      .catch(() => setAnnual([]));
  }, [year]);

  const emp = employees.find((e) => String(e.id) === employeeId);
  const row = annual.find((r) => String(r.employee_id) === employeeId);
  const company = settings?.payroll_name || "";
  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);
  const kinds: { id: Kind; labelKey: string }[] = [
    { id: "service_note", labelKey: "payroll.cert.service_note" },
    { id: "income", labelKey: "payroll.cert.income" },
    { id: "insurance", labelKey: "payroll.cert.insurance" },
    { id: "service", labelKey: "payroll.cert.service" },
  ];

  return (
    <div>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.certificates")}</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.full_name}</option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          {kinds.map((k) => (
            <button
              key={k.id}
              className={`btn btn-sm${kind === k.id ? " btn-primary" : ""}`}
              onClick={() => setKind(k.id)}
            >
              {t(k.labelKey)}
            </button>
          ))}
          <button className="btn btn-primary" onClick={() => window.print()} disabled={!emp}>
            {t("payroll.print")}
          </button>
        </div>
      </div>
      {error && <div className="error-text no-print">{error}</div>}
      {emp && (
        <div className="print-sheet">
          <div className="print-head">
            <div>
              <strong>{company}</strong>
              <div>{t("payroll.eik")}: {settings?.eik}</div>
              <div>{settings?.address}</div>
            </div>
            <div>
              <strong>{t(`payroll.cert.${kind}`)}</strong>
              <div>{kind !== "service_note" && kind !== "service" ? year : ""}</div>
            </div>
          </div>
          <p>
            <strong>{emp.full_name}</strong>
            {emp.egn && <> {t("payroll.egn")}: {emp.egn}</>}
            {emp.position && <>, {t("payroll.position")}: {emp.position}</>}
          </p>
          {kind === "service_note" && (
            <>
              <p>
                {t("payroll.cert_note_text")} {company}
                {emp.hire_date && <> {t("payroll.cert_since")} {emp.hire_date}</>}.
              </p>
              <table className="print-lines">
                <tbody>
                  <tr><td>{t("payroll.position")}</td><td>{emp.position}</td></tr>
                  <tr><td>{t("payroll.base_salary")}</td><td className="r">{emp.base_salary} EUR</td></tr>
                  <tr><td>{t("payroll.seniority_rate")}</td><td className="r">{emp.seniority_rate}%</td></tr>
                  <tr><td>{t("payroll.work_hours")}</td><td className="r">{emp.work_hours_day}</td></tr>
                  <tr><td>{t("payroll.contract_number")}</td><td>{emp.contract_number} / {emp.contract_date}</td></tr>
                </tbody>
              </table>
            </>
          )}
          {kind === "service" && (
            <table className="print-lines">
              <tbody>
                <tr><td>{t("payroll.hire_date")}</td><td>{emp.hire_date || "—"}</td></tr>
                <tr><td>{t("payroll.service_years")}</td><td className="r">{emp.service_years}</td></tr>
                <tr><td>{t("payroll.service_date")}</td><td>{emp.service_date || "—"}</td></tr>
                <tr><td>{t("payroll.seniority_rate")}</td><td className="r">{emp.seniority_rate}%</td></tr>
                {emp.dismissal_date && <tr><td>{t("payroll.dismissal_date")}</td><td>{emp.dismissal_date}</td></tr>}
              </tbody>
            </table>
          )}
          {(kind === "income" || kind === "insurance") && row && (
            <table className="print-lines">
              <thead>
                <tr>
                  <th>{t("payroll.month_label")}</th>
                  {kind === "income" ? (
                    <>
                      <th>{t("payroll.gross")}</th>
                      <th>{t("payroll.employee_insurance")}</th>
                      <th>{t("payroll.tax_base")}</th>
                      <th>{t("payroll.income_tax")}</th>
                      <th>{t("payroll.net")}</th>
                    </>
                  ) : (
                    <>
                      <th>{t("payroll.insurance_base")}</th>
                      <th>{t("payroll.employee_insurance")}</th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {row.months.map((m) => (
                  <tr key={m.month}>
                    <td>{t(`payroll.month.${m.month}`)}</td>
                    {kind === "income" ? (
                      <>
                        <td className="r">{m.gross_pay}</td>
                        <td className="r">{m.employee_insurance}</td>
                        <td className="r">{m.tax_base}</td>
                        <td className="r">{m.income_tax}</td>
                        <td className="r">{m.net_pay}</td>
                      </>
                    ) : (
                      <>
                        <td className="r">{m.insurance_base}</td>
                        <td className="r">{m.employee_insurance}</td>
                      </>
                    )}
                  </tr>
                ))}
                <tr>
                  <td><strong>{t("payroll.recap")}</strong></td>
                  {kind === "income" ? (
                    <>
                      <td className="r"><strong>{row.totals.gross_pay}</strong></td>
                      <td className="r"><strong>{row.totals.employee_insurance}</strong></td>
                      <td className="r"><strong>{row.totals.tax_base}</strong></td>
                      <td className="r"><strong>{row.totals.income_tax}</strong></td>
                      <td className="r"><strong>{row.totals.net_pay}</strong></td>
                    </>
                  ) : (
                    <>
                      <td className="r"><strong>{row.totals.insurance_base}</strong></td>
                      <td className="r"><strong>{row.totals.employee_insurance}</strong></td>
                    </>
                  )}
                </tr>
              </tbody>
            </table>
          )}
          {(kind === "income" || kind === "insurance") && !row && (
            <p className="muted">{t("payroll.annual_empty")}</p>
          )}
          <p style={{ marginTop: 32 }}>{t("payroll.cert_issuer")}: _______________</p>
        </div>
      )}
    </div>
  );
}

export default function PayrollCertificatesPage() {
  return (
    <RequireAuth>
      <Certificates />
    </RequireAuth>
  );
}
