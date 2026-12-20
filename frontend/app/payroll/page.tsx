"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../components/RequireAuth";
import { useI18n } from "../../components/I18nProvider";
import { payroll, PayrollRun, monthLabel } from "../../lib/payroll";

function Dashboard() {
  const { t } = useI18n();
  const [runs, setRuns] = useState<PayrollRun[]>([]);
  const [employeeCount, setEmployeeCount] = useState(0);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [r, e] = await Promise.all([payroll.runs(), payroll.employees()]);
      setRuns(r);
      setEmployeeCount(e.length);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const last = runs[0];

  return (
    <div>
      <h1 className="page-title">{t("payroll.dashboard")}</h1>
      {error && <div className="error-text">{error}</div>}
      <div className="summary-grid">
        <Link className="summary-box" href="/payroll/employees">
          <div className="summary-label">{t("payroll.employees")}</div>
          <div className="summary-value">{employeeCount}</div>
        </Link>
        <Link className="summary-box" href="/payroll/runs">
          <div className="summary-label">{t("payroll.last_run")}</div>
          <div className="summary-value">
            {last ? monthLabel(last.year, last.month) : "—"}
          </div>
          {last && (
            <div className="muted">
              {t(`payroll.status.${last.status}`)} · {t("payroll.net_total")}: {last.total_net} €
            </div>
          )}
        </Link>
      </div>
      <div className="card content">
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Link className="btn btn-primary" href="/payroll/runs">{t("payroll.runs")}</Link>
          <Link className="btn" href="/payroll/employees">{t("payroll.employees")}</Link>
          <Link className="btn" href="/payroll/reports">{t("payroll.reports")}</Link>
          <Link className="btn" href="/payroll/settings">{t("payroll.settings")}</Link>
        </div>
      </div>
    </div>
  );
}

export default function PayrollPage() {
  return (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  );
}
