import { 
  Save, 
  ChevronDown,
  FileCheck,
  Layout,
  CheckCircle2,
  XCircle,
  MinusCircle,
  PackageCheck,
  Pencil
} from "lucide-react";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { cn } from "../../lib/utils";
import { AuditSession, AuditTemplateItem, CalculatedItemResult, ProcessResult, Role, OrAuditParticipants } from "../../types";
import { CAMPAIGN_ROLE_LABELS, calculateRoleScores } from "../../services/or-audit";
import { AuditItemRow } from "../audit/AuditItemRow";
import { EditSessionMetadataModal } from "../modals/EditSessionMetadataModal";

interface AuditSessionViewProps {
  session: Partial<AuditSession>;
  selectedRole: Role | null;
  isOrdersAudit: boolean;
  isServiceAdvisorAudit: boolean;
  isTechnicianAudit: boolean;
  isPreDeliveryAudit: boolean;
  isGlobalAudit: boolean;
  visibleAuditItems: AuditTemplateItem[];
  calculationResultsByItemId: Record<string, CalculatedItemResult>;
  processResults: ProcessResult[];
  activeAuditBlock: string | null;
  setActiveAuditBlock: React.Dispatch<React.SetStateAction<string | null>>;
  availableBlocks: string[];
  isQuickAuditMode: boolean;
  setIsQuickAuditMode: React.Dispatch<React.SetStateAction<boolean>>;
  draftSaveState: "idle" | "saving" | "saved";
  draftSaveStateLabel: string;
  preDeliverySection: "general" | "legajos";
  setPreDeliverySection: React.Dispatch<React.SetStateAction<"general" | "legajos">>;
  activePreDeliveryLegajoCard: any;
  activePreDeliveryLegajoItems: AuditTemplateItem[];
  activePreDeliveryLegajoName: string;
  auditedFileNames: string[];
  activeAuditItemId: string | null;
  focusedAuditItemId: string | null;
  activeAuditItemIndex: number;
  activeAuditItem: AuditTemplateItem | null;
  activeAuditSessionItem: any;
  observationSuggestions: string[];
  isAuditChecklistCompleted: boolean;
  failItemsWithoutCommentCount: number;
  requiredPendingCount: number;
  optionalPendingCount: number;
  isSubmitDisabled: boolean;
  isSendingToSheet: boolean;
  setSession: React.Dispatch<React.SetStateAction<Partial<AuditSession>>>;
  focusAuditItem: (item: AuditTemplateItem) => void;
  toggleItemStatus: (question: string, status: "pass" | "fail" | "na" | null) => void;
  updateItemComment: (question: string, comment: string) => void;
  updateItemPhoto: (question: string, photoUrl: string) => void;
  handleAuditSubmit: (mode: "continue" | "finish") => void;
  getAuditItemStatusLabel: (status?: string | null) => string;
  formatPreDeliveryLegajoQuestion: (question: string) => string;
  currentStaffAuditCount?: number;
  completedOrderCount?: number;
  recentStaffAudits?: any[];
  onOpenPhysicalStockControl?: () => void;
  participantOptions?: Record<keyof OrAuditParticipants, string[]>;
  onStaffChange?: (newStaff: string) => void;
}

