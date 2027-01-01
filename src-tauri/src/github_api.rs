// Consultas a GitHub y descarga de paquetes (SPEC 1.1, 1.2, 1.3 y 2.3).
// Sin dependencias de Tauri: el progreso se reporta por callback para que
// la capa de comandos decida como emitirlo a la UI.

use crate::model::{self, ModRemoto};
use futures_util::StreamExt;
use regex::Regex;
use reqwest::Client;
use serde::Deserialize;
use std::cmp::Ordering;
use std::collections::HashMap;
use std::path::Path;
use tokio::io::AsyncWriteExt;

pub const USER_AGENT: &str = "P5XTES-Patcher";
pub const REPO_P5XTES: &str = "Darkusze/P5XTES";
pub const REPO_P5XTRANSLATE: &str = "JayJay34/P5XTranslate";
pub const REPO_P5XMOD: &str = "Darkusze/P5X-Mod";

fn cliente() -> Result<Client, String> {
    Client::builder()
        .user_agent(USER_AGENT)
        .build()
        .map_err(|e| format!("cliente HTTP: {e}"))
}

/// ExtraerVersion (SPEC 2.3): primera coincidencia de `\d+\.\d+(?:\.\d+)?`.
pub fn extraer_version(nombre: &str) -> Option<String> {
    let re = Regex::new(r"\d+\.\d+(?:\.\d+)?").ok()?;
    re.find(nombre).map(|m| m.as_str().to_string())
}

// ---------- Releases de Darkusze/P5XTES (SPEC 1.2) ----------

#[derive(Clone, Debug)]
pub struct PaqueteRemoto {
    pub nombre: String,
    pub url: String,
    pub version: String,
}

/// Clasifica un asset por su nombre (case-insensitive): CORE contiene
/// "P5XTES" y no empieza por "Only"; TEXTURA empieza por "Only" y contiene
/// "texture"; TEXTO empieza por "Only", contiene "text" y no "texture".
pub fn clasificar_asset(nombre: &str) -> Option<&'static str> {
    let n = nombre.to_lowercase();
    if !n.ends_with(".zip") {
        return None;
    }
    if n.contains("p5xtes") && !n.starts_with("only") {
        Some("core")
    } else if n.starts_with("only") && n.contains("texture") {
        Some("textura") // antes que "texto": "texture" contiene "text"
    } else if n.starts_with("only") && n.contains("text") {
        Some("texto")
    } else {
        None
    }
}

#[derive(Deserialize)]
struct AssetJson {
    name: String,
    browser_download_url: String,
}

#[derive(Deserialize)]
struct ReleaseJson {
    assets: Vec<AssetJson>,
}

#[derive(Default)]
pub struct PaquetesP5XTES {
    pub core: Option<PaqueteRemoto>,
    pub texto: Option<PaqueteRemoto>,
    pub textura: Option<PaqueteRemoto>,
}

/// Latest release de Darkusze/P5XTES con los assets ya clasificados.
pub async fn paquetes_p5xtes() -> Result<PaquetesP5XTES, String> {
    let url = format!("https://api.github.com/repos/{REPO_P5XTES}/releases/latest");
    let release: ReleaseJson = cliente()?
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("peticion a GitHub: {e}"))?
        .error_for_status()
        .map_err(|e| format!("GitHub respondio con error: {e}"))?
        .json()
        .await
        .map_err(|e| format!("parseo de la release: {e}"))?;

    let mut out = PaquetesP5XTES::default();
    for asset in release.assets {
        let (Some(clase), Some(version)) =
            (clasificar_asset(&asset.name), extraer_version(&asset.name))
        else {
            continue;
        };
        let paquete = PaqueteRemoto {
            nombre: asset.name,
            url: asset.browser_download_url,
            version,
        };
        match clase {
            // Primer asset que coincide: la release puede incluir variantes
            // (p. ej. Android) que tambien contienen "P5XTES".
            "core" => {
                out.core.get_or_insert(paquete);
            }
            "texto" => {
                out.texto.get_or_insert(paquete);
            }
            _ => {
                out.textura.get_or_insert(paquete);
            }
        }
    }
    Ok(out)
}

// ---------- Textos asiaticos: commits y archivo de main (SPEC 1.3) ----------

#[derive(Deserialize)]
struct FechaCommitJson {
    date: String,
}

#[derive(Deserialize)]
struct DetalleCommitJson {
    author: Option<FechaCommitJson>,
    committer: Option<FechaCommitJson>,
}

#[derive(Deserialize)]
struct CommitJson {
    sha: String,
    commit: Option<DetalleCommitJson>,
}

/// Ultimo commit que toco `<tag>` (KR/TW/CN) en main: SHA completo y fecha
/// corta (YYYY-MM-DD) para mostrarla como version disponible.
#[derive(Clone, Debug)]
pub struct CommitRemoto {
    pub sha: String,
    pub fecha: String,
}

fn fecha_corta(fecha: &str) -> String {
    if fecha.len() >= 10 {
        fecha[..10].to_string()
    } else {
        fecha.to_string()
    }
}

