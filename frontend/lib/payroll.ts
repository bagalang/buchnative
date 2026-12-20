// lib/payroll.ts — клиент за ТРЗ API-то (в главния backend, под /v1/payroll).

import { api, fetchAll, getToken } from "./api";

const BASE = "/v1/payroll";

export interface PayrollSettings {
  id: number | null;
  company_id: number;
  payroll_name: string;
  eik: string;
  address: string;
  city: string;
  nap_office: string;
  default_work_days: string;
  employee_doo_pct: string;
  employee_dzpo_pct: string;
  employee_zov_pct: string;
  employer_doo_pct: string;
  employer_dzpo_pct: string;
  employer_zov_pct: string;
  employer_tzpb_pct: string;
  tax_pct: string;
  min_wage: string;
  max_insurance_income: string;
  sick_pay_pct: string;
  sick_nssi_pct: string;
  sick_employer_days: string;
  main_activity_no: number;
  kid_code: string;
  software_eik: string;
  bank_name: string;
  bank_bic: string;
  bank_iban: string;
  payment_basis: string;
  payment_fees: string;
  mod_exempt: string;
  mod_half: string;
  notes: string;
}

export interface PayrollPosition {
  id: number;
  name: string;
  nkpd_code: string;
  kid_code: string;
  mod_amount: string;
  legal_work_hours: string;
  row_no: number;
  notes: string;
}

export interface PayrollEmployee {
  id: number;
  employee_number: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  egn: string;
  lnch: string;
  birth_date: string;
  gender: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  iban: string;
  bank_name: string;
  position: string;
  position_id: number;
  department: string;
  hire_date: string;
  dismissal_date: string;
  contract_number: string;
  contract_date: string;
  insurance_category: string;
  self_coverage: string;
  base_salary: string;
  work_hours_day: string;
  tax_allowance: string;
  other_deductions: string;
  service_years: string;
  service_date: string;
  seniority_rate: string;
  is_active: number;
  notes: string;
  etz_employ_type: string;
  etz_contract_type: string;
  nkpd_code: string;
  kid_code: string;
  ekatte_code: string;
  etz_work_time_code: string;
  etz_vacation_days: number;
  etz_used_vacation: number;
  etz_end_reason: string;
  etz_term_date: string;
  etz_change_date: string;
  etz_entry_date: string;
  etz_change_no: string;
  etz_experience: string;
  etz_no_experience: string;
  etz_code_position: string;
  etz_comm_code: string;
  pay_type: string;
  sirv_months: number;
  sirv_start: string;
}

export interface PayrollTerm {
  id: number;
  employee_id: number;
  valid_from: string;
  valid_to: string;
  doc_type: string;
  doc_number: string;
  doc_date: string;
  base_salary: string;
  work_hours_day: string;
  tax_allowance: string;
  other_deductions: string;
  service_years: string;
  service_date: string;
  seniority_rate: string;
  notes: string;
}

export interface PayrollRatePeriod {
  id: number;
  insurance_category: string;
  birth_group: string;
  valid_from: string;
  valid_to: string;
  employee_doo_pct: string;
  employee_dzpo_pct: string;
  employee_zov_pct: string;
  employer_doo_pct: string;
  employer_dzpo_pct: string;
  employer_zov_pct: string;
  employer_tzpb_pct: string;
  tax_pct: string;
  min_wage: string;
  max_insurance_income: string;
  sick_pay_pct: string;
  sick_nssi_pct: string;
  sick_employer_days: string;
  notes: string;
}

export interface RateCategory {
  key: string;
  code: string;
  label: string;
}

export interface PayrollCalendar {
  id: number | null;
  year: number;
  month: number;
  day_types: string[];
  hours_per_day: string;
  insurance_days: string;
  notes: string;
  work_days: number;
  rest_days: number;
  holiday_days: number;
}

export interface PayrollHoliday {
  id: number;
  date: string;
  name: string;
}

