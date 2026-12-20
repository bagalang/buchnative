"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { CrudPage, CrudConfig } from "../../../components/CrudPage";
import { useI18n } from "../../../components/I18nProvider";
import { downloadFile } from "../../../lib/api";
import {
  payroll,
  payrollExports,
  payrollBenefits,
  BenefitAbsence,
  PayrollEmployee,
  SickOverview,
} from "../../../lib/payroll";

const NOW = new Date();
const BENEFIT_TYPES = ["maternity", "childcare", "other"];
const BENEFIT_FIELDS = [
  "benefit_child_first",
  "benefit_child_middle",
  "benefit_child_last",
  "benefit_child_egn",
  "benefit_child_birth_date",
  "benefit_request_date",
  "benefit_order_number",
  "benefit_order_date",
  "benefit_type_insured",
  "benefit_legal_hours",
  "benefit_request_egn_type",
  "benefit_iban",
  "benefit_rep_first",
  "benefit_rep_middle",
  "benefit_rep_last",
  "benefit_rep_position",
];

const SICK_TYPES = [
  "general_illness",
  "work_accident",
  "occupational_disease",
  "sick_child_quarantine",
  "home_accident",
];

const TYPE_OPTIONS = [
  "paid_leave",
  "unpaid_leave",
  ...SICK_TYPES,
  "maternity",
  "childcare",
  "other",
].map((t) => ({ value: t, labelKey: `payroll.absence.${t}` }));

