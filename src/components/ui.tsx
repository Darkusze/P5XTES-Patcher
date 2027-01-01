// Primitivas visuales compartidas.
// Todas comparten el motivo "papel cortado": esquinas a 45°, sin redondeos,
// jerarquía por borde (no por sombra, salvo el modal que flota sobre el resto).

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import { IconCheck, IconRefresh, IconX } from "./icons";
import { useI18n } from "../i18n/useI18n";

// ---------- Toasts ----------

interface Toast {
  id: number;
  message: string;
  tipo: "info" | "exito" | "error";
}

const ToastCtx = createContext<(message: string, tipo?: Toast["tipo"]) => void>(
  () => {},
);

export function useToast() {
  return useContext(ToastCtx);
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const push = useCallback((message: string, tipo: Toast["tipo"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, message, tipo }]);
    window.setTimeout(() => {
      setToasts((t) => t.filter((x) => x.id !== id));
    }, 3400);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-6 right-6 z-50 flex w-[340px] flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className="toast-in pointer-events-auto bg-ink-700 p-px"
          >
            <div className="cut-xs flex items-start gap-2.5 bg-ink-850 px-4 py-3">
              <span
                className={
                  "mt-1 h-2.5 w-2.5 shrink-0 " +
                  (t.tipo === "error"
                    ? "bg-blood"
                    : t.tipo === "exito"
                      ? "bg-gold"
                      : "bg-smoke")
                }
                aria-hidden="true"
              />
              <p className="text-sm leading-snug text-bone">{t.message}</p>
            </div>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ---------- Botones ----------

type Variant = "primary" | "outline" | "ghost" | "danger" | "gold";

const VARIANTES: Record<Variant, string> = {
  primary:
    "bg-blood text-white hover:bg-blood-bright active:bg-blood-deep disabled:bg-ink-700 disabled:text-smoke",
  outline:
    "bg-ink-950 text-bone inset-ring inset-ring-ink-600 hover:inset-ring-bone active:bg-ink-800 disabled:text-smoke disabled:inset-ring-ink-700",
  ghost:
    "bg-transparent text-smoke hover:bg-ink-800 hover:text-bone active:bg-ink-700 disabled:text-ink-600",
  danger:
    "bg-transparent text-bone inset-ring inset-ring-blood hover:bg-blood hover:text-white active:bg-blood-deep disabled:text-smoke disabled:inset-ring-ink-700",
  gold: "bg-gold text-ink-950 hover:brightness-110 active:brightness-95 disabled:bg-ink-700 disabled:text-smoke",
};

export function Button({
  variant = "primary",
  className = "",
  children,
  type = "button",
  ref,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type={type}
      className={`slab cut-xs inline-flex select-none items-center justify-center gap-2 px-4 py-2 text-sm font-semibold transition-colors duration-150 disabled:font-medium ${VARIANTES[variant]} ${className}`}
      {...rest}
    >
      <span className="unslab inline-flex items-center gap-2">{children}</span>
    </button>
  );
}

export function IconButton({
  label,
  className = "",
  children,
  ref,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  ref?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={`slab inline-flex h-8 w-8 items-center justify-center text-smoke transition-colors duration-150 hover:bg-ink-700 hover:text-bone ${className}`}
      {...rest}
    >
      <span className="unslab">{children}</span>
    </button>
  );
}

// ---------- Marco cortado (borde por doble capa con la misma esquina) ----------

export function Cut({
  edge = "bg-ink-700",
  hoverEdge = "",
  tam = "md",
  className = "",
  innerClassName = "",
  children,
}: {
  edge?: string;
  hoverEdge?: string;
  tam?: "md" | "sm" | "xs";
  className?: string;
  innerClassName?: string;
  children: ReactNode;
}) {
  const tamCls = tam === "md" ? "" : tam === "sm" ? "cut-sm" : "cut-xs";
  return (
    <div className={`cut ${tamCls} p-px ${edge} ${hoverEdge} ${className}`}>
      <div className={`cut ${tamCls} h-full w-full ${innerClassName}`}>
        {children}
      </div>
    </div>
  );
}

// ---------- Chip de estado ----------

export type ChipEstado =
  | "al-dia"
  | "actualizacion"
  | "no-instalado"
  | "no-disponible"
  | "descargando"
  | "comprobando";

export function Chip({
  estado,
  className = "",
}: {
  estado: ChipEstado;
  className?: string;
}) {
  const { t } = useI18n();
  const base =
    "cut-xs inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold";
  switch (estado) {
    case "al-dia":
      return (
        <span className={`${base} text-bone inset-ring inset-ring-ink-600 ${className}`}>
          <IconCheck className="h-3.5 w-3.5 text-gold" />
          {t("chip.upToDate")}
        </span>
      );
    case "actualizacion":
      return (
        <span className={`${base} bg-gold text-ink-950 ${className}`}>
          <IconRefresh className="h-3.5 w-3.5" />
          {t("chip.updateAvailable")}
        </span>
      );
    case "no-instalado":
      return (
        <span className={`${base} text-smoke inset-ring inset-ring-ink-600 ${className}`}>
          {t("chip.notInstalled")}
        </span>
      );
    case "no-disponible":
      return (
        <span className={`${base} text-smoke inset-ring inset-ring-ink-700 ${className}`}>
          {t("chip.unavailable")}
        </span>
      );
    case "descargando":
      return (
        <span className={`${base} breathe bg-blood text-white ${className}`}>
          {t("chip.downloading")}
        </span>
      );
    case "comprobando":
      return (
        <span className={`${base} breathe text-smoke inset-ring inset-ring-ink-600 ${className}`}>
          {t("chip.checking")}
        </span>
      );
  }
}

// ---------- Barra de progreso ----------

export function Progress({
  valor,
  activa,
  label,
}: {
  valor: number;
  activa: boolean;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <Cut tam="xs" edge="bg-ink-700" className="h-3 flex-1">
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(valor)}
          className="relative h-full w-full bg-ink-800"
        >
          <div
            className="relative h-full overflow-hidden bg-blood transition-[width] duration-150 ease-out"
            style={{ width: `${valor}%` }}
          >
            {activa && (
              <div className="absolute -inset-x-3 inset-y-0 overflow-hidden">
                <div className="barber h-full w-full" />
              </div>
            )}
          </div>
        </div>
      </Cut>
      <span className="w-12 text-right text-xs tabular-nums text-smoke">
        {Math.round(valor)}%
      </span>
    </div>
  );
}

