// Comprobacion silenciosa de nuevas versiones del propio patcher.
// No instala nada: devuelve una URL de descarga para que la UI la abra.

use crate::model::{cmp_version, ActualizacionPatcher};
use serde::Deserialize;
use std::cmp::Ordering;

const VERSION_ACTUAL: &str = env!("CARGO_PKG_VERSION");
const URL_LATEST: &str = "https://api.github.com/repos/Darkusze/P5XTES-Patcher/releases/latest";

#[derive(Deserialize)]
struct Asset {
    name: String,
    browser_download_url: String,
}

#[derive(Deserialize)]
struct Release {
    tag_name: String,
    html_url: String,
    #[serde(default)]
    assets: Vec<Asset>,
}

pub async fn comprobar() -> Result<Option<ActualizacionPatcher>, String> {
    let respuesta = reqwest::Client::builder()
        .user_agent("P5XTES-Patcher")
        .build()
        .map_err(|e| e.to_string())?
        .get(URL_LATEST)
        .send()
        .await
        .map_err(|e| e.to_string())?;
    // Un repositorio nuevo sin releases responde 404: no hay nada que avisar.
    if respuesta.status() == reqwest::StatusCode::NOT_FOUND {
        return Ok(None);
    }
    let release: Release = respuesta
        .error_for_status()
        .map_err(|e| e.to_string())?
        .json()
        .await
        .map_err(|e| e.to_string())?;
    // Solo tags con version numerica: una etiqueta como "nightly" no es una
    // release comparable y no debe producir un aviso falso.
    let Some(version) = crate::github_api::extraer_version(&release.tag_name) else {
        return Ok(None);
    };
    if cmp_version(&version, VERSION_ACTUAL) != Ordering::Greater {
        return Ok(None);
    }
    let url = elegir_asset(&release.assets).unwrap_or(release.html_url);
    Ok(Some(ActualizacionPatcher { version, url }))
}

/// Descarga directa solo si el asset es claramente de esta plataforma; en caso
/// contrario se usa la pagina de la release para no ofrecer un binario errado.
fn elegir_asset(assets: &[Asset]) -> Option<String> {
    let preferidas = extensiones_plataforma();
    for extension in preferidas {
        if let Some(asset) = assets
            .iter()
            .find(|a| a.name.to_lowercase().ends_with(extension))
        {
            return Some(asset.browser_download_url.clone());
        }
    }
    None
}

#[cfg(target_os = "windows")]
fn extensiones_plataforma() -> [&'static str; 2] {
    [".exe", ".msi"]
}

#[cfg(target_os = "linux")]
fn extensiones_plataforma() -> [&'static str; 2] {
    [".appimage", ".deb"]
}

#[cfg(not(any(target_os = "windows", target_os = "linux")))]
fn extensiones_plataforma() -> [&'static str; 0] {
    []
}
