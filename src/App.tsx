// P5XTES Patcher v4: shell de la aplicación.
// Navegación por hash y estado global cargado desde el backend Rust
// (estado_inicial). Las páginas guardan sus cambios con comandos Tauri.

import { useEffect, useState } from "react";
import {
  PROTA_DEFECTO,
  RUTA_DEFECTO_WIN,
  type ServerId,
} from "./data/mock";
import { backend, type EstadoInicial, type IdiomaTraduccion } from "./lib/backend";
import { Sidebar } from "./components/Sidebar";
import { UpdateNotice } from "./components/UpdateNotice";
import { ToastProvider } from "./components/ui";
import { Home } from "./pages/Home";
import { Mods } from "./pages/Mods";
import { Settings } from "./pages/Settings";
import { Community } from "./pages/Community";

export type PageId = "inicio" | "mods" | "ajustes" | "comunidad";

const PAGINAS: PageId[] = ["inicio", "mods", "ajustes", "comunidad"];

function paginaDesdeHash(): PageId {
  const h = window.location.hash.replace("#", "") as PageId;
  return PAGINAS.includes(h) ? h : "inicio";
}

export default function App() {
  const [page, setPage] = useState<PageId>(paginaDesdeHash);
  const [server, setServer] = useState<ServerId>("Global");
  const [rutaJuego, setRutaJuego] = useState(RUTA_DEFECTO_WIN);
  const [rutaValida, setRutaValida] = useState(false);
  const [prota, setProta] = useState(PROTA_DEFECTO);
  const [ocultarId, setOcultarId] = useState(false);
  const [idiomaTraduccion, setIdiomaTraduccion] = useState<IdiomaTraduccion>("es");

  function aplicar(estado: EstadoInicial) {
    setServer(estado.servidor);
    setRutaJuego(estado.ruta_juego);
    setRutaValida(estado.ruta_valida);
    setProta({ nombre: estado.prota_nombre, apellido: estado.prota_apellido });
    setOcultarId(estado.ocultar_id);
    setIdiomaTraduccion(estado.idioma_traduccion);
  }

  useEffect(() => {
    backend.estadoInicial().then(aplicar).catch(() => {});
  }, []);

  async function refrescarEstado() {
    try {
      aplicar(await backend.estadoInicial());
    } catch {
      // El estado local se mantiene aunque no se pueda releer.
    }
  }

  useEffect(() => {
    const onHash = () => setPage(paginaDesdeHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  async function cambiarServidor(s: ServerId) {
    setServer(s);
    try {
      aplicar(await backend.guardarServidor(s));
    } catch {
      // La selección local se mantiene aunque no se pueda persistir.
    }
  }

  async function guardarRuta(ruta: string) {
    aplicar(await backend.guardarRuta(ruta));
  }

  async function guardarProta(nombre: string, apellido: string) {
    aplicar(await backend.guardarProtagonista(nombre, apellido));
  }

  async function cambiarOcultarId(activo: boolean) {
    setOcultarId(await backend.alternarOcultarId(activo));
  }

  async function cambiarIdiomaTraduccion(idioma: IdiomaTraduccion) {
    aplicar(await backend.guardarIdiomaTraduccion(idioma));
  }

  return (
    <ToastProvider>
      <UpdateNotice />
      <div className="grid h-full grid-cols-[236px_1fr] overflow-hidden">
        <Sidebar
          page={page}
          rutaJuego={rutaJuego}
          rutaValida={rutaValida}
          servidor={server}
        />
        {/* key reinicia la transición de página en cada navegación */}
        <main key={page} className="page-in min-w-0 overflow-hidden p-8">
          {page === "inicio" && (
            <Home
              server={server}
              setServer={cambiarServidor}
              prota={prota}
              rutaValida={rutaValida}
              idiomaTraduccion={idiomaTraduccion}
              onRefrescarEstado={refrescarEstado}
            />
          )}
          {page === "mods" && <Mods />}
          {page === "ajustes" && (
            <Settings
              rutaJuego={rutaJuego}
              rutaValida={rutaValida}
              onGuardarRuta={guardarRuta}
              prota={prota}
              onGuardarProta={guardarProta}
              ocultarId={ocultarId}
              onCambiarOcultarId={cambiarOcultarId}
              idiomaTraduccion={idiomaTraduccion}
              onCambiarIdiomaTraduccion={cambiarIdiomaTraduccion}
              server={server}
            />
          )}
          {page === "comunidad" && <Community />}
        </main>
      </div>
    </ToastProvider>
  );
}
