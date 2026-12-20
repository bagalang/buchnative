"use client";

import { useState } from "react";
import { useI18n } from "../../../components/I18nProvider";
import {
  payrollReports,
  DocContext,
  EmployeeDocument,
  PayrollEmployee,
} from "../../../lib/payroll";
import { DocumentPrint } from "./DocumentPrint";

const COMMON_FIELDS = [
  "doc_number", "doc_date", "place", "emp_name", "egn", "emp_address",
  "position", "department", "nkpd", "kid", "contract_no", "contract_date",
  "work_hours", "salary", "seniority_pct", "vacation_days", "start_date",
  "term_type", "term_end_date", "notice_days", "basis",
];

const KIND_FIELDS: Record<string, string[]> = {
  tr_dog: [],
  dop_spor: ["agreement_no", "agreement_date", "change_basis", "effective_date", "new_salary", "new_position", "new_hours"],
  zap_otpusk: ["leave_basis", "application_no", "application_date", "leave_type", "leave_year", "leave_days", "leave_start", "leave_end"],
  zap_prekratjavane: ["term_basis", "term_date", "term_reason", "comp_220", "comp_224", "comp_222_note"],
  predizvestie: ["notice_basis", "notice_end_date", "signed_date"],
};

function prefill(employee: PayrollEmployee, ctx: DocContext): Record<string, string> {
  return {
    company_name: ctx.company_name,
    eik: ctx.eik,
    address: ctx.address,
    city: ctx.city,
    manager_name: ctx.manager_name,
    manager_egn: ctx.manager_egn,
    doc_number: employee.contract_number || "1",
    doc_date: new Date().toISOString().slice(0, 10),
    place: ctx.city,
    emp_name: employee.full_name,
    egn: employee.egn || employee.lnch,
    emp_address: employee.address,
    position: employee.position,
    department: employee.department,
    nkpd: employee.nkpd_code,
    kid: employee.kid_code,
    contract_no: employee.contract_number,
    contract_date: employee.contract_date,
    work_hours: employee.work_hours_day,
    salary: employee.base_salary,
    seniority_pct: employee.seniority_rate,
    vacation_days: String(employee.etz_vacation_days || 20),
    start_date: employee.hire_date,
    term_type: employee.etz_term_date ? "срочен" : "безсрочен",
    term_end_date: employee.etz_term_date,
    notice_days: "30",
    basis: "чл. 68, ал. 1, т. 1 от КТ",
    leave_basis: "чл. 155, ал. 1 от КТ",
    term_basis: "чл. 326, ал. 1, т. 1 от КТ",
    notice_basis: "чл. 326, ал. 1 от КТ",
    change_basis: "чл. 119 от КТ",
    leave_type: "платен годишен",
    leave_year: String(new Date().getFullYear()),
  };
}

export function DocumentForm({
  kind,
  employee,
  context,
  editing,
  onClose,
  onSaved,
}: {
  kind: string;
  employee: PayrollEmployee;
  context: DocContext;
  editing: EmployeeDocument | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [data, setData] = useState<Record<string, string>>(() =>
    editing ? { ...prefill(employee, context), ...editing.data_json } : prefill(employee, context)
  );
  const [preview, setPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const fields = [...COMMON_FIELDS, ...(KIND_FIELDS[kind] ?? [])];

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const payload = {
        kind,
        title: t(`payroll.doc_kind.${kind}`),
        doc_number: data.doc_number || "",
        doc_date: data.doc_date || "",
        data_json: data,
      };
      if (editing) await payrollReports.updateDocument(editing.id, payload);
      else await payrollReports.createDocument(employee.id, payload);
      await onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (preview) {
    return (
      <div>
        <style>{`@media print { @page { size: A4 portrait; margin: 1.5cm; } }`}</style>
        <div className="page-head no-print">
          <h1 className="page-title">{t(`payroll.doc_kind.${kind}`)}</h1>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" onClick={() => setPreview(false)}>{t("payroll.doc_edit")}</button>
            <button className="btn" onClick={save} disabled={saving}>{t("payroll.doc_save")}</button>
            <button className="btn btn-primary" onClick={() => window.print()}>{t("payroll.print")}</button>
            <button className="btn" onClick={onClose}>{t("common.close")}</button>
          </div>
        </div>
        {error && <div className="error-text no-print">{error}</div>}
        <DocumentPrint kind={kind} data={data} />
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t(`payroll.doc_kind.${kind}`)} — {employee.full_name}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="btn" onClick={() => setData(prefill(employee, context))}>
            {t("payroll.doc_prefill")}
          </button>
          <button className="btn btn-primary" onClick={() => setPreview(true)}>
            {t("payroll.doc_preview")}
          </button>
          <button className="btn" onClick={onClose}>{t("common.cancel")}</button>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card">
        <div className="form-grid">
          {fields.map((f) => (
            <div className="field" key={f}>
              <label className="label">{t(`payroll.docf.${f}`)}</label>
              <input
                className="input"
                value={data[f] ?? ""}
                onChange={(e) => setData({ ...data, [f]: e.target.value })}
              />
            </div>
          ))}
        </div>
        <div className="form-actions">
          <button className="btn" onClick={save} disabled={saving}>
            {t("payroll.doc_save")}
          </button>
        </div>
      </div>
    </div>
  );
}
