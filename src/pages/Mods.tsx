// Gestor de mods de BepInEx (SPEC 5), conectado al backend Rust.
// Lista a la izquierda, panel de detalle a la derecha y un modal para
// instalar los assets publicados en Darkusze/P5X-Mod.

import { useEffect, useMemo, useRef, useState } from "react";
import {
  backend,
  mensajeError,
  type ModInstalado,
  type ModRemoto,
} from "../lib/backend";
import { useI18n } from "../i18n/useI18n";
import {
  IconDownload,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
  IconX,
} from "../components/icons";
import {
  Button,
  Chip,
  ConfirmModal,
  Cut,
  IconButton,
  MetaGrid,
  PageHead,
  useToast,
} from "../components/ui";

export function Mods() {
  const { t } = useI18n();
  const toast = useToast();
  const [mods, setMods] = useState<ModInstalado[]>([]);
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [consulta, setConsulta] = useState("");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [procesando, setProcesando] = useState<string | null>(null);
  const [modalDesinstalar, setModalDesinstalar] = useState(false);
  const [modalRemotos, setModalRemotos] = useState(false);
  const [remotos, setRemotos] = useState<ModRemoto[]>([]);
  const [cargandoRemotos, setCargandoRemotos] = useState(false);
  const [instalando, setInstalando] = useState<string | null>(null);

  async function refrescar() {
    try {
      const lista = await backend.listarMods();
      setMods(lista);
      setSeleccion((actual) =>
        actual && lista.some((m) => m.carpeta === actual)
          ? actual
          : (lista[0]?.carpeta ?? null),
      );
      setError(null);
    } catch (e) {
      setError(mensajeError(e, t("common.operationFailed")));
    } finally {
      setCargando(false);
    }
  }

  useEffect(() => {
    void refrescar();
    // Solo al montar: el resto de cambios refresca tras cada accion.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtrados = useMemo(() => {
    const q = consulta.trim().toLowerCase();
    if (!q) return mods;
    return mods.filter((m) => m.nombre.toLowerCase().includes(q));
  }, [mods, consulta]);

  const mod = mods.find((m) => m.carpeta === seleccion) ?? null;

  async function alternar(m: ModInstalado) {
    setProcesando(m.carpeta);
    try {
      await backend.alternarMod(m.carpeta, !m.habilitado);
      toast(
        t(m.habilitado ? "mods.disabledToast" : "mods.enabledToast", {
          name: m.nombre,
        }),
        "exito",
      );
      await refrescar();
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    } finally {
      setProcesando(null);
    }
  }

  async function desinstalar() {
    if (!mod) return;
    setModalDesinstalar(false);
    try {
      await backend.desinstalarMod(mod.carpeta);
      toast(t("mods.uninstalledToast", { name: mod.nombre }), "exito");
      await refrescar();
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    }
  }

  async function abrirRemotos() {
    setModalRemotos(true);
    setCargandoRemotos(true);
    try {
      setRemotos(await backend.consultarModsRemotos());
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    } finally {
      setCargandoRemotos(false);
    }
  }

  async function instalarRemoto(remoto: ModRemoto) {
    if (instalando) return;
    setInstalando(remoto.url);
    try {
      const instalado = await backend.instalarMod(remoto.nombre, remoto.url);
      toast(
        t("mods.installedToast", {
          name: instalado.nombre,
          version: instalado.version,
        }),
        "exito",
      );
      setModalRemotos(false);
      await refrescar();
      setSeleccion(instalado.carpeta);
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    } finally {
      setInstalando(null);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHead titulo={t("mods.title")}>
        <label className="flex items-center gap-2">
          <span className="text-xs font-semibold text-smoke">{t("mods.filter")}</span>
          <span className="slab cut-xs bg-ink-800 p-px transition-colors duration-150 focus-within:bg-gold">
            <span className="cut-xs flex items-center gap-2 bg-ink-900 px-3 py-2">
              <IconSearch className="h-4 w-4 text-smoke" />
              <input
                type="search"
                value={consulta}
                onChange={(e) => setConsulta(e.target.value)}
                placeholder={t("mods.searchPlaceholder")}
                className="w-44 bg-transparent text-sm text-bone outline-none placeholder:text-ink-600"
              />
            </span>
          </span>
        </label>
        <Button onClick={() => void abrirRemotos()}>
          <IconPlus className="h-4 w-4" />
          {t("mods.installFromGithub")}
        </Button>
      </PageHead>

      <div className="grid min-h-0 flex-1 grid-cols-[1.6fr_1fr] gap-5">
        <Cut className="flex min-h-0" edge="bg-ink-700">
          <div className="cut min-h-0 w-full overflow-y-auto bg-ink-850">
            {cargando ? (
              <div className="flex h-full items-center justify-center p-8 text-sm text-smoke">
                {t("mods.loading")}
              </div>
            ) : error ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                <p className="text-sm font-semibold text-bone">{t("mods.loadErrorTitle")}</p>
                <p className="max-w-[40ch] text-xs text-smoke">{error}</p>
                <Button variant="outline" onClick={() => void refrescar()}>
                  <IconRefresh className="h-4 w-4" />
                  {t("common.retry")}
                </Button>
              </div>
            ) : filtrados.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
                <p className="text-sm font-semibold text-bone">
                  {mods.length === 0
                    ? t("mods.emptyInstalled")
                    : t("mods.emptyFilter", { query: consulta })}
                </p>
                <p className="max-w-[36ch] text-xs text-smoke">
                  {t("mods.emptyHint")}
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-ink-700">
                {filtrados.map((m) => (
                  <li
                    key={m.carpeta}
                    className={`flex items-center gap-3 px-4 py-3 transition-colors duration-150 ${
                      seleccion === m.carpeta ? "bg-ink-800" : "hover:bg-ink-800/60"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSeleccion(m.carpeta)}
                      aria-current={seleccion === m.carpeta ? "true" : undefined}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="block truncate text-sm font-semibold text-bone">
                        {m.nombre}
                      </span>
                      <span className="text-xs tabular-nums text-smoke">
                        {m.version ? `v${m.version}` : t("mods.unknownVersion")}
                      </span>
                    </button>
                    <SwitchMod
                      activo={m.habilitado}
                      onToggle={() => void alternar(m)}
                      nombre={m.nombre}
                      deshabilitado={procesando === m.carpeta}
                    />
                    <IconButton
                      label={t("mods.uninstallNamed", { name: m.nombre })}
                      onClick={() => {
                        setSeleccion(m.carpeta);
                        setModalDesinstalar(true);
                      }}
                    >
                      <IconTrash className="h-4.5 w-4.5" />
                    </IconButton>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Cut>

        <Cut className="flex min-h-0" edge="bg-blood">
          <div className="cut flex h-full w-full flex-col gap-4 overflow-y-auto bg-ink-850 p-5">
            {mod ? (
              <>
                <div>
                  <h2 className="display text-3xl text-bone">{mod.nombre}</h2>
                  <p className="mt-1 break-all text-xs text-smoke">
                    {mod.carpeta}
                  </p>
                </div>
                <Chip
                  estado={mod.habilitado ? "al-dia" : "no-instalado"}
                  className="self-start"
                />
                <MetaGrid
                  filas={[
                    { k: t("common.version"), v: mod.version ? `v${mod.version}` : "—" },
                    {
                      k: t("common.status"),
                      v: mod.habilitado
                        ? t("mods.status.enabled")
                        : t("mods.status.disabled"),
                    },
                    { k: t("common.folder"), v: mod.nombre },
                  ]}
                />
                <div className="mt-auto flex flex-col gap-3">
                  <Button
                    variant="outline"
                    className="w-full justify-center"
                    onClick={() => void alternar(mod)}
                    disabled={procesando === mod.carpeta}
                  >
                    {mod.habilitado ? t("mods.disable") : t("mods.enable")}
                  </Button>
                  <Button
                    variant="danger"
                    className="w-full justify-center"
                    onClick={() => setModalDesinstalar(true)}
                  >
                    <IconTrash className="h-4 w-4" />
                    {t("mods.uninstall")}
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                <p className="text-sm font-semibold text-bone">
                  {t("mods.noSelectionTitle")}
                </p>
                <p className="max-w-[30ch] text-xs text-smoke">
                  {t("mods.noSelectionHint")}
                </p>
              </div>
            )}
          </div>
        </Cut>
      </div>

      {/* Confirmación de desinstalación (SPEC 5.5) */}
      {mod && (
        <ConfirmModal
          abierto={modalDesinstalar}
          titulo={t("mods.confirmTitle", { name: mod.nombre })}
          peligroso
          confirmarTexto={t("mods.confirmButton")}
          onCerrar={() => setModalDesinstalar(false)}
          onConfirmar={() => void desinstalar()}
          descripcion={
            <>
              {t("mods.confirmDesc.a")}
              <span className="font-semibold text-bone">{mod.carpeta}</span>
              {t("mods.confirmDesc.b")}
            </>
          }
        />
      )}

      {/* Instalación desde releases de GitHub (SPEC 5.2 y 5.4) */}
      {modalRemotos && (
        <ModalRemotos
          remotos={remotos}
          cargando={cargandoRemotos}
          instalando={instalando}
          instalados={mods.map((m) => m.nombre.toLowerCase())}
          onCerrar={() => setModalRemotos(false)}
          onInstalar={(r) => void instalarRemoto(r)}
        />
      )}
    </div>
  );
}

// ---------- Interruptor de activación (dll frente a dll.bak, SPEC 5.3) ----------

function SwitchMod({
  activo,
  onToggle,
  nombre,
  deshabilitado,
}: {
  activo: boolean;
  onToggle: () => void;
  nombre: string;
  deshabilitado: boolean;
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={
        activo
          ? t("mods.switch.deactivate", { name: nombre })
          : t("mods.switch.activate", { name: nombre })
      }
      onClick={onToggle}
      disabled={deshabilitado}
      className={`cut-xs relative h-6 w-11 shrink-0 transition-colors duration-150 disabled:opacity-50 ${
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

// ---------- Modal de mods remotos ----------

function ModalRemotos({
  remotos,
  cargando,
  instalando,
  instalados,
  onCerrar,
  onInstalar,
}: {
  remotos: ModRemoto[];
  cargando: boolean;
  instalando: string | null;
  instalados: string[];
  onCerrar: () => void;
  onInstalar: (m: ModRemoto) => void;
}) {
  const { t } = useI18n();
  const cerrarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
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
  }, [onCerrar]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-6"
      onClick={onCerrar}
    >
      <Cut
        edge="bg-ink-600"
        className="w-[520px] shadow-[0_18px_60px_rgba(0,0,0,0.55)]"
      >
        <div
          className="max-h-[70vh] overflow-y-auto bg-ink-850 p-6"
          role="dialog"
          aria-modal="true"
          aria-label={t("mods.remote.title")}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="display slant text-2xl text-bone">
                {t("mods.remote.title")}
              </h2>
              <p className="mt-1 text-xs text-smoke">
                {t("mods.remote.subtitle")}
              </p>
            </div>
            <IconButton ref={cerrarRef} onClick={onCerrar} label={t("common.close")}>
              <IconX className="h-4.5 w-4.5" />
            </IconButton>
          </div>

          {cargando ? (
            <p className="mt-6 text-sm text-smoke">{t("mods.remote.loading")}</p>
          ) : remotos.length === 0 ? (
            <p className="mt-6 text-sm text-smoke">
              {t("mods.remote.empty")}
            </p>
          ) : (
            <ul className="mt-5 flex flex-col gap-2">
              {remotos.map((r) => {
                const yaInstalado =
                  instalados.includes(r.nombre.toLowerCase()) && instalando !== r.url;
                return (
                  <li
                    key={r.url}
                    className="flex items-center justify-between gap-3 bg-ink-900 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-bone">
                        {r.nombre}
                      </p>
                      <p className="text-xs tabular-nums text-smoke">v{r.version}</p>
                    </div>
                    <Button
                      variant={yaInstalado ? "outline" : "primary"}
                      disabled={yaInstalado || instalando !== null}
                      onClick={() => onInstalar(r)}
                      className="shrink-0 px-3 py-1.5 text-xs"
                    >
                      {instalando === r.url ? (
                        <>
                          <IconDownload className="breathe h-3.5 w-3.5" />
                          {t("mods.remote.downloading")}
                        </>
                      ) : yaInstalado ? (
                        t("mods.remote.installed")
                      ) : (
                        t("mods.remote.install")
                      )}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </Cut>
    </div>
  );
}
