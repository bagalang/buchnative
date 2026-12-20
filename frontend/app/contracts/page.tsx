"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, fetchAll } from "../../lib/api";
import { Contract } from "../../lib/contracts";
import { formatBgDate } from "../../lib/invoice";
import { newestFirst } from "../../lib/sort";
import { useI18n } from "../../components/I18nProvider";
import { RequireAuth } from "../../components/RequireAuth";
import { IconButton } from "../../components/IconButton";
import { Pagination } from "../../components/Pagination";

const PAGE_SIZE = 20;

function ContractsInner() {
  const { t } = useI18n();
  const [rows, setRows] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [offset, setOffset] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await fetchAll<Contract>("/v1/contracts"));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    const list = rows.filter((c) => {
      if (kindFilter && c.kind !== kindFilter) return false;
      if (statusFilter && c.status !== statusFilter) return false;
      if (!q) return true;
      return (
        c.number.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.counterpart_name.toLowerCase().includes(q)
      );
    });
    return newestFirst(list, (c) => c.start_date);
  }, [rows, search, kindFilter, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.floor(offset / PAGE_SIZE), pageCount - 1);
  const start = page * PAGE_SIZE;
  const paged = filtered.slice(start, start + PAGE_SIZE);

  const statusClass = (s: string) =>
    s === "active" ? "badge-success" : s === "paused" ? "badge-warning" : s === "completed" ? "badge-muted" : "badge-danger";

  const handleDelete = async (c: Contract) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await api.del(`/v1/contracts/${c.id}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("contracts.title")}</h1>
        <Link className="btn btn-primary" href="/contracts/new">
          {t("contracts.new")}
        </Link>
      </div>

      {error && <div className="error-text">{error}</div>}

      <div className="card" style={{ padding: 16, marginBottom: 12 }}>
        <div className="form-grid">
          <div className="field">
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("contracts.search")}
            />
          </div>
          <div className="field">
            <select className="select" value={kindFilter} onChange={(e) => setKindFilter(e.target.value)}>
              <option value="">{t("contracts.all_kinds")}</option>
              <option value="subscription">{t("contracts.kind.subscription")}</option>
              <option value="project">{t("contracts.kind.project")}</option>
            </select>
          </div>
          <div className="field">
            <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">{t("contracts.all_statuses")}</option>
              <option value="active">{t("contracts.status.active")}</option>
              <option value="paused">{t("contracts.status.paused")}</option>
              <option value="completed">{t("contracts.status.completed")}</option>
              <option value="terminated">{t("contracts.status.terminated")}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="content muted">{t("common.loading")}</div>
        ) : filtered.length === 0 ? (
          <div className="content muted">{t("common.empty")}</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>{t("contracts.number")}</th>
                  <th>{t("contracts.subject")}</th>
                  <th>{t("contracts.kind")}</th>
                  <th>{t("contracts.counterpart")}</th>
                  <th>{t("contracts.start_date")}</th>
                  <th className="num">{t("contracts.amount")}</th>
                  <th>{t("contracts.status")}</th>
                  <th className="num">{t("contracts.invoiced")}</th>
                  <th className="num">{t("contracts.paid")}</th>
                  <th>{t("common.actions")}</th>
                </tr>
              </thead>
              <tbody>
                {paged.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/contracts/${c.id}`}>{c.number || `#${c.id}`}</Link>
                    </td>
                    <td>
                      <Link href={`/contracts/${c.id}`}>{c.subject}</Link>
                    </td>
                    <td>{t(`contracts.kind.${c.kind}`)}</td>
                    <td>{c.counterpart_name}</td>
                    <td>{formatBgDate(c.start_date)}</td>
                    <td className="num">{c.amount} {c.currency}</td>
                    <td>
                      <span className={`badge ${statusClass(c.status)}`}>
                        {t(`contracts.status.${c.status}`)}
                      </span>
                    </td>
                    <td className="num">{c.invoiced ?? "0.00"}</td>
                    <td className="num">{c.paid ?? "0.00"}</td>
                    <td>
                      <div className="icon-actions">
                        <IconButton icon="view" title={t("common.view")} href={`/contracts/${c.id}`} />
                        {c.status !== "terminated" && (
                          <IconButton icon="edit" title={t("common.edit")} href={`/contracts/${c.id}/edit`} />
                        )}
                        <IconButton icon="delete" title={t("common.delete")} danger onClick={() => void handleDelete(c)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination
          total={filtered.length}
          limit={PAGE_SIZE}
          offset={start}
          onPageChange={setOffset}
        />
      </div>
    </div>
  );
}

export default function ContractsPage() {
  return (
    <RequireAuth>
      <ContractsInner />
    </RequireAuth>
  );
}
