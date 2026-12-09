// Barra lateral fija: navegación sin scroll entre las cuatro secciones.
// El elemento más importante (INICIAR JUEGO) vive abajo, siempre a la vista:
// es la acción más frecuente de un launcher de parches.

import { useState } from "react";
import type { PageId } from "../App";
import { backend, mensajeError, type ServerId } from "../lib/backend";
import { IconChip, IconDeck, IconFolder, IconHome, IconSliders } from "./icons";
import { Button, useToast } from "./ui";

const NAV: Array<{ id: PageId; label: string; icon: typeof IconHome }> = [
  { id: "inicio", label: "Inicio", icon: IconHome },
  { id: "mods", label: "Gestor de mods", icon: IconChip },
  { id: "ajustes", label: "Ajustes", icon: IconSliders },
  { id: "comunidad", label: "Comunidad / Steam Deck", icon: IconDeck },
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
  const toast = useToast();
  const [lanzando, setLanzando] = useState(false);

  async function lanzarJuego() {
    if (!rutaValida) {
      toast("Configura una ruta de juego válida en Ajustes.", "error");
      return;
    }
    setLanzando(true);
    try {
      const descripcion = await backend.lanzarJuego(servidor);
      toast(`Juego iniciado: ${descripcion}`, "exito");
    } catch (e) {
      toast(mensajeError(e), "error");
    } finally {
      setLanzando(false);
    }
  }

  return (
    <aside className="flex h-full w-[236px] shrink-0 flex-col border-r border-ink-700 bg-ink-900 p-5">
      <a href="#inicio" className="flex items-center gap-3" aria-label="P5XTES Patcher, ir al inicio">
        <span className="slab cut-xs bg-blood px-2.5 py-1.5">
          <span className="unslab display text-2xl leading-none text-white">P5X</span>
        </span>
        <span className="leading-tight">
          <span className="display block text-lg text-bone">TES PATCHER</span>
          <span className="block text-xs text-smoke">v4.0.0</span>
        </span>
      </a>

      <nav aria-label="Navegación principal" className="mt-8">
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
                    {item.label}
                  </span>
                </a>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto flex flex-col gap-4">
        <a
          href="#ajustes"
          className="cut-xs bg-ink-800 p-px transition-colors duration-150 hover:bg-ink-600"
          title="Abrir Ajustes"
        >
          <span className="cut-xs flex items-center gap-3 bg-ink-850 px-3.5 py-3">
            <IconFolder className="h-5 w-5 shrink-0 text-smoke" />
            <span className="min-w-0">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-bone">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 ${rutaValida ? "bg-gold" : "bg-blood"}`}
                />
                {rutaValida ? "Ruta válida" : "Ruta no válida"}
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
          {lanzando ? "Iniciando…" : "Iniciar juego"}
        </Button>
      </div>
    </aside>
  );
}