export interface PayrollRun {
  id: number;
  year: number;
  month: number;
  status: string;
  work_days: number;
  employees_count: number;
  total_gross: string;
  total_employee_insurance: string;
  total_employer_insurance: string;
  total_tax: string;
  total_net: string;
  total_employer_cost: string;
  journal_entry_id: number;
}

export interface PayrollResult {
  id: number;
  run_id: number;
  employee_id: number;
  employee_number: string;
  employee_name: string;
  egn: string;
  position: string;
  department: string;
  iban: string;
  base_salary: string;
  work_days: number;
  worked_days: string;
  base_pay: string;
  seniority_pay: string;
  gross_pay: string;
  insurance_base: string;
  employee_insurance: string;
  employer_insurance: string;
  tax_base: string;
  income_tax: string;
  other_deductions: string;
  net_pay: string;
  employer_cost: string;
  rate_birth_group: string;
  rate_valid_from: string;
  rate_employee_doo_pct: string;
  rate_employee_dzpo_pct: string;
  rate_employee_zov_pct: string;
  rate_employer_doo_pct: string;
  rate_employer_dzpo_pct: string;
  rate_employer_zov_pct: string;
  rate_employer_tzpb_pct: string;
  rate_tax_pct: string;
  rate_min_wage: string;
  rate_max_insurance_income: string;
  paid_leave_days: number;
  unpaid_days: number;
  sick_days: number;
  sick_employer_days: number;
  sick_nssi_days: number;
  leave_pay: string;
  sick_pay: string;
  sick_nssi_pay: string;
  bonus: string;
  garnishment: string;
  garnishment_detail: { id: number; taken: string }[];
  pay_type: string;
  night_pay: string;
  overtime_pay: string;
  scheduled_hours: string;
  worked_hours: string;
  night_hours: string;
  overtime_hours: string;
}

export interface PayrollRunDetail {
  run: PayrollRun;
  results: PayrollResult[];
}

export interface PayrollAbsence {
  id: number;
  employee_id: number;
  employee_name?: string;
  absence_type: string;
  start_date: string;
  end_date: string;
  days: string;
  notes: string;
  sick_type: string;
  sick_series: string;
  sick_number: string;
  sick_issue_date: string;
  sick_diagnosis: string;
  sick_incoming_number: string;
  sick_incoming_date: string;
}

export interface PayrollAdjustment {
  id: number;
  employee_id: number;
  employee_name?: string;
  year: number;
  month: number;
  kind: string;
  name: string;
  amount: string;
}

export interface PayrollPayItem {
  id: number;
  name: string;
  kind: string;
  calc_type: string;
  amount: string;
  employee_ids: number[];
  is_active: number;
  notes: string;
}

export interface PayrollGarnishment {
  id: number;
  employee_id: number;
  employee_name?: string;
  kind: string;
  creditor: string;
  case_number: string;
  monthly_amount: string;
  total_debt: string;
  children_count: number;
  priority: number;
  start_date: string;
  end_date: string;
  is_active: number;
  notes: string;
}

