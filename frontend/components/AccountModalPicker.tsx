"use client";

// Избор на сметка с модал и търсене — същият модел като дневника
// (picker-trigger бутон + picker-modal със списък). Ползва се във формата
// за артикул, който е споделен между „Стоки и услуги“, фактури и сканиране.

import { useMemo, useState } from "react";
import { useI18n } from "./I18nProvider";

export interface AccountModalItem {
  id: number;
  number: string;
  name: string;
}

interface Props {
  value: number;
  accounts: AccountModalItem[];
  onChange: (id: number) => void;
  placeholder?: string;
}

export function AccountModalPicker({ value, accounts, onChange, placeholder }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  const selected = accounts.find((a) => a.id === value);
  const filtered = useMemo(() => {
    const s = query.trim().toLowerCase();
    return s
      ? accounts.filter((a) => `${a.number} ${a.name}`.toLowerCase().includes(s))
      : accounts;
  }, [accounts, query]);

  const close = () => {
    setOpen(false);
    setQuery("");
  };
  const pick = (id: number) => {
    onChange(id);
    close();
  };

  return (
    <>
      <button
        type="button"
        className={`btn picker-trigger${value ? "" : " picker-empty"}`}
        onClick={() => setOpen(true)}
      >
        {selected
          ? `${selected.number} ${selected.name}`
          : (placeholder ?? t("products.account_required"))}
      </button>
      {open && (
        <div className="modal-backdrop" onClick={close}>
          <div className="card modal picker-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">{t("journal.pick_account")}</h2>
            <input
              className="input"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("common.search")}
            />
            <div className="picker-list">
              <button type="button" className="picker-item" onClick={() => pick(0)}>
                <b>—</b>
                <span className="muted">{t("products.account_required")}</span>
              </button>
              {filtered.map((a) => (
                <button
                  type="button"
                  key={a.id}
                  className="picker-item"
                  onClick={() => pick(a.id)}
                >
                  <b>{a.number}</b>
                  <span className="muted">{a.name}</span>
                </button>
              ))}
              {filtered.length === 0 && <div className="muted">{t("common.empty")}</div>}
            </div>
            <div className="form-actions" style={{ marginTop: 12 }}>
              <button type="button" className="btn" onClick={close}>
                {t("common.cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}