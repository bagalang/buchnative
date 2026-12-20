"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { ContractDetail } from "../../../lib/contracts";
import { formatBgDate } from "../../../lib/invoice";
import { useI18n } from "../../../components/I18nProvider";
import { RequireAuth } from "../../../components/RequireAuth";
import { AuditHistoryPanel } from "../../../components/AuditHistory";
import { DocExtras } from "../../../components/DocExtras";
import { AnnexModal } from "../../../components/AnnexModal";
import { ContractMonths, InvoiceCell } from "../../../components/ContractMonths";

function DetailInner() {
  const { t } = useI18n();
  const params = useParams();
  const raw = params.id;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [annexModal, setAnnexModal] = useState(false);
  const [annexFiles, setAnnexFiles] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError("");
    try {
      setContract(await api.get<ContractDetail>(`/v1/contracts/${id}`));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, [id]);

  useEffect(() => {
    if (id) load();
  }, [id, load]);

  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (!contract && !error) return <div className="muted">{t("common.loading")}</div>;
  if (!contract) return <div className="error-text">{error}</div>;

  const c = contract;
  const project = c.kind === "project";
  const terminated = c.status === "terminated";

  const setStatus = (status: string) => {
    if (status === "terminated" && !window.confirm(t("contracts.confirm_terminate"))) return;
    void run(() => api.post(`/v1/contracts/${id}/status`, { status }));
  };

  const invoiceItem = (itemId: number) =>
    run(() => api.post(`/v1/contracts/${id}/invoice-item`, { item_id: itemId }));

  const deleteAnnex = (annexId: number) => {
    if (!window.confirm(t("contracts.annex.confirm_delete"))) return;
    void run(() => api.del(`/v1/contracts/${id}/annexes/${annexId}`));
  };

  const statusClass =
    c.status === "active" ? "badge-success" : c.status === "paused" ? "badge-warning" : c.status === "completed" ? "badge-muted" : "badge-danger";

  const rowStateBadge = (s: string) =>
    s === "invoiced" ? "badge-success" : s === "deleted" ? "badge-danger" : "badge-warning";

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">
          {t(`contracts.kind.${c.kind}`)} № {c.number || c.id}
        </h1>
        <div className="btn-row wrap">
          <Link className="btn" href="/contracts">{t("common.back")}</Link>
          {!terminated && (
            <Link className="btn" href={`/contracts/${id}/edit`}>{t("common.edit")}</Link>
          )}
          {c.kind === "subscription" && c.status === "active" && (
            <button className="btn" disabled={busy} onClick={() => setStatus("paused")}>{t("contracts.pause")}</button>
          )}
          {c.kind === "subscription" && c.status === "paused" && (
            <button className="btn btn-primary" disabled={busy} onClick={() => setStatus("active")}>{t("contracts.resume")}</button>
          )}
          {project && c.status === "active" && (
            <button className="btn btn-primary" disabled={busy} onClick={() => setStatus("completed")}>{t("contracts.complete")}</button>
          )}
          {!terminated && c.status !== "completed" && (
            <button className="btn btn-danger" disabled={busy} onClick={() => setStatus("terminated")}>{t("contracts.terminate")}</button>
          )}
        </div>
      </div>

      {error && <div className="error-text">{error}</div>}

      <div className="card content">
        <div className="form-grid">
          <div className="field">
            <div className="label">{t("contracts.subject")}</div>
            <div>{c.subject}</div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.counterpart")}</div>
            <div>{c.counterpart_name || "—"}</div>
          </div>
          <div className="field">
            <div className="label">{project ? t("contracts.amount_total") : t("contracts.amount_monthly")}</div>
            <div><strong>{c.amount} {c.currency}</strong> ({t("contracts.vat_rate")}: {c.vat_rate}%)</div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.status")}</div>
            <div>
              <span className={`badge ${statusClass}`}>{t(`contracts.status.${c.status}`)}</span>
              {c.paused_since && (
                <span className="muted" style={{ marginLeft: 8 }}>
                  {t("contracts.paused_since")}: {formatBgDate(c.paused_since)}
                </span>
              )}
            </div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.start_date")}</div>
            <div>{formatBgDate(c.start_date)}</div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.end_date")}</div>
            <div>{c.end_date ? formatBgDate(c.end_date) : "—"}</div>
          </div>
          {!project && (
            <div className="field">
              <div className="label">{t("contracts.billing_day")}</div>
              <div>{c.billing_day}</div>
            </div>
          )}
          {c.notes && (
            <div className="field" style={{ gridColumn: "span 2" }}>
              <div className="label">{t("contracts.notes")}</div>
              <div>{c.notes}</div>
            </div>
          )}
        </div>
      </div>

      <div className="card content" style={{ marginTop: 12 }}>
        <div className="form-grid">
          <div className="field">
            <div className="label">{t("contracts.total")}</div>
            <div><strong>{c.amount} {c.currency}</strong></div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.invoiced")}</div>
            <div>{c.invoiced} {c.currency}</div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.paid")}</div>
            <div>{c.paid} {c.currency}</div>
          </div>
          <div className="field">
            <div className="label">{t("contracts.remaining")}</div>
            <div>{c.remaining} {c.currency}</div>
          </div>
        </div>
      </div>

      {!project && <ContractMonths contract={c} reload={load} />}

      {project && (
        <div className="card content" style={{ marginTop: 12 }}>
          <h3 className="invoice-section-title">{t("contracts.schedule")}</h3>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("contracts.description")}</th>
                  <th>{t("contracts.due_date")}</th>
                  <th className="num">{t("contracts.amount")}</th>
                  <th>{t("contracts.status")}</th>
                  <th>{t("contracts.invoice")}</th>
                  <th>{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {c.schedule.map((r) => (
                  <tr key={r.id}>
                    <td>
                      {r.description}{" "}
                      <span className={`badge ${r.kind === "final" ? "badge-muted" : "badge-warning"}`}>
                        {r.kind === "final" ? t("contracts.final") : t("contracts.advance")}
                      </span>
                    </td>
                    <td>{r.due_date ? formatBgDate(r.due_date) : "—"}</td>
                    <td className="num">{r.amount} {c.currency}</td>
                    <td>
                      <span className={`badge ${rowStateBadge(r.state)}`}>
                        {t(`contracts.row_state.${r.state}`)}
                      </span>
                    </td>
                    <td><InvoiceCell inv={r.invoice} /></td>
                    <td>
                      {(r.state === "pending" || r.state === "deleted") && (
                        <button className="btn btn-primary btn-sm" disabled={busy || terminated} onClick={() => void invoiceItem(r.id)}>
                          {t("contracts.invoice_item")}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {project && (
        <div className="card content" style={{ marginTop: 12 }}>
          <div className="page-head">
            <h3 className="invoice-section-title">{t("contracts.annexes")}</h3>
            <button className="btn btn-sm" disabled={busy} onClick={() => setAnnexModal(true)}>
              + {t("contracts.add_annex")}
            </button>
          </div>
          {c.annexes.length === 0 ? (
            <div className="muted">{t("contracts.annex.empty")}</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>{t("contracts.annex.number")}</th>
                    <th>{t("contracts.annex.date")}</th>
                    <th className="num">{t("contracts.annex.delta")}</th>
                    <th className="num">{t("contracts.annex.new_total")}</th>
                    <th>{t("contracts.annex.notes")}</th>
                    <th>{t("common.actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {c.annexes.map((a, i) => (
                    <tr key={a.id}>
                      <td>{a.number || `#${a.id}`}</td>
                      <td>{formatBgDate(a.date)}</td>
                      <td className="num" style={{ color: a.delta_amount.startsWith("-") ? "#dc2626" : "#15803d", fontWeight: 600 }}>
                        {a.delta_amount.startsWith("-") ? "" : "+"}{a.delta_amount}
                      </td>
                      <td className="num">{a.new_total}</td>
                      <td>{a.notes}</td>
                      <td>
                        <div className="btn-row wrap">
                          <button className="btn btn-sm" onClick={() => setAnnexFiles(annexFiles === a.id ? null : a.id)}>
                            {t("contracts.annex.files")}
                          </button>
                          {i === c.annexes.length - 1 && (
                            <button className="btn btn-danger btn-sm" disabled={busy} onClick={() => deleteAnnex(a.id)}>
                              {t("common.delete")}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {annexFiles !== null && c.annexes.some((a) => a.id === annexFiles) && (
            <DocExtras docType="contract_annex" docId={annexFiles} />
          )}
        </div>
      )}

      <DocExtras docType="contract" docId={c.id} />

      <AuditHistoryPanel
        history={c.audit_history}
        createdBy={c.created_by}
        createdAt={c.created_at}
        updatedBy={c.updated_by}
        updatedAt={c.updated_at}
        editCount={c.edit_count}
      />

      {annexModal && (
        <AnnexModal
          contractId={c.id}
          currentTotal={c.amount}
          currency={c.currency}
          onClose={() => setAnnexModal(false)}
          onSaved={load}
        />
      )}
    </div>
  );
}

export default function ContractDetailPage() {
  return (
    <RequireAuth>
      <DetailInner />
    </RequireAuth>
  );
}
