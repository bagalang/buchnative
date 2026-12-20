"use client";

import { FormEvent, useState } from "react";
import { useI18n } from "../../../components/I18nProvider";
import { PayrollEmployee, PayrollPosition, RateCategory } from "../../../lib/payroll";

export type EmployeeForm = { [key: string]: string | boolean; is_active: boolean };

const TEXT_FIELDS: { name: string; labelKey: string; section: string; required?: boolean }[] = [
  { name: "employee_number", labelKey: "payroll.number", section: "personal" },
  { name: "first_name", labelKey: "payroll.first_name", section: "personal", required: true },
  { name: "middle_name", labelKey: "payroll.middle_name", section: "personal" },
  { name: "last_name", labelKey: "payroll.last_name", section: "personal", required: true },
  { name: "egn", labelKey: "payroll.egn", section: "personal" },
  { name: "lnch", labelKey: "payroll.lnch", section: "personal" },
  { name: "birth_date", labelKey: "payroll.birth_date", section: "personal" },
  { name: "phone", labelKey: "payroll.phone", section: "personal" },
  { name: "email", labelKey: "payroll.email", section: "personal" },
  { name: "address", labelKey: "payroll.address", section: "personal" },
  { name: "city", labelKey: "payroll.city", section: "personal" },
  { name: "department", labelKey: "payroll.department", section: "job" },
  { name: "hire_date", labelKey: "payroll.hire_date", section: "job" },
  { name: "dismissal_date", labelKey: "payroll.dismissal_date", section: "job" },
  { name: "contract_number", labelKey: "payroll.contract_number", section: "job" },
  { name: "contract_date", labelKey: "payroll.contract_date", section: "job" },
  { name: "base_salary", labelKey: "payroll.base_salary", section: "job" },
  { name: "work_hours_day", labelKey: "payroll.work_hours", section: "job" },
  { name: "tax_allowance", labelKey: "payroll.tax_allowance", section: "job" },
  { name: "other_deductions", labelKey: "payroll.other_deductions", section: "job" },
  { name: "service_years", labelKey: "payroll.service_years", section: "job" },
  { name: "service_date", labelKey: "payroll.service_date", section: "job" },
  { name: "seniority_rate", labelKey: "payroll.seniority_rate", section: "job" },
  { name: "iban", labelKey: "payroll.iban", section: "bank" },
  { name: "bank_name", labelKey: "payroll.bank_name", section: "bank" },
  { name: "notes", labelKey: "payroll.notes", section: "bank" },
];

const ETZ_FIELDS: { name: string; labelKey: string }[] = [
  { name: "etz_employ_type", labelKey: "payroll.etz_employ_type" },
  { name: "etz_contract_type", labelKey: "payroll.etz_contract_type" },
  { name: "nkpd_code", labelKey: "payroll.nkpd" },
  { name: "kid_code", labelKey: "payroll.kid" },
  { name: "ekatte_code", labelKey: "payroll.ekatte" },
  { name: "etz_work_time_code", labelKey: "payroll.etz_work_time_code" },
  { name: "etz_vacation_days", labelKey: "payroll.etz_vacation_days" },
  { name: "etz_used_vacation", labelKey: "payroll.etz_used_vacation" },
  { name: "etz_end_reason", labelKey: "payroll.etz_end_reason" },
  { name: "etz_term_date", labelKey: "payroll.etz_term_date" },
  { name: "etz_change_date", labelKey: "payroll.etz_change_date" },
  { name: "etz_entry_date", labelKey: "payroll.etz_entry_date" },
  { name: "etz_change_no", labelKey: "payroll.etz_change_no" },
  { name: "etz_experience", labelKey: "payroll.etz_experience" },
  { name: "etz_no_experience", labelKey: "payroll.etz_no_experience" },
  { name: "etz_code_position", labelKey: "payroll.etz_code_position" },
  { name: "etz_comm_code", labelKey: "payroll.etz_comm_code" },
  { name: "etz_rank", labelKey: "payroll.etz_rank" },
  { name: "etz_compensation_222", labelKey: "payroll.etz_compensation_222" },
  { name: "etz_compensation_106", labelKey: "payroll.etz_compensation_106" },
  { name: "labor_category", labelKey: "payroll.labor_category" },
];

const ETZ_DEFAULTS: Record<string, string> = {
  etz_employ_type: "01",
  etz_contract_type: "001",
  kid_code: "0000",
  ekatte_code: "00000",
  etz_work_time_code: "1",
  etz_vacation_days: "20",
  etz_used_vacation: "0",
  etz_comm_code: "0",
};

