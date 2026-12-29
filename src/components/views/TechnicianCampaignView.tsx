import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  Eye,
  Hash,
  PauseCircle,
  Pencil,
  Printer,
  Trash2,
  Wrench,
} from "lucide-react";
import { AuditSession } from "../../types";
import { OR_PARTICIPANTS } from "../../constants";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

export interface TechnicianCampaignViewProps {
  staffList: string[];
  selectedStaff: string;
  onSelectStaff: (staffName: string) => void;
  orderNumber?: string;
  onOrderNumberChange?: (value: string) => void;
  onContinue: () => void;
  onBack: () => void;
  technicianAudits: AuditSession[];
  onViewAudit?: (audit: AuditSession) => void;
  onEditAudit?: (audit: AuditSession) => void;
  onDeleteAudit?: (audit: AuditSession) => void;
  onPrintAudit?: (audit: AuditSession) => void;
}

export function TechnicianCampaignView({
  staffList,
  selectedStaff,
  onSelectStaff,
  orderNumber,
  onOrderNumberChange,
  onContinue,
  onBack,
  technicianAudits,
  onViewAudit,
  onEditAudit,
  onDeleteAudit,
  onPrintAudit,
}: TechnicianCampaignViewProps) {
  const [showManualInput, setShowManualInput] = useState(false);
  const [manualName, setManualName] = useState("");

  const availableTechnicians = useMemo(() => {
    const base = staffList.length > 0 ? staffList : Array.from(OR_PARTICIPANTS.tecnico);
    const list = [...base];
    if (selectedStaff?.trim() && !list.includes(selectedStaff.trim())) {
      list.push(selectedStaff.trim());
    }
    return Array.from(new Set(list.map((n) => n.trim()).filter(Boolean)));
  }, [staffList, selectedStaff]);

  const auditsByTech = useMemo(() => {
    const map = new Map<string, AuditSession[]>();
    technicianAudits.forEach((audit) => {
      const name = (audit.staffName || "").trim();
      if (!name) return;
      const list = map.get(name) ?? [];
      list.push(audit);
      map.set(name, list);
    });
    return map;
  }, [technicianAudits]);

  const uniqueAuditedCount = auditsByTech.size;
  const targetCount = Math.max(availableTechnicians.length, uniqueAuditedCount, 1);
  const progressPercent = Math.min(100, Math.round((uniqueAuditedCount / targetCount) * 100));

  const averageScore = technicianAudits.length > 0
    ? Math.round(technicianAudits.reduce((sum, a) => sum + (a.totalScore || 0), 0) / technicianAudits.length)
    : null;
  const totalDeviations = technicianAudits.reduce(
    (sum, a) => sum + (a.items || []).filter((item) => item.status === "fail").length,
    0
  );

  const canContinue = Boolean(selectedStaff?.trim());

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3">
      {/* Slim Status Bar (matching OrdersCampaignView) */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 dark:border-white/10 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
          <h1 className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
            Auditoría de Taller · Técnicos
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-2">
            <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-slate-800">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  progressPercent >= 100 ? "bg-emerald-500" : "bg-blue-600"
                )}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-200">
              {uniqueAuditedCount} / {targetCount} técnicos
            </span>
          </div>

          {technicianAudits.length > 0 && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[11px] font-bold text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300"
            >
              <PauseCircle className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Volver a áreas</span>
            </button>
          )}
        </div>
      </div>

      {/* Main 2-Column Minimalist Workspace */}
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[400px_1fr]">
        {/* LEFT: Select Technician */}
        <section className="rounded-xl border border-slate-200/90 bg-white p-4 dark:border-white/10 dark:bg-slate-900">
          <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-white/5">
            <h2 className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
              <Wrench className="h-3.5 w-3.5 text-blue-600" />
              Seleccionar técnico
            </h2>
            <button
              type="button"
              onClick={() => {
                setShowManualInput((prev) => !prev);
                setManualName("");
              }}
              className="text-[11px] font-bold text-blue-600 hover:underline"
            >
              {showManualInput ? "Cerrar" : "+ Otro"}
            </button>
          </div>

          <div className="space-y-3.5">
            <div className="flex flex-wrap gap-1.5">
              {availableTechnicians.map((name) => {
                const isSelected = selectedStaff === name;
                const techAudits = auditsByTech.get(name) ?? [];
                const latestScore = techAudits[0]?.totalScore;

                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => {
                      onSelectStaff(name);
                      setShowManualInput(false);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
                      isSelected
                        ? "border-blue-600 bg-blue-600 text-white"
                        : techAudits.length > 0
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-800 hover:border-emerald-300 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
                          : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                    )}
                  >
                    {techAudits.length > 0 && <Check className="h-3 w-3 shrink-0" />}
                    <span>{name}</span>
                    {typeof latestScore === "number" && (
                      <span
                        className={cn(
                          "rounded px-1 text-[10px] font-bold tabular-nums",
                          isSelected ? "bg-white/20 text-white" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                        )}
                      >
                        {latestScore}%
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {showManualInput && (
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={manualName}
                  onChange={(e) => setManualName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && manualName.trim()) {
                      e.preventDefault();
                      onSelectStaff(manualName.trim());
                      setShowManualInput(false);
                    }
                  }}
                  placeholder="Nombre del técnico..."
                  className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  disabled={!manualName.trim()}
                  onClick={() => {
                    if (!manualName.trim()) return;
                    onSelectStaff(manualName.trim());
                    setShowManualInput(false);
                  }}
                  className="h-9 rounded-lg bg-slate-900 px-3 text-xs font-bold text-white disabled:opacity-40"
                >
                  Usar
                </button>
              </div>
            )}

            {/* Optional reference OR */}
            <div className="space-y-1">
              <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                <Hash className="h-3 w-3" />
                N° de OR de referencia <span className="font-normal normal-case text-slate-400">(opcional)</span>
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={10}
                value={orderNumber || ""}
                onChange={(e) => onOrderNumberChange?.(e.target.value.replace(/\D/g, ""))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && canContinue) {
                    e.preventDefault();
                    onContinue();
                  }
                }}
                placeholder="Ej: 5442607"
                autoComplete="off"
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-bold tracking-wider text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="pt-1">
              <Button
                size="md"
                className="h-10 w-full rounded-lg text-xs font-bold tracking-wide"
                disabled={!canContinue}
                onClick={onContinue}
              >
                <span>Comenzar auditoría</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
              {!canContinue && (
                <p className="mt-1.5 text-center text-[11px] font-medium text-slate-400">
                  Elegí un técnico para comenzar
                </p>
              )}
            </div>
          </div>
        </section>

        {/* RIGHT: Audited Technicians List */}
        <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-white/10 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-white/5">
            <div className="flex items-center gap-2">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                Evaluaciones de Taller
              </h2>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums dark:bg-white/10 dark:text-slate-300">
                {technicianAudits.length}
              </span>
            </div>

            {technicianAudits.length > 0 && (
              <div className="flex items-center gap-3 text-[11px] font-bold">
                <span className="text-slate-500">
                  Prom:{" "}
                  <span
                    className={cn(
                      (averageScore || 0) >= 90
                        ? "text-emerald-600"
                        : (averageScore || 0) >= 70
                          ? "text-amber-600"
                          : "text-rose-600"
                    )}
                  >
                    {averageScore}%
                  </span>
                </span>
                <span className="text-slate-300">|</span>
                <span className="text-slate-500">
                  Desvíos:{" "}
                  <span className={totalDeviations > 0 ? "text-rose-600" : "text-emerald-600"}>
                    {totalDeviations}
                  </span>
                </span>
              </div>
            )}
          </div>

          {technicianAudits.length === 0 ? (
            <div className="px-4 py-12 text-center">
              <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                Todavía no hay técnicos auditados en este ciclo.
              </p>
              <p className="mt-1 text-[11px] text-slate-400">
                Elegí un técnico a la izquierda y tocá “Comenzar auditoría”.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-white/5">
              {technicianAudits.map((audit) => {
                const deviations = (audit.items || []).filter((item) => item.status === "fail").length;
                return (
                  <div
                    key={audit.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 transition hover:bg-slate-50/70 dark:hover:bg-white/[0.02]"
                  >
                    <button
                      type="button"
                      onClick={() => onViewAudit?.(audit)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span className="truncate text-xs font-black text-slate-900 dark:text-white">
                        {audit.staffName || "Técnico"}
                      </span>
                      <span
                        className={cn(
                          "rounded px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                          audit.totalScore >= 90
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                            : audit.totalScore >= 70
                              ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                              : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                        )}
                      >
                        {audit.totalScore}%
                      </span>
                      <span className="hidden truncate text-[11px] font-medium text-slate-400 sm:inline">
                        {audit.orderNumber ? `OR ${audit.orderNumber} · ` : ""}
                        {audit.date} · {deviations > 0 ? `${deviations} desvío${deviations === 1 ? "" : "s"}` : "Sin desvíos"}
                      </span>
                    </button>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onViewAudit?.(audit)}
                        title="Ver detalle"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-blue-600 dark:hover:bg-slate-800"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditAudit?.(audit)}
                        title="Editar"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-amber-600 dark:hover:bg-slate-800"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onPrintAudit?.(audit)}
                        title="Descargar PDF"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-slate-900 dark:hover:bg-slate-800"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                      {onDeleteAudit && (
                        <button
                          type="button"
                          onClick={() => onDeleteAudit(audit)}
                          title="Eliminar evaluación"
                          className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
