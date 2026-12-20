"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { downloadFile } from "../../../lib/api";
import { payrollMass, MassPaymentPreview } from "../../../lib/payroll";

const NOW = new Date();

function MassPayments() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [month, setMonth] = useState(NOW.getMonth() + 1);
  const [paymentDate, setPaymentDate] = useState("");
  const [includeEgn, setIncludeEgn] = useState(true);
  const [basis, setBasis] = useState("");
  const [preview, setPreview] = useState<MassPaymentPreview | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setPreview(
        await payrollMass.preview(year, month, {
          payment_date: paymentDate || undefined,
          include_egn: includeEgn ? "true" : "false",
          basis: basis || undefined,
        })
      );
    } catch (err) {
      setPreview(null);
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year, month, paymentDate, includeEgn, basis]);

  useEffect(() => {
    load();
  }, [load]);

  const doExport = () => {
    downloadFile(
      payrollMass.exportUrl(year, month, {
        payment_date: paymentDate || undefined,
        include_egn: includeEgn ? "true" : "false",
        basis: basis || undefined,
      }),
      `masspay-${year}${String(month).padStart(2, "0")}.txt`
    );
  };

  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);
  const canExport = preview && preview.errors.length === 0 && preview.count > 0;

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.mass_payments")}</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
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
          <input
            className="input"
            style={{ width: 140 }}
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            placeholder={t("payroll.mass_exec_date")}
          />
          <input
            className="input"
            style={{ width: 200 }}
            value={basis}
            onChange={(e) => setBasis(e.target.value)}
            placeholder={t("payroll.cfg.payment_basis")}
          />
          <label style={{ display: "flex", alignItems: "center", gap: 4 }}>
            <input type="checkbox" checked={includeEgn} onChange={(e) => setIncludeEgn(e.target.checked)} />
            {t("payroll.mass_include_egn")}
          </label>
          <button className="btn btn-primary" onClick={doExport} disabled={!canExport}>
            {t("payroll.mass_export")}
          </button>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      {preview && (
        <>
          {preview.errors.map((e, i) => (
            <div key={i} className="error-text">{e}</div>
          ))}
          <div className="card" style={{ marginBottom: 12 }}>
            <div className="muted">
              {t("payroll.mass_payer")}: {preview.payer.name} · BIC {preview.payer.bic || "—"} · IBAN {preview.payer.iban || "—"}
            </div>
            <div>
              {t("payroll.mass_rows")}: {preview.count} · {t("payroll.mass_total")}: <strong>{preview.total} EUR</strong>
            </div>
          </div>
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("payroll.name")}</th>
                  <th>{t("payroll.iban")}</th>
                  <th>{t("payroll.bank_name")}</th>
                  <th>{t("payroll.amount")}</th>
                  <th>{t("payroll.egn")}</th>
                  <th>{t("payroll.valid")}</th>
                </tr>
              </thead>
              <tbody>
                {preview.rows.map((r) => (
                  <tr key={r.employee_id}>
                    <td>{r.name}</td>
                    <td>{r.iban || "—"}</td>
                    <td>{r.bank || "—"}</td>
                    <td>{r.amount}</td>
                    <td>{r.egn}</td>
                    <td>{r.errors.length === 0 ? "✓" : r.errors.join("; ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

export default function PayrollMassPaymentsPage() {
  return (
    <RequireAuth>
      <MassPayments />
    </RequireAuth>
  );
}
