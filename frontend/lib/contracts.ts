// lib/contracts.ts — типове и парични helpers за модул „Договори“.

import { AuditEntry } from "./invoice";

export interface Contract {
  id: number;
  kind: string;
  number: string;
  counterpart_id: number;
  counterpart_name: string;
  subject: string;
  amount: string;
  vat_rate: string;
  currency: string;
  start_date: string;
  end_date: string;
  billing_day: number;
  status: string;
  paused_since: string;
  notes: string;
  invoiced?: string;
  paid?: string;
  remaining?: string;
  created_by?: string;
  created_at?: string;
  updated_by?: string;
  updated_at?: string;
  edit_count?: number;
}

export interface ContractInvoiceRef {
  id: number;
  number: string;
  status: string;
  is_paid: boolean;
  total_amount: string;
  issue_date: string;
}

export interface ScheduleRow {
  id: number;
  kind: string;
  description: string;
  due_date: string;
  amount: string;
  position: number;
  state: string;
  invoice: ContractInvoiceRef | null;
}

export interface MonthRow {
  month: string;
  billing_date: string;
  state: string;
  invoice: ContractInvoiceRef | null;
}

export interface Annex {
  id: number;
  number: string;
  date: string;
  delta_amount: string;
  new_total: string;
  notes: string;
}

export interface ContractDetail extends Contract {
  invoiced: string;
  paid: string;
  remaining: string;
  schedule: ScheduleRow[];
  annexes: Annex[];
  months: MonthRow[];
  audit_history?: AuditEntry[];
}

export interface AdvanceInput {
  id?: number;
  description: string;
  due_date: string;
  amount: string;
}

export function cents(v: string | number): number {
  const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function money(c: number): string {
  const sign = c < 0 ? "-" : "";
  const a = Math.abs(c);
  return `${sign}${Math.floor(a / 100)}.${String(a % 100).padStart(2, "0")}`;
}

export function finalAmount(total: string, advances: { amount: string }[]): string {
  return money(cents(total) - advances.reduce((s, a) => s + cents(a.amount), 0));
}
