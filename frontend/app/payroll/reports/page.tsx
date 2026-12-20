"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import {
  payroll,
  PayrollRun,
  PayrollRunDetail,
  PayrollSettings,
  monthLabel,
} from "../../../lib/payroll";

function Reports() {
  const { t } = useI18n();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [selected, setSelected] = useState("");
  const [detail, setDetail] = useState<PayrollRunDetail | null>(null);
  const [settings, setSettings] = useState<PayrollSettings | null>(null);
  const [payslipFor, setPayslipFor] = useState<number | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [r, s] = await Promise.all([payroll.runs(), payroll.settings()]);
      setRuns(r);
      setSettings(s);
      if (r.length > 0) setSelected(`${r[0].year}-${r[0].month}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!selected) return;
    const [y, m] = selected.split("-").map(Number);
    payroll
      .runDetail(y, m)
      .then(setDetail)
      .catch((err) => setError(err instanceof Error ? err.message : String(err)));
  }, [selected]);

  const company = settings?.payroll_name || settings?.eik || "";
  const slip = detail?.results.find((r) => r.employee_id === payslipFor);

  return (
    <div>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.reports")}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <select className="select" value={selected} onChange={(e) => setSelected(e.target.value)}>
            {runs.map((r) => (
              <option key={r.id} value={`${r.year}-${r.month}`}>
                {monthLabel(r.year, r.month)} — {t(`payroll.status.${r.status}`)}
              </option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={() => window.print()} disabled={!detail}>
            {t("payroll.print")}
          </button>
        </div>
      </div>
      {error && <div className="error-text no-print">{error}</div>}
      {detail && (
        <div className="print-sheet">
          <div className="print-head">
            <div>
              <strong>{company}</strong>
              {settings?.eik && <div>{t("payroll.eik")}: {settings.eik}</div>}
            </div>
            <div>
              <strong>{t("payroll.register")}</strong>
              <div>{monthLabel(detail.run.year, detail.run.month)}</div>
            </div>
          </div>
          <table className="print-lines">
            <thead>
              <tr>
                <th>{t("payroll.name")}</th>
                <th>{t("payroll.days")}</th>
                <th>{t("payroll.base_pay")}</th>
                <th>{t("payroll.seniority_pay")}</th>
                <th>{t("payroll.gross")}</th>
                <th>{t("payroll.insurance_base")}</th>
                <th>{t("payroll.employee_insurance")}</th>
                <th>{t("payroll.income_tax")}</th>
                <th>{t("payroll.other_deductions")}</th>
                <th>{t("payroll.garnishment")}</th>
                <th>{t("payroll.net")}</th>
                <th className="no-print"></th>
              </tr>
            </thead>
            <tbody>
              {detail.results.map((r) => (
                <tr key={r.id}>
                  <td>{r.employee_name}</td>
                  <td>{r.worked_days}</td>
                  <td className="r">{r.base_pay}</td>
                  <td className="r">{r.seniority_pay}</td>
                  <td className="r">{r.gross_pay}</td>
                  <td className="r">{r.insurance_base}</td>
                  <td className="r">{r.employee_insurance}</td>
                  <td className="r">{r.income_tax}</td>
                  <td className="r">{r.other_deductions}</td>
                  <td className="r">{r.garnishment}</td>
                  <td className="r">{r.net_pay}</td>
                  <td className="no-print">
                    <button className="btn btn-sm" onClick={() => setPayslipFor(r.employee_id)}>
                      {t("payroll.payslip")}
                    </button>
                  </td>
                </tr>
              ))}
              <tr>
                <td colSpan={4}><strong>{t("payroll.recap")}</strong></td>
                <td className="r"><strong>{detail.run.total_gross}</strong></td>
                <td></td>
                <td className="r"><strong>{detail.run.total_employee_insurance}</strong></td>
                <td className="r"><strong>{detail.run.total_tax}</strong></td>
                <td></td>
                <td></td>
                <td className="r"><strong>{detail.run.total_net}</strong></td>
                <td className="no-print"></td>
              </tr>
            </tbody>
          </table>
          <div style={{ marginTop: 8 }}>
            {t("payroll.employer_insurance_total")}: {detail.run.total_employer_insurance} ·{" "}
            {t("payroll.employer_cost_total")}: {detail.run.total_employer_cost}
          </div>
        </div>
      )}
      {slip && detail && (
        <div className="print-sheet" style={{ marginTop: 16 }}>
          <div className="print-head">
            <div>
              <strong>{company}</strong>
            </div>
            <div>
              <strong>{t("payroll.payslip")}</strong>
              <div>{monthLabel(detail.run.year, detail.run.month)}</div>
            </div>
          </div>
          <div>
            <strong>{slip.employee_name}</strong> · {t("payroll.egn")}: {slip.egn} ·{" "}
            {t("payroll.position")}: {slip.position}
          </div>
          <table className="print-lines" style={{ marginTop: 8 }}>
            <tbody>
              <tr><td>{t("payroll.base_salary")}</td><td className="r">{slip.base_salary}</td></tr>
              <tr><td>{t("payroll.days")} / {t("payroll.work_days")}</td><td className="r">{slip.worked_days} / {slip.work_days}</td></tr>
              <tr><td>{t("payroll.base_pay")}</td><td className="r">{slip.base_pay}</td></tr>
              <tr><td>{t("payroll.seniority_pay")}</td><td className="r">{slip.seniority_pay}</td></tr>
              <tr><td>{t("payroll.paid_leave_days")}</td><td className="r">{slip.paid_leave_days}</td></tr>
              <tr><td>{t("payroll.leave_pay")}</td><td className="r">{slip.leave_pay}</td></tr>
              <tr><td>{t("payroll.sick_days")}</td><td className="r">{slip.sick_days}</td></tr>
              <tr><td>{t("payroll.sick_pay")}</td><td className="r">{slip.sick_pay}</td></tr>
              <tr><td>{t("payroll.sick_nssi_pay")}</td><td className="r">{slip.sick_nssi_pay}</td></tr>
              <tr><td>{t("payroll.bonus")}</td><td className="r">{slip.bonus}</td></tr>
              <tr><td>{t("payroll.gross")}</td><td className="r">{slip.gross_pay}</td></tr>
              <tr><td>{t("payroll.insurance_base")}</td><td className="r">{slip.insurance_base}</td></tr>
              <tr><td>{t("payroll.employee_insurance")}</td><td className="r">{slip.employee_insurance}</td></tr>
              <tr><td>{t("payroll.tax_base")}</td><td className="r">{slip.tax_base}</td></tr>
              <tr><td>{t("payroll.income_tax")}</td><td className="r">{slip.income_tax}</td></tr>
              <tr><td>{t("payroll.other_deductions")}</td><td className="r">{slip.other_deductions}</td></tr>
              <tr><td>{t("payroll.garnishment")}</td><td className="r">{slip.garnishment}</td></tr>
              <tr><td><strong>{t("payroll.net")}</strong></td><td className="r"><strong>{slip.net_pay}</strong></td></tr>
              <tr><td>{t("payroll.employer_insurance")}</td><td className="r">{slip.employer_insurance}</td></tr>
              <tr><td>{t("payroll.employer_cost")}</td><td className="r">{slip.employer_cost}</td></tr>
            </tbody>
          </table>
          <div className="no-print" style={{ marginTop: 8 }}>
            <button className="btn btn-sm" onClick={() => setPayslipFor(null)}>
              {t("common.close")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PayrollReportsPage() {
  return (
    <RequireAuth>
      <Reports />
    </RequireAuth>
  );
}
