"use client";

import { useEffect, useMemo, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { CrudPage, CrudConfig } from "../../../components/CrudPage";
import { payroll, PayrollEmployee } from "../../../lib/payroll";

const NOW = new Date();

function Adjustments() {
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);

  useEffect(() => {
    payroll.employees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const config: CrudConfig = useMemo(
    () => ({
      endpoint: "/v1/payroll/adjustments",
      titleKey: "payroll.adjustments",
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
        { name: "year", labelKey: "payroll.year", type: "number", default: String(NOW.getFullYear()) },
        { name: "month", labelKey: "payroll.month_label", type: "number", default: String(NOW.getMonth() + 1) },
        {
          name: "kind",
          labelKey: "payroll.kind",
          type: "select",
          default: "bonus",
          options: [
            { value: "bonus", labelKey: "payroll.kind.bonus" },
            { value: "deduction", labelKey: "payroll.kind.deduction" },
          ],
        },
        { name: "name", labelKey: "payroll.adjustment_name", type: "text" },
        { name: "amount", labelKey: "payroll.amount", type: "text", required: true },
      ],
      columns: ["employee_name", "year", "month", "kind", "name", "amount"],
      columnLabelKey: { employee_name: "payroll.employee" },
    }),
    [employees]
  );

  return <CrudPage config={config} />;
}

export default function PayrollAdjustmentsPage() {
  return (
    <RequireAuth>
      <Adjustments />
    </RequireAuth>
  );
}
