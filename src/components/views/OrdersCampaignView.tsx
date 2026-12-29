import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  FileDown,
  Flag,
  Hash,
  PauseCircle,
  Pencil,
  Plus,
  Printer,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { AuditSession, OrAuditParticipants } from "../../types";
import { OR_PARTICIPANTS } from "../../constants";
import { cn } from "../../lib/utils";
import { Button } from "../ui/Button";

export interface OrdersCampaignViewProps {
  staffList: string[];
  selectedStaff: string;
  onSelectStaff: (staffName: string) => void;
  participants?: Partial<OrAuditParticipants>;
  onParticipantChange?: (field: keyof OrAuditParticipants, value: string) => void;
  participantOptions?: Partial<Record<keyof OrAuditParticipants, readonly string[]>>;
  orderNumber?: string;
  onOrderNumberChange?: (value: string) => void;
  onContinue: () => void;
  staffProgress?: { advisorName: string; sampledCount: number }[];
  sampleTarget?: number;
  selectedStaffNames?: string[];
  onSampleTargetChange?: (value: number) => void;
  onSelectedStaffNamesChange?: (names: string[]) => void;
  orderAudits?: AuditSession[];
  onViewOrderAudit?: (audit: AuditSession) => void;
  onEditOrderAudit?: (audit: AuditSession) => void;
  onDeleteOrderAudit?: (audit: AuditSession) => void;
  onPrintOrderAudit?: (audit: AuditSession) => void;
  onReassignOrderAdvisor?: (audit: AuditSession, newAdvisor: string) => void;
  onSaveOrdersCampaign?: () => void;
  onFinishOrdersCampaign?: () => void;
  onPrintOrdersCampaign?: () => void;
}

