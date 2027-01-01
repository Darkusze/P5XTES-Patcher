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
  type IdiomaTraduccion,
  type Progreso,
  type ResultadoComprobacion,
} from "../lib/backend";
import { useI18n, type UiLang } from "../i18n/useI18n";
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
  const { t } = useI18n();
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="text-xs font-semibold text-smoke">{t("home.server")}</legend>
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
  const { t } = useI18n();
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
      ? t("home.extracting")
      : t("home.downloading")
    : instalada === "instalado-sin-version"
      ? t("home.reinstall")
      : estado === "no-instalado"
        ? t("home.installVersion", { version: disponible })
        : estado === "actualizacion"
          ? t("home.updateTo", { version: disponible })
          : estado === "no-disponible"
            ? t("home.install")
            : t("home.reinstall");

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
        className={`cut flex h-full w-full flex-col overflow-hidden bg-ink-850 ${
          grande ? "gap-4 p-6" : "gap-2.5 p-3"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className={`display text-bone ${grande ? "text-3xl" : "text-2xl"}`}>
              {titulo}
            </h2>
            <p className={`text-smoke ${grande ? "mt-1 text-sm" : "mt-0.5 text-xs leading-snug"}`}>
              {subtitulo}
            </p>
          </div>
          <Chip estado={chipEstado} />
        </div>

        {extra}

        <MetaGrid filas={filas} className={grande ? "" : "gap-y-1 text-xs"} />

        <div className={`mt-auto flex flex-col ${grande ? "gap-4" : "gap-2"}`}>
          <Progress
            valor={valor}
            activa={activa}
            label={t("home.progressLabel", { title: titulo })}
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
  const { t } = useI18n();
  return (
    <Cut edge="bg-blood" className="mb-5 shrink-0">
      <div className="cut flex items-center gap-3 bg-ink-850 px-4 py-3">
        <IconAlert className="h-5 w-5 shrink-0 text-blood" />
        <p className="flex-1 text-sm text-bone">{mensaje}</p>
        <Button variant="outline" onClick={onReintentar}>
          {t("common.retry")}
        </Button>
        <Button variant="ghost" onClick={onCerrar}>
          {t("common.discard")}
        </Button>
      </div>
    </Cut>
  );
}

function formatearHora(ms: number, lang: UiLang) {
  return new Date(ms).toLocaleTimeString(lang === "es" ? "es-ES" : "en-US", {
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
  idiomaTraduccion,
  onRefrescarEstado,
}: {
  server: ServerId;
  setServer: (s: ServerId) => void;
  prota: { nombre: string; apellido: string };
  rutaValida: boolean;
  idiomaTraduccion: IdiomaTraduccion;
  onRefrescarEstado?: () => Promise<void> | void;
}) {
  const { t, lang } = useI18n();
  const toast = useToast();
  const esAsiatico = SERVIDORES_ASIATICOS.includes(server);
  const esOficialEs = server === "Global" || server === "SEA" || server === "JP";
  const paquetesEsNoDisponibles = esOficialEs && idiomaTraduccion !== "es";
  const textosNoDisponiblesPorIdioma = esAsiatico
    ? idiomaTraduccion !== "en"
    : paquetesEsNoDisponibles;
  const texturasNoDisponiblesPorIdioma = paquetesEsNoDisponibles;
  const [comprobacion, setComprobacion] = useState<ResultadoComprobacion | null>(null);
  const [checking, setChecking] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [ultima, setUltima] = useState<number | null>(null);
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
      setUltima(Date.now());
      // Los estados reales ya reflejan lo instalado: descarta los progresos
      // terminados de una instalación anterior (conserva los activos).
      setProgresos(sinProgresosTerminados);
    } catch (e) {
      if (vivo.current) setError(mensajeError(e, t("common.operationFailed")));
    } finally {
      if (vivo.current) setChecking(false);
    }
  }

  useEffect(() => {
    void comprobar();
    // La comprobación depende del servidor, del idioma de traducción y de que
    // la ruta sea válida.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [server, rutaValida, idiomaTraduccion]);

  async function instalar(componente: ComponenteId, titulo: string) {
    if (!rutaValida) {
      toast(t("common.needValidPath"), "error");
      return;
    }
    setProgresos((prev) => ({
      ...prev,
      [componente]: { progreso: 0, etapa: "descargando" },
    }));
    try {
      const version = await backend.instalarComponente(componente, server);
      toast(
        componente === "textos" && esAsiatico
          ? t("home.installDoneAsian", { version })
          : t("home.installDone", { title: titulo, version }),
        "exito",
      );
      if (componente === "textos" && esAsiatico) await onRefrescarEstado?.();
      await comprobar();
    } catch (e) {
      setProgresos((prev) => ({
        ...prev,
        [componente]: { progreso: null, etapa: "error" },
      }));
      toast(mensajeError(e, t("common.operationFailed")), "error");
    }
  }

  async function desinstalarTodo() {
    setModal(false);
    try {
      await backend.desinstalarTodo();
      toast(t("home.uninstallDone"), "exito");
      await comprobar();
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    }
  }

  const protaPersonalizada =
    prota.nombre !== PROTA_DEFECTO.nombre || prota.apellido !== PROTA_DEFECTO.apellido;
  const local = comprobacion?.local;
  const estados = comprobacion?.estados;
  const traductor = comprobacion?.traductor;
  const textos = comprobacion?.textos;
  const texturas = comprobacion?.texturas;

  const disponibleTextos = textosNoDisponiblesPorIdioma ? "" : (textos?.version ?? "");
  const disponibleTexturas = texturasNoDisponiblesPorIdioma
    ? ""
    : (texturas?.version ?? "");

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHead titulo={t("home.title")}>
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
          titulo={t("home.traductorTitle")}
          subtitulo={t("home.traductorSubtitle")}
          estado={estados?.traductor ?? "no-disponible"}
          instalada={local?.traductor ?? ""}
          disponible={traductor?.version ?? ""}
          progreso={progresos.traductor ?? null}
          focal
          grande
          checking={checking}
          onInstalar={() => void instalar("traductor", t("home.traductorTitle"))}
          filas={[
            { k: t("common.engine"), v: `FastTranslator ${versionVisible(local?.traductor)}` },
            { k: t("common.environment"), v: "BepInEx 6 (IL2CPP)" },
            { k: t("common.installed"), v: versionVisible(local?.traductor) },
            { k: t("common.available"), v: traductor?.version || "—" },
          ]}
          nota={t("home.traductorNote")}
        />

        <div className="grid min-h-0 grid-rows-2 gap-4">
          <TarjetaComponente
            key={`textos-${server}`}
            titulo={t("home.textosTitle")}
            subtitulo={
              esAsiatico
                ? t("home.textosSubtitleAsian")
                : t("home.textosSubtitleSpanish")
            }
            estado={
              textosNoDisponiblesPorIdioma
                ? "no-disponible"
                : (estados?.textos ?? "no-disponible")
            }
            instalada={local?.textos ?? ""}
            disponible={disponibleTextos}
            progreso={progresos.textos ?? null}
            checking={checking}
            onInstalar={() => void instalar("textos", t("home.textosTitle"))}
            filas={[
              { k: t("common.installed"), v: versionVisible(local?.textos) },
              {
                k: esAsiatico ? t("common.commit") : t("common.available"),
                v: disponibleTextos
                  ? esAsiatico
                    ? `${disponibleTextos} (sha7)${
                        textos?.fecha ? ` · ${textos.fecha}` : ""
                      }`
                    : disponibleTextos
                  : "—",
              },
              ...(esAsiatico
                ? [{ k: t("common.content"), v: t("home.textosContentAsian") }]
                : []),
            ]}
            extra={
              esAsiatico ? (
                <p className="line-clamp-2 text-[11px] leading-snug text-smoke">
                  {textosNoDisponiblesPorIdioma
                    ? t("home.textosNoteAsianUnavailable")
                    : t("home.textosNoteAsian")}
                </p>
              ) : paquetesEsNoDisponibles ? (
                <p className="line-clamp-2 text-[11px] leading-snug text-smoke">
                  {t("home.globalNoteEsOnly")}
                </p>
              ) : (
                <p className="text-[11px] leading-snug text-smoke">
                  {t("home.protagonistLabel")}{" "}
                  <span className="font-semibold text-bone">
                    {prota.nombre} {prota.apellido}
                  </span>
                  {protaPersonalizada
                    ? t("home.protagonistCustom")
                    : t("home.protagonistDefault")}
                </p>
              )
            }
          />

          <TarjetaComponente
            key={`texturas-${server}`}
            titulo={t("home.texturasTitle")}
            subtitulo={t("home.texturasSubtitle")}
            estado={
              texturasNoDisponiblesPorIdioma
                ? "no-disponible"
                : (estados?.texturas ?? "no-disponible")
            }
            instalada={local?.texturas ?? ""}
            disponible={disponibleTexturas}
            progreso={progresos.texturas ?? null}
            checking={checking}
            onInstalar={() => void instalar("texturas", t("home.texturasTitle"))}
            filas={[
              { k: t("common.installed"), v: versionVisible(local?.texturas) },
              { k: t("common.available"), v: disponibleTexturas || "—" },
              { k: t("common.content"), v: "PNG + pc_sprite_map.json" },
            ]}
            extra={
              texturasNoDisponiblesPorIdioma ? (
                <p className="line-clamp-2 text-[11px] leading-snug text-smoke">
                  {t("home.globalNoteEsOnly")}
                </p>
              ) : undefined
            }
          />
        </div>
      </div>

      <footer className="flex flex-wrap items-center justify-between gap-3 pt-5">
        <p className="text-xs text-smoke">
          {checking
            ? t("home.checking")
            : ultima !== null
              ? t("home.lastCheck", { time: formatearHora(ultima, lang) })
              : t("home.noCheck")}
        </p>
        <div className="mr-2 flex items-stretch gap-3">
          <Button
            variant="ghost"
            onClick={() => void comprobar()}
            disabled={checking}
            className="min-h-10"
          >
            <IconRefresh className="h-4 w-4" />
            {t("home.checkUpdates")}
          </Button>
          <Button
            variant="danger"
            onClick={() => setModal(true)}
            className="h-full min-h-10 justify-center px-5"
          >
            {t("home.uninstallAll")}
          </Button>
        </div>
      </footer>

      <ConfirmModal
        abierto={modal}
        titulo={t("home.uninstallAll")}
        peligroso
        confirmarTexto={t("home.uninstallAll")}
        onCerrar={() => setModal(false)}
        onConfirmar={() => void desinstalarTodo()}
        descripcion={
          <>
            {t("home.uninstallDesc.a")}
            <span className="font-semibold text-bone">BepInEx</span>
            {t("home.uninstallDesc.b")}
            <span className="font-semibold text-bone">dotnet</span>
            {t("home.uninstallDesc.c")}
            <span className="font-semibold text-bone">doorstop_config.ini</span>
            {t("home.uninstallDesc.d")}
            <span className="font-semibold text-bone">winhttp.dll</span>
            {t("home.uninstallDesc.e")}
            <span className="font-semibold text-bone">.doorstop_version</span>
            {t("home.uninstallDesc.f")}
            <span className="font-semibold text-bone">changelog.txt</span>
            {t("home.uninstallDesc.g")}
            <span className="font-semibold text-bone">p5xtes_version.txt</span>
            {t("home.uninstallDesc.h")}
          </>
        }
      />
    </div>
  );
}