function initialForm(editing: PayrollEmployee | null): EmployeeForm {
  const form: EmployeeForm = { is_active: true };
  for (const f of TEXT_FIELDS) form[f.name] = "";
  for (const f of ETZ_FIELDS) form[f.name] = ETZ_DEFAULTS[f.name] ?? "";
  form.work_hours_day = "8";
  form.seniority_rate = "0.6";
  form.insurance_category = "third";
  form.self_coverage = "all_risks";
  form.position_id = "0";
  form.pay_type = "time";
  form.sirv_months = "0";
  form.sirv_start = "";
  if (editing) {
    for (const f of [...TEXT_FIELDS, ...ETZ_FIELDS]) {
      const v = editing[f.name as keyof PayrollEmployee];
      form[f.name] = v === null || v === undefined ? "" : String(v);
    }
    form.is_active = Number(editing.is_active) === 1;
    form.insurance_category = editing.insurance_category;
    form.self_coverage = editing.self_coverage || "all_risks";
    form.position_id = String(editing.position_id || 0);
    form.pay_type = editing.pay_type || "time";
    form.sirv_months = String(editing.sirv_months ?? 0);
    form.sirv_start = editing.sirv_start || "";
  }
  return form;
}

export function EmployeeModal({
  editing,
  positions,
  categories,
  onClose,
  onSave,
}: {
  editing: PayrollEmployee | null;
  positions: PayrollPosition[];
  categories: RateCategory[];
  onClose: () => void;
  onSave: (form: EmployeeForm) => Promise<void>;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState<EmployeeForm>(() => initialForm(editing));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (name: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSave(form);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const section = (key: string, titleKey: string) => (
    <>
      <h3 className="section-title">{t(titleKey)}</h3>
      <div className="form-grid">
        {TEXT_FIELDS.filter((f) => f.section === key).map((f) => (
          <div className="field" key={f.name}>
            <label className="label">
              {t(f.labelKey)}
              {f.required ? " *" : ""}
            </label>
            <input
              className="input"
              value={String(form[f.name] ?? "")}
              onChange={(e) => set(f.name, e.target.value)}
              required={f.required}
            />
          </div>
        ))}
        {key === "job" && (
          <>
            <div className="field">
              <label className="label">{t("payroll.position")}</label>
              <select
                className="select"
                value={String(form.position_id)}
                onChange={(e) => set("position_id", e.target.value)}
              >
                <option value="0">—</option>
                {positions.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.insurance_category")}</label>
              <select
                className="select"
                value={String(form.insurance_category)}
                onChange={(e) => set("insurance_category", e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.pay_type")}</label>
              <select
                className="select"
                value={String(form.pay_type)}
                onChange={(e) => set("pay_type", e.target.value)}
              >
                <option value="time">{t("payroll.pay_type.time")}</option>
                <option value="piece">{t("payroll.pay_type.piece")}</option>
              </select>
            </div>
            <div className="field">
              <label className="label">{t("payroll.sirv_months")}</label>
              <select
                className="select"
                value={String(form.sirv_months)}
                onChange={(e) => set("sirv_months", e.target.value)}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? t("payroll.sirv_off") : `${n} ${t("payroll.months_word")}`}
                  </option>
                ))}
              </select>
            </div>
            {Number(form.sirv_months) > 0 && (
              <div className="field">
                <label className="label">{t("payroll.sirv_start")}</label>
                <input
                  className="input"
                  value={String(form.sirv_start)}
                  onChange={(e) => set("sirv_start", e.target.value)}
                  placeholder="ГГГГ-ММ"
                />
              </div>
            )}
            {String(form.insurance_category) === "self_insured" && (
              <div className="field">
                <label className="label">{t("payroll.sol_coverage")}</label>
                <select
                  className="select"
                  value={String(form.self_coverage)}
                  onChange={(e) => set("self_coverage", e.target.value)}
                >
                  <option value="all_risks">{t("payroll.sol_cov.all_risks")}</option>
                  <option value="pension_only">{t("payroll.sol_cov.pension_only")}</option>
                </select>
              </div>
            )}
            <div className="field">
              <label className="label">{t("payroll.active")}</label>
              <input
                type="checkbox"
                checked={Boolean(form.is_active)}
                onChange={(e) => set("is_active", e.target.checked)}
              />
            </div>
          </>
        )}
      </div>
    </>
  );

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">
          {editing ? t("common.edit") : t("common.create")} — {t("payroll.employees")}
        </h2>
        <form onSubmit={handleSubmit}>
          {section("personal", "payroll.section_personal")}
          {section("job", "payroll.section_job")}
          {section("bank", "payroll.section_bank")}
          <details style={{ margin: "12px 0" }}>
            <summary className="section-title" style={{ cursor: "pointer" }}>
              {t("payroll.section_etz")}
            </summary>
            <div className="form-grid">
              {ETZ_FIELDS.map((f) => (
                <div className="field" key={f.name}>
                  <label className="label">{t(f.labelKey)}</label>
                  <input
                    className="input"
                    value={String(form[f.name] ?? "")}
                    onChange={(e) => set(f.name, e.target.value)}
                  />
                </div>
              ))}
            </div>
          </details>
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
