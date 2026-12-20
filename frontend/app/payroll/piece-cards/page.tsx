"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import { payroll, payrollTime, PayrollEmployee, PieceCard } from "../../../lib/payroll";
import { PieceCardModal } from "./PieceCardModal";

const NOW = new Date();

function PieceCards() {
  const { t } = useI18n();
  const [rows, setRows] = useState<PieceCard[]>([]);
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PieceCard | null>(null);

  const load = useCallback(async () => {
    try {
      const [cards, emps] = await Promise.all([payrollTime.pieceCards(), payroll.employees()]);
      setRows(cards);
      setEmployees(emps);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openEdit = async (card: PieceCard) => {
    try {
      setEditing(await payrollTime.pieceCard(card.id));
      setModalOpen(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const toggleStatus = async (card: PieceCard) => {
    try {
      await payrollTime.setPieceCardStatus(card.id, card.status === "approved" ? "draft" : "approved");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDelete = async (card: PieceCard) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payrollTime.deletePieceCard(card.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.piece_cards")}</h1>
        <button
          className="btn btn-primary"
          onClick={() => {
            setEditing(null);
            setModalOpen(true);
          }}
        >
          {t("common.create")}
        </button>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.employee")}</th>
              <th>{t("payroll.period")}</th>
              <th>{t("payroll.piece_total")}</th>
              <th>{t("payroll.status_label")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.employee_name}</td>
                <td>{String(c.month).padStart(2, "0")}/{c.year}</td>
                <td>{c.total}</td>
                <td>{t(`payroll.piece_status.${c.status}`)}</td>
                <td>
                  <div className="icon-actions">
                    <button className="btn btn-sm" onClick={() => toggleStatus(c)}>
                      {c.status === "approved" ? t("payroll.piece_revert") : t("payroll.piece_approve")}
                    </button>
                    <IconButton icon="edit" title={t("common.edit")} onClick={() => openEdit(c)} />
                    <IconButton icon="delete" title={t("common.delete")} danger onClick={() => handleDelete(c)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <PieceCardModal
          editing={editing}
          employees={employees}
          defaultYear={NOW.getFullYear()}
          defaultMonth={NOW.getMonth() + 1}
          onClose={() => setModalOpen(false)}
          onSaved={async () => {
            setModalOpen(false);
            await load();
          }}
        />
      )}
    </div>
  );
}

export default function PayrollPieceCardsPage() {
  return (
    <RequireAuth>
      <PieceCards />
    </RequireAuth>
  );
}
