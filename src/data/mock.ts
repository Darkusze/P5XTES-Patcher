// Constantes estáticas de la interfaz. Los estados, versiones y mods ya no
// viven aquí: se consultan al backend Rust (src/lib/backend.ts).

export type ServerId = "Global" | "SEA" | "KR" | "TW" | "CN" | "JP";

export const SERVIDORES: ServerId[] = ["Global", "SEA", "KR", "TW", "CN", "JP"];

/** Servidores asiáticos: los textos llegan por commit de P5XTranslate (SPEC 1.3, 2.3). */
export const SERVIDORES_ASIATICOS: ServerId[] = ["KR", "TW", "CN"];

/** Ruta por defecto del cliente PC en Windows (SPEC 6.1). */
export const RUTA_DEFECTO_WIN =
  "C:\\Program Files (x86)\\Steam\\steamapps\\common\\P5X\\client\\pc";

export const PROTA_DEFECTO = { nombre: "Nagisa", apellido: "Kamisiro" };

/** Repos reales que consume la app (SPEC 1.1). */
export const REPOS = [
  {
    nombre: "Darkusze/P5XTES",
    desc: "Traductor, textos y texturas en español",
    url: "https://github.com/Darkusze/P5XTES",
  },
  {
    nombre: "JayJay34/P5XTranslate",
    desc: "Textos en inglés para los servidores KR, TW y CN",
    url: "https://github.com/JayJay34/P5XTranslate",
  },
  {
    nombre: "Darkusze/P5X-Mod",
    desc: "Releases de mods para el gestor de BepInEx",
    url: "https://github.com/Darkusze/P5X-Mod",
  },
] as const;

/** Enlaces oficiales conservados del patcher 3.0.1. */
export const ENLACES_COMUNIDAD = [
  { id: "x", nombre: "X (Twitter)", marca: "X", url: "https://x.com/Katzuro32" },
  { id: "discord", nombre: "Discord", marca: "DC", url: "https://discord.com/invite/9MFSd3AAc4" },
  { id: "kofi", nombre: "Ko-fi", marca: "KO", url: "https://ko-fi.com/shinoesp" },
  { id: "youtube", nombre: "YouTube", marca: "YT", url: "https://www.youtube.com/@Shinoesp" },
] as const;

/** Comando de lanzamiento para Steam Deck / Linux (SPEC 7.4). */
export const COMANDO_STEAM = 'WINEDLLOVERRIDES="winhttp=n,b" %command%';
