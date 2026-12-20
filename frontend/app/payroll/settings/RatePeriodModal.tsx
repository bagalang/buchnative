"use client";

import { FormEvent, useState } from "react";
import { useI18n } from "../../../components/I18nProvider";
import { payroll, PayrollRatePeriod, RateCategory } from "../../../lib/payroll";

const PCT_FIELDS = [
  "employee_doo_pct", "employee_dzpo_pct", "employee_zov_pct",
  "employer_doo_pct", "employer_dzpo_pct", "employer_zov_pct", "employer_tzpb_pct",
  "tax_pct", "min_wage", "max_insurance_income",
  "sick_pay_pct", "sick_nssi_pct", "sick_employer_days",
];

function initial(editing: PayrollRatePeriod | null): Record<string, string> {
  const form: Record<string, string> = {
    insurance_category: "third",
    birth_group: "after_1960",
    valid_from: "",
    valid_to: "",
    notes: "",
  };
  for (const f of PCT_FIELDS) form[f] = "0";
  form.tax_pct = "10";
  if (editing) {
    for (const key of Object.keys(form)) {
      const v = editing[key as keyof PayrollRatePeriod];
      form[key] = v === null || v === undefined ? "" : String(v);
    }
  }
  return form;
}

export function RatePeriodModal({
  editing,
  categories,
  onClose,
  onSaved,
}: {
  editing: PayrollRatePeriod | null;
  categories: RateCategory[];
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<Record<string, string>>(() => initial(editing));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (editing) await payroll.updateRatePeriod(editing.id, form);
      else await payroll.createRatePeriod(form);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">
          {editing ? t("common.edit") : t("common.create")} — {t("payroll.rate_periods")}
        </h2>
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="field">
              <label className="label">{t("payroll.insurance_category")}</label>
              <select
                className="select"
                value={form.insurance_category}
                onChange={(e) => setForm({ ...form, insurance_category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.birth_group")}</label>
              <select
                className="select"
                value={form.birth_group}
                onChange={(e) => setForm({ ...form, birth_group: e.target.value })}
              >
                <option value="after_1960">{t("payroll.group.after_1960")}</option>
                <option value="before_1960">{t("payroll.group.before_1960")}</option>
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.valid_from")} *</label>
              <input
                className="input"
                value={form.valid_from}
                onChange={(e) => setForm({ ...form, valid_from: e.target.value })}
                required
              />
            </div>
            <div className="field">
              <label className="label">{t("payroll.valid_to")}</label>
              <input
                className="input"
                value={form.valid_to}
                onChange={(e) => setForm({ ...form, valid_to: e.target.value })}
              />
            </div>
            {PCT_FIELDS.map((f) => (
              <div className="field" key={f}>
                <label className="label">{t(`payroll.cfg.${f}`)}</label>
                <input
                  className="input"
                  value={form[f]}
                  onChange={(e) => setForm({ ...form, [f]: e.target.value })}
                />
              </div>
            ))}
            <div className="field">
              <label className="label">{t("payroll.notes")}</label>
              <input
                className="input"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </div>
          </div>
          {error && <div className="error-text">{error}</div>}
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>
              {t("common.cancel")}
            </button>
            <button className="btn btn-primary" disabled={saving}>
              {t("common.save")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
