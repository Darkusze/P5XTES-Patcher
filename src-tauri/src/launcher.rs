// Lanzamiento multiplataforma del juego (SPEC 6.2, 6.3, 7.4 y 7.5).
// Windows: launcher de region y, como respaldo, P5X.exe del cliente.
// Linux: Steam -applaunch (propaga las opciones de lanzamiento) o, si no
// hay manifiesto, el launcher con WINEDLLOVERRIDES para BepInEx bajo Proton.

use crate::game;
use std::path::{Path, PathBuf};
use std::process::Command;

/// Devuelve una descripcion del proceso iniciado (util para el toast).
pub fn lanzar_juego(ruta_raiz: &Path, servidor: &str) -> Result<String, String> {
    if !ruta_raiz.is_dir() {
        return Err(format!("Carpeta del juego no valida: {}", ruta_raiz.display()));
    }
    let launcher = game::ruta_launcher(ruta_raiz, servidor);
    #[cfg(target_os = "windows")]
    {
        lanzar_windows(ruta_raiz, launcher)
    }
    #[cfg(target_os = "linux")]
    {
        lanzar_linux(ruta_raiz, launcher)
    }
    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    {
        let _ = launcher;
        Err("Plataforma no soportada".into())
    }
}

#[cfg(target_os = "windows")]
fn lanzar_windows(ruta_raiz: &Path, launcher: Option<PathBuf>) -> Result<String, String> {
    // Launcher por region (SPEC 6.2) o P5X.exe directamente.
    let exe = launcher
        .filter(|p| p.is_file())
        .or_else(|| Some(ruta_raiz.join("P5X.exe")).filter(|p| p.is_file()))
        .ok_or("No se encontro el launcher del juego ni P5X.exe")?;
    let dir = exe.parent().unwrap_or(Path::new("."));
    Command::new(&exe)
        .current_dir(dir)
        .spawn()
        .map_err(|e| format!("no se pudo iniciar {}: {e}", exe.display()))?;
    Ok(exe.to_string_lossy().into_owned())
}

#[cfg(target_os = "linux")]
fn lanzar_linux(ruta_raiz: &Path, launcher: Option<PathBuf>) -> Result<String, String> {
    // 1) Steam: usa el comando de lanzamiento configurado (SPEC 7.4).
    if let Some(appid) = app_id_steam(ruta_raiz) {
        if Command::new("steam")
            .arg("-applaunch")
            .arg(&appid)
            .spawn()
            .is_ok()
        {
            return Ok(format!("steam -applaunch {appid}"));
        }
    }
    // 2) Proton/Wine: BepInEx inyecta su doorstop via winhttp (SPEC 7.5).
    if let Some(exe) = launcher.filter(|p| p.is_file()) {
        let dir = exe.parent().unwrap_or(Path::new(".")).to_path_buf();
        Command::new(&exe)
            .current_dir(&dir)
            .env("WINEDLLOVERRIDES", "winhttp=n,b")
            .spawn()
            .map_err(|e| format!("no se pudo iniciar {}: {e}", exe.display()))?;
        return Ok(exe.to_string_lossy().into_owned());
    }
    Err("No se encontro el launcher. Lanza el juego desde Steam con el comando de SPEC 7.4".into())
}

/// Busca el AppID en `steamapps/appmanifest_*.acf` del mismo arbol del juego
/// (su `installdir` menciona P5X), para no fijar un ID en el codigo.
#[cfg(target_os = "linux")]
fn app_id_steam(ruta_raiz: &Path) -> Option<String> {
    let steamapps = ruta_raiz.ancestors().find(|p| {
        p.file_name()
            .map(|n| n.to_string_lossy().eq_ignore_ascii_case("steamapps"))
            .unwrap_or(false)
    })?;
    let re_appid = regex::Regex::new(r#""appid"\s+"(\d+)""#).ok()?;
    let re_installdir = regex::Regex::new(r#""installdir"\s+"([^"]+)""#).ok()?;
    for entrada in std::fs::read_dir(steamapps).ok()?.flatten() {
        let nombre = entrada.file_name().to_string_lossy().to_lowercase();
        if !nombre.starts_with("appmanifest_") || !nombre.ends_with(".acf") {
            continue;
        }
        let Ok(texto) = std::fs::read_to_string(entrada.path()) else {
            continue;
        };
        let installdir = re_installdir
            .captures(&texto)
            .map(|c| c[1].to_lowercase())
            .unwrap_or_default();
        if installdir.contains("p5x") {
            return re_appid.captures(&texto).map(|c| c[1].to_string());
        }
    }
    None
}
