// Ajustes: configuración persistente del backend (SPEC 2.1 y 3).
// La ruta del juego es la sección focal porque de ella depende todo.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PROTA_DEFECTO } from "../data/mock";
import { backend, mensajeError, type IdiomaTraduccion } from "../lib/backend";
import { IconCheck, IconEyeOff, IconFolder } from "../components/icons";
import { Button, Cut, PageHead, Toggle, useToast } from "../components/ui";

const IDIOMAS_TRADUCCION: Array<{
  id: IdiomaTraduccion;
  codigo: string;
  nombre: string;
}> = [
  { id: "es", codigo: "ES", nombre: "Español" },
  { id: "en", codigo: "EN", nombre: "Inglés" },
  { id: "fr", codigo: "FR", nombre: "Francés" },
  { id: "pt", codigo: "BR", nombre: "Portugués" },
  { id: "it", codigo: "IT", nombre: "Italiano" },
  { id: "off", codigo: "OFF", nombre: "Desactivado" },
];

function Seccion({
  titulo,
  children,
  focal,
}: {
  titulo: string;
  children: ReactNode;
  focal?: boolean;
}) {
  return (
    <Cut edge={focal ? "bg-blood" : "bg-ink-700"} hoverEdge="hover:bg-ink-600">
      <div className="cut bg-ink-850 p-5">
        <h2 className="display text-2xl text-bone">{titulo}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </Cut>
  );
}

