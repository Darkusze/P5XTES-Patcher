// Puente tipado entre React y los comandos Tauri (src-tauri/src/commands.rs).
// Los nombres y formas coinciden con los tipos serde del backend.

import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export type ServerId = "Global" | "SEA" | "KR" | "TW" | "CN" | "JP";

export type IdiomaTraduccion = "es" | "en" | "fr" | "pt" | "it" | "off";

export type EstadoComponente =
  | "al-dia"
  | "actualizacion"
  | "no-instalado"
  | "no-disponible";

export interface Remoto {
  version: string | null;
  paquete: string | null;
  fecha?: string | null;
}

export interface LocalVersiones {
  traductor: string;
  textos: string;
  texturas: string;
}

export interface Comprobacion {
  traductor: Remoto;
  textos: Remoto;
  texturas: Remoto;
  local: LocalVersiones;
}

export interface EstadosComponente {
  traductor: EstadoComponente;
  textos: EstadoComponente;
  texturas: EstadoComponente;
}

export interface ResultadoComprobacion extends Comprobacion {
  estados: EstadosComponente;
}

export interface EstadoInicial {
  ruta_juego: string;
  ruta_valida: boolean;
  servidor: ServerId;
  prota_nombre: string;
  prota_apellido: string;
  ocultar_id: boolean;
  app_lang: string;
  idioma_traduccion: IdiomaTraduccion;
  local: LocalVersiones;
}

export interface ActualizacionPatcher {
  version: string;
  url: string;
}

export interface Progreso {
  componente: "traductor" | "textos" | "texturas";
  etapa: "descargando" | "extrayendo" | "completado" | "error";
  progreso: number | null;
  mensaje: string;
}

export interface ModInstalado {
  nombre: string;
  carpeta: string;
  version: string;
  habilitado: boolean;
}

export interface ModRemoto {
  nombre: string;
  version: string;
  url: string;
}

export type ComponenteId = "traductor" | "textos" | "texturas";

export const backend = {
  estadoInicial: () => invoke<EstadoInicial>("estado_inicial"),
  validarRuta: (ruta: string) => invoke<boolean>("validar_ruta_juego", { ruta }),
  guardarRuta: (ruta: string) => invoke<EstadoInicial>("guardar_ruta_juego", { ruta }),
  guardarServidor: (servidor: ServerId) =>
    invoke<EstadoInicial>("guardar_servidor", { servidor }),
  seleccionarCarpeta: () => invoke<string | null>("seleccionar_carpeta"),
  guardarIdiomaTraduccion: (idioma: IdiomaTraduccion) =>
    invoke<EstadoInicial>("guardar_idioma_traduccion", { idioma }),
  comprobarActualizacionPatcher: () =>
    invoke<ActualizacionPatcher | null>("comprobar_actualizacion_patcher"),
  comprobarVersiones: (servidor: ServerId) =>
    invoke<ResultadoComprobacion>("comprobar_versiones", { servidor }),
  instalarComponente: (componente: ComponenteId, servidor: ServerId) =>
    invoke<string>("instalar_componente", { componente, servidor }),
  desinstalarTodo: () => invoke<void>("desinstalar_todo"),
  guardarProtagonista: (nombre: string, apellido: string) =>
    invoke<EstadoInicial>("guardar_protagonista", { nombre, apellido }),
  alternarOcultarId: (activo: boolean) =>
    invoke<boolean>("alternar_ocultar_id", { activo }),
  listarMods: () => invoke<ModInstalado[]>("listar_mods"),
  alternarMod: (carpeta: string, activar: boolean) =>
    invoke<void>("alternar_mod", { carpeta, activar }),
  desinstalarMod: (carpeta: string) => invoke<void>("desinstalar_mod", { carpeta }),
  consultarModsRemotos: () => invoke<ModRemoto[]>("consultar_mods_remotos"),
  instalarMod: (nombre: string, url: string) =>
    invoke<ModInstalado>("instalar_mod", { nombre, url }),
  lanzarJuego: (servidor: ServerId) => invoke<string>("lanzar_juego", { servidor }),
  abrirUrl: (url: string) => invoke<void>("abrir_url", { url }),
  escucharProgreso: (cb: (progreso: Progreso) => void): Promise<UnlistenFn> =>
    listen<Progreso>("progreso-instalacion", (evento) => cb(evento.payload)),
};

/** Normaliza cualquier error del backend a un texto presentable. */
export function mensajeError(error: unknown, fallback = "Operation failed"): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  return fallback;
}
