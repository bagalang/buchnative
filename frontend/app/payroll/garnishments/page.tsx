"use client";

import { useEffect, useMemo, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { CrudPage, CrudConfig } from "../../../components/CrudPage";
import { payroll, PayrollEmployee } from "../../../lib/payroll";

function Garnishments() {
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);

  useEffect(() => {
    payroll.employees().then(setEmployees).catch(() => setEmployees([]));
  }, []);

  const config: CrudConfig = useMemo(
    () => ({
      endpoint: "/v1/payroll/garnishments",
      titleKey: "payroll.garnishments",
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
          name: "kind",
          labelKey: "payroll.garnishment_kind",
          type: "select",
          default: "ordinary",
          options: [
            { value: "ordinary", labelKey: "payroll.garnishment.ordinary" },
            { value: "alimony", labelKey: "payroll.garnishment.alimony" },
            { value: "alimony_arrears", labelKey: "payroll.garnishment.alimony_arrears" },
          ],
        },
        { name: "creditor", labelKey: "payroll.creditor", type: "text" },
        { name: "case_number", labelKey: "payroll.case_number", type: "text" },
        { name: "monthly_amount", labelKey: "payroll.monthly_amount", type: "text", default: "0" },
        { name: "total_debt", labelKey: "payroll.total_debt", type: "text", default: "0" },
        { name: "children_count", labelKey: "payroll.children_count", type: "number", default: "0" },
        { name: "priority", labelKey: "payroll.priority", type: "number", default: "1" },
        { name: "start_date", labelKey: "payroll.start_date", type: "text" },
        { name: "end_date", labelKey: "payroll.end_date", type: "text" },
        { name: "is_active", labelKey: "payroll.active", type: "checkbox", default: "1" },
        { name: "notes", labelKey: "payroll.notes", type: "textarea" },
      ],
      columns: ["employee_name", "kind", "creditor", "monthly_amount", "total_debt", "priority", "is_active"],
      columnLabelKey: { employee_name: "payroll.employee" },
    }),
    [employees]
  );

  return <CrudPage config={config} />;
}

export default function PayrollGarnishmentsPage() {
  return (
    <RequireAuth>
      <Garnishments />
    </RequireAuth>
  );
}
