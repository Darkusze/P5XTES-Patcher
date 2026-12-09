// Inicio / Parches: los tres componentes de traducción, ahora con datos y
// progreso reales del backend (comprobar_versiones / instalar_componente).
// El Traductor es el CORE (SPEC 9): tarjeta grande con borde rojo.

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  PROTA_DEFECTO,
  SERVIDORES,
  SERVIDORES_ASIATICOS,
  type ServerId,
} from "../data/mock";
import {
  backend,
  mensajeError,
  type ComponenteId,
  type EstadoComponente,
  type Progreso,
  type ResultadoComprobacion,
} from "../lib/backend";
import { IconAlert, IconDownload, IconRefresh } from "../components/icons";
import {
  Button,
  Chip,
  ConfirmModal,
  Cut,
  MetaGrid,
  PageHead,
  Progress,
  useToast,
  type ChipEstado,
} from "../components/ui";

// ---------- Selector de servidor ----------

function ServidorSelector({
  server,
  setServer,
}: {
  server: ServerId;
  setServer: (s: ServerId) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-xs font-semibold text-smoke">Servidor</legend>
      <div className="flex flex-wrap gap-1">
        {SERVIDORES.map((s) => (
          <label
            key={s}
            className="slab has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-gold"
          >
            <input
              type="radio"
              name="servidor"
              value={s}
              checked={server === s}
              onChange={() => setServer(s)}
              className="peer sr-only"
            />
            <span className="unslab cut-xs block cursor-pointer bg-ink-800 px-2.5 py-1.5 text-xs font-semibold text-smoke transition-colors duration-150 hover:bg-ink-600 peer-checked:bg-blood peer-checked:text-white">
              {s}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

// ---------- Tarjeta de componente ----------

interface ProgresoVista {
  progreso: number | null;
  etapa: Progreso["etapa"];
}

interface TarjetaProps {
  titulo: string;
  subtitulo: string;
  estado: EstadoComponente;
  instalada: string;
  disponible: string;
  progreso: ProgresoVista | null;
  filas: Array<{ k: string; v: ReactNode }>;
  nota?: string;
  extra?: ReactNode;
  focal?: boolean;
  grande?: boolean;
  checking: boolean;
  onInstalar: () => void;
}

function TarjetaComponente({
  titulo,
  subtitulo,
  estado,
  instalada,
  disponible,
  progreso,
  filas,
  nota,
  extra,
  focal,
  grande,
  checking,
  onInstalar,
}: TarjetaProps) {
  const activa =
    progreso?.etapa === "descargando" || progreso?.etapa === "extrayendo";
  const completada = progreso?.etapa === "completado";

  const chipEstado: ChipEstado = activa
    ? "descargando"
    : checking
      ? "comprobando"
      : estado;

  const ctaLabel = activa
    ? progreso?.etapa === "extrayendo"
      ? "Extrayendo"
      : "Descargando"
    : instalada === "instalado-sin-version"
      ? "Reinstalar"
      : estado === "no-instalado"
        ? `Instalar ${disponible}`
        : estado === "actualizacion"
          ? `Actualizar a ${disponible}`
          : estado === "no-disponible"
            ? "Instalar"
            : "Reinstalar";

  const ctaDeshabilitado =
    activa || checking || estado === "no-disponible" || !disponible;

  const valor = activa
    ? (progreso?.progreso ?? 0)
    : completada || estado === "al-dia" || instalada
      ? 100
      : 0;

  return (
    <Cut
      edge={focal ? "bg-blood" : "bg-ink-700"}
      hoverEdge="hover:bg-ink-600"
      className={`flex transition-colors duration-150 ${grande ? "" : "min-h-0"}`}
    >
      <div
        className={`cut flex h-full w-full flex-col gap-4 overflow-hidden bg-ink-850 ${grande ? "p-6" : "p-4"}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className={`display text-bone ${grande ? "text-3xl" : "text-2xl"}`}>
              {titulo}
            </h2>
            <p className="mt-1 text-sm text-smoke">{subtitulo}</p>
          </div>
          <Chip estado={chipEstado} />
        </div>

        {extra}

        <MetaGrid filas={filas} />

        <div className={`mt-auto flex flex-col gap-4 ${grande ? "" : ""}`}>
          <Progress
            valor={valor}
            activa={activa}
            label={`Progreso de descarga de ${titulo}`}
          />
          {grande ? (
            <div className="flex items-end justify-between gap-4">
              {nota && <p className="max-w-[46ch] text-xs leading-relaxed text-smoke">{nota}</p>}
              <Button onClick={onInstalar} disabled={ctaDeshabilitado}>
                {activa || estado !== "al-dia" ? (
                  <IconDownload className="h-4 w-4" />
                ) : (
                  <IconRefresh className="h-4 w-4" />
                )}
                {ctaLabel}
              </Button>
            </div>
          ) : (
            <Button onClick={onInstalar} disabled={ctaDeshabilitado} className="w-full justify-center">
              {ctaLabel}
            </Button>
          )}
        </div>
      </div>
    </Cut>
  );
}

// ---------- Alerta de conexión ----------

function AlertaConexion({
  mensaje,
  onReintentar,
  onCerrar,
}: {
  mensaje: string;
  onReintentar: () => void;
  onCerrar: () => void;
}) {
  return (
    <Cut edge="bg-blood" className="mb-5 shrink-0">
      <div className="cut flex items-center gap-3 bg-ink-850 px-4 py-3">
        <IconAlert className="h-5 w-5 shrink-0 text-blood" />
        <p className="flex-1 text-sm text-bone">{mensaje}</p>
        <Button variant="outline" onClick={onReintentar}>
          Reintentar
        </Button>
        <Button variant="ghost" onClick={onCerrar}>
          Descartar
        </Button>
      </div>
    </Cut>
  );
}

function horaActual() {
  return new Date().toLocaleTimeString("es-ES", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Muestra "?" cuando hay archivos instalados pero no se pudo leer la versión. */
function versionVisible(v: string | undefined) {
  if (!v) return "—";
  return v === "instalado-sin-version" ? "?" : v;
}

/** Conserva solo los progresos que siguen activos (no los terminados). */
function sinProgresosTerminados(
  prev: Partial<Record<ComponenteId, ProgresoVista>>,
): Partial<Record<ComponenteId, ProgresoVista>> {
  const siguiente: Partial<Record<ComponenteId, ProgresoVista>> = {};
  for (const id of ["traductor", "textos", "texturas"] as const) {
    const p = prev[id];
    if (p && (p.etapa === "descargando" || p.etapa === "extrayendo")) {
      siguiente[id] = p;
    }
  }
  return siguiente;
}

// ---------- Página ----------

export function Home({
  server,
  setServer,
  prota,
  rutaValida,
}: {
  server: ServerId;
  setServer: (s: ServerId) => void;
  prota: { nombre: string; apellido: string };
  rutaValida: boolean;
}) {
  const toast = useToast();
  const [comprobacion, setComprobacion] = useState<ResultadoComprobacion | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ultima, setUltima] = useState<string | null>(null);
  const [modal, setModal] = useState(false);
  const [progresos, setProgresos] = useState<Partial<Record<ComponenteId, ProgresoVista>>>({});
  const vivo = useRef(true);

  useEffect(() => {
    vivo.current = true;
    let cancelado = false;
    let unlisten: (() => void) | undefined;
    backend
      .escucharProgreso((evento) => {
        if (cancelado) return;
        setProgresos((prev) => ({
          ...prev,
          [evento.componente]: { progreso: evento.progreso, etapa: evento.etapa },
        }));
      })
      .then((fn) => {
        if (cancelado) fn();
        else unlisten = fn;
      })
      .catch(() => {});
    return () => {
      cancelado = true;
      vivo.current = false;
      unlisten?.();
    };
  }, []);

  async function comprobar() {
    setChecking(true);
    setError(null);
    try {
      const resultado = await backend.comprobarVersiones(server);
      if (!vivo.current) return;
      setComprobacion(resultado);
      setUltima(horaActual());
      // Los estados reales ya reflejan lo instalado: descarta los progresos
      // terminados de una instalación anterior (conserva los activos).
      setProgresos(sinProgresosTerminados);
    } catch (e) {
      if (vivo.current) setError(mensajeError(e));
    } finally {
      if (vivo.current) setChecking(false);
    }
  }

  useEffect(() => {
    void comprobar();
    // La comprobación depende del servidor y de que la ruta sea válida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server, rutaValida]);

  async function instalar(componente: ComponenteId, titulo: string) {
    if (!rutaValida) {
      toast("Configura una ruta de juego válida en Ajustes.", "error");
      return;
    }
    setProgresos((prev) => ({
      ...prev,
      [componente]: { progreso: 0, etapa: "descargando" },
    }));
    try {
      const version = await backend.instalarComponente(componente, server);
      toast(`${titulo} ${version}: instalación completada`, "exito");
      await comprobar();
    } catch (e) {
      setProgresos((prev) => ({
        ...prev,
        [componente]: { progreso: null, etapa: "error" },
      }));
      toast(mensajeError(e), "error");
    }
  }

  async function desinstalarTodo() {
    setModal(false);
    try {
      await backend.desinstalarTodo();
      toast("Desinstalación completada. El juego volvió a su estado original.", "exito");
      await comprobar();
    } catch (e) {
      toast(mensajeError(e), "error");
    }
  }

  const protaPersonalizada =
    prota.nombre !== PROTA_DEFECTO.nombre || prota.apellido !== PROTA_DEFECTO.apellido;
  const esAsiatico = SERVIDORES_ASIATICOS.includes(server);
  const local = comprobacion?.local;
  const estados = comprobacion?.estados;
  const traductor = comprobacion?.traductor;
  const textos = comprobacion?.textos;
  const texturas = comprobacion?.texturas;

  const disponibleTextos = textos?.version ?? "";
  const disponibleTexturas = texturas?.version ?? "";

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHead titulo="Parches">
        <ServidorSelector server={server} setServer={setServer} />
      </PageHead>

      {error && (
        <AlertaConexion
          mensaje={error}
          onReintentar={() => void comprobar()}
          onCerrar={() => setError(null)}
        />
      )}

      <div className="grid min-h-0 flex-1 grid-cols-[1.35fr_1fr] gap-5">
        <TarjetaComponente
          titulo="Traductor"
          subtitulo="P5XTES.FastTranslator (CORE)"
          estado={estados?.traductor ?? "no-disponible"}
          instalada={local?.traductor ?? ""}
          disponible={traductor?.version ?? ""}
          progreso={progresos.traductor ?? null}
          focal
          grande
          checking={checking}
          onInstalar={() => void instalar("traductor", "Traductor")}
          filas={[
            { k: "Motor", v: `FastTranslator ${versionVisible(local?.traductor)}` },
            { k: "Entorno", v: "BepInEx 6 (IL2CPP)" },
            { k: "Instalada", v: versionVisible(local?.traductor) },
            { k: "Disponible", v: traductor?.version || "—" },
          ]}
          nota="El motor y sus binarios llegan en el paquete CORE del repositorio Darkusze/P5XTES, junto con BepInEx y el runtime de .NET."
        />

        <div className="grid min-h-0 grid-rows-2 gap-5">
          <TarjetaComponente
            key={`textos-${server}`}
            titulo="Textos"
            subtitulo={esAsiatico ? "Textos en inglés (P5XTranslate)" : "Paquete de idioma español"}
            estado={estados?.textos ?? "no-disponible"}
            instalada={local?.textos ?? ""}
            disponible={disponibleTextos}
            progreso={progresos.textos ?? null}
            checking={checking}
            onInstalar={() => void instalar("textos", "Textos")}
            filas={[
              { k: "Instalada", v: versionVisible(local?.textos) },
              {
                k: esAsiatico ? "Commit" : "Disponible",
                v: disponibleTextos
                  ? esAsiatico
                    ? `${disponibleTextos} (sha7)`
                    : disponibleTextos
                  : "—",
              },
            ]}
            extra={
              esAsiatico ? null : (
                <p className="text-xs leading-relaxed text-smoke">
                  Protagonista: <span className="font-semibold text-bone">
                    {prota.nombre} {prota.apellido}
                  </span>
                  {protaPersonalizada
                    ? " (su diccionario se regenera al instalar)"
                    : " (valores por defecto)"}
                </p>
              )
            }
          />

          <TarjetaComponente
            key={`texturas-${server}`}
            titulo="Texturas"
            subtitulo="Traducción de imágenes y atlas"
            estado={estados?.texturas ?? "no-disponible"}
            instalada={local?.texturas ?? ""}
            disponible={disponibleTexturas}
            progreso={progresos.texturas ?? null}
            checking={checking}
            onInstalar={() => void instalar("texturas", "Texturas")}
            filas={[
              { k: "Instalada", v: versionVisible(local?.texturas) },
              { k: "Disponible", v: disponibleTexturas || "—" },
              { k: "Contenido", v: "PNG + pc_sprite_map.json" },
            ]}
          />
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 pt-5">
        <p className="text-xs text-smoke">
          {checking
            ? "Comprobando versiones…"
            : ultima
              ? `Última comprobación: hoy a las ${ultima}`
              : "Sin comprobación"}
        </p>
        <div className="mr-2 flex items-stretch gap-3">
          <Button
            variant="ghost"
            onClick={() => void comprobar()}
            disabled={checking}
            className="min-h-10"
          >
            <IconRefresh className="h-4 w-4" />
            Comprobar actualizaciones
          </Button>
          <Button
            variant="danger"
            onClick={() => setModal(true)}
            className="h-full min-h-10 justify-center px-5"
          >
            Desinstalar todo
          </Button>
        </div>
      </footer>

      <ConfirmModal
        abierto={modal}
        titulo="Desinstalar todo"
        peligroso
        confirmarTexto="Desinstalar todo"
        onCerrar={() => setModal(false)}
        onConfirmar={() => void desinstalarTodo()}
        descripcion={
          <>
            Se elimina la carpeta <span className="font-semibold text-bone">BepInEx</span>{" "}
            completa, junto con <span className="font-semibold text-bone">dotnet</span>,{" "}
            <span className="font-semibold text-bone">doorstop_config.ini</span>,{" "}
            <span className="font-semibold text-bone">winhttp.dll</span>,{" "}
            <span className="font-semibold text-bone">.doorstop_version</span>,{" "}
            <span className="font-semibold text-bone">changelog.txt</span> y{" "}
            <span className="font-semibold text-bone">p5xtes_version.txt</span>.
            El juego volverá a su estado original.
          </>
        }
      />
    </div>
  );
}
