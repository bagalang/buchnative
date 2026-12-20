"use client";

import { FormEvent, useState } from "react";
import { api } from "../lib/api";
import { cents, money } from "../lib/contracts";
import { useI18n } from "./I18nProvider";

export function AnnexModal({
  contractId,
  currentTotal,
  currency,
  onClose,
  onSaved,
}: {
  contractId: number;
  currentTotal: string;
  currency: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const [form, setForm] = useState({
    number: "",
    date: new Date().toISOString().slice(0, 10),
    delta_amount: "",
    notes: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const preview = money(cents(currentTotal) + cents(form.delta_amount));

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (cents(form.delta_amount) === 0) {
      setError(t("contracts.err.annex_delta"));
      return;
    }
    setSaving(true);
    setError("");
    try {
      await api.post(`/v1/contracts/${contractId}/annexes`, form);
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal" onClick={(e) => e.stopPropagation()}>
        <h2 className="modal-title">{t("contracts.add_annex")}</h2>
        <form onSubmit={save}>
          <div className="form-grid">
            <div className="field">
              <label className="label" htmlFor="an-number">{t("contracts.annex.number")}</label>
              <input id="an-number" className="input" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="an-date">{t("contracts.annex.date")} *</label>
              <input id="an-date" className="input" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="an-delta">{t("contracts.annex.delta")} *</label>
              <input id="an-delta" className="input" value={form.delta_amount} onChange={(e) => setForm({ ...form, delta_amount: e.target.value })} />
            </div>
            <div className="field">
              <label className="label" htmlFor="an-notes">{t("contracts.annex.notes")}</label>
              <input id="an-notes" className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </div>
          </div>
          <p className="muted">
            {t("contracts.annex.preview")}: <strong>{preview} {currency}</strong>
          </p>
          {error && <div className="error-text">{error}</div>}
          <div className="form-actions">
            <button type="button" className="btn" onClick={onClose}>{t("common.cancel")}</button>
            <button className="btn btn-primary" disabled={saving}>{t("common.save")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
