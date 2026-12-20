"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { payroll, PayrollCalendar, PayrollHoliday } from "../../../lib/payroll";

const NOW = new Date();
const DAY_TYPES = ["work", "rest", "holiday"];

function Calendar() {
  const { t } = useI18n();
  const [year, setYear] = useState(NOW.getFullYear());
  const [month, setMonth] = useState(NOW.getMonth() + 1);
  const [cal, setCal] = useState<PayrollCalendar | null>(null);
  const [holidays, setHolidays] = useState<PayrollHoliday[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [newDate, setNewDate] = useState("");
  const [newName, setNewName] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [c, h] = await Promise.all([
        payroll.calendarMonth(year, month),
        payroll.holidays(),
      ]);
      setCal(c);
      setHolidays(h);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [year, month]);

  useEffect(() => {
    load();
  }, [load]);

  const cycleDay = (index: number) => {
    if (!cal) return;
    const types = [...cal.day_types];
    types[index] = DAY_TYPES[(DAY_TYPES.indexOf(types[index]) + 1) % 3];
    setCal({ ...cal, day_types: types });
  };

  const handleSave = async () => {
    if (!cal) return;
    setSaving(true);
    setError("");
    try {
      setCal(
        await payroll.saveCalendarMonth(year, month, {
          day_types: cal.day_types,
          hours_per_day: cal.hours_per_day,
          insurance_days: cal.insurance_days,
          notes: cal.notes,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const addHoliday = async () => {
    setError("");
    try {
      await payroll.createHoliday(newDate, newName);
      setNewDate("");
      setNewName("");
      setHolidays(await payroll.holidays());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const removeHoliday = async (id: number) => {
    try {
      await payroll.deleteHoliday(id);
      setHolidays(await payroll.holidays());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.calendar")}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <select className="select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {t(`payroll.month.${i + 1}`)}
              </option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button className="btn btn-primary" onClick={handleSave} disabled={saving || !cal}>
            {t("common.save")}
          </button>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      {cal && (
        <div className="card" style={{ marginBottom: 16 }}>
          <div className="muted" style={{ marginBottom: 8 }}>
            {t("payroll.work_days")}: {cal.day_types.filter((d) => d === "work").length} ·{" "}
            {t("payroll.rest_days")}: {cal.day_types.filter((d) => d === "rest").length} ·{" "}
            {t("payroll.holiday_days")}: {cal.day_types.filter((d) => d === "holiday").length}
            {" — "}{t("payroll.calendar_hint")}
          </div>
          <div className="cal-grid">
            {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => (
              <div key={d} className="cal-head">{t(`payroll.weekday.${d}`)}</div>
            ))}
            {Array.from({ length: firstWeekday }, (_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {cal.day_types.map((type, i) => (
              <button
                key={i}
                type="button"
                className={`cal-day cal-${type}`}
                onClick={() => cycleDay(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="card">
        <h3 className="section-title">{t("payroll.company_holidays")}</h3>
        <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
          <input className="input" style={{ width: 150 }} value={newDate} onChange={(e) => setNewDate(e.target.value)} placeholder="ГГГГ-ММ-ДД" />
          <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder={t("payroll.holiday_name")} />
          <button className="btn" onClick={addHoliday}>{t("common.create")}</button>
        </div>
        <table className="table">
          <tbody>
            {holidays.map((h) => (
              <tr key={h.id}>
                <td>{h.date}</td>
                <td>{h.name}</td>
                <td>
                  <button className="btn btn-sm" onClick={() => removeHoliday(h.id)}>
                    {t("common.delete")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PayrollCalendarPage() {
  return (
    <RequireAuth>
      <Calendar />
    </RequireAuth>
  );
}