/// Ultimo commit (SHA + fecha) que toco la carpeta `<tag>` en main.
pub async fn ultimo_commit(tag: &str) -> Result<CommitRemoto, String> {
    let url = format!(
        "https://api.github.com/repos/{REPO_P5XTRANSLATE}/commits?path={tag}&sha=main&per_page=1"
    );
    let commits: Vec<CommitJson> = cliente()?
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("peticion a GitHub: {e}"))?
        .error_for_status()
        .map_err(|e| format!("GitHub respondio con error: {e}"))?
        .json()
        .await
        .map_err(|e| format!("parseo de commits: {e}"))?;
    let commit = commits
        .first()
        .ok_or_else(|| format!("sin commits para la ruta {tag}"))?;
    let fecha = commit
        .commit
        .as_ref()
        .and_then(|detalle| {
            detalle
                .author
                .as_ref()
                .or(detalle.committer.as_ref())
                .map(|f| fecha_corta(&f.date))
        })
        .unwrap_or_default();
    Ok(CommitRemoto { sha: commit.sha.clone(), fecha })
}

/// SHA (40 hex) del ultimo commit que toco `<tag>` (KR/TW/CN) en main.
pub async fn commit_sha(tag: &str) -> Result<String, String> {
    Ok(ultimo_commit(tag).await?.sha)
}

/// URL del archivo ZIP de la rama main de P5XTranslate. Al extraerlo la
/// carpeta raiz es `P5XTranslate-main/` con las subcarpetas KR/, TW/ y CN/.
pub fn url_zipball() -> String {
    format!("https://github.com/{REPO_P5XTRANSLATE}/archive/refs/heads/main.zip")
}

// ---------- Mods publicados (SPEC 5.2) ----------

#[derive(Deserialize)]
struct ReleaseModsJson {
    assets: Vec<AssetJson>,
}

/// Assets .zip de todos los releases de Darkusze/P5X-Mod, sin "Source",
/// deduplicados por nombre limpio y quedandose con la version mayor.
pub async fn mods_remotos() -> Result<Vec<ModRemoto>, String> {
    let url = format!("https://api.github.com/repos/{REPO_P5XMOD}/releases?per_page=100");
    let releases: Vec<ReleaseModsJson> = cliente()?
        .get(&url)
        .send()
        .await
        .map_err(|e| format!("peticion a GitHub: {e}"))?
        .error_for_status()
        .map_err(|e| format!("GitHub respondio con error: {e}"))?
        .json()
        .await
        .map_err(|e| format!("parseo de releases: {e}"))?;

    let re = Regex::new(r"[-_v]?\d+\.\d+(?:\.\d+)?").map_err(|e| e.to_string())?;
    let mut mapa: HashMap<String, ModRemoto> = HashMap::new();
    for release in releases {
        for asset in release.assets {
            let bajo = asset.name.to_lowercase();
            if !bajo.ends_with(".zip") || bajo.starts_with("source") {
                continue;
            }
            let version = extraer_version(&asset.name).unwrap_or_default();
            // Mismo nombre logico que el cliente original: quita la version,
            // el .zip y convierte separadores en espacios (colapsando).
            let sin_zip = &asset.name[..asset.name.len() - 4];
            let limpio = re.replace_all(sin_zip, "").to_string();
            let con_espacios: String = limpio
                .chars()
                .map(|c| if matches!(c, '.' | '_' | '-') { ' ' } else { c })
                .collect();
            let mut nombre = con_espacios.split_whitespace().collect::<Vec<_>>().join(" ");
            if nombre.is_empty() {
                nombre = sin_zip.trim().to_string();
            }
            let clave = nombre.to_lowercase();
            if clave.is_empty() {
                continue;
            }
            let nuevo = ModRemoto { nombre, version, url: asset.browser_download_url };
            let reemplazar = match mapa.get(&clave) {
                Some(actual) => model::cmp_version(&actual.version, &nuevo.version) == Ordering::Less,
                None => true,
            };
            if reemplazar {
                mapa.insert(clave, nuevo);
            }
        }
    }
    let mut salida: Vec<ModRemoto> = mapa.into_values().collect();
    salida.sort_by_key(|m| m.nombre.to_lowercase());
    Ok(salida)
}

// ---------- Descarga ----------

/// Descarga un ZIP a `destino` (carpeta temporal, como Path.GetTempPath()).
/// `al_progresar` recibe (bytes descargados, total) — total None si GitHub
/// no informa del tamano: progreso indeterminado.
pub async fn descargar_zip(
    url: &str,
    destino: &Path,
    al_progresar: &(dyn Fn(u64, Option<u64>) + Send + Sync),
) -> Result<(), String> {
    let resp = cliente()?
        .get(url)
        .header("Accept", "application/zip")
        .send()
        .await
        .map_err(|e| format!("descarga fallida: {e}"))?
        .error_for_status()
        .map_err(|e| format!("descarga fallida (HTTP): {e}"))?;

    let total = resp.content_length();
    let mut archivo = tokio::fs::File::create(destino)
        .await
        .map_err(|e| format!("no se pudo crear {}: {e}", destino.display()))?;
    let mut flujo = resp.bytes_stream();
    let mut descargado: u64 = 0;
    while let Some(chunk) = flujo.next().await {
        let chunk = chunk.map_err(|e| format!("leyendo descarga: {e}"))?;
        archivo
            .write_all(&chunk)
            .await
            .map_err(|e| format!("escribiendo descarga: {e}"))?;
        descargado += chunk.len() as u64;
        al_progresar(descargado, total);
    }
    archivo
        .flush()
        .await
        .map_err(|e| format!("escribiendo descarga: {e}"))
}
