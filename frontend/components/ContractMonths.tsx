"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "../lib/api";
import { ContractDetail, ContractInvoiceRef } from "../lib/contracts";
import { formatBgDate } from "../lib/invoice";
import { useI18n } from "./I18nProvider";

export function InvoiceCell({ inv }: { inv: ContractInvoiceRef | null }) {
  const { t } = useI18n();
  if (!inv) return <span className="muted">—</span>;
  return (
    <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
      <Link href={`/invoices/${inv.id}`}>{inv.number}</Link>
      <span className={`badge ${inv.status === "posted" ? "badge-success" : "badge-warning"}`}>
        {t(`invoices.status.${inv.status}`)}
      </span>
      <span className={`badge ${inv.is_paid ? "badge-success" : "badge-muted"}`}>
        {inv.is_paid ? t("invoices.paid") : t("invoices.unpaid")}
      </span>
    </span>
  );
}

export function ContractMonths({ contract, reload }: { contract: ContractDetail; reload: () => Promise<void> }) {
  const { t } = useI18n();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [anyMonth, setAnyMonth] = useState("");

  const terminated = contract.status === "terminated";

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      await reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const invoiceMonth = (month: string) =>
    run(() => api.post(`/v1/contracts/${contract.id}/invoice-month`, { month }));
  const skipMonth = (month: string) =>
    run(() => api.post(`/v1/contracts/${contract.id}/skip-month`, { month }));
  const unskipMonth = (month: string) =>
    run(() => api.post(`/v1/contracts/${contract.id}/unskip-month`, { month }));

  const stateBadge = (s: string) =>
    s === "generated" ? "badge-success" : s === "skipped" ? "badge-muted" : s === "deleted" ? "badge-danger" : "badge-warning";

  return (
    <div className="card content" style={{ marginTop: 12 }}>
      <h3 className="invoice-section-title">{t("contracts.months")}</h3>
      {error && <div className="error-text">{error}</div>}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>{t("contracts.month")}</th>
              <th>{t("contracts.billing_date")}</th>
              <th>{t("contracts.status")}</th>
              <th>{t("contracts.invoice")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {contract.months.map((m) => (
              <tr key={m.month}>
                <td>{m.month}</td>
                <td>{formatBgDate(m.billing_date)}</td>
                <td>
                  <span className={`badge ${stateBadge(m.state)}`}>
                    {t(`contracts.month_state.${m.state}`)}
                  </span>
                </td>
                <td><InvoiceCell inv={m.invoice} /></td>
                <td>
                  <div className="btn-row wrap">
                    {(m.state === "pending" || m.state === "deleted") && (
                      <>
                        <button className="btn btn-primary btn-sm" disabled={busy || terminated} onClick={() => void invoiceMonth(m.month)}>
                          {t("contracts.invoice_month")}
                        </button>
                        <button className="btn btn-sm" disabled={busy || terminated} onClick={() => void skipMonth(m.month)}>
                          {t("contracts.skip_month")}
                        </button>
                      </>
                    )}
                    {m.state === "skipped" && (
                      <button className="btn btn-sm" disabled={busy || terminated} onClick={() => void unskipMonth(m.month)}>
                        {t("contracts.unskip_month")}
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="form-grid" style={{ marginTop: 12, alignItems: "end" }}>
        <div className="field">
          <label className="label" htmlFor="cm-any">{t("contracts.any_month")}</label>
          <input id="cm-any" className="input" type="month" value={anyMonth} onChange={(e) => setAnyMonth(e.target.value)} />
        </div>
        <div className="field">
          <div className="btn-row wrap">
            <button className="btn btn-primary btn-sm" disabled={busy || terminated || !anyMonth} onClick={() => void invoiceMonth(anyMonth)}>
              {t("contracts.invoice_month")}
            </button>
            <button className="btn btn-sm" disabled={busy || terminated || !anyMonth} onClick={() => void skipMonth(anyMonth)}>
              {t("contracts.skip_month")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
