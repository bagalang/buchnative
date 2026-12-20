"use client";

import { RequireAuth } from "../../../components/RequireAuth";
import { CrudPage, CrudConfig } from "../../../components/CrudPage";

const config: CrudConfig = {
  endpoint: "/v1/payroll/positions",
  titleKey: "payroll.positions",
  fields: [
    { name: "name", labelKey: "payroll.position_name", type: "text", required: true },
    { name: "nkpd_code", labelKey: "payroll.nkpd", type: "text" },
    { name: "kid_code", labelKey: "payroll.kid", type: "text" },
    { name: "mod_amount", labelKey: "payroll.mod", type: "text", default: "0" },
    { name: "legal_work_hours", labelKey: "payroll.position_legal_hours", type: "text", default: "8" },
    { name: "row_no", labelKey: "payroll.d1_row", type: "number", default: "0" },
    { name: "notes", labelKey: "payroll.notes", type: "textarea" },
  ],
  columns: ["name", "nkpd_code", "kid_code", "mod_amount", "legal_work_hours", "row_no"],
};

export default function PayrollPositionsPage() {
  return (
    <RequireAuth>
      <CrudPage config={config} />
    </RequireAuth>
  );
}
