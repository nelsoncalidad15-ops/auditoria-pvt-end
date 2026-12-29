import { ClipboardCheck, MapPin, Play, Trash2, User } from "lucide-react";
import { resolveAuditorName } from "../../constants";
import { cn } from "../../lib/utils";
import { Auditor, IncompleteAuditListItem } from "../../types";

interface ContinueAuditsViewProps {
  audits: IncompleteAuditListItem[];
  auditors?: Auditor[];
  onResume: (audit: IncompleteAuditListItem) => void;
  onDelete: (audit: IncompleteAuditListItem) => void;
}

function formatAuditProgress(audit: IncompleteAuditListItem) {
  const isFromHistory = audit._source === "history";
  const isOrders =
    audit.role === "Ordenes" ||
    Boolean(audit.childAudits?.some((child) => child.entityType === "or" || child.role === "Ordenes"));

  const totalItems = isFromHistory
    ? (isOrders ? (audit.sampleTarget || audit.expectedChildCount || 30) : (audit.expectedChildCount || 0))
    : (audit.items?.length || 0);

  const completedItems = isFromHistory && audit.childAudits?.length
    ? (isOrders
      ? new Set(audit.childAudits.map((c) => c.orderNumber?.trim() || c.id)).size
      : audit.childAudits.length)
    : (audit.items?.filter((item) => item.status).length || 0);

  const progressPercent = totalItems > 0
    ? Math.min(100, Math.round((completedItems / totalItems) * 100))
    : 0;

  const unitLabel = isFromHistory
    ? (isOrders ? "OR" : "áreas")
    : "ítems";

  return {
    totalItems,
    completedItems,
    progressPercent,
    isFromHistory,
    isOrders,
    unitLabel,
    badgeLabel: isFromHistory ? "En Sheets" : "Borrador local",
    scoreLabel: `${progressPercent}%`,
  };
}

export function ContinueAuditsView({ audits, auditors, onResume, onDelete }: ContinueAuditsViewProps) {
  const averageCoverage = audits.length > 0
    ? Math.round(audits.reduce((acc, audit) => acc + formatAuditProgress(audit).progressPercent, 0) / audits.length)
    : 0;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3 pt-2">
      {/* Slim Header Bar (aligned with OrdersCampaignView) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-3 dark:border-white/10 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
          <div>
            <h1 className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
              Auditorías pendientes
            </h1>
            <p className="text-[11px] font-medium text-slate-400">
              Retomá procesos abiertos en Sheets o borradores sin cerrar.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-bold">
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
            {audits.length} {audits.length === 1 ? "pendiente" : "pendientes"}
          </span>
          {audits.length > 0 && (
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 tabular-nums dark:bg-blue-500/15 dark:text-blue-300">
              Avance prom. {averageCoverage}%
            </span>
          )}
        </div>
      </div>

      {audits.length > 0 ? (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {audits.map((audit) => {
            const progress = formatAuditProgress(audit);
            const displayRole = audit.role || audit.items?.[0]?.category || "General";
            const auditorName = resolveAuditorName(audit.auditorId, auditors, "Sin asignar");

            return (
              <article
                key={`draft-card-${audit.id}`}
                role="button"
                tabIndex={0}
                onClick={() => onResume(audit)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    onResume(audit);
                  }
                }}
                className="group flex flex-col justify-between gap-3 rounded-xl border border-slate-200/90 bg-white p-4 text-left transition hover:border-blue-400 hover:shadow-sm dark:border-white/10 dark:bg-slate-900"
              >
                {/* Top Row: Title + Actions */}
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold",
                          progress.isFromHistory
                            ? "bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                            : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
                        )}
                      >
                        {progress.badgeLabel}
                      </span>
                      <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                        {audit.date}
                      </span>
                    </div>
                    <h2 className="mt-1.5 text-sm font-black leading-snug text-slate-900 break-words dark:text-white">
                      {audit.auditBatchName || "Auditoría sin nombre"}
                    </h2>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        onDelete(audit);
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                      title="Eliminar auditoría"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                    <span
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-slate-900 px-2.5 text-[11px] font-bold text-white transition group-hover:bg-blue-600 dark:bg-white dark:text-slate-900 dark:group-hover:bg-blue-500 dark:group-hover:text-white"
                    >
                      <Play className="h-3 w-3" />
                      <span>Retomar</span>
                    </span>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-slate-500">
                      {progress.completedItems} / {progress.totalItems} {progress.unitLabel}
                    </span>
                    <span
                      className={cn(
                        "font-black tabular-nums",
                        progress.progressPercent < 33
                          ? "text-rose-600"
                          : progress.progressPercent < 70
                            ? "text-amber-600"
                            : "text-emerald-600"
                      )}
                    >
                      {progress.scoreLabel}
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      style={{ width: `${progress.progressPercent}%` }}
                      className={cn(
                        "h-full rounded-full transition-all",
                        progress.progressPercent < 33
                          ? "bg-rose-500"
                          : progress.progressPercent < 70
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      )}
                    />
                  </div>
                </div>

                {/* Compact Meta Footer */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-100 pt-2.5 text-[11px] font-medium text-slate-500 dark:border-white/5 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <User className="h-3 w-3 text-slate-400" />
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{auditorName}</span>
                  </span>
                  {audit.location && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-slate-400" />
                      <span>{audit.location}</span>
                    </span>
                  )}
                  <span className="ml-auto rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-white/10 dark:text-slate-300">
                    {displayRole}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white px-6 py-10 text-center dark:border-white/10 dark:bg-slate-900">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-400 dark:bg-slate-800">
            <ClipboardCheck className="h-5 w-5" />
          </div>
          <p className="mt-3 text-sm font-black text-slate-700 dark:text-slate-200">
            No hay auditorías pendientes
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Todas las auditorías en Sheets están cerradas o al día.
          </p>
        </div>
      )}
    </div>
  );
}
