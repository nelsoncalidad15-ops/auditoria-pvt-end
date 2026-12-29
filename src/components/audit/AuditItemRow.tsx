import { memo, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, CheckCircle2, History, Mic, MicOff, MinusCircle, Trash2, XCircle, HelpCircle, Info, Sparkles } from "lucide-react";
import { cn, getRenderablePhotoUrl } from "../../lib/utils";
import { AuditItem, AuditItemPriority, CalculatedItemResult, OrResponsibleRole } from "../../types";

interface AuditItemRowProps {
  rowId?: string;
  question: string;
  index: number;
  item?: AuditItem;
  required?: boolean;
  block?: string;
  description?: string;
  responsibleRoles?: OrResponsibleRole[];
  scoreAreas?: string[];
  allowsNa?: boolean;
  priority?: AuditItemPriority;
  guidance?: string;
  requiresCommentOnFail?: boolean;
  emphasized?: boolean;
  showStructuredQuestion?: boolean;
  compactMeta?: boolean;
  quickMode?: boolean;
  compact?: boolean;
  isActive?: boolean;
  observationSuggestions?: string[];
  onActivate?: () => void;
  onStatusToggle: (status: "pass" | "fail" | "na") => void;
  onCommentUpdate: (comment: string) => void;
  onPhotoUpdate: (photoUrl?: string) => void;
  weight?: number;
  isCalculated?: boolean;
  calculatedResult?: CalculatedItemResult;
}

async function compressImage(file: File) {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(reader.error || new Error("No se pudo leer la imagen."));
    reader.readAsDataURL(file);
  });

  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("No se pudo procesar la imagen seleccionada."));
    img.src = dataUrl;
  });

  const maxDimension = 1280;
  const scale = Math.min(1, maxDimension / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));

  const context = canvas.getContext("2d");
  if (!context) {
    return dataUrl;
  }

  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.78);
}

