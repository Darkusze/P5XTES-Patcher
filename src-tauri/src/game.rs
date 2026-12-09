// Deteccion y validacion de la carpeta del juego (SPEC 6 y 7).
// La misma logica vale en Windows y en Linux/Proton: la validacion por
// contenido (EsCarpetaDeJuegoValida) cubre Proton y rutas renombradas,
// y la ruta canonica de Steam Linux es un caso adicional (SPEC 7.2).

use std::path::{Path, PathBuf};

/// Ruta por defecto del cliente PC (SPEC 6.1 en Windows, 7.1 en Linux).
pub fn ruta_defecto() -> PathBuf {
    if cfg!(windows) {
        PathBuf::from(r"C:\Program Files (x86)\Steam\steamapps\common\P5X\client\pc")
    } else {
        // ~/.steam/steam/steamapps/common/P5X/client/pc
        let home = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
        home.join(".steam")
            .join("steam")
            .join("steamapps")
            .join("common")
            .join("P5X")
            .join("client")
            .join("pc")
    }
}

/// Ruta configurada, o la de Steam por defecto si aun no hay ninguna.
pub fn ruta_configurada(ruta: &str) -> PathBuf {
    if ruta.trim().is_empty() {
        ruta_defecto()
    } else {
        PathBuf::from(ruta.trim())
    }
}

/// Normaliza una ruta para compararla (SPEC 7.1/7.2): trim de separadores
/// en los extremos, `\` -> `/` y minusculas.
pub fn normalizar_ruta(ruta: &str) -> String {
    ruta.trim_matches(|c| c == '/' || c == '\\')
        .replace('\\', "/")
        .to_lowercase()
}

/// ¿Es la ruta canonica de Steam en Linux (`.../P5X/client/pc`)? (SPEC 7.2.1)
pub fn es_ruta_canonica_steam(ruta: &Path) -> bool {
    normalizar_ruta(&ruta.to_string_lossy()).ends_with("/p5x/client/pc") && ruta.is_dir()
}

/// EsCarpetaDeJuegoValida (SPEC 6.1): alguna de estas condiciones
/// 1. existe la subcarpeta `BepInEx`;
/// 2. existe `P5X.exe`, `UnityPlayer.dll` o `P5X_Data`;
/// 3. hay al menos un `.exe` en la raiz con "P5X" en el nombre.
pub fn es_carpeta_de_juego_valida(ruta: &Path) -> bool {
    if !ruta.is_dir() {
        return false;
    }
    if ruta.join("BepInEx").is_dir() {
        return true;
    }
    for marcador in ["P5X.exe", "UnityPlayer.dll"] {
        if ruta.join(marcador).is_file() {
            return true;
        }
    }
    if ruta.join("P5X_Data").exists() {
        return true;
    }
    if let Ok(entradas) = std::fs::read_dir(ruta) {
        for entrada in entradas.flatten() {
            let nombre = entrada.file_name().to_string_lossy().to_lowercase();
            if nombre.ends_with(".exe") && nombre.contains("p5x") {
                return true;
            }
        }
    }
    false
}

/// VerificarRutaJuego (SPEC 7.2): ruta canonica Steam Linux o contenido
/// valido (cubre Windows y Proton).
pub fn verificar_ruta_juego(ruta: &Path) -> bool {
    es_ruta_canonica_steam(ruta) || es_carpeta_de_juego_valida(ruta)
}

/// Ruta del launcher segun servidor (SPEC 6.2): dos niveles arriba desde
/// el cliente PC (`.../P5X`) y luego P5XLaunch / P5XKOR / P5XGAT.
pub fn ruta_launcher(ruta_raiz: &Path, servidor: &str) -> Option<PathBuf> {
    let p5x = ruta_raiz.parent()?.parent()?;
    let (subcarpeta, ejecutable) = match servidor {
        "KR" => ("P5XKOR", "P5XKORLauncher.exe"),
        "TW" => ("P5XGAT", "P5XGATLauncher.exe"),
        // Global / SEA / CN / JP
        _ => ("P5XLaunch", "P5XLauncher.exe"),
    };
    Some(p5x.join(subcarpeta).join(ejecutable))
}
