"use client";

// AppShell — обвивка за автентикираните страници: странична навигация +
// горна лента (активна фирма + превключвател, смяна на тема, език, изход).

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useCallback, useEffect, useState } from "react";
import { useI18n } from "./I18nProvider";
import { useTheme } from "./ThemeProvider";
import { useAuth } from "./AuthProvider";
import {
  ACTIVE_COMPANY_EVENT,
  Company,
  ListResponse,
  api,
  getActiveCompany,
  setActiveCompany,
} from "../lib/api";

const ACCOUNTING_NAV = [
  { href: "/", key: "nav.dashboard" },
  { href: "/companies", key: "nav.companies" },
  { href: "/settings", key: "nav.settings" },
  { href: "/accounts", key: "nav.accounts" },
  { href: "/counterparts", key: "nav.counterparts" },
  { href: "/products", key: "nav.products" },
  { href: "/bank-accounts", key: "nav.bank_accounts" },
  { href: "/bank-transactions", key: "nav.bank_transactions" },
  { href: "/bank-matching-rules", key: "nav.bank_rules" },
  { href: "/invoices", key: "nav.invoices" },
  { href: "/contracts", key: "nav.contracts" },
  { href: "/scan", key: "nav.scan" },
  { href: "/internal-docs", key: "nav.internal_docs" },
  { href: "/production", key: "nav.production" },
  { href: "/production-receipts", key: "nav.production_receipts" },
  { href: "/material-issues", key: "nav.material_issues" },
  { href: "/stock", key: "nav.stock" },
  { href: "/journal", key: "nav.journal" },
  { href: "/reports", key: "nav.reports" },
  { href: "/opening-balances", key: "nav.opening_balances" },
  { href: "/accounting-periods", key: "nav.periods" },
  { href: "/audit", key: "nav.audit" },
  { href: "/vat", key: "nav.vat" },
  { href: "/margin", key: "nav.margin" },
  { href: "/oss", key: "nav.oss" },
  { href: "/dividends", key: "nav.dividends" },
  { href: "/exchange-rates", key: "nav.exchange_rates" },
  { href: "/fx", key: "nav.fx" },
  { href: "/saft", key: "nav.saft" },
  { href: "/saft-movement-mappings", key: "nav.saft_mappings" },
  { href: "/nomenclatures", key: "nav.nomenclatures" },
  { href: "/fixed-assets", key: "nav.fixed_assets" },
  { href: "/admin", key: "nav.admin" },
  { href: "/security", key: "nav.security" },
  { href: "/profile", key: "nav.profile" },
  { href: "/users", key: "nav.users" },
  { href: "/roles", key: "nav.roles" },
];

const PAYROLL_NAV = [
  { href: "/payroll", key: "payroll.dashboard" },
  { href: "/payroll/employees", key: "payroll.employees" },
  { href: "/payroll/positions", key: "payroll.positions" },
  { href: "/payroll/calendar", key: "payroll.calendar" },
  { href: "/payroll/absences", key: "payroll.absences" },
  { href: "/payroll/adjustments", key: "payroll.adjustments" },
  { href: "/payroll/pay-items", key: "payroll.pay_items" },
  { href: "/payroll/garnishments", key: "payroll.garnishments" },
  { href: "/payroll/shifts", key: "payroll.shifts" },
  { href: "/payroll/schedules", key: "payroll.schedules" },
  { href: "/payroll/piece-cards", key: "payroll.piece_cards" },
  { href: "/payroll/civil-contracts", key: "payroll.civil_contracts" },
  { href: "/payroll/runs", key: "payroll.runs" },
  { href: "/payroll/reports", key: "payroll.reports" },
  { href: "/payroll/timesheets", key: "payroll.timesheets" },
  { href: "/payroll/vacations", key: "payroll.vacations" },
  { href: "/payroll/leave-schedule", key: "payroll.leave_schedule" },
  { href: "/payroll/documents", key: "payroll.documents" },
  { href: "/payroll/certificates", key: "payroll.certificates" },
  { href: "/payroll/mass-payments", key: "payroll.mass_payments" },
  { href: "/payroll/etz", key: "payroll.etz" },
  { href: "/payroll/self-insured", key: "payroll.self_insured" },
  { href: "/payroll/annual-reports", key: "payroll.annual_reports" },
  { href: "/payroll/settings", key: "payroll.settings" },
];

