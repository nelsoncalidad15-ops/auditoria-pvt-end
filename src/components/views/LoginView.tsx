import { ArrowRight, ClipboardCheck, Eye, ShieldCheck } from "lucide-react";
import { AuditUserProfile } from "../../types";
import { InstallAppButton } from "../common/InstallAppButton";

const PROFILES = [
  {
    id: "auditor" as const,
    label: "Auditor",
    icon: ClipboardCheck,
    description: "Realiza controles de OR y procesos en campo.",
    iconClass: "bg-[#001e50]/10 text-[#001e50]",
  },
  {
    id: "supervisor" as const,
    label: "Supervisor",
    icon: ShieldCheck,
    description: "Gestiona estructura, auditorías y sincronización.",
    iconClass: "bg-blue-50 text-blue-700",
  },
  {
    id: "consulta" as const,
    label: "Consulta",
    icon: Eye,
    description: "Revisa indicadores, informes e historial.",
    iconClass: "bg-emerald-50 text-emerald-700",
  },
];

interface LoginViewProps {
  appTitle: string;
  isLoggingIn: boolean;
  firebaseEnabled: boolean;
  user: { displayName?: string | null; email?: string | null } | null;
  onSelectProfile: (profile: AuditUserProfile) => void;
  onLogin: () => void;
}

export function LoginView({ isLoggingIn, firebaseEnabled, user, onSelectProfile, onLogin }: LoginViewProps) {
  return (
    <main className="min-h-[100dvh] flex flex-col bg-[#f4f7fa] text-[#001e50]">
      {/* Compact Header */}
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/95 px-4 py-3 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={`${import.meta.env.BASE_URL}images/autosol-vw-logo.png`}
              alt="Volkswagen Autosol"
              className="h-7 w-auto shrink-0 sm:h-8"
            />
            <span className="border-l border-slate-200 pl-3 text-sm font-bold text-slate-600 sm:text-base">
              Auditoría
            </span>
          </div>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-semibold text-slate-400 md:inline">
              Control de Procesos Postventa
            </span>
            <InstallAppButton />
          </div>
        </div>
      </header>

      {/* Crisp, Lightweight Hero */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-[#eaf2f7]">
        <img
          src={`${import.meta.env.BASE_URL}images/fachada-autosol.jpg`}
          alt="Concesionario Autosol Volkswagen"
          loading="eager"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover object-center sm:object-[68%_50%]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-white/88 via-white/80 to-white/92 sm:bg-gradient-to-r sm:from-[#f7f9fc] sm:via-[#f7f9fc]/92 sm:to-transparent" />

        <div className="relative mx-auto max-w-6xl px-4 py-7 sm:px-8 sm:py-12">
          <div className="max-w-lg space-y-2.5 sm:space-y-3.5">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-[#165b91]">
              <span className="h-0.5 w-5 rounded-full bg-[#008bc5]" />
              Autosol Volkswagen
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-[#001e50] leading-[1.08] sm:text-5xl">
              Control claro.
              <span className="block font-semibold text-[#2d6f96]">Mejora constante.</span>
            </h1>
            <p className="text-sm font-medium leading-relaxed text-slate-600 sm:text-base">
              Auditá órdenes y procesos de postventa rápido desde el celular o la computadora.
            </p>
          </div>
        </div>
      </section>

      {/* Profile Selector (immediately visible on mobile!) */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-5 sm:px-8 sm:py-8" aria-labelledby="access-title">
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#165b91]">
              Acceso rápido
            </p>
            <h2 id="access-title" className="text-lg font-extrabold tracking-tight text-[#001e50] sm:text-xl">
              Elegí tu perfil
            </h2>
          </div>
          <span className="text-xs font-medium text-slate-500">
            Ingresá en un toque según tu rol.
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PROFILES.map((profile) => (
            <button
              key={profile.id}
              type="button"
              onClick={() => onSelectProfile(profile.id)}
              className="group flex items-center gap-3.5 rounded-xl border border-slate-200/90 bg-white p-4 text-left shadow-xs transition hover:border-blue-400 hover:shadow-md active:scale-[0.99]"
            >
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${profile.iconClass}`}>
                <profile.icon className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-sm font-extrabold text-[#001e50] sm:text-[15px]">
                  {profile.label}
                </strong>
                <span className="mt-0.5 block text-xs leading-snug text-slate-500">
                  {profile.description}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-blue-600" />
            </button>
          ))}
        </div>

        {firebaseEnabled && (
          <button
            type="button"
            className="mt-4 inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
            onClick={onLogin}
            disabled={isLoggingIn}
          >
            {user ? `Conectado como ${user.displayName || user.email}` : isLoggingIn ? "Conectando…" : "Sincronizar con Google"}
          </button>
        )}
      </section>

      <footer className="border-t border-slate-200/80 bg-white px-4 py-3 text-xs font-medium text-slate-400 sm:px-8">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <span>Autosol Volkswagen</span>
          <span>Postventa · 2026</span>
        </div>
      </footer>
    </main>
  );
}
