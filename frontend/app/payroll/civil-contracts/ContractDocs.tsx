"use client";

import { useState } from "react";
import { useI18n } from "../../../components/I18nProvider";
import { CivilContract, PayrollSettings } from "../../../lib/payroll";

type DocKind = "dogovor" | "protokol" | "smetka" | "register" | "article73";

export function ContractDocs({
  contract,
  contracts,
  settings,
  article73,
  onClose,
}: {
  contract: CivilContract | null;
  contracts: CivilContract[];
  settings: PayrollSettings | null;
  article73: boolean;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [kind, setKind] = useState<DocKind>(article73 ? "article73" : "dogovor");
  const company = settings?.payroll_name || "";
  const eik = settings?.eik || "";

  const kinds: { id: DocKind; labelKey: string }[] = article73
    ? [{ id: "article73", labelKey: "payroll.civil_article73" }]
    : [
        { id: "dogovor", labelKey: "payroll.civil_doc.dogovor" },
        { id: "protokol", labelKey: "payroll.civil_doc.protokol" },
        { id: "smetka", labelKey: "payroll.civil_doc.smetka" },
        { id: "register", labelKey: "payroll.civil_doc.register" },
      ];

  return (
    <div>
      <div className="page-head no-print">
        <h1 className="page-title">{t("payroll.civil_docs")}</h1>
        <div style={{ display: "flex", gap: 8 }}>
          {kinds.map((k) => (
            <button
              key={k.id}
              className={`btn btn-sm${kind === k.id ? " btn-primary" : ""}`}
              onClick={() => setKind(k.id)}
            >
              {t(k.labelKey)}
            </button>
          ))}
          <button className="btn btn-primary" onClick={() => window.print()}>
            {t("payroll.print")}
          </button>
          <button className="btn" onClick={onClose}>
            {t("common.close")}
          </button>
        </div>
      </div>
      {contract && kind !== "article73" && (
        <div className="print-sheet">
          <div className="print-head">
            <div>
              <strong>{company}</strong>
              <div>{t("payroll.eik")}: {eik}</div>
              <div>{settings?.address}</div>
            </div>
            <div>
              <strong>{t(`payroll.civil_doc.${kind}`)}</strong>
              <div>
                {t("payroll.contract_number")} {contract.contract_number} / {contract.contract_date}
              </div>
            </div>
          </div>
          {kind === "dogovor" && (
            <>
              <p>
                {t("payroll.civil_between")} <strong>{company}</strong> {t("payroll.civil_and")}{" "}
                <strong>{contract.full_name}</strong>
                {contract.egn && <> {t("payroll.egn")}: {contract.egn}</>}
                {contract.address && <>, {contract.address}</>}
              </p>
              <p><strong>{t("payroll.civil_subject")}:</strong> {contract.subject}</p>
              {contract.activity && <p><strong>{t("payroll.civil_activity")}:</strong> {contract.activity}</p>}
              <p>
                {t("payroll.civil_period")}: {contract.start_date || "—"} — {contract.end_date || "—"}
              </p>
              <p>
                <strong>{t("payroll.amount")}:</strong> {contract.calc.amount} EUR
                {" · "}{t("payroll.civil_norm_pct")}: {contract.norm_expenses_pct}%
                {" · "}{t("payroll.cfg.tax_pct")}: {contract.tax_pct}%
              </p>
              <p>{t("payroll.civil_payment_date")}: {contract.payment_date || "—"}</p>
              {contract.iban && <p>{t("payroll.iban")}: {contract.iban} ({contract.bank_name})</p>}
              <p style={{ marginTop: 32 }}>
                {t("payroll.civil_signatures")}: _______________ / _______________
              </p>
            </>
          )}
          {kind === "protokol" && (
            <>
              <p>
                {t("payroll.civil_protokol_text")} <strong>{contract.full_name}</strong>{" "}
                {t("payroll.civil_protokol_delivered")} „{contract.subject}“
                {contract.end_date && <> {t("payroll.civil_on")} {contract.end_date}</>}.
              </p>
              <p>{t("payroll.civil_protokol_accept")}</p>
              <p style={{ marginTop: 32 }}>
                {t("payroll.civil_signatures")}: _______________ / _______________
              </p>
            </>
          )}
          {(kind === "smetka" || kind === "register") && (
            <table className="print-lines">
              <tbody>
                <tr><td>{t("payroll.name")}</td><td>{contract.full_name}</td></tr>
                <tr><td>{t("payroll.egn")}</td><td>{contract.egn || contract.lnch}</td></tr>
                <tr><td>{t("payroll.amount")}</td><td className="r">{contract.calc.amount}</td></tr>
                <tr><td>{t("payroll.civil_norm_expenses")} ({contract.norm_expenses_pct}%)</td><td className="r">{contract.calc.norm_expenses}</td></tr>
                <tr><td>{t("payroll.employee_insurance")}</td><td className="r">{contract.calc.insurance}</td></tr>
                <tr><td>{t("payroll.tax_base")}</td><td className="r">{contract.calc.taxable}</td></tr>
                <tr><td>{t("payroll.income_tax")} ({contract.tax_pct}%)</td><td className="r">{contract.calc.tax}</td></tr>
                <tr><td>{t("payroll.other_deductions")}</td><td className="r">{contract.calc.other_deductions}</td></tr>
                <tr><td><strong>{t("payroll.net")}</strong></td><td className="r"><strong>{contract.calc.net}</strong></td></tr>
              </tbody>
            </table>
          )}
        </div>
      )}
      {kind === "article73" && (
        <div className="print-sheet">
          <div className="print-head">
            <div>
              <strong>{company}</strong>
              <div>{t("payroll.eik")}: {eik}</div>
            </div>
            <div>
              <strong>{t("payroll.civil_article73")}</strong>
            </div>
          </div>
          <table className="print-lines">
            <thead>
              <tr>
                <th>{t("payroll.name")}</th>
                <th>{t("payroll.egn")}</th>
                <th>{t("payroll.civil_count")}</th>
                <th>{t("payroll.amount")}</th>
                <th>{t("payroll.income_tax")}</th>
                <th>{t("payroll.net")}</th>
              </tr>
            </thead>
            <tbody>
              {groupByPerson(contracts.filter((c) => Number(c.is_paid) === 1)).map((g) => (
                <tr key={g.key}>
                  <td>{g.name}</td>
                  <td>{g.egn}</td>
                  <td className="r">{g.count}</td>
                  <td className="r">{g.amount.toFixed(2)}</td>
                  <td className="r">{g.tax.toFixed(2)}</td>
                  <td className="r">{g.net.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function groupByPerson(contracts: CivilContract[]) {
  const map = new Map<string, { key: string; name: string; egn: string; count: number; amount: number; tax: number; net: number }>();
  for (const c of contracts) {
    const key = `${c.full_name}|${c.egn || c.lnch}`;
    const g = map.get(key) ?? { key, name: c.full_name, egn: c.egn || c.lnch, count: 0, amount: 0, tax: 0, net: 0 };
    g.count += 1;
    g.amount += Number(c.calc.amount);
    g.tax += Number(c.calc.tax);
    g.net += Number(c.calc.net);
    map.set(key, g);
  }
  return Array.from(map.values());
}
