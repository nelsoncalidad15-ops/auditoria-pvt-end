import { memo, useMemo, useState } from "react";
import { CheckCircle2, ChevronRight, Clock3, Download, Pencil, Play, Search, Trash2 } from "lucide-react";
import { resolveAuditorName } from "../../constants";
import { cn } from "../../lib/utils";
import { Auditor, AuditSession, HistoryPanel, IncompleteAuditListItem } from "../../types";

interface HistoryViewProps {
  auditors?: Auditor[];
  historyPanel: HistoryPanel;
  setHistoryPanel: (panel: HistoryPanel) => void;
  filteredHistory: AuditSession[];
  selectedHistoryAudit: AuditSession | null;
  historyAverageScore: number;
  nonCompliantAudits: number;
  latestHistoryItem: AuditSession | null;
  searchTerm: string;
  setSearchTerm: (value: string) => void;
  onBack: () => void;
  onSelectAudit: (audit: AuditSession) => void;
  onEditAudit: (audit: AuditSession) => void;
  onDownloadPdf: (audit: AuditSession) => void;
  onDeleteAudit: (audit: AuditSession) => void;
  onExportCsv: () => void;
  onSyncData: () => void;
  isSyncing: boolean;
  isHistorySyncConfigured: boolean;
  canManageRecords: boolean;
  isUsingExternalHistory: boolean;
  hasWebhookUrl: boolean;
  hasSheetCsvUrl: boolean;
  totalHistoryCount: number;
  historySyncModeLabel: string;
  localAuditHistoryCount: number;
  lastSyncAt: string | null;
  lastExportedAt: string | null;
  lastSyncMessage: string;
  pendingAudits?: IncompleteAuditListItem[];
  onResumePending?: (audit: IncompleteAuditListItem) => void;
  onDeletePending?: (audit: IncompleteAuditListItem) => void;
}

function getAuditArea(audit: AuditSession) {
  return audit.role || audit.items?.[0]?.category || "General";
}

function getAuditType(audit: AuditSession) {
  const areas = new Set((audit.childAudits || []).map((child) => child.role || child.items?.[0]?.category).filter(Boolean));
  return audit.role === "General" || areas.size > 1 ? "Integral" : "Por área";
}

function getPendingProgress(audit: IncompleteAuditListItem) {
  const isOrders =
    audit.role === "Ordenes" ||
    Boolean(audit.childAudits?.some((child) => child.entityType === "or" || child.role === "Ordenes"));

  if (isOrders && audit._source === "history") {
    const completed = new Set(audit.childAudits?.map((child) => child.orderNumber?.trim() || child.id).filter(Boolean)).size;
    const total = audit.sampleTarget || 30;
    return { total, completed, unit: "OR", percent: Math.min(100, Math.round((completed / total) * 100)) };
  }
  const total = audit._source === "history" && audit.expectedChildCount ? audit.expectedChildCount : audit.items?.length || 0;
  const completed = audit._source === "history" ? audit.childAudits?.length || 0 : audit.items?.filter((item) => item.status).length || 0;
  const unit = audit._source === "history" ? "áreas" : "ítems";
  return { total, completed, unit, percent: total > 0 ? Math.min(100, Math.round((completed / total) * 100)) : 0 };
}

