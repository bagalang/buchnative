"use client";

import { FormEvent, useState } from "react";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import { payroll, PayrollEmployee, PayrollTerm } from "../../../lib/payroll";

const TERM_FIELDS = [
  "doc_number",
  "doc_date",
  "valid_from",
  "valid_to",
  "base_salary",
  "work_hours_day",
  "tax_allowance",
  "other_deductions",
  "service_years",
  "service_date",
  "seniority_rate",
  "notes",
] as const;

type TermForm = Record<string, string>;

function emptyForm(): TermForm {
  const form: TermForm = { doc_type: "contract" };
  for (const f of TERM_FIELDS) form[f] = "";
  form.work_hours_day = "8";
  form.seniority_rate = "0.6";
  return form;
}

function fromRecord(source: Record<string, unknown>): TermForm {
  const form = emptyForm();
  for (const f of TERM_FIELDS) form[f] = String(source[f] ?? "");
  form.doc_type = String(source.doc_type ?? "contract");
  return form;
}

export function TermsPanel({
  employee,
  terms,
  setTerms,
  onClose,
}: {
  employee: PayrollEmployee;
  terms: PayrollTerm[];
  setTerms: (terms: PayrollTerm[]) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<TermForm | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const refresh = async () => setTerms(await payroll.terms(employee.id));

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm());
    setError("");
  };

  const carryLast = () => {
    const last = terms[terms.length - 1];
    setForm(fromRecord((last ?? employee) as unknown as Record<string, unknown>));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      if (editingId) await payroll.updateTerm(editingId, form);
      else await payroll.createTerm(employee.id, form);
      setForm(null);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (term: PayrollTerm) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payroll.deleteTerm(term.id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">
          {t("payroll.terms")} — {employee.full_name}
        </h2>
        {error && <div className="error-text">{error}</div>}
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.doc_type")}</th>
              <th>{t("payroll.doc_number")}</th>
              <th>{t("payroll.valid_from")}</th>
              <th>{t("payroll.valid_to")}</th>
              <th>{t("payroll.base_salary")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {terms.map((term) => (
              <tr key={term.id}>
                <td>{t(`payroll.doc.${term.doc_type}`)}</td>
                <td>{term.doc_number}</td>
                <td>{term.valid_from}</td>
                <td>{term.valid_to || "—"}</td>
                <td>{term.base_salary}</td>
                <td>
                  <div className="icon-actions">
                    <IconButton
                      icon="edit"
                      title={t("common.edit")}
                      onClick={() => {
                        setEditingId(term.id);
                        setForm(fromRecord(term as unknown as Record<string, unknown>));
                      }}
                    />
                    <IconButton
                      icon="delete"
                      title={t("common.delete")}
                      danger
                      onClick={() => handleDelete(term)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!form && (
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              {t("common.close")}
            </button>
            <button type="button" className="btn btn-primary" onClick={openCreate}>
              {t("payroll.add_term")}
            </button>
          </div>
        )}
        {form && (
          <form onSubmit={handleSubmit}>
            <div className="form-actions" style={{ justifyContent: "flex-start" }}>
              <button type="button" className="btn btn-sm" onClick={carryLast}>
                {t("payroll.carry_last")}
              </button>
            </div>
            <div className="form-grid">
              <div className="field">
                <label className="label">{t("payroll.doc_type")}</label>
                <select
                  className="select"
                  value={form.doc_type}
                  onChange={(e) => setForm({ ...form, doc_type: e.target.value })}
                >
                  <option value="contract">{t("payroll.doc.contract")}</option>
                  <option value="annex">{t("payroll.doc.annex")}</option>
                  <option value="relief">{t("payroll.doc.relief")}</option>
                </select>
              </div>
              {TERM_FIELDS.map((f) => (
                <div className="field" key={f}>
                  <label className="label">
                    {t(`payroll.${f}`)}
                    {f === "valid_from" ? " *" : ""}
                  </label>
                  <input
                    className="input"
                    value={form[f]}
                    onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                    required={f === "valid_from"}
                  />
                </div>
              ))}
            </div>
            <div className="form-actions">
              <button type="button" className="btn" onClick={() => setForm(null)}>
                {t("common.cancel")}
              </button>
              <button className="btn btn-primary" disabled={saving}>
                {t("common.save")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
