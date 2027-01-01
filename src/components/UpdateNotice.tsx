// Aviso discreto de una release nueva del propio patcher. Los errores de red
// y los repositorios sin releases se ignoran para no interrumpir el arranque.

import { useEffect, useState } from "react";
import { backend, mensajeError, type ActualizacionPatcher } from "../lib/backend";
import { useI18n } from "../i18n/useI18n";
import { IconDownload, IconX } from "./icons";
import { Button, Cut, IconButton, useToast } from "./ui";

export function UpdateNotice() {
  const { t } = useI18n();
  const toast = useToast();
  const [actualizacion, setActualizacion] = useState<ActualizacionPatcher | null>(null);
  const [descartada, setDescartada] = useState(false);

  useEffect(() => {
    let activo = true;
    backend
      .comprobarActualizacionPatcher()
      .then((nueva) => {
        if (activo) setActualizacion(nueva);
      })
      .catch(() => {});
    return () => {
      activo = false;
    };
  }, []);

  async function descargar() {
    if (!actualizacion) return;
    try {
      await backend.abrirUrl(actualizacion.url);
    } catch (error) {
      toast(mensajeError(error, t("common.operationFailed")), "error");
    }
  }

  if (!actualizacion || descartada) return null;
  const version = actualizacion.version.startsWith("v")
    ? actualizacion.version
    : `v${actualizacion.version}`;

  return (
    <aside
      aria-label={t("updateNotice.aria")}
      className="fixed right-5 top-5 z-40 w-[min(430px,calc(100vw-2.5rem))]"
    >
      <Cut edge="bg-gold" className="shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <div className="cut flex items-center gap-3 bg-ink-850 p-3">
          <IconDownload className="h-5 w-5 shrink-0 text-gold" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-bone">P5XTES Patcher {version}</p>
            <p className="text-xs text-smoke">{t("updateNotice.message")}</p>
          </div>
          <Button variant="gold" onClick={() => void descargar()} className="shrink-0 px-3 py-1.5">
            {t("updateNotice.download")}
          </Button>
          <IconButton
            label={t("updateNotice.dismiss")}
            onClick={() => setDescartada(true)}
            className="shrink-0"
          >
            <IconX className="h-4 w-4" />
          </IconButton>
        </div>
      </Cut>
    </aside>
  );
}
