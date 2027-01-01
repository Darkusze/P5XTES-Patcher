// Selector segmentado de idioma de la interfaz (ES | EN).
// Se usa en Ajustes (variante completa) y en la parte inferior del Sidebar
// (variante compacta). El cambio es inmediato y se guarda en localStorage.

import { useI18n, type UiLang } from "../i18n/useI18n";
import { Button } from "./ui";

const OPCIONES: ReadonlyArray<{ id: UiLang; code: string }> = [
  { id: "es", code: "ES" },
  { id: "en", code: "EN" },
];

export function LanguageSwitch({
  variant = "compact",
  className = "",
}: {
  variant?: "compact" | "full";
  className?: string;
}) {
  const { lang, setLang, t } = useI18n();

  if (variant === "compact") {
    return (
      <div
        role="group"
        aria-label={t("language.switchAria")}
        className={`flex items-center gap-1.5 ${className}`}
      >
        {OPCIONES.map((opcion) => {
          const activo = lang === opcion.id;
          const nombre = t(opcion.id === "es" ? "language.spanish" : "language.english");
          return (
            <button
              key={opcion.id}
              type="button"
              aria-pressed={activo}
              aria-label={nombre}
              title={nombre}
              onClick={() => setLang(opcion.id)}
              className={`slab cut-xs flex-1 px-2.5 py-1.5 text-xs font-bold tracking-wide transition-colors duration-150 ${
                activo
                  ? "bg-blood text-white"
                  : "bg-ink-800 text-smoke hover:bg-ink-600 hover:text-bone"
              }`}
            >
              <span className="unslab">{opcion.code}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label={t("language.switchAria")}
      className={`flex flex-wrap items-center gap-2 ${className}`}
    >
      {OPCIONES.map((opcion) => {
        const activo = lang === opcion.id;
        const nombre = t(opcion.id === "es" ? "language.spanish" : "language.english");
        return (
          <Button
            key={opcion.id}
            variant={activo ? "primary" : "outline"}
            aria-pressed={activo}
            onClick={() => setLang(opcion.id)}
            className="justify-start px-3"
          >
            <span className="flex min-w-0 items-center gap-2">
              <span className="min-w-7 text-xs font-bold tabular-nums">{opcion.code}</span>
              <span>{nombre}</span>
            </span>
          </Button>
        );
      })}
    </div>
  );
}
