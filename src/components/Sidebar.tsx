// Barra lateral fija: navegación sin scroll entre las cuatro secciones.
// El elemento más importante (INICIAR JUEGO) vive abajo, siempre a la vista:
// es la acción más frecuente de un launcher de parches.

import { useState } from "react";
import type { PageId } from "../App";
import { backend, mensajeError, type ServerId } from "../lib/backend";
import { useAppVersion } from "../lib/appVersion";
import { useI18n, type TranslationKey } from "../i18n/useI18n";
import { IconChip, IconDeck, IconFolder, IconHome, IconSliders } from "./icons";
import { LanguageSwitch } from "./LanguageSwitch";
import { Button, useToast } from "./ui";

const NAV: Array<{ id: PageId; labelKey: TranslationKey; icon: typeof IconHome }> = [
  { id: "inicio", labelKey: "nav.home", icon: IconHome },
  { id: "mods", labelKey: "nav.mods", icon: IconChip },
  { id: "ajustes", labelKey: "nav.settings", icon: IconSliders },
  { id: "comunidad", labelKey: "nav.community", icon: IconDeck },
];

export function Sidebar({
  page,
  rutaJuego,
  rutaValida,
  servidor,
}: {
  page: PageId;
  rutaJuego: string;
  rutaValida: boolean;
  servidor: ServerId;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const version = useAppVersion();
  const [lanzando, setLanzando] = useState(false);

  async function lanzarJuego() {
    if (!rutaValida) {
      toast(t("common.needValidPath"), "error");
      return;
    }
    setLanzando(true);
    try {
      const descripcion = await backend.lanzarJuego(servidor);
      toast(t("sidebar.gameStarted", { desc: descripcion }), "exito");
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    } finally {
      setLanzando(false);
    }
  }

  return (
    <aside className="flex h-full w-[236px] shrink-0 flex-col border-r border-ink-700 bg-ink-900 p-5">
      <a href="#inicio" className="flex items-center gap-3" aria-label={t("sidebar.brandAria")}>
        <span className="slab cut-xs bg-blood px-2.5 py-1.5">
          <span className="unslab display text-2xl leading-none text-white">P5X</span>
        </span>
        <span className="leading-tight">
          <span className="display block text-lg text-bone">TES PATCHER</span>
          <span className="block text-xs text-smoke">v{version}</span>
        </span>
      </a>

      <nav aria-label={t("sidebar.navAria")} className="mt-8">
        <ul className="flex flex-col gap-1.5">
          {NAV.map((item) => {
            const activo = page === item.id;
            const Icon = item.icon;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={activo ? "page" : undefined}
                  className={`slab cut-xs flex items-center px-3.5 py-2.5 text-sm font-semibold transition-colors duration-150 ${
                    activo
                      ? "bg-blood text-white"
                      : "text-smoke hover:bg-ink-800 hover:text-bone"
                  }`}
                >
                  <span className="unslab flex items-center gap-3">
                    <Icon className="h-5 w-5 shrink-0" />
                    {t(item.labelKey)}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto flex flex-col gap-4">
        <LanguageSwitch variant="compact" />

        <a
          href="#ajustes"
          className="cut-xs bg-ink-800 p-px transition-colors duration-150 hover:bg-ink-600"
          title={t("sidebar.openSettings")}
        >
          <span className="cut-xs flex items-center gap-3 bg-ink-850 px-3.5 py-3">
            <IconFolder className="h-5 w-5 shrink-0 text-smoke" />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-bone">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 ${rutaValida ? "bg-gold" : "bg-blood"}`}
                />
                {rutaValida ? t("sidebar.validPath") : t("sidebar.invalidPath")}
              </span>
              <span className="block truncate text-xs text-smoke">{rutaJuego}</span>
            </span>
          </span>
        </a>

        <Button
          variant="primary"
          className="display w-full justify-center py-3 text-xl"
          onClick={() => void lanzarJuego()}
          disabled={lanzando}
        >
          {lanzando ? t("sidebar.launching") : t("sidebar.launch")}
        </Button>
      </div>
    </aside>
  );
}
