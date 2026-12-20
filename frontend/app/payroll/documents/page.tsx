"use client";

import { useCallback, useEffect, useState } from "react";
import { RequireAuth } from "../../../components/RequireAuth";
import { useI18n } from "../../../components/I18nProvider";
import { IconButton } from "../../../components/IconButton";
import {
  payroll,
  payrollReports,
  DOC_KINDS,
  DocContext,
  EmployeeDocument,
  PayrollEmployee,
} from "../../../lib/payroll";
import { DocumentForm } from "./DocumentForm";

function Documents() {
  const { t } = useI18n();
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [employeeId, setEmployeeId] = useState("");
  const [context, setContext] = useState<DocContext | null>(null);
  const [docs, setDocs] = useState<EmployeeDocument[]>([]);
  const [error, setError] = useState("");
  const [formKind, setFormKind] = useState<string | null>(null);
  const [editingDoc, setEditingDoc] = useState<EmployeeDocument | null>(null);

  useEffect(() => {
    Promise.all([payroll.employees(), payrollReports.docContext()])
      .then(([emps, ctx]) => {
        setEmployees(emps);
        setContext(ctx);
        if (!employeeId && emps.length > 0) setEmployeeId(String(emps[0].id));
      })
      .catch((err) => setError(String(err)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadDocs = useCallback(async () => {
    if (!employeeId) return;
    try {
      setDocs(await payrollReports.documents(Number(employeeId)));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [employeeId]);

  useEffect(() => {
    loadDocs();
  }, [loadDocs]);

  const employee = employees.find((e) => String(e.id) === employeeId);

  const handleDelete = async (doc: EmployeeDocument) => {
    if (!window.confirm(t("common.confirmDelete"))) return;
    try {
      await payrollReports.deleteDocument(doc.id);
      await loadDocs();
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (formKind && employee && context) {
    return (
      <DocumentForm
        kind={formKind}
        employee={employee}
        context={context}
        editing={editingDoc}
        onClose={() => {
          setFormKind(null);
          setEditingDoc(null);
        }}
        onSaved={async () => {
          setFormKind(null);
          setEditingDoc(null);
          await loadDocs();
        }}
      />
    );
  }

  return (
    <div>
      <div className="page-head">
        <h1 className="page-title">{t("payroll.documents")}</h1>
        <select className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>{e.full_name}</option>
          ))}
        </select>
      </div>
      {error && <div className="error-text">{error}</div>}
      <div className="card" style={{ marginBottom: 16 }}>
        <h3 className="section-title">{t("payroll.doc_new")}</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {DOC_KINDS.map((kind) => (
            <button
              key={kind}
              className="btn"
              onClick={() => {
                setEditingDoc(null);
                setFormKind(kind);
              }}
            >
              {t(`payroll.doc_kind.${kind}`)}
            </button>
          ))}
        </div>
      </div>
      <div className="card">
        <h3 className="section-title">{t("payroll.doc_dossier")}</h3>
        <table className="table">
          <thead>
            <tr>
              <th>{t("payroll.doc_kind_label")}</th>
              <th>{t("payroll.doc_number")}</th>
              <th>{t("payroll.doc_date")}</th>
              <th>{t("common.actions")}</th>
            </tr>
          </thead>
          <tbody>
            {docs.map((doc) => (
              <tr key={doc.id}>
                <td>{t(`payroll.doc_kind.${doc.kind}`)}</td>
                <td>{doc.doc_number}</td>
                <td>{doc.doc_date}</td>
                <td>
                  <div className="icon-actions">
                    <button
                      className="btn btn-sm"
                      onClick={() => {
                        setEditingDoc(doc);
                        setFormKind(doc.kind);
                      }}
                    >
                      {t("payroll.doc_open")}
                    </button>
                    <IconButton icon="delete" title={t("common.delete")} danger onClick={() => handleDelete(doc)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function PayrollDocumentsPage() {
  return (
    <RequireAuth>
      <Documents />
    </RequireAuth>
  );
}