export function Settings({
  rutaJuego,
  rutaValida,
  onGuardarRuta,
  prota,
  onGuardarProta,
  ocultarId,
  onCambiarOcultarId,
  idiomaTraduccion,
  onCambiarIdiomaTraduccion,
}: {
  rutaJuego: string;
  rutaValida: boolean;
  onGuardarRuta: (ruta: string) => Promise<void>;
  prota: { nombre: string; apellido: string };
  onGuardarProta: (nombre: string, apellido: string) => Promise<void>;
  ocultarId: boolean;
  onCambiarOcultarId: (v: boolean) => Promise<void>;
  idiomaTraduccion: IdiomaTraduccion;
  onCambiarIdiomaTraduccion: (idioma: IdiomaTraduccion) => Promise<void>;
}) {
  const toast = useToast();
  const [borradorRuta, setBorradorRuta] = useState(rutaJuego);
  const [borradorNombre, setBorradorNombre] = useState(prota.nombre);
  const [borradorApellido, setBorradorApellido] = useState(prota.apellido);
  const [errorNombre, setErrorNombre] = useState(false);
  const [guardado, setGuardado] = useState(false);
  const [guardandoRuta, setGuardandoRuta] = useState(false);
  const [examinando, setExaminando] = useState(false);
  const [cambiandoIdioma, setCambiandoIdioma] = useState(false);
  const [errorRuta, setErrorRuta] = useState<string | null>(null);
  const [guardadoRuta, setGuardadoRuta] = useState(false);
  const temporizador = useRef<number | null>(null);
  const temporizadorRuta = useRef<number | null>(null);

  // La ruta del backend es la fuente de verdad; el campo mantiene un borrador
  // para no alterar el estado global (ni el Sidebar) en cada pulsación.
  useEffect(() => {
    setBorradorRuta(rutaJuego);
  }, [rutaJuego]);

  useEffect(
    () => () => {
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
      if (temporizadorRuta.current !== null) window.clearTimeout(temporizadorRuta.current);
    },
    [],
  );

  async function guardarRuta(ruta = borradorRuta) {
    setErrorRuta(null);
    setGuardandoRuta(true);
    try {
      await onGuardarRuta(ruta);
      setGuardadoRuta(true);
      toast("Ruta del juego guardada.", "exito");
      if (temporizadorRuta.current !== null) window.clearTimeout(temporizadorRuta.current);
      temporizadorRuta.current = window.setTimeout(() => setGuardadoRuta(false), 2200);
    } catch (e) {
      setErrorRuta(mensajeError(e));
      toast(mensajeError(e), "error");
    } finally {
      setGuardandoRuta(false);
    }
  }

  async function examinar() {
    setExaminando(true);
    setErrorRuta(null);
    try {
      const seleccion = await backend.seleccionarCarpeta();
      // Cancelar el dialogo nativo no es un error ni modifica el borrador.
      if (seleccion) {
        setBorradorRuta(seleccion);
        await guardarRuta(seleccion);
      }
    } catch (e) {
      setErrorRuta(mensajeError(e));
      toast(mensajeError(e), "error");
    } finally {
      setExaminando(false);
    }
  }

  async function cambiarIdioma(idioma: IdiomaTraduccion) {
    if (idioma === idiomaTraduccion || cambiandoIdioma) return;
    setCambiandoIdioma(true);
    try {
      await onCambiarIdiomaTraduccion(idioma);
      toast(
        idioma === "off"
          ? "FastTranslator se desactivará al reiniciar el juego."
          : "Idioma de traducción guardado. Se aplicará al reiniciar el juego.",
        "exito",
      );
    } catch (e) {
      toast(mensajeError(e), "error");
    } finally {
      setCambiandoIdioma(false);
    }
  }

  async function guardarNombre() {
    // SPEC 3.1: se eliminan espacios internos y de los bordes; ambos obligatorios.
    const nombre = borradorNombre.replace(/ /g, "").trim();
    const apellido = borradorApellido.replace(/ /g, "").trim();
    if (!nombre || !apellido) {
      setErrorNombre(true);
      return;
    }
    setErrorNombre(false);
    try {
      await onGuardarProta(nombre, apellido);
      setBorradorNombre(nombre);
      setBorradorApellido(apellido);
      setGuardado(true);
      toast("Nombre del protagonista guardado.", "exito");
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => setGuardado(false), 2200);
    } catch (e) {
      toast(mensajeError(e), "error");
    }
  }

  async function cambiarOcultarId(v: boolean) {
    try {
      await onCambiarOcultarId(v);
      toast(
        v
          ? "P5XProfileIDHider se activará al reiniciar el juego."
          : "P5XProfileIDHider se desactivará al reiniciar el juego.",
        "exito",
      );
    } catch (e) {
      toast(mensajeError(e), "error");
    }
  }

  function restablecer() {
    setBorradorNombre(PROTA_DEFECTO.nombre);
    setBorradorApellido(PROTA_DEFECTO.apellido);
    setErrorNombre(false);
  }

  const rutaModificada = borradorRuta.trim() !== rutaJuego.trim();

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHead titulo="Ajustes" />

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
        <Seccion titulo="Ruta del juego" focal>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex min-w-[320px] flex-1 flex-col gap-1.5">
              <span className="text-xs font-semibold text-smoke">
                Carpeta del cliente PC
              </span>
              <span className="cut-xs flex items-center gap-2 bg-ink-900 p-px focus-within:bg-gold">
                <span className="cut-xs flex w-full items-center gap-2 bg-ink-900 px-3 py-2">
                  <IconFolder className="h-4.5 w-4.5 shrink-0 text-smoke" />
                  <input
                    type="text"
                    value={borradorRuta}
                    onChange={(e) => setBorradorRuta(e.target.value)}
                    spellCheck={false}
                    className="w-full bg-transparent text-sm text-bone outline-none"
                  />
                </span>
              </span>
            </label>
            <Button
              variant="outline"
              onClick={() => void examinar()}
              disabled={examinando || guardandoRuta}
            >
              {examinando ? "Abriendo…" : "Examinar"}
            </Button>
            <Button onClick={() => void guardarRuta()} disabled={guardandoRuta || examinando}>
              {guardandoRuta ? "Guardando…" : "Guardar ruta"}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
            {rutaModificada ? (
              <p className="text-xs font-semibold text-smoke">
                Pulsa «Guardar ruta» para validar los cambios.
              </p>
            ) : rutaValida ? (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-bone">
                <IconCheck className="h-4 w-4 text-gold" />
                Ruta válida
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-blood-bright">
                <span aria-hidden="true" className="h-2 w-2 bg-blood" />
                Ruta no válida
              </p>
            )}
            <p className="text-xs text-smoke">
              Se busca BepInEx, P5X.exe, UnityPlayer.dll o P5X_Data en la carpeta.
            </p>
            {guardadoRuta && !rutaModificada && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-gold">
                <IconCheck className="h-4 w-4" />
                Guardada
              </p>
            )}
          </div>
          {errorRuta && (
            <p className="mt-2 text-xs font-semibold text-blood-bright">{errorRuta}</p>
          )}
        </Seccion>

        <Seccion titulo="Idioma de la interfaz">
          <div className="flex items-center gap-3">
            <Button variant="primary" aria-pressed="true" disabled title="Idioma actual">
              Español
            </Button>
            <Button variant="outline" disabled title="Próximamente">
              English
            </Button>
            <span className="cut-xs bg-ink-800 px-2.5 py-1 text-xs font-semibold text-smoke">
              Próximamente
            </span>
          </div>
        </Seccion>

        <Seccion titulo="Idioma de traducción">
          <div
            role="group"
            aria-label="Idioma de traducción de FastTranslator"
            className="grid grid-cols-2 gap-2 sm:grid-cols-3"
          >
            {IDIOMAS_TRADUCCION.map((idioma) => (
              <Button
                key={idioma.id}
                variant={idiomaTraduccion === idioma.id ? "primary" : "outline"}
                aria-pressed={idiomaTraduccion === idioma.id}
                disabled={cambiandoIdioma}
                onClick={() => void cambiarIdioma(idioma.id)}
                className="w-full justify-start px-3"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="min-w-8 text-xs font-bold tabular-nums">{idioma.codigo}</span>
                  <span className="truncate">{idioma.nombre}</span>
                </span>
              </Button>
            ))}
          </div>
          <p className="mt-3 max-w-[72ch] text-xs leading-relaxed text-smoke">
            {idiomaTraduccion === "off"
              ? "FastTranslator quedará desactivado. El juego usará su idioma original al reiniciar."
              : idiomaTraduccion === "es"
                ? "Español usa los paquetes de Textos y Texturas. FastTranslator se activa con TargetLanguage = es."
                : "FastTranslator traduce automáticamente al idioma elegido. El cambio se aplica al reiniciar el juego."}
          </p>
        </Seccion>

        <Seccion titulo="Nombre del protagonista">
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-smoke">Nombre</span>
              <input
                type="text"
                value={borradorNombre}
                onChange={(e) => setBorradorNombre(e.target.value)}
                spellCheck={false}
                className="cut-xs w-44 bg-ink-900 px-3 py-2 text-sm text-bone outline-none inset-ring inset-ring-ink-700 focus:inset-ring-gold"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-smoke">Apellido</span>
              <input
                type="text"
                value={borradorApellido}
                onChange={(e) => setBorradorApellido(e.target.value)}
                spellCheck={false}
                className="cut-xs w-44 bg-ink-900 px-3 py-2 text-sm text-bone outline-none inset-ring inset-ring-ink-700 focus:inset-ring-gold"
              />
            </label>
            <Button variant="ghost" onClick={restablecer}>
              Restablecer
            </Button>
            <Button onClick={() => void guardarNombre()}>Guardar nombre</Button>
            {guardado && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-gold">
                <IconCheck className="h-4 w-4" />
                Guardado
              </p>
            )}
          </div>
          {errorNombre ? (
            <p className="mt-2 text-xs font-semibold text-blood-bright">
              El nombre y el apellido son obligatorios (se guardan sin espacios).
            </p>
          ) : (
            <p className="mt-2 text-xs text-smoke">
              Se aplica como diccionario del juego al (re)instalar el paquete de
              Textos.
            </p>
          )}
        </Seccion>

        <Seccion titulo="Ocultar ID en la interfaz del juego">
          <div className="flex items-start justify-between gap-6">
            <div className="max-w-[62ch]">
              <p className="flex items-center gap-2 text-sm text-bone">
                <IconEyeOff className="h-4.5 w-4.5 text-smoke" />
                {ocultarId ? "Plugin activo" : "Plugin retirado"}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-smoke">
                Instala o retira el plugin P5XProfileIDHider en
                BepInEx/plugins. El cambio es efectivo al reiniciar el juego.
              </p>
            </div>
            <Toggle
              activo={ocultarId}
              onChange={(v) => void cambiarOcultarId(v)}
              label="Ocultar ID en la interfaz del juego"
            />
          </div>
        </Seccion>

      </div>
    </div>
  );
}
