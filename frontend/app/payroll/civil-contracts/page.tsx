"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import { payroll, payrollCivil, CivilContract, PayrollSettings } from "../../../lib/payroll";
import { ContractDocs } from "./ContractDocs";

const FIELDS: { name: string; labelKey: string; required?: boolean }[] = [
  { name: "contract_number", labelKey: "payroll.contract_number" },
  { name: "contract_date", labelKey: "payroll.contract_date" },
  { name: "place", labelKey: "payroll.civil_place" },
  { name: "subject", labelKey: "payroll.civil_subject", required: true },
  { name: "first_name", labelKey: "payroll.first_name" },
  { name: "middle_name", labelKey: "payroll.middle_name" },
  { name: "last_name", labelKey: "payroll.last_name", required: true },
  { name: "egn", labelKey: "payroll.egn" },
  { name: "lnch", labelKey: "payroll.lnch" },
  { name: "address", labelKey: "payroll.address" },
  { name: "city", labelKey: "payroll.city" },
  { name: "phone", labelKey: "payroll.phone" },
  { name: "email", labelKey: "payroll.email" },
  { name: "activity", labelKey: "payroll.civil_activity" },
  { name: "amount", labelKey: "payroll.amount", required: true },
  { name: "start_date", labelKey: "payroll.start_date" },
  { name: "end_date", labelKey: "payroll.end_date" },
  { name: "payment_date", labelKey: "payroll.civil_payment_date" },
  { name: "norm_expenses_pct", labelKey: "payroll.civil_norm_pct" },
  { name: "tax_pct", labelKey: "payroll.cfg.tax_pct" },
  { name: "insurance_pct", labelKey: "payroll.civil_ins_pct" },
  { name: "other_deductions", labelKey: "payroll.other_deductions" },
  { name: "iban", labelKey: "payroll.iban" },
  { name: "bank_name", labelKey: "payroll.bank_name" },
  { name: "notes", labelKey: "payroll.notes" },
];

function emptyForm(): Record<string, string> {
  const form: Record<string, string> = {};
  for (const f of FIELDS) form[f.name] = "";
  form.contract_number = "1";
  form.norm_expenses_pct = "10";
  form.tax_pct = "10";
  form.insurance_pct = "0";
  form.other_deductions = "0";
  return form;
}

function CivilContracts() {
  const { t } = useI18n();
  const [rows, setRows] = useState<CivilContract[]>([]);
  const [settings, setSettings] = useState<PayrollSettings | null>(null);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CivilContract | null>(null);
  const [form, setForm] = useState<Record<string, string>>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [docsFor, setDocsFor] = useState<CivilContract | null>(null);
  const [article73, setArticle73] = useState(false);

  const load = useCallback(async () => {
    try {
      const [list, s] = await Promise.all([payrollCivil.list(), payroll.settings()]);
      setRows(list);
      setSettings(s);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm());
    setModalOpen(true);
  };

  const openEdit = (c: CivilContract) => {
    setEditing(c);
    const next = emptyForm();
    for (const f of FIELDS) next[f.name] = String((c as unknown as Record<string, unknown>)[f.name] ?? "");
    setForm(next);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) await payrollCivil.update(editing.id, form);
      else await payrollCivil.create(form);
      setModalOpen(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c: CivilContract) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payrollCivil.del(c.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const togglePaid = async (c: CivilContract) => {
    try {
      await payrollCivil.setPaid(c.id, Number(c.is_paid) !== 1);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (docsFor || article73) {
    return (
      <ContractDocs
        contract={docsFor}
        contracts={rows}
        settings={settings}
        article73={article73}
        onClose={() => {
          setDocsFor(null);
          setArticle73(false);
        }}
      />
    );
  }

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.civil_contracts")}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={() => setArticle73(true)}>
            {t("payroll.civil_article73")}
          </button>
          <button className="btn btn-primary" onClick={openCreate}>
            {t("common.create")}
          </button>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.contract_number")}</th>
              <th>{t("payroll.name")}</th>
              <th>{t("payroll.civil_subject")}</th>
              <th>{t("payroll.amount")}</th>
              <th>{t("payroll.net")}</th>
              <th>{t("payroll.civil_paid")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td>{c.contract_number} / {c.contract_date}</td>
                <td>{c.full_name}</td>
                <td>{c.subject}</td>
                <td>{c.calc.amount}</td>
                <td>{c.calc.net}</td>
                <td>{Number(c.is_paid) === 1 ? "✓" : ""}</td>
                <td>
                  <div className="icon-actions">
                    <button className="btn btn-sm" onClick={() => togglePaid(c)}>
                      {Number(c.is_paid) === 1 ? t("payroll.civil_unpay") : t("payroll.civil_pay")}
                    </button>
                    <button className="btn btn-sm" onClick={() => setDocsFor(c)}>
                      {t("payroll.civil_docs")}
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
        <div className="modal-backdrop" onClick={() => setModalOpen(false)}>
          <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">
              {editing ? t("common.edit") : t("common.create")} — {t("payroll.civil_contracts")}
            </h2>
            <form onSubmit={handleSave}>
              <div className="form-grid">
                {FIELDS.map((f) => (
                  <div className="field" key={f.name}>
                    <label className="label">
                      {t(f.labelKey)}
                      {f.required ? " *" : ""}
                    </label>
                    <input
                      className="input"
                      value={form[f.name]}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                      required={f.required}
                    />
                  </div>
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

export default function PayrollCivilContractsPage() {
  return (
    <RequireAuth>
      <CivilContracts />
    </RequireAuth>
  );
}
