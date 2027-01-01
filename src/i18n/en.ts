// English UI dictionary. Typed against `TranslationKey` so any missing or
// extra key is a compile-time error.

import type { TranslationKey } from "./es";

export const en: Record<TranslationKey, string> = {
  // ---------- Common ----------
  "common.cancel": "Cancel",
  "common.close": "Close",
  "common.retry": "Retry",
  "common.discard": "Dismiss",
  "common.installed": "Installed",
  "common.available": "Available",
  "common.engine": "Engine",
  "common.environment": "Environment",
  "common.content": "Content",
  "common.commit": "Commit",
  "common.version": "Version",
  "common.status": "Status",
  "common.folder": "Folder",
  "common.operationFailed": "Operation failed",
  "common.needValidPath": "Set a valid game path in Settings.",

  // ---------- Interface language ----------
  "language.spanish": "Español",
  "language.english": "English",
  "language.switchAria": "Select interface language",

  // ---------- Sidebar ----------
  "nav.home": "Home",
  "nav.mods": "Mod manager",
  "nav.settings": "Settings",
  "nav.community": "Community / Steam Deck",
  "sidebar.brandAria": "P5XTES Patcher, go to Home",
  "sidebar.navAria": "Main navigation",
  "sidebar.openSettings": "Open Settings",
  "sidebar.validPath": "Valid path",
  "sidebar.invalidPath": "Invalid path",
  "sidebar.launching": "Launching…",
  "sidebar.launch": "Launch game",
  "sidebar.gameStarted": "Game launched: {desc}",

  // ---------- Status chips ----------
  "chip.upToDate": "Up to date",
  "chip.updateAvailable": "Update available",
  "chip.notInstalled": "Not installed",
  "chip.unavailable": "Unavailable",
  "chip.downloading": "Downloading",
  "chip.checking": "Checking",

  // ---------- Home / Patches ----------
  "home.title": "Patches",
  "home.server": "Server",
  "home.progressLabel": "Download progress for {title}",
  "home.checking": "Checking versions…",
  "home.lastCheck": "Last checked: today at {time}",
  "home.noCheck": "Not checked yet",
  "home.checkUpdates": "Check for updates",
  "home.uninstallAll": "Uninstall all",
  "home.uninstallDone": "Uninstall completed. The game has been restored to its original state.",
  "home.installDone": "{title} {version}: installation completed",
  "home.installDoneAsian": "Texts {version} installed (English from JayJay34/P5XTranslate)",
  "home.extracting": "Extracting",
  "home.downloading": "Downloading",
  "home.reinstall": "Reinstall",
  "home.installVersion": "Install {version}",
  "home.updateTo": "Update to {version}",
  "home.install": "Install",
  "home.traductorTitle": "Translator",
  "home.traductorSubtitle": "P5XTES.FastTranslator (CORE)",
  "home.textosTitle": "Texts",
  "home.textosSubtitleAsian": "English texts (JayJay34/P5XTranslate)",
  "home.textosSubtitleSpanish": "Spanish language pack",
  "home.textosNoteAsian":
    "English texts from JayJay34/P5XTranslate (.txt → .json). Switches Spanish to English.",
  "home.textosNoteAsianUnavailable":
    "KR/TW/CN texts are only available with English (EN) in Settings → Translation language.",
  "home.globalNoteEsOnly":
    "Official packs are in Spanish: select Spanish (ES) in Settings → Translation language.",
  "home.textosContentAsian": "XUnity .txt → FastTranslator .json",
  "home.texturasTitle": "Textures",
  "home.texturasSubtitle": "Image and atlas translation",
  "home.protagonistLabel": "Protagonist:",
  "home.protagonistCustom": " (their dictionary is regenerated when installing)",
  "home.protagonistDefault": " (default values)",
  "home.traductorNote":
    "The engine and its binaries are delivered in the CORE package from the Darkusze/P5XTES repository, together with BepInEx and the .NET runtime.",
  "home.uninstallDesc.a": "The ",
  "home.uninstallDesc.b": " folder is deleted entirely, along with ",
  "home.uninstallDesc.c": ", ",
  "home.uninstallDesc.d": ", ",
  "home.uninstallDesc.e": ", ",
  "home.uninstallDesc.f": ", ",
  "home.uninstallDesc.g": " and ",
  "home.uninstallDesc.h": ". The game will return to its original state.",

  // ---------- Settings ----------
  "settings.title": "Settings",
  "settings.gamePath.title": "Game path",
  "settings.gamePath.label": "PC client folder",
  "settings.gamePath.browsing": "Opening…",
  "settings.gamePath.browse": "Browse",
  "settings.gamePath.saving": "Saving…",
  "settings.gamePath.save": "Save path",
  "settings.gamePath.saveHint": "Press “Save path” to validate the changes.",
  "settings.gamePath.valid": "Valid path",
  "settings.gamePath.invalid": "Invalid path",
  "settings.gamePath.lookingFor":
    "The folder is checked for BepInEx, P5X.exe, UnityPlayer.dll or P5X_Data.",
  "settings.gamePath.saved": "Saved",
  "settings.gamePath.savedToast": "Game path saved.",
  "settings.interfaceLang.title": "Interface language",
  "settings.interfaceLang.hint": "Applies instantly and is remembered on this device.",
  "settings.translationLang.title": "Translation language",
  "settings.translationLang.groupAria": "FastTranslator translation language",
  "settings.translationLang.es": "Spanish",
  "settings.translationLang.en": "English",
  "settings.translationLang.fr": "French",
  "settings.translationLang.pt": "Portuguese",
  "settings.translationLang.it": "Italian",
  "settings.translationLang.off": "Disabled",
  "settings.translationLang.offToast": "FastTranslator will be disabled when the game restarts.",
  "settings.translationLang.savedToast":
    "Translation language saved. It will be applied when the game restarts.",
  "settings.translationLang.hintOff":
    "FastTranslator will be disabled. The game will use its original language after restarting.",
  "settings.translationLang.hintEs":
    "Spanish uses the Texts and Textures packs. FastTranslator is enabled with TargetLanguage = es.",
  "settings.translationLang.hintAsian":
    "On KR, TW and CN the English texts come from JayJay34/P5XTranslate (XUnity .txt converted to FastTranslator .json) and are only available with English (EN) selected.",
  "settings.translationLang.hintEsOnly":
    "On Global, SEA and JP the official Texts and Textures packs are in Spanish and require selecting Spanish (ES).",
  "settings.translationLang.hintOther":
    "FastTranslator automatically translates to the selected language. The change is applied when the game restarts.",
  "settings.protagonist.title": "Protagonist name",
  "settings.protagonist.name": "First name",
  "settings.protagonist.surname": "Last name",
  "settings.protagonist.reset": "Reset",
  "settings.protagonist.save": "Save name",
  "settings.protagonist.saved": "Saved",
  "settings.protagonist.savedToast": "Protagonist name saved.",
  "settings.protagonist.required":
    "First name and last name are required (stored without spaces).",
  "settings.protagonist.hint":
    "Applied as the game dictionary when the Texts pack is (re)installed.",
  "settings.hideId.title": "Hide ID in the game interface",
  "settings.hideId.active": "Plugin active",
  "settings.hideId.removed": "Plugin removed",
  "settings.hideId.desc":
    "Installs or removes the P5XProfileIDHider plugin in BepInEx/plugins. The change takes effect when the game restarts.",
  "settings.hideId.onToast": "P5XProfileIDHider will be enabled when the game restarts.",
  "settings.hideId.offToast": "P5XProfileIDHider will be disabled when the game restarts.",

  // ---------- Mod manager ----------
  "mods.title": "Mod manager",
  "mods.filter": "Filter",
  "mods.searchPlaceholder": "Mod name",
  "mods.installFromGithub": "Install from GitHub",
  "mods.loading": "Loading mods…",
  "mods.loadErrorTitle": "Could not read BepInEx/plugins",
  "mods.emptyInstalled": "No mods installed",
  "mods.emptyFilter": "No mods match \"{query}\"",
  "mods.emptyHint":
    "Try another name or install a new one from the GitHub releases.",
  "mods.unknownVersion": "Unknown version",
  "mods.uninstallNamed": "Uninstall {name}",
  "mods.enabledToast": "{name} enabled. It will be applied when the game restarts.",
  "mods.disabledToast": "{name} disabled. It will be applied when the game restarts.",
  "mods.uninstalledToast": "{name} uninstalled.",
  "mods.installedToast": "{name} {version} installed.",
  "mods.status.enabled": "Enabled",
  "mods.status.disabled": "Disabled",
  "mods.enable": "Enable mod",
  "mods.disable": "Disable mod",
  "mods.uninstall": "Uninstall",
  "mods.noSelectionTitle": "No mod selected",
  "mods.noSelectionHint": "Select a mod from the list to see its status and actions.",
  "mods.confirmTitle": "Uninstall {name}",
  "mods.confirmButton": "Uninstall",
  "mods.confirmDesc.a": "The ",
  "mods.confirmDesc.b": " folder is deleted completely. This action cannot be undone.",
  "mods.switch.activate": "Enable {name}",
  "mods.switch.deactivate": "Disable {name}",
  "mods.remote.title": "Install from GitHub",
  "mods.remote.subtitle": "Releases from Darkusze/P5X-Mod",
  "mods.remote.loading": "Fetching releases…",
  "mods.remote.empty": "No mod packages have been published.",
  "mods.remote.downloading": "Downloading",
  "mods.remote.installed": "Installed",
  "mods.remote.install": "Install",

  // ---------- Community / Steam Deck ----------
  "community.title": "Community / Steam Deck",
  "community.steam.heading": "Steam Deck / Linux",
  "community.steam.intro":
    "These steps are only needed under Wine or Proton (Steam Deck and Linux): BepInEx is injected through winhttp.dll and must be forced as a native library.",
  "community.steam.step1.title": "Paste the launch command into Steam",
  "community.steam.step1.desc":
    "Right-click the game, Properties, General, Launch Options.",
  "community.steam.step2.title": "Install the three patches from Home",
  "community.steam.step2.desc":
    "Translator, Texts and Textures. With FastTranslator there is no manual path configuration to do.",
  "community.copy": "Copy",
  "community.copied": "Copied",
  "community.copiedToast": "Command copied to clipboard.",
  "community.copyError": "Could not copy. Select the text manually.",
  "community.community.heading": "Community",
  "community.community.intro":
    "The repositories that power the patcher and its official channels. Links open in your browser.",
  "community.support.title": "Community and support",
  "community.about.button": "About P5XTES Patcher",
  "community.about.title": "About P5XTES Patcher",
  "community.about.desc1":
    "P5XTES Patcher downloads and installs the translation for Persona 5: The Phantom X. It includes FastTranslator, Spanish packs for Global/SEA, English texts for KR, TW and CN, and automatic translation for other languages without official team support.",
  "community.about.desc2":
    "Community-developed, non-profit. Not affiliated with SEGA, Atlus or Perfect World.",
  "community.about.version": "Version",
  "community.about.author": "Author",
  "community.about.license": "License",
  "community.repo.p5xtes.desc": "Translator, texts and textures in Spanish",
  "community.repo.translate.desc":
    "English texts for the KR, TW and CN servers",
  "community.repo.mod.desc": "Mod releases for the BepInEx mod manager",

  // ---------- Update notice ----------
  "updateNotice.aria": "Patcher update available",
  "updateNotice.message": "A new version is available.",
  "updateNotice.download": "Download",
  "updateNotice.dismiss": "Dismiss notice",
};
