// Diccionario base de la interfaz en español.
// `es` es la fuente de verdad de las claves: `TranslationKey` se deriva de aquí
// y `en.ts` debe implementar exactamente las mismas claves.

export const es = {
  // ---------- Común ----------
  "common.cancel": "Cancelar",
  "common.close": "Cerrar",
  "common.retry": "Reintentar",
  "common.discard": "Descartar",
  "common.installed": "Instalada",
  "common.available": "Disponible",
  "common.engine": "Motor",
  "common.environment": "Entorno",
  "common.content": "Contenido",
  "common.commit": "Commit",
  "common.version": "Versión",
  "common.status": "Estado",
  "common.folder": "Carpeta",
  "common.operationFailed": "Operación fallida",
  "common.needValidPath": "Configura una ruta de juego válida en Ajustes.",

  // ---------- Idioma de la interfaz ----------
  "language.spanish": "Español",
  "language.english": "English",
  "language.switchAria": "Seleccionar idioma de la interfaz",

  // ---------- Barra lateral ----------
  "nav.home": "Inicio",
  "nav.mods": "Gestor de mods",
  "nav.settings": "Ajustes",
  "nav.community": "Comunidad / Steam Deck",
  "sidebar.brandAria": "P5XTES Patcher, ir al inicio",
  "sidebar.navAria": "Navegación principal",
  "sidebar.openSettings": "Abrir Ajustes",
  "sidebar.validPath": "Ruta válida",
  "sidebar.invalidPath": "Ruta no válida",
  "sidebar.launching": "Iniciando…",
  "sidebar.launch": "Iniciar juego",
  "sidebar.gameStarted": "Juego iniciado: {desc}",

  // ---------- Chips de estado ----------
  "chip.upToDate": "Al día",
  "chip.updateAvailable": "Actualización disponible",
  "chip.notInstalled": "No instalado",
  "chip.unavailable": "No disponible",
  "chip.downloading": "Descargando",
  "chip.checking": "Comprobando",

  // ---------- Inicio / Parches ----------
  "home.title": "Parches",
  "home.server": "Servidor",
  "home.progressLabel": "Progreso de descarga de {title}",
  "home.checking": "Comprobando versiones…",
  "home.lastCheck": "Última comprobación: hoy a las {time}",
  "home.noCheck": "Sin comprobación",
  "home.checkUpdates": "Comprobar actualizaciones",
  "home.uninstallAll": "Desinstalar todo",
  "home.uninstallDone": "Desinstalación completada. El juego volvió a su estado original.",
  "home.installDone": "{title} {version}: instalación completada",
  "home.installDoneAsian": "Textos {version} instalados (inglés de JayJay34/P5XTranslate)",
  "home.extracting": "Extrayendo",
  "home.downloading": "Descargando",
  "home.reinstall": "Reinstalar",
  "home.installVersion": "Instalar {version}",
  "home.updateTo": "Actualizar a {version}",
  "home.install": "Instalar",
  "home.traductorTitle": "Traductor",
  "home.traductorSubtitle": "P5XTES.FastTranslator (CORE)",
  "home.textosTitle": "Textos",
  "home.textosSubtitleAsian": "Textos en inglés (JayJay34/P5XTranslate)",
  "home.textosSubtitleSpanish": "Paquete de idioma español",
  "home.textosNoteAsian":
    "Textos en inglés de JayJay34/P5XTranslate (.txt → .json). Si el idioma era español, pasa a inglés.",
  "home.textosNoteAsianUnavailable":
    "Textos KR/TW/CN solo disponibles eligiendo Inglés (EN) en Ajustes → Idioma de traducción.",
  "home.globalNoteEsOnly":
    "Paquetes oficiales en español: selecciona Español (ES) en Ajustes → Idioma de traducción.",
  "home.textosContentAsian": "XUnity .txt → FastTranslator .json",
  "home.texturasTitle": "Texturas",
  "home.texturasSubtitle": "Traducción de imágenes y atlas",
  "home.protagonistLabel": "Protagonista:",
  "home.protagonistCustom": " (su diccionario se regenera al instalar)",
  "home.protagonistDefault": " (valores por defecto)",
  "home.traductorNote":
    "El motor y sus binarios llegan en el paquete CORE del repositorio Darkusze/P5XTES, junto con BepInEx y el runtime de .NET.",
  "home.uninstallDesc.a": "Se elimina la carpeta ",
  "home.uninstallDesc.b": " completa, junto con ",
  "home.uninstallDesc.c": ", ",
  "home.uninstallDesc.d": ", ",
  "home.uninstallDesc.e": ", ",
  "home.uninstallDesc.f": ", ",
  "home.uninstallDesc.g": " y ",
  "home.uninstallDesc.h": ". El juego volverá a su estado original.",

  // ---------- Ajustes ----------
  "settings.title": "Ajustes",
  "settings.gamePath.title": "Ruta del juego",
  "settings.gamePath.label": "Carpeta del cliente PC",
  "settings.gamePath.browsing": "Abriendo…",
  "settings.gamePath.browse": "Examinar",
  "settings.gamePath.saving": "Guardando…",
  "settings.gamePath.save": "Guardar ruta",
  "settings.gamePath.saveHint": "Pulsa «Guardar ruta» para validar los cambios.",
  "settings.gamePath.valid": "Ruta válida",
  "settings.gamePath.invalid": "Ruta no válida",
  "settings.gamePath.lookingFor":
    "Se busca BepInEx, P5X.exe, UnityPlayer.dll o P5X_Data en la carpeta.",
  "settings.gamePath.saved": "Guardada",
  "settings.gamePath.savedToast": "Ruta del juego guardada.",
  "settings.interfaceLang.title": "Idioma de la interfaz",
  "settings.interfaceLang.hint": "Se aplica al instante y se recuerda en este dispositivo.",
  "settings.translationLang.title": "Idioma de traducción",
  "settings.translationLang.groupAria": "Idioma de traducción de FastTranslator",
  "settings.translationLang.es": "Español",
  "settings.translationLang.en": "Inglés",
  "settings.translationLang.fr": "Francés",
  "settings.translationLang.pt": "Portugués",
  "settings.translationLang.it": "Italiano",
  "settings.translationLang.off": "Desactivado",
  "settings.translationLang.offToast": "FastTranslator se desactivará al reiniciar el juego.",
  "settings.translationLang.savedToast":
    "Idioma de traducción guardado. Se aplicará al reiniciar el juego.",
  "settings.translationLang.hintOff":
    "FastTranslator quedará desactivado. El juego usará su idioma original al reiniciar.",
  "settings.translationLang.hintEs":
    "Español usa los paquetes de Textos y Texturas. FastTranslator se activa con TargetLanguage = es.",
  "settings.translationLang.hintAsian":
    "En KR, TW y CN los textos en inglés provienen de JayJay34/P5XTranslate (.txt de XUnity convertidos a .json de FastTranslator) y solo están disponibles con Inglés (EN) seleccionado.",
  "settings.translationLang.hintEsOnly":
    "En Global, SEA y JP los paquetes oficiales de Textos y Texturas están en español y requieren seleccionar Español (ES).",
  "settings.translationLang.hintOther":
    "FastTranslator traduce automáticamente al idioma elegido. El cambio se aplica al reiniciar el juego.",
  "settings.protagonist.title": "Nombre del protagonista",
  "settings.protagonist.name": "Nombre",
  "settings.protagonist.surname": "Apellido",
  "settings.protagonist.reset": "Restablecer",
  "settings.protagonist.save": "Guardar nombre",
  "settings.protagonist.saved": "Guardado",
  "settings.protagonist.savedToast": "Nombre del protagonista guardado.",
  "settings.protagonist.required":
    "El nombre y el apellido son obligatorios (se guardan sin espacios).",
  "settings.protagonist.hint":
    "Se aplica como diccionario del juego al (re)instalar el paquete de Textos.",
  "settings.hideId.title": "Ocultar ID en la interfaz del juego",
  "settings.hideId.active": "Plugin activo",
  "settings.hideId.removed": "Plugin retirado",
  "settings.hideId.desc":
    "Instala o retira el plugin P5XProfileIDHider en BepInEx/plugins. El cambio es efectivo al reiniciar el juego.",
  "settings.hideId.onToast": "P5XProfileIDHider se activará al reiniciar el juego.",
  "settings.hideId.offToast": "P5XProfileIDHider se desactivará al reiniciar el juego.",

  // ---------- Gestor de mods ----------
  "mods.title": "Gestor de mods",
  "mods.filter": "Filtrar",
  "mods.searchPlaceholder": "Nombre del mod",
  "mods.installFromGithub": "Instalar desde GitHub",
  "mods.loading": "Cargando mods…",
  "mods.loadErrorTitle": "No se pudo leer BepInEx/plugins",
  "mods.emptyInstalled": "No hay mods instalados",
  "mods.emptyFilter": "Ningún mod coincide con \"{query}\"",
  "mods.emptyHint":
    "Prueba con otro nombre o instala uno nuevo desde los releases de GitHub.",
  "mods.unknownVersion": "Versión desconocida",
  "mods.uninstallNamed": "Desinstalar {name}",
  "mods.enabledToast": "{name} activado. Se aplicará al reiniciar el juego.",
  "mods.disabledToast": "{name} desactivado. Se aplicará al reiniciar el juego.",
  "mods.uninstalledToast": "{name} desinstalado.",
  "mods.installedToast": "{name} {version} instalado.",
  "mods.status.enabled": "Activado",
  "mods.status.disabled": "Desactivado",
  "mods.enable": "Activar mod",
  "mods.disable": "Desactivar mod",
  "mods.uninstall": "Desinstalar",
  "mods.noSelectionTitle": "Ningún mod seleccionado",
  "mods.noSelectionHint": "Elige un mod de la lista para ver su estado y sus acciones.",
  "mods.confirmTitle": "Desinstalar {name}",
  "mods.confirmButton": "Desinstalar",
  "mods.confirmDesc.a": "Se elimina por completo la carpeta ",
  "mods.confirmDesc.b": ". Esta acción no se puede deshacer.",
  "mods.switch.activate": "Activar {name}",
  "mods.switch.deactivate": "Desactivar {name}",
  "mods.remote.title": "Instalar desde GitHub",
  "mods.remote.subtitle": "Releases de Darkusze/P5X-Mod",
  "mods.remote.loading": "Consultando releases…",
  "mods.remote.empty": "No hay paquetes de mods publicados.",
  "mods.remote.downloading": "Descargando",
  "mods.remote.installed": "Instalado",
  "mods.remote.install": "Instalar",

  // ---------- Comunidad / Steam Deck ----------
  "community.title": "Comunidad / Steam Deck",
  "community.steam.heading": "Steam Deck / Linux",
  "community.steam.intro":
    "Estos pasos solo hacen falta bajo Wine o Proton (Steam Deck y Linux): BepInEx se inyecta mediante winhttp.dll y hay que forzarla como librería nativa.",
  "community.steam.step1.title": "Pega el comando de lanzamiento en Steam",
  "community.steam.step1.desc":
    "Clic derecho en el juego, Propiedades, General, Opciones de lanzamiento.",
  "community.steam.step2.title": "Instala los tres parches desde Inicio",
  "community.steam.step2.desc":
    "Traductor, Textos y Texturas. Con FastTranslator no hay ningún ajuste de rutas manual que hacer.",
  "community.copy": "Copiar",
  "community.copied": "Copiado",
  "community.copiedToast": "Comando copiado al portapapeles.",
  "community.copyError": "No se pudo copiar. Selecciona el texto manualmente.",
  "community.community.heading": "Comunidad",
  "community.community.intro":
    "Los repositorios que alimentan el patcher y sus canales oficiales. Los enlaces se abren en tu navegador.",
  "community.support.title": "Comunidad y soporte",
  "community.about.button": "Acerca de P5XTES Patcher",
  "community.about.title": "Acerca de P5XTES Patcher",
  "community.about.desc1":
    "P5XTES Patcher descarga e instala la traducción de Persona 5: The Phantom X. Incluye FastTranslator, los paquetes en español para Global/SEA, textos en inglés para KR, TW y CN, y traducción automática para otros idiomas sin soporte oficial del equipo.",
  "community.about.desc2":
    "Desarrollado por la comunidad, sin ánimo de lucro. No afiliado a SEGA, Atlus ni Perfect World.",
  "community.about.version": "Versión",
  "community.about.author": "Autor",
  "community.about.license": "Licencia",
  "community.repo.p5xtes.desc": "Traductor, textos y texturas en español",
  "community.repo.translate.desc":
    "Textos en inglés para los servidores KR, TW y CN",
  "community.repo.mod.desc": "Releases de mods para el gestor de BepInEx",

  // ---------- Aviso de actualización ----------
  "updateNotice.aria": "Actualización del patcher disponible",
  "updateNotice.message": "Hay una nueva versión disponible.",
  "updateNotice.download": "Descargar",
  "updateNotice.dismiss": "Descartar aviso",
} as const;

export type TranslationKey = keyof typeof es;