// ---------- Interruptor ----------

export function Toggle({
  activo,
  onChange,
  label,
}: {
  activo: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={label}
      onClick={() => onChange(!activo)}
      className={`cut-xs relative h-6 w-11 shrink-0 transition-colors duration-150 ${
        activo ? "bg-blood" : "bg-ink-700"
      }`}
    >
      <span
        aria-hidden="true"
        className={`cut-xs absolute left-1 top-1 h-4 w-4 transition-transform duration-150 ${
          activo ? "translate-x-5 bg-white" : "translate-x-0 bg-smoke"
        }`}
      />
    </button>
  );
}

// ---------- Rejilla etiqueta / valor (sin metadatos unidos con puntos) ----------

export function MetaGrid({
  filas,
  className = "",
}: {
  filas: Array<{ k: string; v: ReactNode }>;
  className?: string;
}) {
  return (
    <dl className={`grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-sm ${className}`}>
      {filas.map((f) => (
        <div key={f.k} className="contents">
          <dt className="text-smoke">{f.k}</dt>
          <dd className="text-right font-semibold tabular-nums text-bone">{f.v}</dd>
        </div>
      ))}
    </dl>
  );
}

// ---------- Cabecera de página ----------

export function PageHead({
  titulo,
  children,
}: {
  titulo: string;
  children?: ReactNode;
}) {
  return (
    <header className="relative flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-6">
      {/* Semitonos: única textura de la app, evoca la impresión/cómic de P5X. */}
      <div
        aria-hidden="true"
        className="halftone pointer-events-none absolute inset-y-0 right-0 w-[46%]"
      />
      <div className="relative">
        <h1 className="display slant text-[44px] leading-none text-bone">
          {titulo}
        </h1>
        <div aria-hidden="true" className="slab mt-2 h-1.5 w-16 bg-blood" />
      </div>
      {children && <div className="relative flex items-end gap-4">{children}</div>}
    </header>
  );
}

// ---------- Modal informativo ----------

export function InfoModal({
  abierto,
  titulo,
  children,
  onCerrar,
}: {
  abierto: boolean;
  titulo: string;
  children: ReactNode;
  onCerrar: () => void;
}) {
  const { t } = useI18n();
  const cerrarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const antes = document.activeElement as HTMLElement | null;
    cerrarRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      antes?.focus();
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6"
      onClick={onCerrar}
    >
      <Cut edge="bg-ink-600" className="w-[500px] shadow-[0_18px_60px_rgba(0,0,0,0.55)]">
        <div
          className="bg-ink-850 p-6"
          role="dialog"
          aria-modal="true"
          aria-label={titulo}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <h2 className="display slant text-2xl text-bone">{titulo}</h2>
            <IconButton label={t("common.close")} onClick={onCerrar}>
              <IconX className="h-4.5 w-4.5" />
            </IconButton>
          </div>
          <div className="mt-4 max-h-[55vh] overflow-y-auto pr-1 text-sm leading-relaxed text-smoke">
            {children}
          </div>
          <div className="mt-6 flex justify-end">
            <Button ref={cerrarRef} onClick={onCerrar}>
              {t("common.close")}
            </Button>
          </div>
        </div>
      </Cut>
    </div>
  );
}

// ---------- Modal de confirmación ----------
// Único elemento con sombra: flota por encima de todo el contenido (elevación real).

export function ConfirmModal({
  abierto,
  titulo,
  descripcion,
  confirmarTexto,
  peligroso,
  onConfirmar,
  onCerrar,
}: {
  abierto: boolean;
  titulo: string;
  descripcion: ReactNode;
  confirmarTexto: string;
  peligroso?: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
}) {
  const { t } = useI18n();
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const antes = document.activeElement as HTMLElement | null;
    cancelarRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCerrar();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      antes?.focus();
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6"
      onClick={onCerrar}
    >
      <Cut
        edge="bg-ink-600"
        className="w-[460px] shadow-[0_18px_60px_rgba(0,0,0,0.55)]"
      >
        <div
          className="bg-ink-850 p-6"
          role="alertdialog"
          aria-modal="true"
          aria-label={titulo}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <h2 className="display slant text-2xl text-bone">{titulo}</h2>
            <IconButton label={t("common.close")} onClick={onCerrar}>
              <IconX className="h-4.5 w-4.5" />
            </IconButton>
          </div>
          <div className="mt-3 text-sm leading-relaxed text-smoke">
            {descripcion}
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="ghost" ref={cancelarRef} onClick={onCerrar}>
              {t("common.cancel")}
            </Button>
            <Button
              variant={peligroso ? "danger" : "primary"}
              onClick={onConfirmar}
            >
              {confirmarTexto}
            </Button>
          </div>
        </div>
      </Cut>
    </div>
  );
}
