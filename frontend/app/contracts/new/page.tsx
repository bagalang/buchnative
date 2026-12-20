"use client";

import { ContractForm } from "../../../components/ContractForm";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";

function NewInner() {
  const { t } = useI18n();
  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("contracts.new")}</h1>
      </div>
      <ContractForm mode="create" />
    </div>
  );
}

export default function NewContractPage() {
  return (
    <RequireAuth>
      <NewInner />
    </RequireAuth>
  );
}
