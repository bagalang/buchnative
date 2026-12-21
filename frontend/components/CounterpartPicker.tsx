"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "./I18nProvider";

export interface CounterpartOption {
  id: number;
  name: string;
  eik?: string;
  vat_number?: string;
}

interface Props {
  value: number;
  counterparts: CounterpartOption[];
  onChange: (id: number) => void;
  disabled?: boolean;
  allowClear?: boolean;
}

export function CounterpartPicker({
  value,
  counterparts,
  onChange,
  disabled,
  allowClear,
}: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const selected = counterparts.find((c) => c.id === value);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return counterparts;
    return counterparts.filter((c) =>
      `${c.name} ${c.eik ?? ""} ${c.vat_number ?? ""}`.toLowerCase().includes(s)
    );
  }, [counterparts, search]);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: globalThis.MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (open) {
      setSearch("");
      const id = window.setTimeout(() => searchRef.current?.focus(), 0);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const pick = (id: number) => {
    onChange(id);
    setOpen(false);
  };

  return (
    <div className="acct-picker" ref={wrapRef}>
      <div
        className={`acct-picker-trigger${disabled ? " is-disabled" : ""}`}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            setOpen((o) => !o);
          }
        }}
      >
        <span className={`acct-picker-label${selected ? "" : " is-empty"}`}>
          {selected ? selected.name : t("invoices.pick_counterpart")}
        </span>
        {allowClear && selected && !disabled && (
          <button
            type="button"
            className="acct-picker-clear"
            title={t("journal.filter.clear")}
            onClick={(e) => {
              e.stopPropagation();
              onChange(0);
            }}
          >
            ✕
          </button>
        )}
        <span className="acct-picker-caret" aria-hidden>
          ▾
        </span>
      </div>
      {open && !disabled && (
        <div className="acct-picker-panel">
          <input
            ref={searchRef}
            className="input acct-picker-search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("journal.counterpart_search")}
            onClick={(e) => e.stopPropagation()}
          />
          <div className="acct-picker-list" role="listbox">
            {filtered.map((c) => (
              <button
                type="button"
                key={c.id}
                role="option"
                aria-selected={c.id === value}
                className={`acct-picker-option${c.id === value ? " is-active" : ""}`}
                onClick={() => pick(c.id)}
              >
                <span className="acct-picker-name">{c.name}</span>
                <span className="acct-picker-num">
                  {c.vat_number || c.eik || ""}
                </span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="acct-picker-empty">
                {t("journal.no_counterparts")}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