export const payroll = {
  settings: () => api.get<PayrollSettings>(`${BASE}/settings`),
  saveSettings: (data: Partial<PayrollSettings>) =>
    api.put<PayrollSettings>(`${BASE}/settings`, data),

  positions: () => fetchAll<PayrollPosition>(`${BASE}/positions`),

  employees: () => fetchAll<PayrollEmployee>(`${BASE}/employees`),
  createEmployee: (data: Record<string, unknown>) =>
    api.post<PayrollEmployee>(`${BASE}/employees`, data),
  updateEmployee: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollEmployee>(`${BASE}/employees/${id}`, data),
  deleteEmployee: (id: number) => api.del<void>(`${BASE}/employees/${id}`),

  terms: (employeeId: number) =>
    api.get<PayrollTerm[]>(`${BASE}/employees/${employeeId}/terms`),
  createTerm: (employeeId: number, data: Record<string, unknown>) =>
    api.post<PayrollTerm>(`${BASE}/employees/${employeeId}/terms`, data),
  updateTerm: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollTerm>(`${BASE}/employee-terms/${id}`, data),
  deleteTerm: (id: number) => api.del<void>(`${BASE}/employee-terms/${id}`),

  holidays: () => api.get<PayrollHoliday[]>(`${BASE}/holidays`),
  createHoliday: (date: string, name: string) =>
    api.post<PayrollHoliday>(`${BASE}/holidays`, { date, name }),
  deleteHoliday: (id: number) => api.del<void>(`${BASE}/holidays/${id}`),
  calendarMonth: (year: number, month: number) =>
    api.get<PayrollCalendar>(`${BASE}/calendar/${year}/${month}`),
  saveCalendarMonth: (year: number, month: number, data: Record<string, unknown>) =>
    api.put<PayrollCalendar>(`${BASE}/calendar/${year}/${month}`, data),

  rateCategories: () => api.get<RateCategory[]>(`${BASE}/rate-categories`),
  ratePeriods: () => api.get<PayrollRatePeriod[]>(`${BASE}/rate-periods`),
  createRatePeriod: (data: Record<string, unknown>) =>
    api.post<PayrollRatePeriod>(`${BASE}/rate-periods`, data),
  updateRatePeriod: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollRatePeriod>(`${BASE}/rate-periods/${id}`, data),
  deleteRatePeriod: (id: number) => api.del<void>(`${BASE}/rate-periods/${id}`),
  seedRatePeriods: (validFrom: string) =>
    api.post<{ created: number }>(`${BASE}/rate-periods/seed`, { valid_from: validFrom }),

  absences: (employeeId?: number) =>
    fetchAll<PayrollAbsence>(`${BASE}/absences`, employeeId ? { employee_id: employeeId } : undefined),
  createAbsence: (data: Record<string, unknown>) =>
    api.post<PayrollAbsence>(`${BASE}/absences`, data),
  updateAbsence: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollAbsence>(`${BASE}/absences/${id}`, data),
  deleteAbsence: (id: number) => api.del<void>(`${BASE}/absences/${id}`),

  adjustments: (extra?: Record<string, string | number | undefined>) =>
    fetchAll<PayrollAdjustment>(`${BASE}/adjustments`, extra),
  createAdjustment: (data: Record<string, unknown>) =>
    api.post<PayrollAdjustment>(`${BASE}/adjustments`, data),
  updateAdjustment: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollAdjustment>(`${BASE}/adjustments/${id}`, data),
  deleteAdjustment: (id: number) => api.del<void>(`${BASE}/adjustments/${id}`),

  payItems: () => fetchAll<PayrollPayItem>(`${BASE}/pay-items`),
  createPayItem: (data: Record<string, unknown>) =>
    api.post<PayrollPayItem>(`${BASE}/pay-items`, data),
  updatePayItem: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollPayItem>(`${BASE}/pay-items/${id}`, data),
  deletePayItem: (id: number) => api.del<void>(`${BASE}/pay-items/${id}`),

  garnishments: () => fetchAll<PayrollGarnishment>(`${BASE}/garnishments`),
  createGarnishment: (data: Record<string, unknown>) =>
    api.post<PayrollGarnishment>(`${BASE}/garnishments`, data),
  updateGarnishment: (id: number, data: Record<string, unknown>) =>
    api.patch<PayrollGarnishment>(`${BASE}/garnishments/${id}`, data),
  deleteGarnishment: (id: number) => api.del<void>(`${BASE}/garnishments/${id}`),

  runs: () => api.get<PayrollRun[]>(`${BASE}/runs`),
  runDetail: (year: number, month: number) =>
    api.get<PayrollRunDetail>(`${BASE}/runs/${year}/${month}`),
  calculate: (year: number, month: number) =>
    api.post<PayrollRunDetail>(`${BASE}/calculate`, { year, month }),
  setRunStatus: (id: number, status: string) =>
    api.post<PayrollRun>(`${BASE}/runs/${id}/status`, { status }),
  deleteRun: (id: number) => api.del<void>(`${BASE}/runs/${id}`),
};

