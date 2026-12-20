"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import { payroll, PayrollEmployee, PayrollPayItem } from "../../../lib/payroll";

type ItemForm = {
  name: string;
  kind: string;
  calc_type: string;
  amount: string;
  notes: string;
  is_active: boolean;
  employee_ids: number[];
};

const EMPTY: ItemForm = {
  name: "",
  kind: "earning",
  calc_type: "fixed",
  amount: "0",
  notes: "",
  is_active: true,
  employee_ids: [],
};

function PayItems() {
  const { t } = useI18n();
  const [rows, setRows] = useState<PayrollPayItem[]>([]);
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PayrollPayItem | null>(null);
  const [form, setForm] = useState<ItemForm>(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const [items, emps] = await Promise.all([payroll.payItems(), payroll.employees()]);
      setRows(items);
      setEmployees(emps);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY);
    setModalOpen(true);
  };

  const openEdit = (item: PayrollPayItem) => {
    setEditing(item);
    setForm({
      name: item.name,
      kind: item.kind,
      calc_type: item.calc_type,
      amount: item.amount,
      notes: item.notes,
      is_active: Number(item.is_active) === 1,
      employee_ids: item.employee_ids ?? [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload = { ...form, is_active: form.is_active ? 1 : 0 };
      if (editing) await payroll.updatePayItem(editing.id, payload);
      else await payroll.createPayItem(payload);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: PayrollPayItem) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payroll.deletePayItem(item.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const toggleEmployee = (id: number) =>
    setForm((prev) => ({
      ...prev,
      employee_ids: prev.employee_ids.includes(id)
        ? prev.employee_ids.filter((x) => x !== id)
        : [...prev.employee_ids, id],
    }));

  const empNames = (ids: number[]) =>
    ids
      .map((id) => employees.find((e) => e.id === id)?.full_name ?? String(id))
      .join(", ");

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.pay_items")}</h1>
        <button className="btn btn-primary" onClick={openCreate}>
          {t("common.create")}
        </button>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.item_name")}</th>
              <th>{t("payroll.kind")}</th>
              <th>{t("payroll.calc_type")}</th>
              <th>{t("payroll.amount")}</th>
              <th>{t("payroll.employees")}</th>
              <th>{t("payroll.active")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((item) => (
              <tr key={item.id}>
                <td>{item.name}</td>
                <td>{t(`payroll.item_kind.${item.kind}`)}</td>
                <td>{t(`payroll.calc.${item.calc_type}`)}</td>
                <td>{item.amount}</td>
                <td>{empNames(item.employee_ids ?? [])}</td>
                <td>{Number(item.is_active) === 1 ? "✓" : ""}</td>
                <td>
                  <div className="icon-actions">
                    <IconButton icon="edit" title={t("common.edit")} onClick={() => openEdit(item)} />
                    <IconButton icon="delete" title={t("common.delete")} danger onClick={() => handleDelete(item)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {editing ? t("common.edit") : t("common.create")} — {t("payroll.pay_items")}
            </h2>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                <div className="field">
                  <label className="label">{t("payroll.item_name")} *</label>
                  <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="field">
                  <label className="label">{t("payroll.kind")}</label>
                  <select className="select" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                    <option value="earning">{t("payroll.item_kind.earning")}</option>
                    <option value="deduction">{t("payroll.item_kind.deduction")}</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">{t("payroll.calc_type")}</label>
                  <select className="select" value={form.calc_type} onChange={(e) => setForm({ ...form, calc_type: e.target.value })}>
                    <option value="fixed">{t("payroll.calc.fixed")}</option>
                    <option value="percent_base">{t("payroll.calc.percent_base")}</option>
                    <option value="per_day">{t("payroll.calc.per_day")}</option>
                  </select>
                </div>
                <div className="field">
                  <label className="label">{t("payroll.amount")}</label>
                  <input className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">{t("payroll.notes")}</label>
                  <input className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                </div>
                <div className="field">
                  <label className="label">{t("payroll.active")}</label>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
                </div>
              </div>
              <h3 className="section-title">{t("payroll.employees")}</h3>
              <div className="card" style={{ maxHeight: 200, overflow: "auto", marginBottom: 12 }}>
                {employees.map((emp) => (
                  <label key={emp.id} style={{ display: "block", padding: "4px 12px" }}>
                    <input
                      type="checkbox"
                      checked={form.employee_ids.includes(emp.id)}
                      onChange={() => toggleEmployee(emp.id)}
                    />{" "}
                    {emp.full_name}
                  </label>
                ))}
              </div>
              <div className="form-actions">
                <button type="button" className="btn" onClick={() => setModalOpen(false)}>
                  {t("common.cancel")}
                </button>
                <button className="btn btn-primary" disabled={saving}>
                  {t("common.save")}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default function PayrollPayItemsPage() {
  return (
    <RequireAuth>
      <PayItems />
    </RequireAuth>
  );
}
