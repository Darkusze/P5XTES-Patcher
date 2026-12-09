# P5XTES Patcher v4

Nueva versión del patcher construida con **Tauri v2** (React + TypeScript +
Tailwind CSS v4): un único código multiplataforma para **Windows y Linux**.

La lógica de negocio vive en el backend Rust (descargas de GitHub, versiones,
instalación de parches, mods y lanzamiento del juego) siguiendo `SPEC.md` como
contrato. La interfaz React consume esos comandos con `invoke` y escucha el
evento `progreso-instalacion` para mostrar el progreso real de cada descarga.

## Arranque

```sh
npm install
npm run tauri dev
```

Solo frontend en el navegador:

```sh
npm run dev
```

> Los iconos de `src-tauri/icons/` son marcadores generados como apoyo al
> diseño. Para regenerarlos desde un arte final:
> `npm run tauri icon ruta/al/icono.png`.

## Estructura

```
├── index.html                  Entrada Vite (lang="es")
├── src/
│   ├── App.tsx                 Shell: navegación por hash + estado del backend
│   ├── index.css               Sistema de diseño (tokens, papel cortado, movimiento)
│   ├── lib/backend.ts          Puente tipado (invoke/listen) hacia los comandos Tauri
│   ├── data/mock.ts            Constantes estáticas (servidores, repos, ruta por defecto)
│   ├── components/
│   │   ├── icons.tsx           Iconografía propia (trazo cuadrado, 45°)
│   │   ├── Sidebar.tsx         Barra lateral fija de navegación
│   │   └── ui.tsx              Primitivas: Cut, Button, Chip, Progress, Toggle, modales
│   └── pages/
│       ├── Home.tsx            Inicio / Parches (Traductor, Textos, Texturas)
│       ├── Mods.tsx            Gestor de mods de BepInEx
│       ├── Settings.tsx        Ajustes (ruta, idioma, protagonista, ocultar ID)
│       └── Community.tsx       Comunidad / Steam Deck (comando Wine + repos)
└── src-tauri/                  Backend Tauri v2 (lógica de negocio en Rust)
    ├── tauri.conf.json
    ├── capabilities/default.json
    ├── resources/              P5XProfileIDHider.dll embebido con include_bytes!
    └── src/
        ├── main.rs, lib.rs     Arranque y registro de comandos
        ├── commands.rs         API Tauri que consume React
        ├── config.rs           INI, migración y versiones locales
        ├── game.rs             Detección/validación de la ruta del juego
        ├── github_api.rs       Releases, commits y descargas con progreso
        ├── install.rs          Orquestación de CORE/Textos/Texturas
        ├── installer.rs        ZIP, limpieza XUnity, protagonista, desinstalación
        ├── launcher.rs         Lanzamiento en Windows y Linux/Proton
        ├── model.rs            Tipos compartidos y comparación de versiones
        └── mods.rs             Gestor de mods y P5XProfileIDHider
```

## Sistema de diseño

- **Paleta**: tinta casi negra (`#0B0B0F` / `#1A1A22`), rojo P5 (`#E8112D`)
  reservado a la acción primaria, navegación activa y progreso; oro
  (`#FFC72C`) solo para atención y foco.
- **Tipografía**: Big Shoulders Display (display condensado, voz de póster) y
  Barlow (interfaz). Versiones con `tabular-nums`.
- **Motivo de identidad**: "papel cortado", esquinas a 45° mediante
  `clip-path`; cero radios; jerarquía por borde, no por sombra.
- **Movimiento**: transición de página al navegar y rayas diagonales solo
  durante descargas; respeta `prefers-reduced-motion`.

## Estados de interfaz cubiertos

- Al día, actualización disponible, no instalado y no disponible por servidor.
- Comprobación en curso y progreso real de descarga/extracción por componente.
- Alerta de error de conexión con reintento (Inicio).
- Lista vacía por filtrado y panel sin selección (Mods).
- Validación de nombre del protagonista con error inline (Ajustes).
- Copiado del comando Wine con feedback y error (Comunidad).

## Comandos Tauri

React llama a `estado_inicial`, `comprobar_versiones`, `instalar_componente`,
`desinstalar_todo`, `guardar_ruta_juego`, `guardar_servidor`,
`guardar_protagonista`, `alternar_ocultar_id`, `listar_mods`, `alternar_mod`,
`desinstalar_mod`, `consultar_mods_remotos`, `instalar_mod` y `lanzar_juego`.
El backend emite `progreso-instalacion` con
`{ componente, etapa, progreso, mensaje }` durante cada instalación.