function Absences() {
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);

  useEffect(() => {
    payroll.employees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const config: CrudConfig = useMemo(() => {
    const isSick = (form: Record<string, string | boolean>) =>
      SICK_TYPES.includes(String(form.absence_type));
    return {
      endpoint: "/v1/payroll/absences",
      titleKey: "payroll.absences",
      fields: [
        {
          name: "employee_id",
          labelKey: "payroll.employee",
          type: "select",
          required: true,
          options: employees.map((e) => ({
            value: String(e.id),
            labelKey: "",
            label: e.full_name,
          })),
        },
        {
          name: "absence_type",
          labelKey: "payroll.absence_type",
          type: "select",
          default: "paid_leave",
          options: TYPE_OPTIONS,
        },
        { name: "start_date", labelKey: "payroll.start_date", type: "text", required: true },
        { name: "end_date", labelKey: "payroll.end_date", type: "text", required: true },
        { name: "days", labelKey: "payroll.days_auto", type: "text", default: "0" },
        { name: "sick_series", labelKey: "payroll.sick_series", type: "text", hidden: (f) => !isSick(f) },
        { name: "sick_number", labelKey: "payroll.sick_number", type: "text", hidden: (f) => !isSick(f) },
        { name: "sick_issue_date", labelKey: "payroll.sick_issue_date", type: "text", hidden: (f) => !isSick(f) },
        { name: "sick_diagnosis", labelKey: "payroll.sick_diagnosis", type: "text", hidden: (f) => !isSick(f) },
        ...BENEFIT_FIELDS.map((name) => ({
          name,
          labelKey: `payroll.${name}`,
          type: "text" as const,
          hidden: (f: Record<string, string | boolean>) => !BENEFIT_TYPES.includes(String(f.absence_type)),
        })),
        { name: "notes", labelKey: "payroll.notes", type: "textarea" },
      ],
      columns: ["employee_name", "absence_type", "start_date", "end_date", "days"],
      columnLabelKey: { employee_name: "payroll.employee" },
    };
  }, [employees]);

  return (
    <div>
      <CrudPage config={config} />
      <NoiPanel />
      <BenefitPanel />
    </div>
  );
}

function BenefitPanel() {
  const { t } = useI18n();
  const [rows, setRows] = useState<BenefitAbsence[]>([]);
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [list, emps] = await Promise.all([payrollBenefits.list(), payroll.employees()]);
      setRows(list);
      setEmployees(emps);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const name = (id: number) => employees.find((e) => e.id === id)?.full_name ?? String(id);

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 className="section-title">{t("payroll.benefit_panel")}</h3>
      {error && <div className="error-text">{error}</div>}
      <table className="table">
        <thead>
          <tr>
            <th>{t("payroll.employee")}</th>
            <th>{t("payroll.absence_type")}</th>
            <th>{t("payroll.start_date")}</th>
            <th>{t("payroll.end_date")}</th>
            <th>{t("payroll.benefit_child")}</th>
            <th>{t("common.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              <td>{name(r.employee_id)}</td>
              <td>{t(`payroll.absence.${r.absence_type}`)}</td>
              <td>{r.start_date}</td>
              <td>{r.end_date}</td>
              <td>{r.child_last || "—"}</td>
              <td>
                <div className="icon-actions">
                  <button
                    className="btn btn-sm"
                    onClick={() => downloadFile(payrollBenefits.pril10Url(r.id, false), `Pril10-${r.id}.xml`)}
                  >
                    {t("payroll.pril10")}
                  </button>
                  <button
                    className="btn btn-sm"
                    onClick={() => downloadFile(payrollBenefits.pril10Url(r.id, true), `Pril11-${r.id}.xml`)}
                  >
                    {t("payroll.pril11")}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function NoiPanel() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [month, setMonth] = useState(NOW.getMonth() + 1);
  const [overview, setOverview] = useState<SickOverview | null>(null);
  const [sickOp, setSickOp] = useState<Record<number, string>>({});
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      setOverview(await payrollExports.sickOverview(year, month));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="page-head">
        <h3 className="section-title">{t("payroll.noi_panel")}</h3>
        <div style={{ display: "flex", gap: 8 }}>
          <select className="select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{t(`payroll.month.${i + 1}`)}</option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i).map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      {overview && (
        <>
          <div className="muted" style={{ marginBottom: 8 }}>
            {t("payroll.sick_count")}: {overview.valid_count}/{overview.count}
            {overview.issues.map((issue, i) => (
              <span key={i} className="error-text"> — {issue}</span>
            ))}
          </div>
          <table className="table">
            <thead>
              <tr>
                <th>{t("payroll.employee")}</th>
                <th>{t("payroll.sick_series")}</th>
                <th>{t("payroll.sick_number")}</th>
                <th>{t("payroll.start_date")}</th>
                <th>{t("payroll.end_date")}</th>
                <th>{t("payroll.valid")}</th>
                <th>{t("common.actions")}</th>
              </tr>
            </thead>
            <tbody>
              {overview.rows.map((r) => (
                <tr key={r.absence_id}>
                  <td>{r.employee_name}</td>
                  <td>{r.series}</td>
                  <td>{r.number}</td>
                  <td>{r.start_date}</td>
                  <td>{r.end_date}</td>
                  <td>{r.valid ? "✓" : r.issues.join("; ")}</td>
                  <td>
                    <select
                      className="select"
                      value={sickOp[r.absence_id] ?? "0"}
                      onChange={(e) => setSickOp((m) => ({ ...m, [r.absence_id]: e.target.value }))}
                      style={{ marginRight: 4 }}
                    >
                      <option value="0">{t("payroll.op_new")}</option>
                      <option value="1">{t("payroll.op_correction")}</option>
                      <option value="2">{t("payroll.op_delete")}</option>
                    </select>
                    <button
                      className="btn btn-sm"
                      disabled={!r.valid}
                      onClick={() =>
                        downloadFile(
                          payrollExports.pril9Url(r.absence_id, sickOp[r.absence_id] ?? "0"),
                          `Pril9-${r.number || r.absence_id}.xml`
                        )
                      }
                    >
                      {t("payroll.pril9")}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </div>
  );
}

export default function PayrollAbsencesPage() {
  return (
    <RequireAuth>
      <Absences />
    </RequireAuth>
  );
}
