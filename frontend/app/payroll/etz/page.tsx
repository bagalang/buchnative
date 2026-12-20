"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payroll, payrollExports, PayrollEmployee } from "../../../lib/payroll";

function Etz() {
  const { t } = useI18n();
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [employeeId, setEmployeeId] = useState("");
  const [docType, setDocType] = useState("1");
  const [correction, setCorrection] = useState("0");

  const [selected, setSelected] = useState<number[]>([]);
  const [formerEik, setFormerEik] = useState("");
  const [changeDate, setChangeDate] = useState("");
  const [correctionType, setCorrectionType] = useState("5");

  const load = useCallback(async () => {
    try {
      setEmployees(await payroll.employees());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const exportPril1 = () =>
    run(async () => {
      const emp = employees.find((e) => String(e.id) === employeeId);
      await payrollExports.etz(
        { employee_id: Number(employeeId), document_type: Number(docType), correction_code: Number(correction) },
        `ETZ${emp?.egn ?? "employee"}.XML`
      );
    });

  const exportPril2 = () =>
    run(async () => {
      await payrollExports.etz123(
        {
          employee_ids: selected,
          former_eik: formerEik,
          change_date: changeDate,
          correction_type: Number(correctionType),
        },
        "ETZ123.XML"
      );
    });

  const toggle = (id: number) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  return (
    <div>
      <h1 className="page-title">{t("payroll.etz")}</h1>
      {error && <div className="error-text">{error}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <h3 className="section-title">{t("payroll.etz_pril1")}</h3>
        <div className="form-grid">
          <div className="field">
            <label className="label">{t("payroll.employee")}</label>
            <select className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
              <option value="">—</option>
              {employees.map((e) => (
                <option key={e.id} value={e.id}>{e.full_name}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label">{t("payroll.etz_doc_type")}</label>
            <select className="select" value={docType} onChange={(e) => setDocType(e.target.value)}>
              <option value="1">{t("payroll.etz_doc.1")}</option>
              <option value="2">{t("payroll.etz_doc.2")}</option>
              <option value="3">{t("payroll.etz_doc.3")}</option>
            </select>
          </div>
          <div className="field">
            <label className="label">{t("payroll.etz_correction")}</label>
            <select className="select" value={correction} onChange={(e) => setCorrection(e.target.value)}>
              <option value="0">0</option>
              <option value="1">1</option>
              <option value="2">2</option>
            </select>
          </div>
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" onClick={exportPril1} disabled={busy || !employeeId}>
            {t("payroll.etz_download")}
          </button>
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">{t("payroll.etz_pril2")}</h3>
        <div className="form-grid">
          <div className="field">
            <label className="label">{t("payroll.etz_former_eik")}</label>
            <input className="input" value={formerEik} onChange={(e) => setFormerEik(e.target.value)} />
          </div>
          <div className="field">
            <label className="label">{t("payroll.etz_change_date")}</label>
            <input className="input" value={changeDate} onChange={(e) => setChangeDate(e.target.value)} placeholder="ГГГГ-ММ-ДД" />
          </div>
          <div className="field">
            <label className="label">{t("payroll.etz_correction_type")}</label>
            <select className="select" value={correctionType} onChange={(e) => setCorrectionType(e.target.value)}>
              <option value="1">{t("payroll.etz_ct.1")}</option>
              <option value="2">{t("payroll.etz_ct.2")}</option>
              <option value="3">{t("payroll.etz_ct.3")}</option>
              <option value="4">{t("payroll.etz_ct.4")}</option>
              <option value="5">{t("payroll.etz_ct.5")}</option>
            </select>
          </div>
        </div>
        <div className="card" style={{ maxHeight: 200, overflow: "auto", margin: "12px 0" }}>
          {employees.map((e) => (
            <label key={e.id} style={{ display: "block", padding: "4px 12px" }}>
              <input type="checkbox" checked={selected.includes(e.id)} onChange={() => toggle(e.id)} />{" "}
              {e.full_name}
            </label>
          ))}
        </div>
        <div className="form-actions">
          <button className="btn btn-primary" onClick={exportPril2} disabled={busy || selected.length === 0}>
            {t("payroll.etz_download")}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function PayrollEtzPage() {
  return (
    <RequireAuth>
      <Etz />
    </RequireAuth>
  );
}