export const HistoryView = memo(function HistoryView({
  auditors,
  filteredHistory,
  searchTerm,
  setSearchTerm,
  onSelectAudit,
  onEditAudit,
  onDownloadPdf,
  onDeleteAudit,
  canManageRecords,
  pendingAudits = [],
  onResumePending,
  onDeletePending,
}: HistoryViewProps) {
  const [activeTab, setActiveTab] = useState<"finished" | "pending">(
    pendingAudits.length > 0 && filteredHistory.length === 0 ? "pending" : "finished"
  );
  const [areaFilter, setAreaFilter] = useState("all");
  const availableAreas = useMemo(() => Array.from(new Set(filteredHistory.map(getAuditArea))).sort(), [filteredHistory]);
  const visibleHistory = useMemo(
    () => filteredHistory.filter((audit) => areaFilter === "all" || getAuditArea(audit) === areaFilter),
    [areaFilter, filteredHistory]
  );

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3">
      {/* Slim Minimalist Header Bar */}
      <header className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/10 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
          <div>
            <h1 className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
              Historial de auditorías
            </h1>
            <p className="text-[11px] font-medium text-slate-400">
              Consultá cerradas o retomá pendientes desde un solo lugar.
            </p>
          </div>
        </div>

        <div className="grid w-full grid-cols-2 rounded-lg border border-slate-200 bg-slate-50 p-1 sm:inline-grid sm:w-auto dark:border-white/10 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => setActiveTab("finished")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold transition",
              activeTab === "finished"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Finalizadas</span>
            <span className="tabular-nums opacity-60">{filteredHistory.length}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("pending")}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-1.5 text-[11px] font-bold transition",
              activeTab === "pending"
                ? "bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white"
                : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
            )}
          >
            <Clock3 className="h-3.5 w-3.5" />
            <span>Pendientes</span>
            <span className={cn("tabular-nums", pendingAudits.length > 0 ? "text-blue-600 dark:text-blue-400" : "opacity-60")}>
              {pendingAudits.length}
            </span>
          </button>
        </div>
      </header>

      {activeTab === "finished" ? (
        <>
          <div className="grid gap-2 rounded-xl border border-slate-200/90 bg-white p-2.5 sm:grid-cols-[1fr_200px] dark:border-white/10 dark:bg-slate-900">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                placeholder="Buscar por nombre, área, OR o sucursal..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
              />
            </div>
            <select
              value={areaFilter}
              onChange={(event) => setAreaFilter(event.target.value)}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
            >
              <option value="all">Todas las áreas</option>
              {availableAreas.map((area) => (
                <option key={area} value={area}>{area}</option>
              ))}
            </select>
          </div>

          <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-white/10 dark:bg-slate-900">
            {visibleHistory.length > 0 ? (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {visibleHistory.map((audit) => {
                  const area = getAuditArea(audit);
                  const deviations = (audit.items || []).filter((item) => item.status === "fail").length;
                  const isOrdersSample = audit.childAudits?.some((child) => child.entityType === "or" || child.role === "Ordenes");
                  const recordedOrders = new Set(audit.childAudits?.map((child) => child.orderNumber?.trim()).filter(Boolean)).size;
                  const isInProgress = Boolean(isOrdersSample && recordedOrders < (audit.sampleTarget || 30));

                  return (
                    <article
                      key={audit.id}
                      className="grid gap-2.5 px-4 py-3 transition hover:bg-slate-50/70 sm:grid-cols-[minmax(0,1fr)_140px_88px_auto] sm:items-center dark:hover:bg-white/[0.02]"
                    >
                      <button type="button" onClick={() => onSelectAudit(audit)} className="min-w-0 text-left">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                            {audit.auditBatchName || area}
                          </p>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                            {getAuditType(audit)}
                          </span>
                          <span
                            className={cn(
                              "rounded px-1.5 py-0.5 text-[10px] font-bold",
                              isInProgress
                                ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                                : "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                            )}
                          >
                            {isInProgress ? "En curso" : "Finalizada"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                          {area}
                          {audit.orderNumber ? ` · OR ${audit.orderNumber}` : ""}
                          {" · "}
                          {audit.location || "Sin sucursal"}
                          {" · "}
                          {resolveAuditorName(audit.auditorId, auditors, "Auditor")}
                        </p>
                      </button>

                      <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        <p className="tabular-nums font-bold text-slate-700 dark:text-slate-200">{audit.date}</p>
                        {isOrdersSample ? (
                          <p className="text-[11px] tabular-nums">{recordedOrders} / {audit.sampleTarget || 30} OR</p>
                        ) : (
                          <p className="truncate text-[11px]">{audit.staffName || "Sin responsable"}</p>
                        )}
                      </div>

                      <div className="flex items-baseline gap-1.5 sm:block">
                        <span
                          className={cn(
                            "text-base font-black tabular-nums",
                            audit.totalScore >= 90 ? "text-emerald-600" : audit.totalScore >= 70 ? "text-amber-600" : "text-rose-600"
                          )}
                        >
                          {audit.totalScore}%
                        </span>
                        <p className="text-[10px] font-semibold text-slate-400">
                          {deviations} desvío{deviations === 1 ? "" : "s"}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-1">
                        {isInProgress && canManageRecords && onResumePending && (
                          <button
                            type="button"
                            onClick={() => onResumePending({ ...audit, _source: "history" })}
                            className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-950 px-2.5 text-[11px] font-bold text-white transition hover:bg-blue-700 dark:bg-white dark:text-slate-950"
                          >
                            <Play className="h-3 w-3" />
                            <span>Continuar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectAudit(audit)}
                          className="inline-flex h-8 items-center gap-0.5 rounded-lg px-2 text-[11px] font-bold text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/10"
                        >
                          Ver <ChevronRight className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          title="Descargar PDF"
                          aria-label="Descargar PDF"
                          onClick={() => onDownloadPdf(audit)}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-white/5"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>
                        {canManageRecords && (
                          <>
                            {!isOrdersSample && (
                              <button
                                type="button"
                                title="Editar"
                                onClick={() => onEditAudit(audit)}
                                className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-white/5"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              title="Eliminar"
                              onClick={() => onDeleteAudit(audit)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>

                      {isOrdersSample && (
                        <div className="col-span-full flex flex-wrap gap-1.5 pt-1">
                          {audit.childAudits
                            ?.filter((child) => child.entityType === "or" || child.role === "Ordenes")
                            .map((child) => (
                              <div
                                key={child.id}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50/70 px-2 py-0.5 text-[11px] dark:border-white/10 dark:bg-white/5"
                              >
                                <span className="font-bold text-slate-700 tabular-nums dark:text-slate-200">
                                  OR {child.orderNumber || "S/N"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onSelectAudit(child)}
                                  className="px-1 font-bold text-blue-600 hover:underline dark:text-blue-400"
                                >
                                  Ver
                                </button>
                                {canManageRecords && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => onEditAudit(child)}
                                      className="px-1 font-semibold text-slate-500 hover:text-slate-900 dark:text-slate-400"
                                    >
                                      Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeleteAudit(child)}
                                      title={`Eliminar OR ${child.orderNumber || ""}`}
                                      className="px-1 font-semibold text-rose-500 hover:text-rose-700"
                                    >
                                      Eliminar
                                    </button>
                                  </>
                                )}
                              </div>
                            ))}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="px-4 py-10 text-center text-xs font-bold text-slate-500">
                No hay auditorías finalizadas con esos filtros.
              </div>
            )}
          </section>
        </>
      ) : (
        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-white/10 dark:bg-slate-900">
          {pendingAudits.length > 0 ? (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {pendingAudits.map((audit) => {
                const progress = getPendingProgress(audit);
                const area = audit.role || audit.items?.[0]?.category || "General";
                return (
                  <article
                    key={audit.id}
                    className="grid gap-3 px-4 py-3.5 hover:bg-slate-50/70 sm:grid-cols-[minmax(0,1fr)_180px_auto] sm:items-center dark:hover:bg-white/[0.02]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="truncate text-sm font-black text-slate-900 dark:text-white">
                          {audit.auditBatchName || "Auditoría sin nombre"}
                        </p>
                        <span
                          className={cn(
                            "rounded px-1.5 py-0.5 text-[10px] font-bold",
                            audit._source === "history"
                              ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                          )}
                        >
                          {audit._source === "history" ? "En Sheets" : "Borrador"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {area} · {audit.location || "Sin sucursal"} · {resolveAuditorName(audit.auditorId, auditors, "Sin asignar")} · {audit.date}
                      </p>
                    </div>

                    <div>
                      <div className="mb-1 flex justify-between text-[11px] font-bold text-slate-500">
                        <span>{progress.completed} / {progress.total} {progress.unit}</span>
                        <span className="tabular-nums">{progress.percent}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-blue-600" style={{ width: `${progress.percent}%` }} />
                      </div>
                    </div>

                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => onResumePending?.(audit)}
                        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-950 px-3.5 text-[11px] font-bold text-white transition hover:bg-blue-700 dark:bg-white dark:text-slate-950"
                      >
                        <Play className="h-3.5 w-3.5" />
                        <span>Retomar</span>
                      </button>
                      {canManageRecords && (
                        <button
                          type="button"
                          title="Eliminar"
                          onClick={() => onDeletePending?.(audit)}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="px-4 py-10 text-center">
              <CheckCircle2 className="mx-auto h-7 w-7 text-emerald-500" />
              <p className="mt-2.5 text-sm font-black text-slate-700 dark:text-slate-200">
                No hay auditorías pendientes
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Todo el trabajo iniciado está cerrado y al día.
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
});