export interface DeclPerson {
  employee_id: number;
  name: string;
  egn: string;
  insurance_code: string;
  gross: string;
  employee_insurance: string;
  income_tax: string;
  valid: boolean;
  issues: string[];
}

export interface DeclOverview {
  has_run: boolean;
  run_status?: string;
  eik: string;
  has_eik: boolean;
  persons: DeclPerson[];
  count: number;
  valid_count: number;
  issues: string[];
}

export interface SickOverviewRow {
  absence_id: number;
  employee_id: number;
  employee_name: string;
  series: string;
  number: string;
  issue_date: string;
  start_date: string;
  end_date: string;
  valid: boolean;
  issues: string[];
}

export interface SickOverview {
  rows: SickOverviewRow[];
  count: number;
  valid_count: number;
  issues: string[];
}

export interface SelfInsuredMonth {
  month: number;
  base: string;
  doo: string;
  dzpo: string;
  zov: string;
  total: string;
}

export interface SelfInsuredRow {
  employee_id: number;
  employee_number: string;
  name: string;
  egn: string;
  birth_date: string;
  coverage: string;
  base: string;
  months: SelfInsuredMonth[];
  annual_doo: string;
  annual_dzpo: string;
  annual_zov: string;
  annual_total: string;
  rate_warning: boolean;
}

export interface AnnualMonth {
  month: number;
  work_days: string;
  worked_days: string;
  gross_pay: string;
  insurance_base: string;
  employee_insurance: string;
  tax_base: string;
  income_tax: string;
  net_pay: string;
}

export interface AnnualRow {
  employee_id: number;
  employee_number: string;
  name: string;
  egn: string;
  months: AnnualMonth[];
  totals: Omit<AnnualMonth, "month">;
}

export interface PostingSettings {
  id: number | null;
  acc_salary_expense: string;
  acc_insurance_expense: string;
  acc_personnel: string;
  acc_tax: string;
  acc_doo: string;
  acc_dzpo: string;
  acc_health: string;
  acc_tzpb: string;
  acc_other_deductions: string;
}

