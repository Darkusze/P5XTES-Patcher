// Ajustes: configuración persistente del backend (SPEC 2.1 y 3).
// La ruta del juego es la sección focal porque de ella depende todo.

import { useEffect, useRef, useState, type ReactNode } from "react";
import { PROTA_DEFECTO, SERVIDORES_ASIATICOS, type ServerId } from "../data/mock";
import { backend, mensajeError, type IdiomaTraduccion } from "../lib/backend";
import { useI18n, type TranslationKey } from "../i18n/useI18n";
import { IconCheck, IconEyeOff, IconFolder } from "../components/icons";
import { LanguageSwitch } from "../components/LanguageSwitch";
import { Button, Cut, PageHead, Toggle, useToast } from "../components/ui";

const IDIOMAS_TRADUCCION: Array<{
  id: IdiomaTraduccion;
  codigo: string;
  nombreKey: TranslationKey;
}> = [
  { id: "es", codigo: "ES", nombreKey: "settings.translationLang.es" },
  { id: "en", codigo: "EN", nombreKey: "settings.translationLang.en" },
  { id: "fr", codigo: "FR", nombreKey: "settings.translationLang.fr" },
  { id: "pt", codigo: "BR", nombreKey: "settings.translationLang.pt" },
  { id: "it", codigo: "IT", nombreKey: "settings.translationLang.it" },
  { id: "off", codigo: "OFF", nombreKey: "settings.translationLang.off" },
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
  server,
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
  server: ServerId;
}) {
  const { t } = useI18n();
  const toast = useToast();
  const esAsiatico = SERVIDORES_ASIATICOS.includes(server);
  const esOficialEs = server === "Global" || server === "SEA" || server === "JP";
  const paquetesEsNoDisponibles = esOficialEs && idiomaTraduccion !== "es";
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
      toast(t("settings.gamePath.savedToast"), "exito");
      if (temporizadorRuta.current !== null) window.clearTimeout(temporizadorRuta.current);
      temporizadorRuta.current = window.setTimeout(() => setGuardadoRuta(false), 2200);
    } catch (e) {
      const mensaje = mensajeError(e, t("common.operationFailed"));
      setErrorRuta(mensaje);
      toast(mensaje, "error");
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
      const mensaje = mensajeError(e, t("common.operationFailed"));
      setErrorRuta(mensaje);
      toast(mensaje, "error");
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
          ? t("settings.translationLang.offToast")
          : t("settings.translationLang.savedToast"),
        "exito",
      );
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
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
      toast(t("settings.protagonist.savedToast"), "exito");
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => setGuardado(false), 2200);
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
    }
  }

  async function cambiarOcultarId(v: boolean) {
    try {
      await onCambiarOcultarId(v);
      toast(
        v ? t("settings.hideId.onToast") : t("settings.hideId.offToast"),
        "exito",
      );
    } catch (e) {
      toast(mensajeError(e, t("common.operationFailed")), "error");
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
      <PageHead titulo={t("settings.title")} />

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pr-1">
        <Seccion titulo={t("settings.gamePath.title")} focal>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex min-w-[320px] flex-1 flex-col gap-1.5">
              <span className="text-xs font-semibold text-smoke">
                {t("settings.gamePath.label")}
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
              {examinando ? t("settings.gamePath.browsing") : t("settings.gamePath.browse")}
            </Button>
            <Button onClick={() => void guardarRuta()} disabled={guardandoRuta || examinando}>
              {guardandoRuta ? t("settings.gamePath.saving") : t("settings.gamePath.save")}
            </Button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
            {rutaModificada ? (
              <p className="text-xs font-semibold text-smoke">
                {t("settings.gamePath.saveHint")}
              </p>
            ) : rutaValida ? (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-bone">
                <IconCheck className="h-4 w-4 text-gold" />
                {t("settings.gamePath.valid")}
              </p>
            ) : (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-blood-bright">
                <span aria-hidden="true" className="h-2 w-2 bg-blood" />
                {t("settings.gamePath.invalid")}
              </p>
            )}
            <p className="text-xs text-smoke">
              {t("settings.gamePath.lookingFor")}
            </p>
            {guardadoRuta && !rutaModificada && (
              <p className="flex items-center gap-1.5 text-xs font-semibold text-gold">
                <IconCheck className="h-4 w-4" />
                {t("settings.gamePath.saved")}
              </p>
            )}
          </div>
          {errorRuta && (
            <p className="mt-2 text-xs font-semibold text-blood-bright">{errorRuta}</p>
          )}
        </Seccion>

        <Seccion titulo={t("settings.interfaceLang.title")}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <LanguageSwitch variant="full" />
            <p className="text-xs text-smoke">{t("settings.interfaceLang.hint")}</p>
          </div>
        </Seccion>

        <Seccion titulo={t("settings.translationLang.title")}>
          <div
            role="group"
            aria-label={t("settings.translationLang.groupAria")}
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
                  <span className="truncate">{t(idioma.nombreKey)}</span>
                </span>
              </Button>
            ))}
          </div>
          <p className="mt-3 max-w-[72ch] text-xs leading-relaxed text-smoke">
            {idiomaTraduccion === "off"
              ? t("settings.translationLang.hintOff")
              : idiomaTraduccion === "es"
                ? t("settings.translationLang.hintEs")
                : t("settings.translationLang.hintOther")}
          </p>
          {esAsiatico && (
            <p className="mt-2 max-w-[72ch] text-xs leading-relaxed text-smoke">
              {t("settings.translationLang.hintAsian")}
            </p>
          )}
          {paquetesEsNoDisponibles && (
            <p className="mt-2 max-w-[72ch] text-xs leading-relaxed text-smoke">
              {t("settings.translationLang.hintEsOnly")}
            </p>
          )}
        </Seccion>

        <Seccion titulo={t("settings.protagonist.title")}>
          <div className="flex flex-wrap items-end gap-4">
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-smoke">
                {t("settings.protagonist.name")}
              </span>
              <input
                type="text"
                value={borradorNombre}
                onChange={(e) => setBorradorNombre(e.target.value)}
                spellCheck={false}
                className="cut-xs w-44 bg-ink-900 px-3 py-2 text-sm text-bone outline-none inset-ring inset-ring-ink-700 focus:inset-ring-gold"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-smoke">
                {t("settings.protagonist.surname")}
              </span>
              <input
                type="text"
                value={borradorApellido}
                onChange={(e) => setBorradorApellido(e.target.value)}
                spellCheck={false}
                className="cut-xs w-44 bg-ink-900 px-3 py-2 text-sm text-bone outline-none inset-ring inset-ring-ink-700 focus:inset-ring-gold"
              />
            </label>
            <Button variant="ghost" onClick={restablecer}>
              {t("settings.protagonist.reset")}
            </Button>
            <Button onClick={() => void guardarNombre()}>
              {t("settings.protagonist.save")}
            </Button>
            {guardado && (
              <p className="flex items-center gap-1.5 text-sm font-semibold text-gold">
                <IconCheck className="h-4 w-4" />
                {t("settings.protagonist.saved")}
              </p>
            )}
          </div>
          {errorNombre ? (
            <p className="mt-2 text-xs font-semibold text-blood-bright">
              {t("settings.protagonist.required")}
            </p>
          ) : (
            <p className="mt-2 text-xs text-smoke">
              {t("settings.protagonist.hint")}
            </p>
          )}
        </Seccion>

        <Seccion titulo={t("settings.hideId.title")}>
          <div className="flex items-start justify-between gap-6">
            <div className="max-w-[62ch]">
              <p className="flex items-center gap-2 text-sm text-bone">
                <IconEyeOff className="h-4.5 w-4.5 text-smoke" />
                {ocultarId ? t("settings.hideId.active") : t("settings.hideId.removed")}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-smoke">
                {t("settings.hideId.desc")}
              </p>
            </div>
            <Toggle
              activo={ocultarId}
              onChange={(v) => void cambiarOcultarId(v)}
              label={t("settings.hideId.title")}
            />
          </div>
        </Seccion>

      </div>
    </div>
  );
}