export function OrdersCampaignView({
  staffList,
  selectedStaff,
  onSelectStaff,
  participants,
  onParticipantChange,
  participantOptions,
  orderNumber,
  onOrderNumberChange,
  onContinue,
  staffProgress,
  sampleTarget = 30,
  selectedStaffNames = [],
  onSampleTargetChange,
  onSelectedStaffNamesChange,
  orderAudits = [],
  onViewOrderAudit,
  onEditOrderAudit,
  onDeleteOrderAudit,
  onPrintOrderAudit,
  onReassignOrderAdvisor,
  onSaveOrdersCampaign,
  onFinishOrdersCampaign,
  onPrintOrdersCampaign,
}: OrdersCampaignViewProps) {
  const [isCampaignEditing, setIsCampaignEditing] = useState(
    selectedStaffNames.length === 0 && orderAudits.length === 0
  );
  const [newCampaignAdvisor, setNewCampaignAdvisor] = useState("");
  const [showManualAdvisor, setShowManualAdvisor] = useState(false);
  const [manualAdvisorInput, setManualAdvisorInput] = useState("");
  const [reassignModalAudit, setReassignModalAudit] = useState<AuditSession | null>(null);
  const [reassignModalAdvisor, setReassignModalAdvisor] = useState("");

  const getParticipantOptions = (field: keyof OrAuditParticipants) => {
    const list = participantOptions?.[field]?.length ? participantOptions[field] : OR_PARTICIPANTS[field];
    const configured = (list || []).map((name) => name.trim()).filter(Boolean);
    const selected = participants?.[field]?.trim();
    return selected && !configured.includes(selected) ? [...configured, selected] : configured;
  };

  // Campaign advisors: strictly respect selectedStaffNames when configured.
  const suggestedAdvisors = useMemo(() => {
    const base = staffList.length > 0 ? staffList : Array.from(OR_PARTICIPANTS.asesorServicio);
    return Array.from(new Set(base.map((n) => n.trim()).filter(Boolean)));
  }, [staffList]);

  const campaignAdvisors = useMemo(() => {
    const base = selectedStaffNames.length > 0 ? selectedStaffNames : suggestedAdvisors;
    const active = selectedStaff?.trim();
    const list = [...base];
    if (active && !list.includes(active)) {
      list.push(active);
    }
    return Array.from(new Set(list.map((n) => n.trim()).filter(Boolean)));
  }, [selectedStaffNames, suggestedAdvisors, selectedStaff]);

  const activeAdvisor = (selectedStaff || participants?.asesorServicio || "").trim();

  // Keep selectedStaff and participants.asesorServicio synchronized
  const selectAdvisor = (name: string) => {
    onSelectStaff(name);
    onParticipantChange?.("asesorServicio", name);
  };

  useEffect(() => {
    if (!isCampaignEditing && !activeAdvisor && campaignAdvisors.length > 0) {
      selectAdvisor(campaignAdvisors[0]);
    }
  }, [isCampaignEditing, activeAdvisor, campaignAdvisors]);

  const orderAuditsByAdvisor = useMemo(() => {
    const groups = new Map<string, AuditSession[]>();
    orderAudits.forEach((audit) => {
      const advisor = audit.staffName?.trim() || audit.participants?.asesorServicio?.trim() || "Sin asesor";
      const current = groups.get(advisor) ?? [];
      current.push(audit);
      groups.set(advisor, current);
    });

    return Array.from(groups.entries())
      .map(([advisor, audits]) => [
        advisor,
        [...audits].sort((a, b) => `${b.date}-${b.id}`.localeCompare(`${a.date}-${a.id}`)),
      ] as const)
      .sort(([a], [b]) => a.localeCompare(b));
  }, [orderAudits]);

  const hasValidOrderNumber = Boolean(orderNumber && /^\d{2,10}$/.test(orderNumber.trim()));
  const isCampaignComplete = orderAudits.length >= sampleTarget;
  const campaignProgress = Math.min(100, Math.round((orderAudits.length / Math.max(sampleTarget, 1)) * 100));
  const isDuplicateOrder =
    Boolean(orderNumber?.trim()) &&
    orderAudits.some((audit) => audit.orderNumber?.trim() === orderNumber?.trim());

  const campaignAverage = orderAudits.length > 0
    ? Math.round(orderAudits.reduce((total, audit) => total + audit.totalScore, 0) / orderAudits.length)
    : null;
  const campaignDeviationCount = orderAudits.reduce(
    (total, audit) => total + audit.items.filter((item) => item.status === "fail").length,
    0
  );

  const hasRequiredParticipants = Boolean(
    activeAdvisor &&
    participants?.tecnico?.trim() &&
    participants?.controller?.trim() &&
    participants?.repuestos?.trim()
  );

  const canContinue = hasValidOrderNumber && hasRequiredParticipants && !isDuplicateOrder;

  const missingFieldHint = !hasValidOrderNumber
    ? "Ingresá el número de OR"
    : isDuplicateOrder
      ? "Esta OR ya fue auditada en este ciclo"
      : !activeAdvisor
        ? "Seleccioná el asesor"
        : !participants?.tecnico?.trim()
          ? "Elegí el técnico"
          : !participants?.controller?.trim()
            ? "Elegí el controller"
            : !participants?.repuestos?.trim()
              ? "Elegí repuestos"
              : "";

  const toggleCampaignStaff = (name: string) => {
    const next = selectedStaffNames.includes(name)
      ? selectedStaffNames.filter((item) => item !== name)
      : [...selectedStaffNames, name];
    onSelectedStaffNamesChange?.(next);
    if (activeAdvisor === name && !next.includes(name)) {
      selectAdvisor(next[0] || "");
    }
  };

  const addCustomCampaignAdvisor = () => {
    const clean = newCampaignAdvisor.trim();
    if (!clean) return;
    if (!selectedStaffNames.includes(clean)) {
      onSelectedStaffNamesChange?.([...selectedStaffNames, clean]);
    }
    selectAdvisor(clean);
    setNewCampaignAdvisor("");
  };

  const finishCampaignSetup = () => {
    if (selectedStaffNames.length === 0) return;
    if (!selectedStaffNames.includes(activeAdvisor)) {
      selectAdvisor(selectedStaffNames[0]);
    }
    setIsCampaignEditing(false);
  };

  const getAdvisorCount = (name: string) =>
    staffProgress?.find((entry) => entry.advisorName === name)?.sampledCount ??
    orderAudits.filter((a) => (a.staffName || a.participants?.asesorServicio) === name).length;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-3">
      {/* Slim Campaign Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 dark:border-white/10 dark:bg-slate-900">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" />
            <h1 className="text-sm font-black tracking-tight text-slate-900 dark:text-white">
              Auditoría de Órdenes (OR)
            </h1>
          </div>
          {!isCampaignEditing && selectedStaffNames.length > 0 && (
            <span className="hidden truncate text-xs font-medium text-slate-400 md:inline">
              · {selectedStaffNames.join(", ")}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Progress indicator */}
          <div className="flex items-center gap-2">
            <div className="hidden h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 sm:block dark:bg-slate-800">
              <div
                className={cn(
                  "h-full rounded-full transition-all",
                  isCampaignComplete ? "bg-emerald-500" : "bg-blue-600"
                )}
                style={{ width: `${campaignProgress}%` }}
              />
            </div>
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-[11px] font-bold tabular-nums",
                isCampaignComplete
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400"
                  : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200"
              )}
            >
              {orderAudits.length} / {sampleTarget} OR
            </span>
          </div>

          {!isCampaignEditing && (
            <button
              type="button"
              onClick={() => setIsCampaignEditing(true)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300 dark:hover:bg-white/5"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Configurar</span>
            </button>
          )}

          {!isCampaignEditing && orderAudits.length > 0 && (
            <>
              <button
                type="button"
                onClick={onPrintOrdersCampaign}
                title="Descargar informe PDF de la campaña"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 text-[11px] font-bold text-slate-600 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-white/10 dark:text-slate-300"
              >
                <FileDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">PDF</span>
              </button>
              <button
                type="button"
                onClick={isCampaignComplete ? onFinishOrdersCampaign : onSaveOrdersCampaign}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-[11px] font-bold transition",
                  isCampaignComplete
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-white/10 dark:text-slate-300"
                )}
              >
                {isCampaignComplete ? (
                  <>
                    <Flag className="h-3.5 w-3.5" />
                    <span>Finalizar</span>
                  </>
                ) : (
                  <>
                    <PauseCircle className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Pausar</span>
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Campaign Setup Panel (Compact & Centered) */}
      {isCampaignEditing ? (
        <section className="mx-auto max-w-xl rounded-xl border border-slate-200/90 bg-white p-5 dark:border-white/10 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-black text-slate-900 dark:text-white">
                Configurar campaña de OR
              </h2>
              <p className="text-xs text-slate-500">
                Definí cuántas OR vas a auditar y qué asesores participan.
              </p>
            </div>
            {(selectedStaffNames.length > 0 || orderAudits.length > 0) && (
              <button
                type="button"
                onClick={() => setIsCampaignEditing(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Cerrar configuración"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="space-y-4">
            {/* Target count */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Objetivo de OR
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  aria-label="Cantidad de OR a auditar"
                  type="number"
                  min={1}
                  max={1000}
                  value={sampleTarget}
                  onChange={(e) => onSampleTargetChange?.(Math.max(1, Number(e.target.value) || 1))}
                  className="h-9 w-24 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                />
                <div className="flex gap-1.5">
                  {[10, 15, 21, 30].map((target) => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => onSampleTargetChange?.(target)}
                      className={cn(
                        "h-9 rounded-lg border px-3 text-xs font-bold transition",
                        sampleTarget === target
                          ? "border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300"
                          : "border-slate-200 text-slate-600 hover:border-slate-300 dark:border-white/10 dark:text-slate-300"
                      )}
                    >
                      {target}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Advisors selection */}
            <div className="space-y-2">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Asesores incluidos ({selectedStaffNames.length})
              </label>
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set([...suggestedAdvisors, ...selectedStaffNames])).map((name) => {
                  const isSelected = selectedStaffNames.includes(name);
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => toggleCampaignStaff(name)}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
                        isSelected
                          ? "border-blue-600 bg-blue-600 text-white"
                          : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-300"
                      )}
                    >
                      {isSelected ? <Check className="h-3 w-3" /> : <Plus className="h-3 w-3 opacity-50" />}
                      {name}
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  value={newCampaignAdvisor}
                  onChange={(e) => setNewCampaignAdvisor(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      addCustomCampaignAdvisor();
                    }
                  }}
                  placeholder="Agregar otro asesor..."
                  className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                />
                <button
                  type="button"
                  onClick={addCustomCampaignAdvisor}
                  disabled={!newCampaignAdvisor.trim()}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-50 disabled:opacity-40 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                >
                  Agregar
                </button>
              </div>
            </div>

            <div className="pt-1">
              <Button
                className="h-10 w-full rounded-lg text-xs font-bold"
                disabled={selectedStaffNames.length === 0}
                onClick={finishCampaignSetup}
              >
                Guardar y continuar
              </Button>
            </div>
          </div>
        </section>
      ) : (
        /* Main 2-Column Minimalist Workspace */
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[400px_1fr]">
          {/* LEFT: Nueva OR Form (Primary Action, compact above the fold) */}
          <section className="rounded-xl border border-slate-200/90 bg-white p-4 dark:border-white/10 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5 dark:border-white/5">
              <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                {isCampaignComplete ? "Objetivo cumplido" : "Nueva OR"}
              </h2>
              <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                {isCampaignComplete
                  ? `${orderAudits.length} de ${sampleTarget}`
                  : `OR #${orderAudits.length + 1} de ${sampleTarget}`}
              </span>
            </div>

            {isCampaignComplete ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-500/20 dark:bg-emerald-500/10">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <p className="text-xs font-medium leading-relaxed text-emerald-800 dark:text-emerald-200">
                    Ya auditaste las <strong>{sampleTarget} OR</strong> previstas. Podés finalizar la campaña, descargar el PDF o ampliar el objetivo.
                  </p>
                </div>
                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={onFinishOrdersCampaign}
                    className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 text-xs font-bold text-white transition hover:bg-emerald-700"
                  >
                    <Flag className="h-3.5 w-3.5" />
                    Finalizar campaña
                  </button>
                  <button
                    type="button"
                    onClick={onPrintOrdersCampaign}
                    className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-white/10 dark:text-slate-200"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    Descargar informe PDF
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsCampaignEditing(true)}
                    className="inline-flex h-8 w-full items-center justify-center text-[11px] font-semibold text-slate-500 hover:text-slate-800"
                  >
                    Ampliar objetivo de OR
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3.5">
                {/* 1. Número de OR */}
                <div className="space-y-1">
                  <label className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    <Hash className="h-3 w-3" />
                    Número de OR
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
                    className={cn(
                      "h-10 w-full rounded-lg border px-3 text-sm font-black tracking-wider outline-none transition",
                      isDuplicateOrder
                        ? "border-rose-400 bg-rose-50/50 text-rose-700 focus:border-rose-500"
                        : "border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    )}
                  />
                  {isDuplicateOrder && (
                    <p className="text-[11px] font-semibold text-rose-600">
                      Esta OR ya está cargada en el ciclo. Podés abrirla desde el listado.
                    </p>
                  )}
                </div>

                {/* 2. Asesor de servicio (Single clean pill selector) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Asesor de servicio
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setShowManualAdvisor((prev) => !prev);
                        setManualAdvisorInput("");
                      }}
                      className="text-[10px] font-bold text-blue-600 hover:underline"
                    >
                      {showManualAdvisor ? "Cerrar" : "+ Otro"}
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {campaignAdvisors.map((name) => {
                      const isSelected = activeAdvisor === name;
                      const count = getAdvisorCount(name);
                      return (
                        <button
                          key={name}
                          type="button"
                          onClick={() => {
                            selectAdvisor(name);
                            setShowManualAdvisor(false);
                          }}
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
                            isSelected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                          )}
                        >
                          <span>{name}</span>
                          <span
                            className={cn(
                              "rounded px-1 text-[10px] font-bold tabular-nums",
                              isSelected ? "bg-white/20 text-white" : "bg-slate-200/70 text-slate-500 dark:bg-white/10 dark:text-slate-400"
                            )}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {showManualAdvisor && (
                    <div className="flex gap-1.5 pt-1">
                      <input
                        type="text"
                        value={manualAdvisorInput}
                        onChange={(e) => setManualAdvisorInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && manualAdvisorInput.trim()) {
                            e.preventDefault();
                            selectAdvisor(manualAdvisorInput.trim());
                            setShowManualAdvisor(false);
                          }
                        }}
                        placeholder="Nombre del asesor..."
                        className="h-8 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-slate-800 dark:text-white"
                      />
                      <button
                        type="button"
                        disabled={!manualAdvisorInput.trim()}
                        onClick={() => {
                          if (!manualAdvisorInput.trim()) return;
                          selectAdvisor(manualAdvisorInput.trim());
                          setShowManualAdvisor(false);
                        }}
                        className="h-8 rounded-lg bg-slate-900 px-3 text-[11px] font-bold text-white disabled:opacity-40"
                      >
                        Usar
                      </button>
                    </div>
                  )}
                </div>

                {/* 3. Participantes (Responsive 1-col mobile, 2x2 desktop) */}
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Técnico
                    </label>
                    <select
                      value={participants?.tecnico || ""}
                      onChange={(e) => onParticipantChange?.("tecnico", e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Elegir...</option>
                      {getParticipantOptions("tecnico").map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Controller
                    </label>
                    <select
                      value={participants?.controller || ""}
                      onChange={(e) => onParticipantChange?.("controller", e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Elegir...</option>
                      {getParticipantOptions("controller").map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Repuestos
                    </label>
                    <select
                      value={participants?.repuestos || ""}
                      onChange={(e) => onParticipantChange?.("repuestos", e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Elegir...</option>
                      {getParticipantOptions("repuestos").map((name) => (
                        <option key={name} value={name}>{name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Lavador <span className="font-normal normal-case text-slate-400">(opc.)</span>
                    </label>
                    <select
                      value={participants?.lavador || ""}
                      onChange={(e) => onParticipantChange?.("lavador", e.target.value)}
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
                    >
                      <option value="">Sin lavado</option>
                      {getParticipantOptions("lavador")
                        .filter((name) => name.toLowerCase() !== "sin lavado")
                        .map((name) => (
                          <option key={name} value={name}>{name}</option>
                        ))}
                    </select>
                  </div>
                </div>

                {/* 4. CTA */}
                <div className="pt-1">
                  <Button
                    size="md"
                    className="h-10 w-full rounded-lg text-xs font-bold tracking-wide"
                    disabled={!canContinue}
                    onClick={onContinue}
                  >
                    <span>Comenzar OR</span>
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                  {!canContinue && missingFieldHint && (
                    <p className="mt-1.5 text-center text-[11px] font-medium text-slate-400">
                      {missingFieldHint}
                    </p>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* RIGHT: OR Auditadas List (Compact, Scannable) */}
          <section className="overflow-hidden rounded-xl border border-slate-200/90 bg-white dark:border-white/10 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2.5 dark:border-white/5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xs font-black uppercase tracking-wider text-slate-800 dark:text-white">
                  OR auditadas
                </h2>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 tabular-nums dark:bg-white/10 dark:text-slate-300">
                  {orderAudits.length}
                </span>
              </div>

              {orderAudits.length > 0 && (
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="text-slate-500">
                    Prom:{" "}
                    <span
                      className={cn(
                        (campaignAverage || 0) >= 90
                          ? "text-emerald-600"
                          : (campaignAverage || 0) >= 70
                            ? "text-amber-600"
                            : "text-rose-600"
                      )}
                    >
                      {campaignAverage}%
                    </span>
                  </span>
                  <span className="text-slate-300">|</span>
                  <span className="text-slate-500">
                    Desvíos:{" "}
                    <span className={campaignDeviationCount > 0 ? "text-rose-600" : "text-emerald-600"}>
                      {campaignDeviationCount}
                    </span>
                  </span>
                </div>
              )}
            </div>

            {orderAuditsByAdvisor.length === 0 ? (
              <div className="px-4 py-12 text-center">
                <p className="text-xs font-bold text-slate-600 dark:text-slate-300">
                  Todavía no hay OR cargadas en este ciclo.
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Completá los datos a la izquierda y tocá "Comenzar OR".
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-white/5">
                {orderAuditsByAdvisor.map(([advisor, audits]) => (
                  <div key={advisor} className="px-4 py-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        {advisor}
                      </span>
                      <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                        {audits.length} OR
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      {audits.map((audit) => {
                        const deviations = audit.items.filter((item) => item.status === "fail").length;
                        return (
                          <div
                            key={audit.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2 transition hover:border-slate-200 hover:bg-slate-50 dark:border-white/5 dark:bg-white/[0.03]"
                          >
                            <button
                              type="button"
                              onClick={() => onViewOrderAudit?.(audit)}
                              className="flex min-w-0 flex-1 items-center gap-3 text-left"
                            >
                              <span className="text-xs font-black text-slate-900 tabular-nums dark:text-white">
                                OR {audit.orderNumber || "S/N"}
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
                                {audit.date} · {deviations > 0 ? `${deviations} desvío${deviations === 1 ? "" : "s"}` : "Sin desvíos"}
                              </span>
                            </button>

                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                type="button"
                                onClick={() => onViewOrderAudit?.(audit)}
                                title="Ver detalle"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-blue-600 dark:hover:bg-slate-800"
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setReassignModalAudit(audit);
                                  setReassignModalAdvisor(audit.staffName || audit.participants?.asesorServicio || "");
                                }}
                                title="Cambiar asesor"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-blue-600 dark:hover:bg-slate-800"
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditOrderAudit?.(audit)}
                                title="Editar OR"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-amber-600 dark:hover:bg-slate-800"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onPrintOrderAudit?.(audit)}
                                title="Descargar PDF"
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-slate-500 transition hover:bg-white hover:text-slate-900 dark:hover:bg-slate-800"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>
                              {onDeleteOrderAudit && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteOrderAudit(audit)}
                                  title="Eliminar OR"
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
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Reassign Advisor Modal */}
      {reassignModalAudit && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
          <div
            onClick={() => setReassignModalAudit(null)}
            className="absolute inset-0 bg-slate-950/60 backdrop-blur-xs"
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-white">
                  Cambiar asesor
                </h3>
                <p className="text-xs text-slate-400">
                  OR #{reassignModalAudit.orderNumber || "Sin número"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReassignModalAudit(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {campaignAdvisors.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setReassignModalAdvisor(name)}
                    className={cn(
                      "rounded-lg border px-2.5 py-1.5 text-xs font-bold transition",
                      reassignModalAdvisor === name
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                    )}
                  >
                    {name}
                  </button>
                ))}
              </div>

              <input
                type="text"
                value={reassignModalAdvisor}
                onChange={(e) => setReassignModalAdvisor(e.target.value)}
                placeholder="O escribir otro nombre..."
                className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-900 outline-none focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white"
              />

              <div className="flex gap-2 pt-1">
                <Button
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  onClick={() => setReassignModalAudit(null)}
                >
                  Cancelar
                </Button>
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={() => {
                    const clean = reassignModalAdvisor.trim();
                    if (!clean) return;
                    onReassignOrderAdvisor?.(reassignModalAudit, clean);
                    setReassignModalAudit(null);
                  }}
                >
                  Guardar
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

