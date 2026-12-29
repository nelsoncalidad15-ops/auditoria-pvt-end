import { useEffect, useState } from "react";
import { Download, Share, MoreVertical, X } from "lucide-react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function InstallAppButton() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [showManualHelp, setShowManualHelp] = useState(false);

  const isIos =
    typeof window !== "undefined" &&
    /iphone|ipad|ipod/i.test(window.navigator.userAgent);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      (window.navigator as { standalone?: boolean }).standalone === true;
    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setShowManualHelp(false);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  if (isInstalled) return null;

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice.outcome === "accepted") {
          setIsInstalled(true);
        }
        setDeferredPrompt(null);
        return;
      } catch {
        setDeferredPrompt(null);
      }
    }
    setShowManualHelp(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstallClick}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#001e50] px-2.5 text-[10px] font-bold uppercase tracking-wider text-white transition hover:bg-blue-700 active:scale-95 dark:bg-blue-600"
        title="Instalar aplicación en el dispositivo"
      >
        <Download className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Instalar</span>
      </button>

      {showManualHelp && (
        <div className="fixed inset-0 z-[220] flex items-center justify-center p-4">
          <div
            onClick={() => setShowManualHelp(false)}
            className="absolute inset-0 bg-slate-950/60"
          />
          <div className="relative w-full max-w-xs rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-white/10 dark:bg-slate-900">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 dark:text-white">
                Instalar Auditoría VW
              </h3>
              <button
                type="button"
                onClick={() => setShowManualHelp(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIos ? (
              <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="font-black text-blue-600">1.</span>
                  <span>
                    Tocá el botón <strong>Compartir</strong> <Share className="inline h-3.5 w-3.5 text-blue-600" /> en la barra de Safari.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-black text-blue-600">2.</span>
                  <span>
                    Elegí <strong>“Agregar a pantalla de inicio”</strong> y luego <strong>Agregar</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2">
                  <span className="font-black text-blue-600">1.</span>
                  <span>
                    Tocá el menú <MoreVertical className="inline h-3.5 w-3.5 text-blue-600" /> arriba a la derecha del navegador.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="font-black text-blue-600">2.</span>
                  <span>
                    Elegí <strong>“Instalar aplicación”</strong> o <strong>“Agregar a la pantalla principal”</strong>.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowManualHelp(false)}
              className="mt-4 h-9 w-full rounded-lg bg-[#001e50] text-xs font-bold text-white"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </>
  );
}
