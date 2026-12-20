"use client";

import { RequireAuth } from "../../../components/RequireAuth";
import { CrudPage, CrudConfig } from "../../../components/CrudPage";

const config: CrudConfig = {
  endpoint: "/v1/payroll/shifts",
  titleKey: "payroll.shifts",
  fields: [
    { name: "name", labelKey: "payroll.shift_name", type: "text", required: true },
    { name: "start_time", labelKey: "payroll.shift_start", type: "text", required: true, default: "08:00" },
    { name: "end_time", labelKey: "payroll.shift_end", type: "text", required: true, default: "16:00" },
    { name: "break_minutes", labelKey: "payroll.shift_break", type: "number", default: "0" },
  ],
  columns: ["name", "start_time", "end_time", "break_minutes", "hours", "night_hours"],
  columnLabelKey: {
    hours: "payroll.shift_hours",
    night_hours: "payroll.shift_night_hours",
  },
};

export default function PayrollShiftsPage() {
  return (
    <RequireAuth>
      <CrudPage config={config} />
    </RequireAuth>
  );
}