type AppId = "accounting" | "payroll";

const APP_HOME: Record<AppId, string> = {
  accounting: "/",
  payroll: "/payroll",
};

export function AppShell({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { logout, can, isSuperAdmin } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeId, setActiveId] = useState<number>(0);

  const refreshActive = useCallback(async () => {
    try {
      const ac = await getActiveCompany();
      setActiveId(ac && typeof ac.id === "number" ? ac.id : 0);
    } catch {
      setActiveId(0);
    }
  }, []);

  const loadCompanies = useCallback(async () => {
    try {
      const data = await api.get<ListResponse<Company>>("/v1/companies");
      setCompanies(data.items ?? []);
    } catch {
      setCompanies([]);
    }
  }, []);

  // Зареждане при монтиране + слушане за смяна на активната фирма.
  // данни-фектчинг: сетСтейт е асинхронен след await.
  useEffect(() => {
    loadCompanies();
    refreshActive();
    const onActiveChange = () => refreshActive();
    window.addEventListener(ACTIVE_COMPANY_EVENT, onActiveChange);
    return () =>
      window.removeEventListener(ACTIVE_COMPANY_EVENT, onActiveChange);
  }, [loadCompanies, refreshActive]);

  const handleLogout = () => {
    logout();
    router.push("/login");
  };

  const handleSwitch = async (id: number) => {
    if (id === 0) return;
    try {
      await setActiveCompany(id);
      setActiveId(id);
    } catch {
      /* запази текущата */
    }
  };

  const activeCompany = companies.find((c) => c.id === activeId);

  const app: AppId = pathname.startsWith("/payroll") ? "payroll" : "accounting";
  const navItems = app === "payroll" ? PAYROLL_NAV : ACCOUNTING_NAV;
  const showPayroll = isSuperAdmin || can("payroll:read") || can("payroll:write") || can("payroll:post") || can("payroll");
  const apps: { id: AppId; labelKey: string }[] = [
    { id: "accounting", labelKey: "app.accounting" },
    ...(showPayroll ? [{ id: "payroll" as AppId, labelKey: "app.payroll" }] : []),
  ];

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-brand">
          {t("app.name")}
          <span className="sidebar-app">{t(`app.${app}`)}</span>
        </div>
        <nav className="sidebar-nav">
          {navItems.map((item) => {
            const active =
              item.href === APP_HOME[app]
                ? pathname === APP_HOME[app]
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-link${active ? " nav-link-active" : ""}`}
              >
                {t(item.key)}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-apps">
            {apps.map((a) => (
              <button
                key={a.id}
                className={`btn btn-sm app-switch${app === a.id ? " app-switch-active" : " btn-ghost"}`}
                onClick={() => router.push(APP_HOME[a.id])}
              >
                {t(a.labelKey)}
              </button>
            ))}
          </div>
          <div className="topbar-company">
            <span className="muted">{t("active.label")}:</span>
            <select
              className="select company-switch"
              value={activeId}
              onChange={(e) => handleSwitch(Number(e.target.value))}
            >
              <option value={0}>{t("active.none")}</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {activeCompany && (
              <span className="badge badge-success">{activeCompany.eik}</span>
            )}
            <Link href="/companies" className="btn btn-ghost btn-sm">
              {t("nav.companies")}
            </Link>
          </div>
          <div className="topbar-actions">
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => setLang(lang === "bg" ? "en" : "bg")}
              title={lang === "bg" ? "English" : "Български"}
            >
              {lang === "bg" ? "EN" : "BG"}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={toggleTheme}
              title={theme === "dark" ? "Light" : "Dark"}
            >
              {theme === "dark" ? "☀" : "☾"}
            </button>
            <Link href="/profile" className="btn btn-ghost btn-sm">
              {t("nav.profile")}
            </Link>
            <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
              {t("nav.logout")}
            </button>
          </div>
        </header>
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