// POST експорт → файл (ETZ/Прил.9 връщат binary от POST заявка).
export async function postDownload(path: string, body: unknown, filename: string): Promise<void> {
  const token = getToken();
  const res = await fetch(path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const text = await res.text();
    let detail = text;
    try {
      detail = JSON.parse(text).detail ?? text;
    } catch {
      /* остави текста */
    }
    throw new Error(detail);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const payrollExports = {
  d1Preview: (year: number, month: number) =>
    api.get<DeclOverview>(`${BASE}/runs/${year}/${month}/d1-preview`),
  d1Url: (year: number, month: number) => `${BASE}/runs/${year}/${month}/d1`,
  d6Url: (year: number, month: number) => `${BASE}/runs/${year}/${month}/d6`,
  d6TaxUrl: (year: number, month: number) => `${BASE}/runs/${year}/${month}/d6-tax`,
  etz: (body: Record<string, unknown>, filename: string) =>
    postDownload(`${BASE}/etz`, body, filename),
  etz123: (body: Record<string, unknown>, filename: string) =>
    postDownload(`${BASE}/etz123`, body, filename),
  sickOverview: (year: number, month: number) =>
    api.get<SickOverview>(`${BASE}/sick-overview`, { year, month }),
  pril9Url: (absenceId: number, codeOperation = "0") =>
    `${BASE}/pril9/${absenceId}${codeOperation !== "0" ? `?code_operation=${codeOperation}` : ""}`,
  selfInsured: (year: number) =>
    api.get<{ year: number; rows: SelfInsuredRow[] }>(`${BASE}/self-insured`, { year }),
  annualReports: (year: number) =>
    api.get<{ year: number; rows: AnnualRow[] }>(`${BASE}/annual-reports`, { year }),
  postingSettings: () => api.get<PostingSettings>(`${BASE}/posting-settings`),
  savePostingSettings: (data: Partial<PostingSettings>) =>
    api.put<PostingSettings>(`${BASE}/posting-settings`, data),
  postRun: (id: number) => api.post<{ journal_entry_id: number }>(`${BASE}/runs/${id}/post`, {}),
  unpostRun: (id: number) => api.post<{ journal_entry_id: number }>(`${BASE}/runs/${id}/unpost`, {}),
};

export interface CivilContractCalc {
  amount: string;
  norm_expenses: string;
  insurance: string;
  taxable: string;
  tax: string;
  other_deductions: string;
  net: string;
}

export interface CivilContract {
  id: number;
  contract_number: string;
  contract_date: string;
  place: string;
  subject: string;
  first_name: string;
  middle_name: string;
  last_name: string;
  full_name: string;
  egn: string;
  lnch: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  iban: string;
  bank_name: string;
  activity: string;
  amount: string;
  start_date: string;
  end_date: string;
  payment_date: string;
  norm_expenses_pct: string;
  tax_pct: string;
  insurance_pct: string;
  other_deductions: string;
  is_paid: number;
  notes: string;
  calc: CivilContractCalc;
}

export interface MassPaymentRow {
  employee_id: number;
  name: string;
  iban: string;
  bank: string;
  amount: string;
  basis: string;
  egn: string;
  errors: string[];
}

export interface MassPaymentPreview {
  run_id: number;
  year: number;
  month: number;
  payer: { bic: string; iban: string; name: string; eik: string };
  payer_errors: string[];
  rows: MassPaymentRow[];
  total: string;
  count: number;
  payment_date: string;
  basis: string;
  errors: string[];
}

export interface BenefitAbsence {
  id: number;
  employee_id: number;
  absence_type: string;
  start_date: string;
  end_date: string;
  child_last: string;
}

export const payrollCivil = {
  list: () => fetchAll<CivilContract>(`${BASE}/civil-contracts`),
  create: (data: Record<string, unknown>) => api.post<CivilContract>(`${BASE}/civil-contracts`, data),
  update: (id: number, data: Record<string, unknown>) =>
    api.patch<CivilContract>(`${BASE}/civil-contracts/${id}`, data),
  del: (id: number) => api.del<void>(`${BASE}/civil-contracts/${id}`),
  setPaid: (id: number, isPaid: boolean) =>
    api.post<CivilContract>(`${BASE}/civil-contracts/${id}/paid`, { is_paid: isPaid ? 1 : 0 }),
};

export const payrollMass = {
  preview: (year: number, month: number, extra?: Record<string, string | number | undefined>) =>
    api.get<MassPaymentPreview>(`${BASE}/mass-payments/preview`, { year, month, ...extra }),
  exportUrl: (year: number, month: number, extra?: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams({ year: String(year), month: String(month) });
    for (const [k, v] of Object.entries(extra ?? {})) {
      if (v !== undefined && v !== "") params.set(k, String(v));
    }
    return `${BASE}/mass-payments/export?${params.toString()}`;
  },
};

export const payrollBenefits = {
  list: () => api.get<BenefitAbsence[]>(`${BASE}/benefit-absences`),
  pril10Url: (absenceId: number, pril11: boolean) =>
    `${BASE}/pril10/${absenceId}${pril11 ? "?pril11=true" : ""}`,
};

export interface PayrollShift {
  id: number;
  name: string;
  start_time: string;
  end_time: string;
  break_minutes: number;
  hours: string;
  night_hours: string;
}

export interface PayrollSchedule {
  employee_id: number;
  year: number;
  month: number;
  day_shifts: number[];
  scheduled_hours: string;
  night_hours: string;
}

export interface PieceLine {
  id?: number;
  operation: string;
  quantity: string;
  rate: string;
  amount?: string;
}

export interface PieceCard {
  id: number;
  employee_id: number;
  employee_name?: string;
  year: number;
  month: number;
  status: string;
  total: string;
  lines?: PieceLine[];
}

export const payrollTime = {
  shifts: () => fetchAll<PayrollShift>(`${BASE}/shifts`),
  schedule: (employeeId: number, year: number, month: number) =>
    api.get<PayrollSchedule>(`${BASE}/schedules`, { employee_id: employeeId, year, month }),
  saveSchedule: (employeeId: number, year: number, month: number, dayShifts: number[]) =>
    api.put<PayrollSchedule>(`${BASE}/schedules`, {
      employee_id: employeeId,
      year,
      month,
      day_shifts: dayShifts,
    }),
  copySchedule: (employeeId: number, year: number, month: number) =>
    api.post<PayrollSchedule>(`${BASE}/schedules/copy`, { employee_id: employeeId, year, month }),
  pieceCards: () => fetchAll<PieceCard>(`${BASE}/piece-cards`),
  pieceCard: (id: number) => api.get<PieceCard>(`${BASE}/piece-cards/${id}`),
  createPieceCard: (data: Record<string, unknown>) =>
    api.post<PieceCard>(`${BASE}/piece-cards`, data),
  updatePieceCard: (id: number, data: Record<string, unknown>) =>
    api.patch<PieceCard>(`${BASE}/piece-cards/${id}`, data),
  deletePieceCard: (id: number) => api.del<void>(`${BASE}/piece-cards/${id}`),
  setPieceCardStatus: (id: number, status: string) =>
    api.post<PieceCard>(`${BASE}/piece-cards/${id}/status`, { status }),
};

export interface TimesheetRow {
  employee_id: number;
  employee_number: string;
  employee_name: string;
  position: string;
  days: string[];
  worked_days: number;
  paid_leave_days: number;
  sick_days: number;
  unpaid_days: number;
  other_days: number;
}

export interface TimesheetReport {
  year: number;
  month: number;
  days_in_month: number;
  work_days: number;
  rows: TimesheetRow[];
}

export interface VacationBalance {
  employee_id: number;
  employee_number: string;
  employee_name: string;
  position: string;
  hire_date: string;
  dismissal_date: string;
  annual_days: number;
  employed_months: number;
  entitled_days: string;
  used_days: string;
  remaining_days: string;
}

export interface LeaveScheduleRow {
  employee_id: number;
  employee_number: string;
  employee_name: string;
  position: string;
  months: number[];
  total_days: number;
}

export interface DocContext {
  company_name: string;
  eik: string;
  address: string;
  city: string;
  manager_name: string;
  manager_egn: string;
  accountant_name: string;
}

export interface EmployeeDocument {
  id: number;
  employee_id: number;
  kind: string;
  title: string;
  doc_number: string;
  doc_date: string;
  data_json: Record<string, string>;
}

export const DOC_KINDS = ["tr_dog", "dop_spor", "zap_otpusk", "zap_prekratjavane", "predizvestie"] as const;

export const payrollReports = {
  timesheet: (year: number, month: number) =>
    api.get<TimesheetReport>(`${BASE}/timesheet`, { year, month }),
  vacations: (year: number) =>
    api.get<{ year: number; rows: VacationBalance[] }>(`${BASE}/vacations`, { year }),
  leaveSchedule: (year: number) =>
    api.get<{ year: number; rows: LeaveScheduleRow[] }>(`${BASE}/leave-schedule`, { year }),
  docContext: () => api.get<DocContext>(`${BASE}/doc-context`),
  documents: (employeeId: number) =>
    api.get<EmployeeDocument[]>(`${BASE}/documents`, { employee_id: employeeId }),
  createDocument: (employeeId: number, data: Record<string, unknown>) =>
    api.post<EmployeeDocument>(`${BASE}/documents`, { employee_id: employeeId, ...data }),
  updateDocument: (id: number, data: Record<string, unknown>) =>
    api.patch<EmployeeDocument>(`${BASE}/documents/${id}`, data),
  deleteDocument: (id: number) => api.del<void>(`${BASE}/documents/${id}`),
};

export const INSURANCE_CATEGORY_KEYS = [
  "third",
  "manager",
  "self_insured",
  "first",
  "second",
  "teachers",
  "state",
  "judicial",
] as const;

export function monthLabel(year: number, month: number): string {
  return `${String(month).padStart(2, "0")}/${year}`;
}