function AuditItemRowBase({
  rowId,
  question,
  index,
  item,
  description,
  allowsNa = true,
  guidance,
  requiresCommentOnFail = false,
  emphasized = false,
  showStructuredQuestion = false,
  isActive = false,
  observationSuggestions = [],
  onActivate,
  onStatusToggle,
  onCommentUpdate,
  onPhotoUpdate,
  quickMode = false,
  compact = false,
  isCalculated = false,
  calculatedResult,
}: AuditItemRowProps) {
  const [showComment, setShowComment] = useState(false);
  const [showGuidance, setShowGuidance] = useState(false);
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [photoLoadFailed, setPhotoLoadFailed] = useState(false);
  const [lastStatusChange, setLastStatusChange] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const recognitionRef = useRef<any>(null);

  const separatorIndex = question.indexOf(":");
  const hasStructuredCopy = showStructuredQuestion && separatorIndex > -1;
  const questionTitle = hasStructuredCopy ? question.slice(0, separatorIndex).trim() : question;
  const questionHint = hasStructuredCopy ? question.slice(separatorIndex + 1).trim() : "";
  const questionOrderMatch = questionTitle.match(/^(\d+)[.)\-\s]+(.+)$/);
  const questionOrder = questionOrderMatch?.[1] ?? String(index + 1);
  const questionMainCopy = questionOrderMatch?.[2] ?? questionTitle;
  
  const hasComment = Boolean(item?.comment?.trim());
  const hasPhoto = Boolean(item?.photoUrl);
  const renderablePhotoUrl = getRenderablePhotoUrl(item?.photoUrl);

  useEffect(() => {
    setPhotoLoadFailed(false);
  }, [item?.photoUrl]);

  useEffect(() => {
    if (item?.status === "fail" && requiresCommentOnFail && !item?.comment?.trim()) {
      setShowComment(true);
    }
  }, [item?.comment, item?.status, requiresCommentOnFail]);

  const toggleListening = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isListening) {
      recognitionRef.current?.stop();
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Tu navegador no soporta el reconocimiento de voz.");
      return;
    }

    if (!recognitionRef.current) {
      const recognition = new SpeechRecognition();
      recognition.lang = "es-AR";
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join("");
        
        onCommentUpdate(transcript);
      };

      recognitionRef.current = recognition;
    }

    recognitionRef.current.start();
    setShowComment(true);
  };

  const applyObservationSuggestion = (suggestion: string) => {
    const currentComment = item?.comment?.trim() || "";
    const nextComment = currentComment
      ? `${currentComment}${/[.!?]$/.test(currentComment) ? "" : "."} ${suggestion}`
      : suggestion;

    onCommentUpdate(nextComment);
    setShowComment(true);
  };

  const handlePhotoSelection = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsProcessingPhoto(true);
    try {
      const compressedImage = await compressImage(file);
      onPhotoUpdate(compressedImage);
      setShowComment(true);
    } catch {
      alert("No se pudo adjuntar la foto.");
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  if (isCalculated) {
    const state = calculatedResult?.state ?? "pending";
    const stateLabel = state === "complete"
      ? "Calculado"
      : state === "provisional"
        ? "Provisorio"
        : state === "not_applicable"
          ? "Sin dato aplicable"
          : "Pendiente";
    const scoreLabel = typeof calculatedResult?.score === "number"
      ? `${calculatedResult.score.toLocaleString("es-AR", { maximumFractionDigits: 1 })}%`
      : "—";

    return (
      <motion.div
        id={rowId}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.05 }}
        className={cn(
          "premium-card p-5 space-y-4 scroll-mt-32 border-blue-500/20 bg-blue-500/[0.03]",
          state === "pending" && "border-dashed border-amber-400/40 bg-amber-500/[0.03]",
          state === "provisional" && "border-amber-400/40 bg-amber-500/[0.04]",
        )}
      >
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2 min-w-0">
            <div className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-blue-600 dark:text-blue-300">
              <Sparkles className="h-3.5 w-3.5" />
              Indicador calculado · {stateLabel}
            </div>
            <p className="text-[15px] font-black leading-tight text-slate-900 dark:text-white">
              <span className="text-blue-600 dark:text-blue-400 mr-1">{questionOrder}.</span> {questionMainCopy}
            </p>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {calculatedResult?.detail || "Pendiente de una regla de cálculo configurada en Sheets."}
            </p>
          </div>
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-blue-500/20 bg-white/70 px-4 py-3 text-right shadow-sm dark:bg-slate-950/40 md:min-w-32">
            <div>
              <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Resultado</p>
              <p className="text-2xl font-black text-blue-700 dark:text-blue-300">{scoreLabel}</p>
            </div>
          </div>
        </div>
        {calculatedResult?.sources?.length ? (
          <details className="rounded-xl border border-slate-200/80 bg-white/70 px-3 py-2 text-xs dark:border-white/10 dark:bg-slate-950/30">
            <summary className="cursor-pointer font-bold text-slate-600 dark:text-slate-300">Ver fuentes del cálculo</summary>
            <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
              {calculatedResult.sources.map((source) => (
                <div key={source.name} className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                  <span className="font-medium text-slate-600 dark:text-slate-300">{source.name}</span>
                  <span className="font-black text-slate-800 dark:text-white">
                    {source.status === "pending" ? "Pendiente" : source.status === "na" ? "N/A" : `${source.score}%`}
                  </span>
                </div>
              ))}
            </div>
          </details>
        ) : null}
      </motion.div>
    );
  }
  return (
    <motion.div
      id={rowId}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      onClick={onActivate}
      className={cn(
        "premium-card scroll-mt-32 transition-all duration-500",
        compact ? "rounded-xl border border-slate-200/80 p-3 space-y-2 shadow-none" : "p-5 space-y-4",
        item?.status === "pass" ? "bg-emerald-500/5 border-emerald-500/20 shadow-emerald-500/5" :
        item?.status === "fail" ? "bg-red-500/5 border-red-500/20 shadow-red-500/5" :
        item?.status === "na" ? "bg-slate-500/5 border-slate-500/10 opacity-70" :
        "bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800",
        emphasized && "ring-2 ring-blue-500 shadow-xl scale-[1.02]",
        isActive && !emphasized && "ring-1 ring-slate-400 dark:ring-slate-600 shadow-lg",
        item?.status === "fail" && !hasComment && requiresCommentOnFail && "animate-pulse border-red-500/40"
      )}
    >
      {item?.status === "fail" && (
        <div className="absolute top-0 left-0 w-1.5 h-full bg-red-500 rounded-l-2xl opacity-50 z-10" />
      )}
      {item?.status === "pass" && (
        <div className="absolute top-0 left-0 w-1.5 h-full bg-emerald-500 rounded-l-2xl opacity-50 z-10" />
      )}
      <div className={cn("flex flex-col md:flex-row md:items-center justify-between", compact ? "gap-3" : "gap-6")}>
        <div className={cn("flex-1 min-w-0", compact ? "space-y-1.5" : "space-y-2")}>
          <p className={cn("font-black leading-tight text-slate-900 dark:text-white group-hover:text-[--accent-neon] transition-colors", compact ? "text-sm" : "text-[15px]")}>
            <span className="text-blue-600 dark:text-blue-400 mr-1">{questionOrder}.</span> {questionMainCopy}
          </p>
          {(questionHint || description) && (
            <p className="text-[11px] leading-relaxed text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 rounded-xl px-3 py-2 border border-slate-100 dark:border-slate-800">
              {questionHint || description}
            </p>
          )}
          
          <AnimatePresence>
            {showGuidance && guidance && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="p-5 rounded-[1.5rem] bg-gradient-to-br from-blue-600/10 to-blue-600/5 border border-blue-500/20 text-xs font-medium text-blue-900 dark:text-blue-300 leading-relaxed shadow-inner">
                  <div className="flex items-start gap-3">
                    <div className="h-5 w-5 rounded-lg bg-blue-500 text-white flex items-center justify-center shrink-0">
                       <Info className="h-3 w-3" />
                    </div>
                    <span className="italic">{guidance}</span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {requiresCommentOnFail && item?.status === "fail" && !hasComment && (
            <p className="text-[10px] font-black text-red-500 uppercase tracking-widest animate-pulse">Nota obligatoria</p>
          )}
        </div>

        <div className={cn("flex flex-col items-center justify-center w-full md:w-auto shrink-0 gap-3", quickMode && "hidden md:flex")}>
            {guidance && (
              <button
                onClick={(e) => { e.stopPropagation(); setShowGuidance(!showGuidance); }}
                className={cn(
                  "hidden md:flex items-center justify-center h-8 w-8 rounded-full transition-all",
                  showGuidance ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <HelpCircle className="h-4 w-4" />
              </button>
            )}
            <div className={cn("flex justify-center w-full", compact ? "gap-2" : "gap-3")}>
              {[
                { id: "pass", label: "SI", icon: CheckCircle2, bg: "bg-emerald-500", glow: "rgba(16, 185, 129, 0.4)" },
                { id: "fail", label: "NO", icon: XCircle, bg: "bg-red-500", glow: "rgba(239, 68, 68, 0.4)" },
                { id: "na", label: "N/A", icon: MinusCircle, bg: "bg-slate-500", glow: "rgba(100, 116, 139, 0.4)" },
              ].map((btn) => (
                <button
                  key={btn.id}
                  disabled={btn.id === "na" && !allowsNa}
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    onStatusToggle(btn.id as any);
                    setLastStatusChange(btn.id);
                    setTimeout(() => setLastStatusChange(null), 1000);
                  }}
                  className={cn(
                    "flex flex-col items-center justify-center gap-1 border-2 transition-all active:scale-95 relative overflow-hidden",
                    compact ? "flex-1 md:flex-none h-10 md:h-9 px-3 min-w-[3.75rem] rounded-lg !flex-row !border" : "flex-1 md:flex-none h-16 md:h-16 md:w-20 rounded-2xl md:rounded-[2rem]",
                    item?.status === btn.id
                      ? `${btn.bg} border-transparent text-white shadow-lg`
                      : "bg-white dark:bg-slate-900 border-slate-100 dark:border-white/5 text-slate-500 hover:border-slate-200 dark:hover:border-white/10",
                    btn.id === "na" && !allowsNa && "opacity-20 cursor-not-allowed"
                  )}
                  style={{ boxShadow: item?.status === btn.id ? `0 10px 25px ${btn.glow}` : 'none' }}
                >
                  <AnimatePresence>
                    {lastStatusChange === btn.id && (
                      <motion.div
                        initial={{ scale: 0, opacity: 1 }}
                        animate={{ scale: 3, opacity: 0 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 bg-white/40 rounded-full"
                      />
                    )}
                  </AnimatePresence>
                  <btn.icon className={cn(compact ? "h-3.5 w-3.5" : "h-6 w-6", "relative z-10 transition-transform", item?.status === btn.id && "scale-110")} />
                  <span className="text-[10px] font-black uppercase tracking-widest relative z-10">{btn.label}</span>
                </button>
              ))}
            </div>
        </div>
      </div>

      <div className={cn("flex gap-2", quickMode && "md:w-1/3 ml-auto", compact && "md:w-[14rem] md:ml-auto")}>
        <button
          onClick={(e) => { e.stopPropagation(); setShowComment(!showComment); }}
          className={cn(
            compact ? "flex-1 h-7 rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wider transition-all" : "flex-1 h-10 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest transition-all",
            showComment || hasComment ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900" : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
          )}
        >
          <History className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{hasComment ? "Ver Nota" : "Añadir Nota"}</span>
          <span className="sm:hidden">{hasComment ? "Nota" : "Nota"}</span>
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}
          disabled={isProcessingPhoto}
          className={cn(
            compact ? "flex-1 h-7 rounded-lg flex items-center justify-center gap-1.5 text-[10px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700" : "flex-1 h-10 rounded-xl flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-widest bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700",
            hasPhoto && "text-blue-600 dark:text-blue-400 border border-blue-100 dark:border-blue-500/20",
            item?.status === "fail" && !hasPhoto && "border border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100"
          )}
        >
          <Camera className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{isProcessingPhoto ? "Procesando..." : hasPhoto ? "Evidencia lista" : item?.status === "fail" ? "Adjuntar evidencia" : "Añadir Foto"}</span>
          <span className="sm:hidden">{isProcessingPhoto ? "..." : "Foto"}</span>
        </button>
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handlePhotoSelection} />

      {hasPhoto && !showComment && (
        <div className="flex items-center gap-2.5 rounded-xl border border-blue-100 bg-blue-50/40 p-2 dark:border-blue-500/20 dark:bg-blue-500/10" onClick={(e) => e.stopPropagation()}>
          {!photoLoadFailed ? (
            <a href={item?.photoUrl} target="_blank" rel="noreferrer" className="shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-700">
              <img
                src={renderablePhotoUrl}
                alt="Evidencia adjunta"
                onError={() => setPhotoLoadFailed(true)}
                className="h-14 w-20 object-cover"
              />
            </a>
          ) : null}
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-slate-700 dark:text-slate-200">Evidencia fotográfica adjunta</p>
            <a
              href={item?.photoUrl}
              target="_blank"
              rel="noreferrer"
              className="text-[10px] font-bold text-blue-600 hover:underline dark:text-blue-400"
            >
              Abrir foto completa
            </a>
          </div>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPhotoUpdate(undefined); }}
            title="Quitar foto"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <AnimatePresence>
        {showComment && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden space-y-4">
            {item?.photoUrl && (
              <div className="relative group rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
                {!photoLoadFailed ? (
                  <a href={item.photoUrl} target="_blank" rel="noreferrer" className="block">
                    <img
                      src={renderablePhotoUrl}
                      alt="Evidencia"
                      onError={() => setPhotoLoadFailed(true)}
                      className="w-full h-48 object-cover"
                    />
                  </a>
                ) : (
                  <a
                    href={item.photoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-20 items-center justify-center gap-2 bg-slate-50 text-xs font-bold text-blue-600 hover:underline dark:bg-slate-800 dark:text-blue-400"
                  >
                    <Camera className="h-4 w-4" />
                    Abrir evidencia en Google Drive
                  </a>
                )}
                <button
                  onClick={(e) => { e.stopPropagation(); onPhotoUpdate(undefined); }}
                  className="absolute top-3 right-3 p-2 bg-red-500 text-white rounded-xl shadow-lg active:scale-90"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            )}
            
            <div className="relative">
              <textarea
                value={item?.comment || ""}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onCommentUpdate(e.target.value)}
                placeholder="Escribe una observación o dictado por voz..."
                className="w-full h-24 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-sm focus:ring-2 focus:ring-blue-500/20 transition-all outline-none resize-none pr-12"
              />
              <button
                onClick={toggleListening}
                className={cn(
                  "absolute bottom-3 right-3 h-9 w-9 rounded-xl flex items-center justify-center transition-all shadow-md",
                  isListening ? "bg-red-500 text-white animate-pulse" : "bg-white dark:bg-slate-700 text-slate-500"
                )}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
            </div>

            {observationSuggestions.length > 0 && (
              <div className="space-y-3 pt-2">
                <div className="flex items-center gap-2">
                  <div className="h-1 w-1 rounded-full bg-blue-500" />
                  <p className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-400">Sugerencias rápidas</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {observationSuggestions.map((s, i) => (
                    <motion.button
                      key={s}
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: i * 0.03 }}
                      onClick={(e) => { e.stopPropagation(); applyObservationSuggestion(s); }}
                      className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 hover:bg-blue-600 hover:text-white dark:hover:bg-blue-600 border border-slate-200 dark:border-slate-700 hover:border-transparent text-[11px] font-bold text-slate-700 dark:text-slate-300 transition-all active:scale-95 shadow-sm"
                    >
                      {s}
                    </motion.button>
                  ))}
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

export const AuditItemRow = memo(AuditItemRowBase);
