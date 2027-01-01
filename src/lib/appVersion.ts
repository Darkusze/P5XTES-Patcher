// Version real de la app: primero la expuesta por Tauri y, si no esta
// disponible (p. ej. en el navegador durante desarrollo), la de package.json.

import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import pkg from "../../package.json";

export const APP_VERSION_FALLBACK: string = pkg.version;

export function useAppVersion(): string {
  const [version, setVersion] = useState(APP_VERSION_FALLBACK);

  useEffect(() => {
    let activo = true;
    getVersion()
      .then((versionTauri) => {
        if (activo && versionTauri) setVersion(versionTauri);
      })
      .catch(() => {
        // Fuera de Tauri o si el comando falla, se mantiene package.json.
      });
    return () => {
      activo = false;
    };
  }, []);

  return version;
}