export function AuditSessionView({
  session,
  selectedRole,
  isOrdersAudit,
  isServiceAdvisorAudit,
  isTechnicianAudit,
  isPreDeliveryAudit,
  isGlobalAudit,
  visibleAuditItems,
  calculationResultsByItemId,
  processResults,
  activeAuditBlock,
  setActiveAuditBlock,
  availableBlocks,
  isQuickAuditMode,
  setIsQuickAuditMode,
  draftSaveState,
  draftSaveStateLabel,
  preDeliverySection,
  setPreDeliverySection,
  activePreDeliveryLegajoCard,
  activePreDeliveryLegajoItems,
  activePreDeliveryLegajoName,
  auditedFileNames,
  activeAuditItemId,
  focusedAuditItemId,
  activeAuditItemIndex,
  activeAuditItem,
  activeAuditSessionItem,
  observationSuggestions,
  isSubmitDisabled,
  isSendingToSheet,
  requiredPendingCount,
  setSession,
  focusAuditItem,
  toggleItemStatus,
  updateItemComment,
  updateItemPhoto,
  handleAuditSubmit,
  getAuditItemStatusLabel,
  formatPreDeliveryLegajoQuestion,
  completedOrderCount = 0,
  recentStaffAudits = [],
  onOpenPhysicalStockControl,
  participantOptions,
  onStaffChange,
}: AuditSessionViewProps) {
  const isCompactChecklist = isOrdersAudit || isTechnicianAudit || selectedRole === "Jefe de Taller";
  const [isEditSessionModalOpen, setIsEditSessionModalOpen] = useState(false);
  const [ordersFilter, setOrdersFilter] = useState<"all" | "pending" | "fail">("all");
  const sessionItems = session.items || [];
  const staffName = session.participants?.asesorServicio || session.staffName;
  
  // Logic: calculated items are resolved by their sources and never require a manual answer.
  const calculatedItems = visibleAuditItems.filter((item) => item.calculationMode === "calculated");
  const manualItems = visibleAuditItems.filter((item) => item.calculationMode !== "calculated");
  const totalItemsCount = visibleAuditItems.length;
  const answeredManualItemsCount = manualItems.filter((templateItem) =>
    sessionItems.some((sessionItem) => (sessionItem.id === templateItem.id || sessionItem.question === templateItem.text) && sessionItem.status),
  ).length;
  const resolvedCalculatedItemsCount = calculatedItems.filter((templateItem) =>
    typeof calculationResultsByItemId[templateItem.id]?.score === "number",
  ).length;
  const answeredItemsCount = answeredManualItemsCount + resolvedCalculatedItemsCount;
  const progressPercentage = totalItemsCount > 0 ? Math.round((answeredItemsCount / totalItemsCount) * 100) : 0;

  const obtainedWeight = visibleAuditItems.reduce((acc, template) => {
    const calculated = calculationResultsByItemId[template.id];
    if (template.calculationMode === "calculated") {
      return acc + (typeof calculated?.score === "number" ? ((template.weight ?? 1) * calculated.score) / 100 : 0);
    }
    const item = sessionItems.find((sessionItem) => sessionItem.id === template.id || sessionItem.question === template.text);
    return acc + (item?.status === "pass" ? (template.weight ?? 1) : 0);
  }, 0);

  const totalApplicableWeight = visibleAuditItems.reduce((acc, template) => {
    if (template.calculationMode === "calculated") {
      return acc + (typeof calculationResultsByItemId[template.id]?.score === "number" ? (template.weight ?? 1) : 0);
    }
    const item = sessionItems.find((sessionItem) => sessionItem.id === template.id || sessionItem.question === template.text);
    return acc + (item?.status && item.status !== "na" ? (template.weight ?? 1) : 0);
  }, 0);

  const currentCompliance = totalApplicableWeight > 0 ? Math.round((obtainedWeight / totalApplicableWeight) * 100) : 0;
  const applicableSessionItems = (sessionItems || []).filter((item) => item && item.status && item.status !== "na" && item.status !== "calculated");
  const globalObtainedWeight = applicableSessionItems.reduce((acc, item) => acc + (item.status === "pass" ? (item.weight ?? 1) : 0), 0) + calculatedItems.reduce((acc, item) => {
    const result = calculationResultsByItemId[item.id];
    return acc + (typeof result?.score === "number" ? ((item.weight ?? 1) * result.score) / 100 : 0);
  }, 0);
  const globalTotalWeight = applicableSessionItems.reduce((acc, item) => acc + (item.weight ?? 1), 0) + calculatedItems.reduce((acc, item) => acc + (typeof calculationResultsByItemId[item.id]?.score === "number" ? (item.weight ?? 1) : 0), 0);
  const globalCompliance = globalTotalWeight > 0 ? Math.round((globalObtainedWeight / globalTotalWeight) * 100) : 0;
  // Logic: Identify items requiring mandatory comments
  const itemsRequiringComment = visibleAuditItems.filter(templateItem => {
    const sessionItem = sessionItems.find(s => s.id === templateItem.id || s.question === templateItem.text);
    return templateItem.requiresCommentOnFail && sessionItem?.status === "fail" && !sessionItem?.comment?.trim();
  });

  const preDeliveryGeneralItems = visibleAuditItems.filter((item) => !(item.block || "").startsWith("Legajo auditado "));

  const liveRoleScores = useMemo(() => {
    if (!isOrdersAudit) return [];
    const mapped = visibleAuditItems.map((template) => {
      const existing = sessionItems.find((s) => s.id === template.id || s.question === template.text);
      return {
        id: template.id,
        question: template.text,
        category: selectedRole || "Ordenes",
        status: existing?.status,
        weight: template.weight ?? 1,
        responsibleRoles: template.responsibleRoles ?? existing?.responsibleRoles ?? [],
      };
    });
    return calculateRoleScores(mapped, true, visibleAuditItems);
  }, [isOrdersAudit, visibleAuditItems, sessionItems, selectedRole]);

  const pendingFilterCount = useMemo(() => {
    if (!isCompactChecklist) return 0;
    return visibleAuditItems.filter(
      (template) => !sessionItems.some((s) => (s.id === template.id || s.question === template.text) && s.status)
    ).length;
  }, [isCompactChecklist, visibleAuditItems, sessionItems]);

  const failFilterCount = useMemo(() => {
    if (!isCompactChecklist) return 0;
    return visibleAuditItems.filter((template) =>
      sessionItems.some((s) => (s.id === template.id || s.question === template.text) && s.status === "fail")
    ).length;
  }, [isCompactChecklist, visibleAuditItems, sessionItems]);

  const markRemainingAsPass = () => {
    setSession((prev) => {
      const currentItems = [...(prev.items || [])];
      visibleAuditItems.forEach((template) => {
        if (template.calculationMode === "calculated") return;
        const idx = currentItems.findIndex((item) => item.id === template.id || item.question === template.text);
        if (idx >= 0) {
          if (!currentItems[idx].status) {
            currentItems[idx] = { ...currentItems[idx], status: "pass" };
          }
        } else {
          currentItems.push({
            id: template.id,
            question: template.text,
            category: selectedRole || "Ordenes",
            status: "pass",
            comment: "",
            description: template.description ?? "",
            responsibleRoles: template.responsibleRoles ?? [],
            sector: template.sector,
            weight: template.weight ?? 1,
            allowsNa: template.allowsNa ?? true,
          });
        }
      });
      return { ...prev, items: currentItems };
    });
  };

  const filteredOrderItems = useMemo(() => {
    if (!isCompactChecklist || ordersFilter === "all") return visibleAuditItems;
    if (ordersFilter === "pending") {
      return visibleAuditItems.filter(
        (template) => !sessionItems.some((s) => (s.id === template.id || s.question === template.text) && s.status)
      );
    }
    return visibleAuditItems.filter((template) =>
      sessionItems.some((s) => (s.id === template.id || s.question === template.text) && s.status === "fail")
    );
  }, [isCompactChecklist, ordersFilter, visibleAuditItems, sessionItems]);

  return (
    <div className={cn("audit-session-view", isQuickAuditMode ? "pb-52 lg:pb-0" : "pb-20 lg:pb-0")}>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1fr_290px]">
        
        {/* Contenido Principal (Izquierda) */}
        <div className="space-y-4 order-1 min-w-0">
          {selectedRole === "Repuestos" && onOpenPhysicalStockControl && (
            <section className="flex flex-col gap-4 rounded-[1.6rem] border border-emerald-200 bg-emerald-50 p-5 md:flex-row md:items-center md:justify-between dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <div className="flex items-start gap-3">
                <div className="rounded-2xl bg-emerald-500/15 p-3 text-emerald-700 dark:text-emerald-300"><PackageCheck className="h-5 w-5" /></div>
                <div><p className="text-[10px] font-black uppercase tracking-widest text-emerald-700 dark:text-emerald-300">Subauditoría de Repuestos</p><h3 className="mt-1 text-base font-black text-slate-950 dark:text-white">Control físico de ubicación y cantidad</h3><p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">Se registra dentro del área Repuestos y alimenta sus dos requisitos de control físico.</p></div>
              </div>
              <button type="button" onClick={onOpenPhysicalStockControl} className="shrink-0 rounded-2xl bg-emerald-600 px-5 py-3 text-xs font-black uppercase tracking-widest text-white transition hover:bg-emerald-500">Realizar control</button>
            </section>
          )}
          {processResults.length > 0 && (
            <section className="premium-card bg-slate-950 p-5 text-white shadow-2xl dark:bg-slate-900">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">Resultado integrado</p>
                  <h3 className="mt-1 text-lg font-black tracking-tight">Procesos del ciclo</h3>
                </div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {session.auditBatchName || session.date?.slice(0, 7) || "Ciclo actual"}
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {processResults.map((process) => {
                  const stateLabel = process.state === "complete"
                    ? "Completo"
                    : process.state === "provisional"
                      ? "Provisorio"
                      : "Pendiente";
                  const stateClass = process.state === "complete"
                    ? "text-emerald-300"
                    : process.state === "provisional"
                      ? "text-amber-300"
                      : "text-slate-400";
                  return (
                    <div key={process.id} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-xs font-black uppercase tracking-wide text-slate-200">{process.name}</p>
                        <p className="shrink-0 text-xl font-black text-white">
                          {process.score === null ? "—" : `${process.score.toFixed(1)}%`}
                        </p>
                      </div>
                      <p className={cn("mt-2 text-[10px] font-black uppercase tracking-widest", stateClass)}>
                        {stateLabel} · {process.coveredAreas}/{process.totalAreas} áreas
                      </p>
                      <details className="mt-3 text-xs text-slate-400">
                        <summary className="cursor-pointer font-bold text-slate-300">Ver áreas</summary>
                        <div className="mt-2 space-y-1">
                          {process.areaScores.map((area) => (
                            <p key={area.area} className="flex justify-between gap-3">
                              <span>{area.area}</span>
                              <span className="font-black text-slate-200">{area.score === null ? "Pendiente" : `${area.score.toFixed(1)}%`}</span>
                            </p>
                          ))}
                        </div>
                      </details>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {/* Mobile Section Switcher */}
          {availableBlocks.length > 1 && !isPreDeliveryAudit && !isOrdersAudit && (
            <div className="lg:hidden flex overflow-x-auto gap-2 pb-2 custom-scrollbar">
              {availableBlocks.map(block => (
                <button
                  key={block}
                  onClick={() => setActiveAuditBlock(block)}
                  className={cn(
                    "shrink-0 px-5 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all",
                    activeAuditBlock === block
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-lg"
                      : "bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-white/5"
                  )}
                >
                  {block}
                </button>
              ))}
            </div>
          )}

          {isPreDeliveryAudit && (
            <div className="lg:hidden flex gap-2 mb-4">
               <button
                  onClick={() => setPreDeliverySection("general")}
                  className={cn(
                    "flex-1 px-4 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all",
                    preDeliverySection === "general"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-lg"
                      : "bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-white/5"
                  )}
                >
                  General
                </button>
                <button
                  onClick={() => setPreDeliverySection("legajos")}
                  className={cn(
                    "flex-1 px-4 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all",
                    preDeliverySection === "legajos"
                      ? "bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-lg"
                      : "bg-white dark:bg-slate-900 text-slate-500 border border-slate-100 dark:border-white/5"
                  )}
                >
                  Legajos
                </button>
            </div>
          )}

          {isPreDeliveryAudit && preDeliverySection === "legajos" && (
            <div className="premium-card p-6 bg-white dark:bg-slate-900 border-white/5 shadow-2xl">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-400">Edición de Legajo</p>
                  <h3 className="mt-1 text-lg font-black text-slate-950 dark:text-white truncate">
                    {activePreDeliveryLegajoCard ? `Legajo ${activePreDeliveryLegajoCard.index + 1}` : "Seleccionar Legajo"}
                  </h3>
                </div>
                {activePreDeliveryLegajoCard && (
                  <div className="w-full md:w-64">
                    <input
                      type="text"
                      value={activePreDeliveryLegajoCard.name}
                      onChange={(e) => {
                        const nextAuditedFileNames = [...auditedFileNames];
                        nextAuditedFileNames[activePreDeliveryLegajoCard.index] = e.target.value;
                        setSession({
                          ...session,
                          auditedFileNames: nextAuditedFileNames,
                        });
                      }}
                      placeholder="Nombre de legajo o persona"
                      className="w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-sm font-bold text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          <div className={cn(isOrdersAudit ? "space-y-2.5" : "space-y-4")}>
            <div className="premium-card bg-white dark:bg-slate-900 p-4 lg:p-5 overflow-hidden border-white/5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[--accent-neon] neon-text">Checklist Engine</p>
                  <h3 className="mt-1 text-lg font-black text-slate-950 dark:text-white tracking-tight uppercase">
                    {isOrdersAudit ? "OR Postventa" : isPreDeliveryAudit ? `Controles - ${preDeliverySection === "general" ? "General" : "Legajos"}` : "Controles de Calidad"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsQuickAuditMode((current) => !current)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-[9px] font-black uppercase tracking-[0.12em] transition-all",
                    isQuickAuditMode
                      ? "border-[--accent-neon] bg-[--accent-neon] text-[#050a14] shadow-lg shadow-[--accent-neon-glow]"
                      : "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400"
                  )}
                >
                  {isQuickAuditMode ? "MODO RÁPIDO" : "MODO COMPLETO"}
                </button>
              </div>

              {isCompactChecklist ? (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-white/10 dark:bg-slate-800/40">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                    {session.orderNumber && (
                      <span className="font-black text-slate-900 tabular-nums dark:text-white">
                        OR {session.orderNumber}
                      </span>
                    )}
                    {staffName && (
                      <>
                        {session.orderNumber && <span className="text-slate-300 dark:text-slate-600">·</span>}
                        <span className="font-bold text-slate-700 dark:text-slate-200">
                          {isTechnicianAudit ? `Técnico: ${staffName}` : staffName}
                        </span>
                      </>
                    )}
                    {!staffName && selectedRole === "Jefe de Taller" && (
                      <span className="font-bold text-slate-700 dark:text-slate-200">
                        Auditoría única de Taller · {session.location || ""}
                      </span>
                    )}
                    {isOrdersAudit && session.participants?.tecnico && (
                      <>
                        <span className="text-slate-300 dark:text-slate-600">·</span>
                        <span className="font-medium text-slate-500 dark:text-slate-400">Téc: {session.participants.tecnico}</span>
                      </>
                    )}
                    {isOrdersAudit && (
                      <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700 tabular-nums dark:bg-blue-500/15 dark:text-blue-300">
                        OR {completedOrderCount + 1} / {session.sampleTarget || 30}
                      </span>
                    )}
                  </div>
                  {(isOrdersAudit || isTechnicianAudit) && (
                    <button
                      type="button"
                      onClick={() => setIsEditSessionModalOpen(true)}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-[11px] font-bold text-slate-600 transition hover:border-slate-300 hover:text-slate-900 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                      title="Editar datos de la auditoría"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Editar</span>
                    </button>
                  )}
                </div>
              ) : isServiceAdvisorAudit && (
                <div className="mb-4 flex flex-wrap items-center gap-2">
                  {staffName && (
                    <div className="rounded-2xl bg-blue-500/5 border border-blue-500/10 px-4 py-2 flex items-center justify-between gap-3 shadow-sm hover:border-blue-500/30 transition">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]" />
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 leading-none mb-1">
                            {isServiceAdvisorAudit ? "Asesor de Servicio" : "Técnico"}
                          </p>
                          <p className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">{staffName}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditSessionModalOpen(true)}
                        className="ml-2 inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-2.5 py-1 text-[11px] font-black text-blue-700 shadow-sm transition hover:bg-blue-50 hover:border-blue-300 active:scale-95 dark:border-white/10 dark:bg-slate-800 dark:text-blue-300"
                        title="Cambiar colaborador"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>Cambiar</span>
                      </button>
                    </div>
                  )}
                  {session.orderNumber && (
                    <div className="rounded-2xl bg-indigo-500/5 border border-indigo-500/10 px-4 py-2 flex items-center justify-between gap-3 shadow-sm hover:border-indigo-500/30 transition">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 w-2.5 rounded-full bg-indigo-500 shadow-[0_0_8px_rgba(99,102,241,0.8)]" />
                        <div>
                          <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 leading-none mb-1">Nº de OR</p>
                          <p className="text-sm font-black text-indigo-500 uppercase tracking-[0.1em]">{session.orderNumber}</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsEditSessionModalOpen(true)}
                        className="ml-1.5 inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-white p-1 text-[10px] font-bold text-indigo-600 shadow-sm transition hover:bg-indigo-50 active:scale-95 dark:border-white/10 dark:bg-slate-800 dark:text-indigo-300"
                        title="Editar número de OR"
                      >
                        <Pencil className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  )}
                  {session.clientIdentifier && (
                    <div className="rounded-2xl bg-amber-500/5 border border-amber-500/10 px-4 py-2.5 flex items-center gap-3">
                      <div className="h-2.5 w-2.5 rounded-full bg-amber-500 shadow-[0_0_8px_rgba(245,158,11,0.8)]" />
                      <div>
                        <p className="text-[9px] font-black uppercase tracking-widest text-slate-500 leading-none mb-1">Cliente / VIN</p>
                        <p className="text-sm font-black text-amber-600 uppercase tracking-tight">{session.clientIdentifier}</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <EditSessionMetadataModal
                isOpen={isEditSessionModalOpen}
                onClose={() => setIsEditSessionModalOpen(false)}
                session={session}
                isOrdersAudit={isOrdersAudit}
                participantOptions={participantOptions}
                onSave={(data) => {
                  setSession((prev) => ({
                    ...prev,
                    staffName: data.staffName,
                    orderNumber: data.orderNumber,
                    participants: {
                      ...(prev.participants || {}),
                      ...data.participants,
                      asesorServicio: data.staffName,
                    },
                  }));
                  onStaffChange?.(data.staffName);
                }}
              />


              {isCompactChecklist && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {[
                      { id: "all" as const, label: `Todas (${visibleAuditItems.length})` },
                      { id: "pending" as const, label: `Pendientes (${pendingFilterCount})` },
                      { id: "fail" as const, label: `Desvíos (${failFilterCount})` },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setOrdersFilter(tab.id)}
                        className={cn(
                          "h-7 rounded-lg border px-2.5 text-[11px] font-bold transition",
                          ordersFilter === tab.id
                            ? "border-slate-900 bg-slate-900 text-white dark:border-white dark:bg-white dark:text-slate-900"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300"
                        )}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  {pendingFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={markRemainingAsPass}
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 active:scale-95 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                      title="Marca todas las preguntas sin responder como SI"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Resto SI ({pendingFilterCount})</span>
                    </button>
                  )}
                </div>
              )}

              <div className={isCompactChecklist ? "space-y-2" : "space-y-4"}>
                {isPreDeliveryAudit ? (
                  <>
                    {preDeliverySection === "general" ? (
                      preDeliveryGeneralItems.map((auditItem, index) => (
                        <AuditItemRow
                          key={auditItem.id}
                          rowId={`audit-item-${auditItem.id}`}
                          question={auditItem.text}
                          index={index}
                          item={session.items?.find((item) => item.id === auditItem.id || item.question === auditItem.text)}
                          required={false}
                          block={auditItem.block}
                          description={auditItem.description}
                          responsibleRoles={auditItem.responsibleRoles}
                          scoreAreas={auditItem.scoreAreas}
                          allowsNa={auditItem.allowsNa}

                          priority={auditItem.priority}
                          guidance={auditItem.guidance}
                          requiresCommentOnFail={auditItem.requiresCommentOnFail}
                          emphasized={focusedAuditItemId === auditItem.id || activeAuditItemId === auditItem.id}
                          showStructuredQuestion={false}
                          compactMeta
                          quickMode={isQuickAuditMode}
                          isActive={activeAuditItemId === auditItem.id}
                          observationSuggestions={observationSuggestions}
                          onActivate={() => focusAuditItem(auditItem)}
                          onStatusToggle={(status) => toggleItemStatus(auditItem.text, status)}
                          onCommentUpdate={(comment) => updateItemComment(auditItem.text, comment)}
                          onPhotoUpdate={(photoUrl) => updateItemPhoto(auditItem.text, photoUrl || "")}
                        />
                      ))
                    ) : (
                      activePreDeliveryLegajoName ? (
                        activePreDeliveryLegajoItems.map((auditItem, index) => (
                          <AuditItemRow
                            key={auditItem.id}
                            rowId={`audit-item-${auditItem.id}`}
                            question={formatPreDeliveryLegajoQuestion(auditItem.text)}
                            index={index}
                            item={session.items?.find((item) => item.id === auditItem.id || item.question === auditItem.text)}
                            required={false}
                            block={auditItem.block}
                            description={auditItem.description}
                            responsibleRoles={auditItem.responsibleRoles}
                            scoreAreas={auditItem.scoreAreas}
                            allowsNa={auditItem.allowsNa}


                            priority={auditItem.priority}
                            guidance={auditItem.guidance}
                            requiresCommentOnFail={auditItem.requiresCommentOnFail}
                            emphasized={focusedAuditItemId === auditItem.id || activeAuditItemId === auditItem.id}
                            showStructuredQuestion={false}
                            compactMeta
                            quickMode={isQuickAuditMode}
                            isActive={activeAuditItemId === auditItem.id}
                            observationSuggestions={observationSuggestions}
                            weight={auditItem.weight}
                            onActivate={() => focusAuditItem(auditItem)}
                            onStatusToggle={(status) => toggleItemStatus(auditItem.text, status)}
                            onCommentUpdate={(comment) => updateItemComment(auditItem.text, comment)}
                            onPhotoUpdate={(photoUrl) => updateItemPhoto(auditItem.text, photoUrl || "")}
                          />
                        ))
                      ) : (
                        <div className="rounded-[2rem] border-2 border-dashed border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 px-6 py-12 text-center">
                          <p className="text-sm font-bold text-slate-500">Ingresá un nombre en el legajo activo para ver sus controles.</p>
                        </div>
                      )
                    )}
                  </>
                ) : (isCompactChecklist && filteredOrderItems.length === 0) ? (
                  <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
                    <p className="text-xs font-bold text-slate-600">
                      {ordersFilter === "pending"
                        ? "No quedan ítems pendientes en esta auditoría."
                        : "No hay desvíos registrados en esta auditoría."}
                    </p>
                    <button
                      type="button"
                      onClick={() => setOrdersFilter("all")}
                      className="mt-2 text-xs font-bold text-blue-600 hover:underline"
                    >
                      Ver todas las preguntas
                    </button>
                  </div>
                ) : (
                  (isCompactChecklist ? filteredOrderItems : visibleAuditItems).map((auditItem, index) => (
                    <AuditItemRow
                      key={auditItem.id}
                      rowId={`audit-item-${auditItem.id}`}
                      question={auditItem.text}
                      index={index}
                      item={session.items?.find((item) => item.id === auditItem.id || item.question === auditItem.text)}
                      required={false}
                      block={auditItem.block}
                      description={auditItem.description}
                      responsibleRoles={auditItem.responsibleRoles}
                      scoreAreas={auditItem.scoreAreas}
                      allowsNa={auditItem.allowsNa}
                      isCalculated={auditItem.calculationMode === "calculated"}
                      calculatedResult={calculationResultsByItemId[auditItem.id]}
                      priority={auditItem.priority}
                      guidance={auditItem.guidance}
                      requiresCommentOnFail={auditItem.requiresCommentOnFail}
                      emphasized={focusedAuditItemId === auditItem.id || activeAuditItemId === auditItem.id}
                      showStructuredQuestion={isOrdersAudit}
                      compact={isCompactChecklist}
                      quickMode={isQuickAuditMode}
                      isActive={activeAuditItemId === auditItem.id}
                      observationSuggestions={observationSuggestions}
                      weight={auditItem.weight}
                      onActivate={() => focusAuditItem(auditItem)}
                      onStatusToggle={(status) => toggleItemStatus(auditItem.text, status)}
                      onCommentUpdate={(comment) => updateItemComment(auditItem.text, comment)}
                      onPhotoUpdate={(photoUrl) => updateItemPhoto(auditItem.text, photoUrl || "")}
                    />
                  ))
                )}
              </div>
            </div>

            {/* Cierre de Auditoría */}
            <div className="space-y-3 rounded-xl border border-slate-200/90 bg-white p-4 dark:border-white/10 dark:bg-slate-900">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Observaciones generales <span className="font-normal normal-case">(opcional)</span>
                </label>
                <textarea
                  placeholder="Escribí alguna observación adicional sobre esta auditoría..."
                  value={session.notes || ""}
                  onChange={(e) => setSession({ ...session, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-blue-500 focus:bg-white dark:border-white/10 dark:bg-slate-800 dark:text-white min-h-[76px] resize-y"
                />
              </div>

              {/* Minimalist Bottom Finish Bar (right where you finish the last question) */}
              <div className="flex flex-col gap-3 border-t border-slate-100 pt-3 sm:flex-row sm:items-center sm:justify-between dark:border-white/5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={cn(
                      "rounded-md px-2 py-0.5 font-black tabular-nums",
                      currentCompliance >= 90
                        ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                        : currentCompliance >= 70
                          ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                          : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                    )}
                  >
                    Resultado {currentCompliance}%
                  </span>
                  <span className="font-semibold text-slate-500 tabular-nums">
                    {answeredItemsCount} / {totalItemsCount} respondidas
                  </span>
                  {requiredPendingCount > 0 && (
                    <span className="text-[11px] font-bold text-amber-600">
                      · Faltan {requiredPendingCount} obligatoria{requiredPendingCount === 1 ? "" : "s"}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(isOrdersAudit || isServiceAdvisorAudit || isTechnicianAudit) && (
                    <button
                      type="button"
                      onClick={() => handleAuditSubmit("continue")}
                      disabled={isSubmitDisabled}
                      className={cn(
                        "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border px-4 text-xs font-bold transition active:scale-95",
                        !isSubmitDisabled
                          ? "border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100 dark:border-blue-500/30 dark:bg-blue-500/15 dark:text-blue-300"
                          : "border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed dark:border-white/5 dark:bg-slate-800/50"
                      )}
                    >
                      <Save className="h-3.5 w-3.5" />
                      <span>{isServiceAdvisorAudit ? "Próximo cliente" : isTechnicianAudit ? "Próximo técnico" : "Próxima orden"}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAuditSubmit("finish")}
                    disabled={isSubmitDisabled}
                    className={cn(
                      "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg px-5 text-xs font-bold transition active:scale-95",
                      !isSubmitDisabled
                        ? "bg-slate-950 text-white hover:bg-blue-700 dark:bg-white dark:text-slate-950"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed dark:bg-slate-800"
                    )}
                  >
                    {isSendingToSheet ? (
                      <div className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current/30 border-t-current" />
                    ) : (
                      <Save className="h-3.5 w-3.5" />
                    )}
                    <span>{isSendingToSheet ? "Guardando..." : "Guardar y cerrar"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Submit Actions for Mobile - Only visible when not in LG screen */}
            <div className="hidden">
              <button
                onClick={() => handleAuditSubmit("finish")}
                disabled={isSubmitDisabled}
                className={cn(
                  "w-full h-16 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl relative overflow-hidden",
                  !isSubmitDisabled
                    ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-50"
                )}
              >
                {isSendingToSheet ? (
                  <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                ) : (
                  <Save className="h-5 w-5" />
                )}
                <span>{isSendingToSheet ? "PROCESANDO..." : "FINALIZAR AUDITORÍA"}</span>
              </button>

              {(isOrdersAudit || isServiceAdvisorAudit || isTechnicianAudit) && (
                <button
                  onClick={() => handleAuditSubmit("continue")}
                  disabled={isSubmitDisabled}
                  className={cn(
                    "w-full h-14 rounded-[1.5rem] font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-2 border transition-all active:scale-95",
                    !isSubmitDisabled
                      ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white border-slate-200 dark:border-white/10"
                      : "bg-transparent text-slate-400 border-slate-100 dark:border-white/5 cursor-not-allowed"
                  )}
                >
                  <Save className="h-4 w-4" />
                  {isServiceAdvisorAudit ? "PRÓXIMO CLIENTE" : isTechnicianAudit ? "PRÓXIMO TÉCNICO" : "PRÓXIMA ORDEN"}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Sidebar de Auditoría (Sticky a la derecha en desktop) */}
        <aside className="block space-y-3 order-2 lg:sticky lg:top-20 self-start">
          {isGlobalAudit && (
            <div className="premium-card p-6 bg-slate-950 text-white border-white/10 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">Score Global</p>
                  <p className="text-3xl font-black">{globalCompliance}%</p>
                </div>
                <div className="h-10 w-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                  <CheckCircle2 className="h-5 w-5 text-blue-400" />
                </div>
              </div>
              <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                <motion.div 
                  className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                  initial={{ width: 0 }}
                  animate={{ width: `${globalCompliance}%` }}
                />
              </div>
              <p className="mt-3 text-[9px] font-bold text-slate-500 uppercase tracking-widest leading-relaxed">
                Puntaje consolidado de todas las áreas
              </p>
            </div>
          )}

          <div className="premium-card p-4 bg-white dark:bg-slate-900 border-slate-200 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <div className="space-y-1">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[--accent-neon] neon-text">Avance</p>
                <h2 className="text-xl font-black text-slate-950 dark:text-white leading-tight uppercase italic">{isGlobalAudit ? activeAuditBlock : selectedRole}</h2>
              </div>
              <div className="relative h-12 w-12 flex items-center justify-center">
                <svg viewBox="0 0 64 64" className="h-full w-full transform -rotate-90">
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    className="text-slate-100 dark:text-slate-800"
                  />
                  <circle
                    cx="32"
                    cy="32"
                    r="28"
                    stroke="currentColor"
                    strokeWidth="4"
                    fill="transparent"
                    strokeDasharray={175.9}
                    strokeDashoffset={175.9 * (1 - progressPercentage / 100)}
                    className="text-blue-600 transition-all duration-700 ease-out"
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-[11px] font-black text-slate-900 dark:text-white">{progressPercentage}%</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 dark:border-slate-800">
                <span className="font-semibold text-slate-500">Borrador</span>
                <span
                  title={draftSaveStateLabel}
                  className={cn(
                    "rounded-md px-2 py-0.5 text-[10px] font-bold",
                    draftSaveState === "saved"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                  )}
                >
                  {draftSaveState === "saved" ? "Guardado local" : draftSaveState === "saving" ? "Guardando..." : "Sin cambios"}
                </span>
              </div>

              {session.location && (
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 dark:border-slate-800">
                  <span className="font-semibold text-slate-500">Sucursal</span>
                  <span className="font-bold text-slate-900 dark:text-white">{session.location}</span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 dark:border-slate-800">
                <span className="font-semibold text-slate-500">{isOrdersAudit ? "OR auditadas" : "Respondidas"}</span>
                <span className="font-bold text-slate-900 tabular-nums dark:text-white">
                  {isOrdersAudit ? `${completedOrderCount} / ${session.sampleTarget || 30}` : `${answeredItemsCount} / ${totalItemsCount}`}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 py-1.5">
                <span className="font-semibold text-slate-500">{isGlobalAudit ? `Resultado ${activeAuditBlock}` : "Resultado actual"}</span>
                <span
                  className={cn(
                    "rounded-md px-2 py-0.5 font-black tabular-nums",
                    currentCompliance >= 90
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400"
                      : currentCompliance >= 70
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400"
                        : "bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-400"
                  )}
                >
                  {currentCompliance}%
                </span>
              </div>
            </div>

            <div className="mt-4 grid gap-2 grid-cols-1">
                <button
                  onClick={() => handleAuditSubmit("finish")}
                  disabled={isSubmitDisabled}
                  className={cn(
                    "w-full h-11 rounded-xl font-black text-[10px] uppercase tracking-[0.14em] flex items-center justify-center gap-2 transition-all active:scale-95 relative overflow-hidden group",
                    !isSubmitDisabled
                      ? "bg-slate-950 text-white dark:bg-white dark:text-slate-950 shadow-xl"
                      : "bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed opacity-50"
                  )}
                >
                  {isSendingToSheet ? (
                    <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span className="relative z-10">{isSendingToSheet ? "PROCESANDO..." : "GUARDAR Y CERRAR"}</span>
                  {!isSubmitDisabled && (
                    <motion.div 
                      className="absolute inset-0 bg-blue-600/10 translate-x-[-100%] group-hover:translate-x-0 transition-transform duration-500"
                    />
                  )}
                </button>

                {requiredPendingCount > 0 && (
                  <p className="px-2 text-center text-[10px] font-black uppercase tracking-widest text-amber-600">Faltan {requiredPendingCount} requisito(s) obligatorio(s)</p>
                )}                {(isOrdersAudit || isServiceAdvisorAudit || isTechnicianAudit) && (
                  <button
                    onClick={() => handleAuditSubmit("continue")}
                    disabled={isSubmitDisabled}
                    className={cn(
                      "w-full h-11 rounded-xl font-black text-[10px] uppercase tracking-[0.12em] flex items-center justify-center gap-2 transition-all active:scale-95",
                      !isSubmitDisabled
                        ? "bg-blue-600/10 text-blue-600 border border-blue-600/20 hover:bg-blue-600/20 dark:bg-white/5 dark:text-white dark:border-white/10"
                        : "bg-transparent text-slate-400 border border-slate-100 dark:border-white/5 cursor-not-allowed"
                    )}
                  >
                    <Save className="h-3 w-3" />
                    {isServiceAdvisorAudit ? "PRÓXIMO CLIENTE" : isTechnicianAudit ? "PRÓXIMO TÉCNICO" : "PRÓXIMA ORDEN"}
                  </button>
                )}
            </div>

            {isOrdersAudit && liveRoleScores.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-3 dark:border-white/5">
                <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                  Puntaje por rol
                </p>
                <div className="space-y-1.5">
                  {liveRoleScores.map((rs) => (
                    <div key={rs.role} className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600 dark:text-slate-300">
                        {CAMPAIGN_ROLE_LABELS[rs.role] || rs.role}
                      </span>
                      <span
                        className={cn(
                          "font-black tabular-nums",
                          rs.compliance >= 90
                            ? "text-emerald-600"
                            : rs.compliance >= 70
                              ? "text-amber-600"
                              : "text-rose-600"
                        )}
                      >
                        {rs.compliance}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
            {itemsRequiringComment.length > 0 && (
              <div className="mt-6 space-y-3">
                <p className="text-[10px] font-black text-red-500 uppercase tracking-widest">Notas obligatorias faltantes</p>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-2 custom-scrollbar">
                  {itemsRequiringComment.map((item) => (
                    <button
                      key={item.id}
                      onClick={() => {
                        const element = document.getElementById(`audit-item-${item.id}`);
                        if (element) {
                          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                          focusAuditItem(item);
                        }
                      }}
                      className="w-full text-left p-3 rounded-xl bg-red-500/5 border border-red-500/10 hover:border-red-500/30 transition-all group"
                    >
                      <p className="text-[10px] font-bold text-slate-900 dark:text-slate-200 line-clamp-2 leading-tight group-hover:text-red-500 transition-colors">
                        {item.text}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {(isPreDeliveryAudit || (!isOrdersAudit && availableBlocks.length > 1)) && (
            <div className="premium-card p-6 bg-white dark:bg-slate-900 border-white/5 shadow-2xl">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500 mb-4 tracking-[0.2em]">Secciones</p>
              <div className="grid grid-cols-1 gap-2">
                {isPreDeliveryAudit ? (
                  <>
                    <button
                      onClick={() => setPreDeliverySection("general")}
                      className={cn(
                        "flex items-center gap-3 p-3.5 rounded-2xl transition-all font-black text-[11px] uppercase tracking-widest",
                        preDeliverySection === "general" 
                          ? "bg-[--accent-neon] text-[#050a14] shadow-lg shadow-[--accent-neon-glow]" 
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                      )}
                    >
                      <FileCheck className="h-4 w-4" />
                      General
                    </button>
                    <button
                      onClick={() => setPreDeliverySection("legajos")}
                      className={cn(
                        "flex items-center gap-3 p-3.5 rounded-2xl transition-all font-black text-[11px] uppercase tracking-widest",
                        preDeliverySection === "legajos" 
                          ? "bg-[--accent-neon] text-[#050a14] shadow-lg shadow-[--accent-neon-glow]" 
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                      )}
                    >
                      <ChevronDown className="h-4 w-4" />
                      Legajos
                    </button>
                  </>
                ) : (
                  availableBlocks.map(block => (
                    <button
                      key={block}
                      onClick={() => setActiveAuditBlock(block)}
                      className={cn(
                        "flex items-center gap-3 p-3.5 rounded-2xl transition-all font-black text-[11px] uppercase tracking-widest text-left",
                        activeAuditBlock === block 
                          ? "bg-[--accent-neon] text-[#050a14] shadow-lg shadow-[--accent-neon-glow]" 
                          : "bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700"
                      )}
                    >
                      <Layout className="h-4 w-4" />
                      {block}
                    </button>
                  ))
                )}
              </div>
            </div>
          )}

          {recentStaffAudits.length > 0 && (
            <div className="premium-card p-6 bg-white dark:bg-slate-900 border-white/5 shadow-2xl">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500 mb-4">Sesiones Recientes</p>
              <div className="space-y-3">
                {recentStaffAudits.slice(0, 5).map((report, idx) => (
                  <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-white/5">
                    <div className="min-w-0">
                      <p className="text-[10px] font-black text-slate-900 dark:text-white truncate uppercase tracking-tight">
                        {report.session.orderNumber ? `OR ${report.session.orderNumber}` : report.session.clientIdentifier || `Auditoría ${idx + 1}`}
                      </p>
                      <p className="text-[8px] font-bold text-slate-400 uppercase">{report.session.date}</p>
                    </div>
                    <div className={cn(
                      "px-2 py-1 rounded-lg text-[10px] font-black",
                      report.session.totalScore >= 90 ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"
                    )}>
                      {report.session.totalScore}%
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Quick Bar Mobile - Premium Controller */}
      {isQuickAuditMode && activeAuditItem && (
        <div className="fixed inset-x-0 bottom-4 z-50 px-4 lg:hidden safe-area-bottom">
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mx-auto max-w-lg rounded-[2.5rem] bg-slate-900/95 border border-white/10 shadow-2xl backdrop-blur-xl ring-4 ring-black/20 overflow-hidden"
          >
            {/* Progress Micro-bar */}
            <div className="absolute top-0 left-0 w-full h-1 bg-white/5">
               <motion.div 
                 className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"
                 initial={{ width: 0 }}
                 animate={{ width: `${(answeredItemsCount / visibleAuditItems.length) * 100}%` }}
               />
            </div>

            <div className="p-5 pt-6">
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse" />
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-400">
                      {activeAuditItem?.block && <span className="mr-2 opacity-50">{activeAuditItem.block}</span>}
                      Ítem {activeAuditItemIndex + 1} de {visibleAuditItems.length}
                    </p>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[13px] font-bold text-white leading-snug tracking-tight">
                    {isPreDeliveryAudit && preDeliverySection === "legajos" 
                      ? formatPreDeliveryLegajoQuestion(activeAuditItem.text) 
                      : activeAuditItem.text}
                  </p>
                </div>
                
                <div className="flex flex-col items-end gap-1">
                  <span className={cn(
                    "shrink-0 rounded-xl px-3 py-1 text-[9px] font-black uppercase tracking-widest border",
                    activeAuditSessionItem?.status === "pass" ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20" :
                    activeAuditSessionItem?.status === "fail" ? "bg-red-500/10 text-red-500 border-red-500/20" :
                    activeAuditSessionItem?.status === "na" ? "bg-slate-500/10 text-slate-400 border-white/10" :
                    "bg-white/5 text-slate-500 border-white/5"
                  )}>
                    {activeAuditSessionItem?.status ? getAuditItemStatusLabel(activeAuditSessionItem.status) : "Pendiente"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => toggleItemStatus(activeAuditItem.text, "pass")}
                  className={cn(
                    "h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all active:scale-90 flex flex-col items-center justify-center gap-1",
                    activeAuditSessionItem?.status === "pass" 
                      ? "bg-emerald-500 text-white shadow-[0_8px_20px_rgba(16,185,129,0.3)]" 
                      : "bg-white/5 text-emerald-500 border border-emerald-500/20"
                  )}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  CUMPLE
                </button>
                <button
                  type="button"
                  onClick={() => toggleItemStatus(activeAuditItem.text, "fail")}
                  className={cn(
                    "h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all active:scale-90 flex flex-col items-center justify-center gap-1",
                    activeAuditSessionItem?.status === "fail" 
                      ? "bg-red-500 text-white shadow-[0_8px_20px_rgba(239,68,68,0.3)]" 
                      : "bg-white/5 text-red-500 border border-red-500/20"
                  )}
                >
                  <XCircle className="h-4 w-4" />
                  FALLA
                </button>
                <button
                  type="button"
                  disabled={activeAuditItem.allowsNa === false}
                  onClick={() => toggleItemStatus(activeAuditItem.text, "na")}
                  className={cn(
                    "h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest transition-all active:scale-90 border flex flex-col items-center justify-center gap-1",
                    activeAuditSessionItem?.status === "na"
                      ? "bg-slate-700 text-white border-white/20"
                      : activeAuditItem.allowsNa !== false
                        ? "bg-white/5 text-slate-400 border-white/5"
                        : "bg-white/5 text-slate-700 border-white/5 opacity-50 cursor-not-allowed"
                  )}
                >
                  <MinusCircle className="h-4 w-4" />
                  N/A
                </button>
              </div>

              {/* Botón de Finalizar Rápido en Mobile */}
              {answeredItemsCount === totalItemsCount && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  className="mt-4 pt-4 border-t border-white/10"
                >
                  <button
                    onClick={() => handleAuditSubmit("finish")}
                    disabled={isSubmitDisabled}
                    className="w-full h-12 rounded-xl bg-blue-600 text-white font-black text-[11px] uppercase tracking-[0.2em] shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                  >
                    {isSendingToSheet ? "PROCESANDO..." : "FINALIZAR AHORA"}
                  </button>
                </motion.div>
              )}
            </div>
          </motion.div>
        </div>
      )}

      {/* Mobile Bottom Action Bar (when not in Quick Audit Mode) */}
      {!isQuickAuditMode && (
        <div
          className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/[0.98] px-3 py-2.5 shadow-[0_-6px_18px_rgba(15,23,42,0.08)] lg:hidden dark:border-white/10 dark:bg-slate-900/[0.98]"
          style={{ paddingBottom: "max(0.625rem, env(safe-area-inset-bottom))" }}
        >
          <div className="mx-auto flex max-w-lg items-center justify-between gap-2">
            <div className="flex items-center gap-2 shrink-0">
              <span
                className={cn(
                  "rounded-lg px-2 py-1 text-xs font-black tabular-nums",
                  currentCompliance >= 90
                    ? "bg-emerald-50 text-emerald-700"
                    : currentCompliance >= 70
                      ? "bg-amber-50 text-amber-700"
                      : "bg-rose-50 text-rose-700"
                )}
              >
                {currentCompliance}%
              </span>
              <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                {answeredItemsCount}/{totalItemsCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              {(isOrdersAudit || isServiceAdvisorAudit || isTechnicianAudit) && (
                <button
                  type="button"
                  onClick={() => handleAuditSubmit("continue")}
                  disabled={isSubmitDisabled}
                  className={cn(
                    "h-9 rounded-lg border px-2.5 text-[11px] font-bold transition",
                    !isSubmitDisabled
                      ? "border-blue-200 bg-blue-50 text-blue-700 active:scale-95"
                      : "border-slate-200 bg-slate-50 text-slate-300 cursor-not-allowed"
                  )}
                >
                  {isOrdersAudit ? "Próx. OR" : "Siguiente"}
                </button>
              )}
              <button
                type="button"
                onClick={() => handleAuditSubmit("finish")}
                disabled={isSubmitDisabled}
                className={cn(
                  "h-9 rounded-lg px-3.5 text-[11px] font-bold transition",
                  !isSubmitDisabled
                    ? "bg-slate-950 text-white active:scale-95"
                    : "bg-slate-100 text-slate-400 cursor-not-allowed"
                )}
              >
                {isSendingToSheet ? "Guardando..." : "Guardar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
