// Comunidad / Steam Deck.
// Izquierda: puesta en marcha bajo Wine/Proton (SPEC 7.4). Derecha: repos,
// canales oficiales y la ficha Acerca de conservada del patcher 3.0.1.

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { COMANDO_STEAM, ENLACES_COMUNIDAD, REPOS } from "../data/mock";
import { backend, mensajeError } from "../lib/backend";
import { useAppVersion } from "../lib/appVersion";
import { useI18n, type TranslationKey } from "../i18n/useI18n";
import { IconCopy, IconExternal, IconGitHub } from "../components/icons";
import { Button, Cut, InfoModal, PageHead, useToast } from "../components/ui";

// El comando se muestra en monoespaciada porque debe copiarse exactamente.
const MONO = 'ui-monospace, "Cascadia Mono", "JetBrains Mono", Consolas, monospace';
const URL_GITHUB = "https://github.com/Darkusze/P5XTES";

const DESCRIPCION_REPO: Record<(typeof REPOS)[number]["nombre"], TranslationKey> = {
  "Darkusze/P5XTES": "community.repo.p5xtes.desc",
  "JayJay34/P5XTranslate": "community.repo.translate.desc",
  "Darkusze/P5X-Mod": "community.repo.mod.desc",
};

export function Community() {
  const { t } = useI18n();
  const toast = useToast();
  const version = useAppVersion();
  const [copiado, setCopiado] = useState(false);
  const [acerca, setAcerca] = useState(false);
  const temporizador = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
    },
    [],
  );

  async function copiarComando() {
    try {
      await navigator.clipboard.writeText(COMANDO_STEAM);
      setCopiado(true);
      toast(t("community.copiedToast"), "exito");
      if (temporizador.current !== null) window.clearTimeout(temporizador.current);
      temporizador.current = window.setTimeout(() => setCopiado(false), 2200);
    } catch {
      toast(t("community.copyError"), "error");
    }
  }

  async function abrirEnlace(evento: ReactMouseEvent<HTMLAnchorElement>, url: string) {
    // En `npm run dev` el enlace HTML sigue funcionando sin el backend Tauri.
    if (!("__TAURI_INTERNALS__" in window)) return;
    evento.preventDefault();
    try {
      await backend.abrirUrl(url);
    } catch (error) {
      toast(mensajeError(error, t("common.operationFailed")), "error");
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <PageHead titulo={t("community.title")} />

      <div className="grid min-h-0 flex-1 grid-cols-[1.25fr_1fr] gap-5">
        <Cut className="flex min-h-0" edge="bg-blood">
          <div className="cut flex h-full w-full flex-col gap-5 overflow-y-auto bg-ink-850 p-6">
            <div>
              <h2 className="display text-3xl text-bone">{t("community.steam.heading")}</h2>
              <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-smoke">
                {t("community.steam.intro")}
              </p>
            </div>

            <ol className="flex flex-col gap-4">
              <li className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="slab cut-xs flex h-8 w-8 shrink-0 items-center justify-center bg-gold text-base font-bold text-ink-950"
                >
                  <span className="unslab">1</span>
                </span>
                <div>
                  <p className="text-sm font-semibold text-bone">
                    {t("community.steam.step1.title")}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-smoke">
                    {t("community.steam.step1.desc")}
                  </p>
                </div>
              </li>
              <li className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="slab cut-xs flex h-8 w-8 shrink-0 items-center justify-center bg-gold text-base font-bold text-ink-950"
                >
                  <span className="unslab">2</span>
                </span>
                <div>
                  <p className="text-sm font-semibold text-bone">
                    {t("community.steam.step2.title")}
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-smoke">
                    {t("community.steam.step2.desc")}
                  </p>
                </div>
              </li>
            </ol>

            <div className="mt-auto">
              <Cut tam="sm" edge="bg-ink-600">
                <div className="flex items-center gap-3 bg-ink-900 py-3 pl-4 pr-3">
                  <code
                    className="min-w-0 flex-1 truncate text-sm text-bone"
                    style={{ fontFamily: MONO }}
                  >
                    {COMANDO_STEAM}
                  </code>
                  <Button
                    variant={copiado ? "gold" : "outline"}
                    onClick={copiarComando}
                    className="shrink-0"
                  >
                    <IconCopy className="h-4 w-4" />
                    {copiado ? t("community.copied") : t("community.copy")}
                  </Button>
                </div>
              </Cut>
            </div>
          </div>
        </Cut>

        <Cut className="flex min-h-0" edge="bg-ink-700">
          <div className="cut flex h-full w-full flex-col gap-4 overflow-y-auto bg-ink-850 px-6 pb-6 pt-8">
            <div>
              <h2 className="display text-3xl text-bone">{t("community.community.heading")}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-smoke">
                {t("community.community.intro")}
              </p>
            </div>

            <ul className="flex flex-col gap-3">
              {REPOS.map((repo) => (
                <li key={repo.nombre}>
                  <a
                    href={repo.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(evento) => void abrirEnlace(evento, repo.url)}
                    className="cut-xs block bg-ink-800 p-px transition-colors duration-150 hover:bg-gold"
                  >
                    <span className="cut-xs flex items-center gap-3 bg-ink-900 px-4 py-3">
                      <IconGitHub className="h-5 w-5 shrink-0 text-bone" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-bone">
                          {repo.nombre}
                        </span>
                        <span className="block text-xs text-smoke">
                          {t(DESCRIPCION_REPO[repo.nombre])}
                        </span>
                      </span>
                      <IconExternal className="h-4.5 w-4.5 shrink-0 text-smoke" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            <section aria-labelledby="canales-oficiales" className="mt-2 border-t border-ink-700 pt-4">
              <h3 id="canales-oficiales" className="display text-xl text-bone">
                {t("community.support.title")}
              </h3>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ENLACES_COMUNIDAD.map((enlace) => (
                  <a
                    key={enlace.id}
                    href={enlace.url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={(evento) => void abrirEnlace(evento, enlace.url)}
                    className="cut-xs flex min-h-11 items-center gap-2.5 bg-ink-900 px-3 py-2 text-sm font-semibold text-bone inset-ring inset-ring-ink-700 transition-colors duration-150 hover:inset-ring-gold"
                  >
                    <span
                      aria-hidden="true"
                      className="w-7 shrink-0 text-center text-xs font-bold tabular-nums text-gold"
                    >
                      {enlace.marca}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{enlace.nombre}</span>
                    <IconExternal className="h-3.5 w-3.5 shrink-0 text-smoke" />
                  </a>
                ))}
              </div>
              <Button
                variant="outline"
                onClick={() => setAcerca(true)}
                className="mt-3 w-full justify-center"
              >
                {t("community.about.button")}
              </Button>
            </section>
          </div>
        </Cut>
      </div>

      <InfoModal
        abierto={acerca}
        titulo={t("community.about.title")}
        onCerrar={() => setAcerca(false)}
      >
        <div className="flex flex-col gap-4">
          <p>
            {t("community.about.desc1")}
          </p>
          <p>
            {t("community.about.desc2")}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-xs">
            <dt>{t("community.about.version")}</dt>
            <dd className="font-semibold text-bone">{version}</dd>
            <dt>{t("community.about.author")}</dt>
            <dd className="font-semibold text-bone">Shinoesp / Darkusze</dd>
            <dt>{t("community.about.license")}</dt>
            <dd className="font-semibold text-bone">MIT</dd>
          </dl>
          <a
            href={URL_GITHUB}
            target="_blank"
            rel="noreferrer"
            onClick={(evento) => void abrirEnlace(evento, URL_GITHUB)}
            className="inline-flex items-center gap-2 text-xs font-semibold text-gold hover:text-bone"
          >
            <IconGitHub className="h-4 w-4" />
            github.com/Darkusze/P5XTES
            <IconExternal className="h-3.5 w-3.5" />
          </a>
        </div>
      </InfoModal>
    </div>
  );
}
