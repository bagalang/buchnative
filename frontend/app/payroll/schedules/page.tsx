"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import {
  payroll,
  payrollTime,
  PayrollEmployee,
  PayrollSchedule,
  PayrollShift,
} from "../../../lib/payroll";

const NOW = new Date();

function Schedules() {
  const { t } = useI18n();
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [shifts, setShifts] = useState<PayrollShift[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [year, setYear] = useState(NOW.getFullYear());
  const [month, setMonth] = useState(NOW.getMonth() + 1);
  const [schedule, setSchedule] = useState<PayrollSchedule | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([payroll.employees(), payrollTime.shifts()])
      .then(([emps, sh]) => {
        setEmployees(emps);
        setShifts(sh);
        if (!employeeId && emps.length > 0) setEmployeeId(String(emps[0].id));
      })
      .catch((err) => setError(String(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const load = useCallback(async () => {
    if (!employeeId) return;
    setError("");
    try {
      setSchedule(await payrollTime.schedule(Number(employeeId), year, month));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [employeeId, year, month]);

  useEffect(() => {
    load();
  }, [load]);

  const cycleDay = (index: number) => {
    if (!schedule) return;
    const options = [0, ...shifts.map((s) => s.id)];
    const current = schedule.day_shifts[index] ?? 0;
    const next = options[(options.indexOf(current) + 1) % options.length];
    const day_shifts = [...schedule.day_shifts];
    day_shifts[index] = next;
    setSchedule({ ...schedule, day_shifts });
  };

  const save = async () => {
    if (!schedule) return;
    setSaving(true);
    setError("");
    try {
      setSchedule(await payrollTime.saveSchedule(Number(employeeId), year, month, schedule.day_shifts));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  const copyPrev = async () => {
    setError("");
    try {
      setSchedule(await payrollTime.copySchedule(Number(employeeId), year, month));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const shiftLabel = (id: number) => {
    if (id === 0) return t("payroll.rest_day");
    const s = shifts.find((x) => x.id === id);
    return s ? `${s.name} (${s.hours}ч)` : String(id);
  };

  const firstWeekday = (new Date(year, month - 1, 1).getDay() + 6) % 7;
  const years = Array.from({ length: 11 }, (_, i) => NOW.getFullYear() - 5 + i);

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.schedules")}</h1>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <select className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
            {employees.map((e) => (
              <option key={e.id} value={e.id}>{e.full_name}</option>
            ))}
          </select>
          <select className="select" value={month} onChange={(e) => setMonth(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>{t(`payroll.month.${i + 1}`)}</option>
            ))}
          </select>
          <select className="select" value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {years.map((y) => (
              <option key={y} value={y}>{y}</option>
            ))}
          </select>
          <button className="btn" onClick={copyPrev}>{t("payroll.schedule_copy")}</button>
          <button className="btn btn-primary" onClick={save} disabled={saving || !schedule}>
            {t("common.save")}
          </button>
        </div>
      </div>
      {error && <div className="error-text">{error}</div>}
      {schedule && (
        <div className="card">
          <div className="muted" style={{ marginBottom: 8 }}>
            {t("payroll.schedule_hint")} · {t("payroll.scheduled_hours")}: {schedule.scheduled_hours} ·{" "}
            {t("payroll.night_hours")}: {schedule.night_hours}
          </div>
          <div className="cal-grid">
            {["mon", "tue", "wed", "thu", "fri", "sat", "sun"].map((d) => (
              <div key={d} className="cal-head">{t(`payroll.weekday.${d}`)}</div>
            ))}
            {Array.from({ length: firstWeekday }, (_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {schedule.day_shifts.map((sid, i) => (
              <button
                key={i}
                type="button"
                className={`cal-day ${sid === 0 ? "cal-rest" : "cal-work"}`}
                onClick={() => cycleDay(i)}
                title={shiftLabel(sid)}
              >
                {i + 1}
                <span style={{ display: "block", fontSize: 10 }}>
                  {sid === 0 ? "П" : shifts.find((s) => s.id === sid)?.name?.slice(0, 6) ?? sid}
                </span>
              </button>
            ))}
          </div>
          <div className="muted" style={{ marginTop: 8 }}>
            {shifts.map((s) => `${s.name}: ${s.start_time}–${s.end_time} (${s.hours}ч, нощни ${s.night_hours}ч)`).join(" · ")}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PayrollSchedulesPage() {
  return (
    <RequireAuth>
      <Schedules />
    </RequireAuth>
  );
}
