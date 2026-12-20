"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import {
  payroll,
  payrollExports,
  PayrollSettings,
  PayrollRatePeriod,
  PostingSettings,
  RateCategory,
} from "../../../lib/payroll";
import { RatePeriodModal } from "./RatePeriodModal";

const POSTING_FIELDS: (keyof PostingSettings)[] = [
  "acc_salary_expense", "acc_insurance_expense", "acc_personnel", "acc_tax",
  "acc_doo", "acc_dzpo", "acc_health", "acc_tzpb", "acc_other_deductions",
];

function PostingSection() {
  const { t } = useI18n();
  const [form, setForm] = useState<PostingSettings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    payrollExports.postingSettings().then(setForm).catch((err) => setError(String(err)));
  }, []);

  const save = async () => {
    if (!form) return;
    setError("");
    try {
      setForm(await payrollExports.savePostingSettings(form));
      setNotice(t("payroll.saved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!form) return null;

  return (
    <div className="card" style={{ marginTop: 16 }}>
      <h3 className="section-title">{t("payroll.posting_settings")}</h3>
      {error && <div className="error-text">{error}</div>}
      {notice && <div className="success-text">{notice}</div>}
      <div className="form-grid">
        {POSTING_FIELDS.map((f) => (
          <div className="field" key={f}>
            <label className="label">{t(`payroll.posting.${f}`)}</label>
            <input
              className="input"
              value={String(form[f] ?? "")}
              onChange={(e) => setForm({ ...form, [f]: e.target.value })}
            />
          </div>
        ))}
      </div>
      <div className="form-actions">
        <button type="button" className="btn btn-primary" onClick={save}>
          {t("common.save")}
        </button>
      </div>
    </div>
  );
}

const COMPANY_FIELDS = [
  "payroll_name", "eik", "address", "city", "nap_office", "kid_code",
  "default_work_days", "mod_exempt", "mod_half",
];
const RATE_FIELDS = [
  "employee_doo_pct", "employee_dzpo_pct", "employee_zov_pct",
  "employer_doo_pct", "employer_dzpo_pct", "employer_zov_pct", "employer_tzpb_pct",
  "tax_pct", "min_wage", "max_insurance_income",
];
const BANK_FIELDS = ["bank_name", "bank_bic", "bank_iban", "payment_basis", "notes"];

function Settings() {
  const { t } = useI18n();
  const [form, setForm] = useState<PayrollSettings | null>(null);
  const [periods, setPeriods] = useState<PayrollRatePeriod[]>([]);
  const [categories, setCategories] = useState<RateCategory[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [seedDate, setSeedDate] = useState("2026-08-01");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<PayrollRatePeriod | null>(null);

  const load = useCallback(async () => {
    try {
      const [s, p, c] = await Promise.all([
        payroll.settings(),
        payroll.ratePeriods(),
        payroll.rateCategories(),
      ]);
      setForm(s);
      setPeriods(p);
      setCategories(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    setError("");
    try {
      setForm(await payroll.saveSettings(form));
      setNotice(t("payroll.saved"));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const handleSeed = async () => {
    setError("");
    try {
      const res = await payroll.seedRatePeriods(seedDate);
      setNotice(`${t("payroll.seeded")}: ${res.created}`);
      setPeriods(await payroll.ratePeriods());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeletePeriod = async (p: PayrollRatePeriod) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payroll.deleteRatePeriod(p.id);
      setPeriods(await payroll.ratePeriods());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const catLabel = (key: string) => categories.find((c) => c.key === key)?.label ?? key;

  const fieldGrid = (fields: string[]) => (
    <div className="form-grid">
      {fields.map((f) => (
        <div className="field" key={f}>
          <label className="label">{t(`payroll.cfg.${f}`)}</label>
          <input
            className="input"
            value={String((form as unknown as Record<string, unknown>)[f] ?? "")}
            onChange={(e) => setForm(form ? { ...form, [f]: e.target.value } : form)}
          />
        </div>
      ))}
    </div>
  );

  if (!form) {
    return <div className="content muted">{error || t("common.loading")}</div>;
  }

  return (
    <div>
      <h1 className="page-title">{t("payroll.settings")}</h1>
      {error && <div className="error-text">{error}</div>}
      {notice && <div className="success-text">{notice}</div>}
      <form onSubmit={handleSave}>
        <div className="card" style={{ marginBottom: 16 }}>
          <h3 className="section-title">{t("payroll.section_company")}</h3>
          {fieldGrid(COMPANY_FIELDS)}
          <h3 className="section-title">{t("payroll.section_rates")}</h3>
          {fieldGrid(RATE_FIELDS)}
          <h3 className="section-title">{t("payroll.section_bank")}</h3>
          {fieldGrid(BANK_FIELDS)}
          <div className="form-grid">
            <div className="field">
              <label className="label">{t("payroll.cfg.payment_fees")}</label>
              <select
                className="select"
                value={form.payment_fees || "002"}
                onChange={(e) => setForm({ ...form, payment_fees: e.target.value })}
              >
                <option value="001">{t("payroll.fees.001")}</option>
                <option value="002">{t("payroll.fees.002")}</option>
                <option value="003">{t("payroll.fees.003")}</option>
              </select>
            </div>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={saving}>
              {t("common.save")}
            </button>
          </div>
        </div>
      </form>
      <div className="card">
        <div className="page-head">
          <h3 className="section-title">{t("payroll.rate_periods")}</h3>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              className="input"
              style={{ width: 140 }}
              value={seedDate}
              onChange={(e) => setSeedDate(e.target.value)}
            />
            <button type="button" className="btn" onClick={handleSeed}>
              {t("payroll.seed_all")}
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEditingPeriod(null);
                setModalOpen(true);
              }}
            >
              {t("common.create")}
            </button>
          </div>
        </div>
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.insurance_category")}</th>
              <th>{t("payroll.birth_group")}</th>
              <th>{t("payroll.valid_from")}</th>
              <th>{t("payroll.valid_to")}</th>
              <th>{t("payroll.cfg.employee_doo_pct")}</th>
              <th>{t("payroll.cfg.employer_doo_pct")}</th>
              <th>{t("payroll.cfg.min_wage")}</th>
              <th>{t("payroll.cfg.max_insurance_income")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {periods.map((p) => (
              <tr key={p.id}>
                <td>{catLabel(p.insurance_category)}</td>
                <td>{t(`payroll.group.${p.birth_group}`)}</td>
                <td>{p.valid_from}</td>
                <td>{p.valid_to || "—"}</td>
                <td>{p.employee_doo_pct}</td>
                <td>{p.employer_doo_pct}</td>
                <td>{p.min_wage}</td>
                <td>{p.max_insurance_income}</td>
                <td>
                  <div className="icon-actions">
                    <IconButton
                      icon="edit"
                      title={t("common.edit")}
                      onClick={() => {
                        setEditingPeriod(p);
                        setModalOpen(true);
                      }}
                    />
                    <IconButton
                      icon="delete"
                      title={t("common.delete")}
                      danger
                      onClick={() => handleDeletePeriod(p)}
                    />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {modalOpen && (
        <RatePeriodModal
          editing={editingPeriod}
          categories={categories}
          onClose={() => setModalOpen(false)}
          onSaved={async () => {
            setModalOpen(false);
            setPeriods(await payroll.ratePeriods());
          }}
        />
      )}
      <PostingSection />
    </div>
  );
}

export default function PayrollSettingsPage() {
  return (
    <RequireAuth>
      <Settings />
    </RequireAuth>
  );
}
