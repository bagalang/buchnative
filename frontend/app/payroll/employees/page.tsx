"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import {
  payroll,
  PayrollEmployee,
  PayrollPosition,
  PayrollTerm,
  RateCategory,
} from "../../../lib/payroll";
import { EmployeeModal, EmployeeForm } from "./EmployeeModal";
import { TermsPanel } from "./TermsPanel";

function Employees() {
  const { t } = useI18n();
  const [rows, setRows] = useState<PayrollEmployee[]>([]);
  const [positions, setPositions] = useState<PayrollPosition[]>([]);
  const [categories, setCategories] = useState<RateCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PayrollEmployee | null>(null);
  const [termsFor, setTermsFor] = useState<PayrollEmployee | null>(null);
  const [terms, setTerms] = useState<PayrollTerm[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [e, p, c] = await Promise.all([
        payroll.employees(),
        payroll.positions(),
        payroll.rateCategories(),
      ]);
      setRows(e);
      setPositions(p);
      setCategories(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openTerms = async (emp: PayrollEmployee) => {
    setTermsFor(emp);
    try {
      setTerms(await payroll.terms(emp.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSave = async (form: EmployeeForm) => {
    const payload: Record<string, unknown> = {
      ...form,
      position_id: Number(form.position_id || 0),
      is_active: form.is_active ? 1 : 0,
    };
    if (editing) await payroll.updateEmployee(editing.id, payload);
    else await payroll.createEmployee(payload);
    setModalOpen(false);
    await load();
  };

  const handleDelete = async (emp: PayrollEmployee) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payroll.deleteEmployee(emp.id);
      if (termsFor?.id === emp.id) setTermsFor(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const s = q.trim().toLowerCase();
  const filtered = s
    ? rows.filter((r) =>
        [r.employee_number, r.full_name, r.egn, r.position, r.department]
          .join(" ")
          .toLowerCase()
          .includes(s)
      )
    : rows;

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.employees")}</h1>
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
      <div className="card" style={{ marginBottom: 12 }}>
        <input
          className="input"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={t("common.search")}
        />
      </div>
      <div className="card">
        {loading ? (
          <div className="content muted">{t("common.loading")}</div>
        ) : filtered.length === 0 ? (
          <div className="content muted">{t("common.empty")}</div>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>{t("payroll.number")}</th>
                <th>{t("payroll.name")}</th>
                <th>{t("payroll.egn")}</th>
                <th>{t("payroll.position")}</th>
                <th>{t("payroll.base_salary")}</th>
                <th>{t("payroll.hire_date")}</th>
                <th>{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((emp) => (
                <tr key={emp.id}>
                  <td>{emp.employee_number}</td>
                  <td>{emp.full_name}</td>
                  <td>{emp.egn || emp.lnch}</td>
                  <td>{emp.position}</td>
                  <td>{emp.base_salary}</td>
                  <td>{emp.hire_date}</td>
                  <td>
                    <div className="icon-actions">
                      <button className="btn btn-sm" onClick={() => openTerms(emp)}>
                        {t("payroll.terms")}
                      </button>
                      <IconButton
                        icon="edit"
                        title={t("common.edit")}
                        onClick={() => {
                          setEditing(emp);
                          setModalOpen(true);
                        }}
                      />
                      <IconButton
                        icon="delete"
                        title={t("common.delete")}
                        danger
                        onClick={() => handleDelete(emp)}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {modalOpen && (
        <EmployeeModal
          editing={editing}
          positions={positions}
          categories={categories}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
      {termsFor && (
        <TermsPanel
          employee={termsFor}
          terms={terms}
          setTerms={setTerms}
          onClose={() => setTermsFor(null)}
        />
      )}
    </div>
  );
}

export default function PayrollEmployeesPage() {
  return (
    <RequireAuth>
      <Employees />
    </RequireAuth>
  );
}
