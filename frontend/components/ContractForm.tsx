"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, fetchAll } from "../lib/api";
import { AdvanceInput, ContractDetail, cents, finalAmount } from "../lib/contracts";
import { CURRENCIES } from "../lib/invoice";
import { useI18n } from "./I18nProvider";

interface Counterpart {
  id: number;
  name: string;
}

const emptyAdvance = (): AdvanceInput => ({ description: "", due_date: "", amount: "" });

const today = () => new Date().toISOString().slice(0, 10);

export function ContractForm({ mode, contractId }: { mode: "create" | "edit"; contractId?: number }) {
  const { t } = useI18n();
  const router = useRouter();
  const [counterparts, setCounterparts] = useState<Counterpart[]>([]);
  const [form, setForm] = useState({
    kind: "subscription",
    number: "",
    counterpart_id: 0,
    subject: "",
    amount: "",
    vat_rate: "20",
    currency: "EUR",
    start_date: today(),
    end_date: "",
    billing_day: 1,
    notes: "",
  });
  const [advances, setAdvances] = useState<AdvanceInput[]>([]);
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchAll<Counterpart>("/v1/counterparts")
      .then(setCounterparts)
      .catch(() => setCounterparts([]));
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !contractId) return;
    api
      .get<ContractDetail>(`/v1/contracts/${contractId}`)
      .then((c) => {
        setForm({
          kind: c.kind,
          number: c.number,
          counterpart_id: c.counterpart_id,
          subject: c.subject,
          amount: c.amount,
          vat_rate: c.vat_rate,
          currency: c.currency,
          start_date: c.start_date,
          end_date: c.end_date,
          billing_day: c.billing_day,
          notes: c.notes,
        });
        setAdvances(
          c.schedule
            .filter((r) => r.kind === "advance")
            .map((r) => ({ id: r.id, description: r.description, due_date: r.due_date, amount: r.amount }))
        );
        setLoading(false);
      })
      .catch((e) => {
        setError(e instanceof Error ? e.message : String(e));
        setLoading(false);
      });
  }, [mode, contractId]);

  const setAdvance = (i: number, patch: Partial<AdvanceInput>) =>
    setAdvances((prev) => prev.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));

  const validate = (): string => {
    if (!form.subject.trim()) return t("contracts.err.subject");
    if (cents(form.amount) <= 0) return t("contracts.err.amount");
    if (!form.counterpart_id) return t("contracts.err.counterpart");
    if (!form.start_date) return t("contracts.err.start");
    if (form.kind === "project") {
      for (const a of advances) {
        if (!a.description.trim() || cents(a.amount) <= 0) return t("contracts.err.advance");
      }
      if (cents(finalAmount(form.amount, advances)) < 0) return t("contracts.err.advances_sum");
    }
    return "";
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const problem = validate();
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        ...form,
        counterpart_id: Number(form.counterpart_id),
        billing_day: Number(form.billing_day),
      };
      if (form.kind === "project") {
        payload.schedule = advances.map((a) => ({
          ...(a.id ? { id: a.id } : {}),
          description: a.description,
          due_date: a.due_date,
          amount: a.amount,
        }));
      }
      if (mode === "edit" && contractId) {
        await api.patch(`/v1/contracts/${contractId}`, payload);
        router.push(`/contracts/${contractId}`);
      } else {
        const created = await api.post<ContractDetail>("/v1/contracts", payload);
        router.push(`/contracts/${created.id}`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="content muted">{t("common.loading")}</div>;

  const project = form.kind === "project";
  const final = finalAmount(form.amount, advances);

  return (
    <form onSubmit={save}>
      <div className="card content">
        <div className="form-grid">
          <div className="field">
            <label className="label" htmlFor="cf-kind">{t("contracts.kind")} *</label>
            <select
              id="cf-kind"
              className="select"
              value={form.kind}
              disabled={mode === "edit"}
              onChange={(e) => setForm({ ...form, kind: e.target.value })}
            >
              <option value="subscription">{t("contracts.kind.subscription")}</option>
              <option value="project">{t("contracts.kind.project")}</option>
            </select>
            <div className="muted" style={{ fontSize: 12 }}>
              {project ? t("contracts.project_hint") : t("contracts.subscription_hint")}
            </div>
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-number">{t("contracts.number")}</label>
            <input id="cf-number" className="input" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-counterpart">{t("contracts.counterpart")} *</label>
            <select
              id="cf-counterpart"
              className="select"
              value={form.counterpart_id}
              onChange={(e) => setForm({ ...form, counterpart_id: Number(e.target.value) })}
            >
              <option value={0}>—</option>
              {counterparts.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
          <div className="field" style={{ gridColumn: "span 2" }}>
            <label className="label" htmlFor="cf-subject">{t("contracts.subject")} *</label>
            <input id="cf-subject" className="input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-amount">
              {project ? t("contracts.amount_total") : t("contracts.amount_monthly")} *
            </label>
            <input id="cf-amount" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-vat">{t("contracts.vat_rate")}</label>
            <select id="cf-vat" className="select" value={form.vat_rate} onChange={(e) => setForm({ ...form, vat_rate: e.target.value })}>
              <option value="20">20%</option>
              <option value="9">9%</option>
              <option value="0">0%</option>
            </select>
            {form.vat_rate === "0" && (
              <div className="muted" style={{ fontSize: 12 }}>{t("contracts.vat0_hint")}</div>
            )}
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-currency">{t("contracts.currency")}</label>
            <select id="cf-currency" className="select" value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value })}>
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-start">{t("contracts.start_date")} *</label>
            <input id="cf-start" className="input" type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
          </div>
          <div className="field">
            <label className="label" htmlFor="cf-end">{t("contracts.end_date")}</label>
            <input id="cf-end" className="input" type="date" value={form.end_date} onChange={(e) => setForm({ ...form, end_date: e.target.value })} />
            <div className="muted" style={{ fontSize: 12 }}>{t("contracts.end_date_hint")}</div>
          </div>
          {!project && (
            <div className="field">
              <label className="label" htmlFor="cf-billing-day">{t("contracts.billing_day")}</label>
              <input
                id="cf-billing-day"
                className="input"
                type="number"
                min={1}
                max={31}
                value={form.billing_day}
                onChange={(e) => setForm({ ...form, billing_day: Number(e.target.value) })}
              />
              <div className="muted" style={{ fontSize: 12 }}>{t("contracts.billing_day_hint")}</div>
            </div>
          )}
          <div className="field" style={{ gridColumn: "span 2" }}>
            <label className="label" htmlFor="cf-notes">{t("contracts.notes")}</label>
            <input id="cf-notes" className="input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
      </div>

      {project && (
        <div className="card content" style={{ marginTop: 12 }}>
          <h3 className="invoice-section-title">{t("contracts.schedule")}</h3>
          <p className="muted">{t("contracts.schedule_hint")}</p>
          {advances.map((a, i) => (
            <div key={i} className="form-grid" style={{ marginBottom: 8, alignItems: "end" }}>
              <div className="field" style={{ gridColumn: "span 2" }}>
                <label className="label" htmlFor={`adv-desc-${i}`}>{t("contracts.description")} *</label>
                <input id={`adv-desc-${i}`} className="input" value={a.description} onChange={(e) => setAdvance(i, { description: e.target.value })} />
              </div>
              <div className="field">
                <label className="label" htmlFor={`adv-due-${i}`}>{t("contracts.due_date")}</label>
                <input id={`adv-due-${i}`} className="input" type="date" value={a.due_date} onChange={(e) => setAdvance(i, { due_date: e.target.value })} />
              </div>
              <div className="field">
                <label className="label" htmlFor={`adv-amount-${i}`}>{t("contracts.advance_amount")} *</label>
                <input id={`adv-amount-${i}`} className="input" value={a.amount} onChange={(e) => setAdvance(i, { amount: e.target.value })} />
              </div>
              <div className="field">
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setAdvances((prev) => prev.filter((_, idx) => idx !== i))}>✕</button>
              </div>
            </div>
          ))}
          <button type="button" className="btn btn-sm" onClick={() => setAdvances((prev) => [...prev, emptyAdvance()])}>
            + {t("contracts.add_advance")}
          </button>
          <div style={{ marginTop: 12 }}>
            <strong>{t("contracts.final")}: {final} {form.currency}</strong>
            {cents(final) < 0 && <div className="error-text">{t("contracts.err.advances_sum")}</div>}
          </div>
        </div>
      )}

      {error && <div className="error-text" style={{ marginTop: 12 }}>{error}</div>}
      <div className="form-actions">
        <button type="button" className="btn" onClick={() => router.push("/contracts")}>{t("common.cancel")}</button>
        <button className="btn btn-primary" disabled={saving}>{t("common.save")}</button>
      </div>
    </form>
  );
}
