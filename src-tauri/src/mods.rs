// Gestor de mods de BepInEx y plugin P5XProfileIDHider (SPEC 4 y 5).
// Sin Tauri: disco + descarga (github_api) + extraccion (installer).
use crate::github_api::{descargar_zip, extraer_version};
use crate::installer;
use serde::Serialize;
use std::path::{Path, PathBuf};
pub const DLL_ID_HIDER: &str = "P5XProfileIDHider.dll";
/// Binario compilado del plugin, embebido en el ejecutable (SPEC 4.1).
pub const DLL_ID_HIDER_BYTES: &[u8] = include_bytes!("../resources/P5XProfileIDHider.dll");
#[derive(Clone, Debug, Serialize)]
pub struct ModInstalado {
    pub nombre: String, pub carpeta: String, pub version: String, pub habilitado: bool,
}
pub fn plugins_dir(ruta_raiz: &Path) -> PathBuf {
    ruta_raiz.join("BepInEx").join("plugins")
}

// ---------- P5XProfileIDHider (SPEC 4.2) ----------

/// Activo solo con el .dll presente (un .bak o su ausencia lo desactivan).
pub fn estado_ocultar_id(ruta_raiz: &Path) -> bool {
    plugins_dir(ruta_raiz).join(DLL_ID_HIDER).is_file()
}

/// Extrae el binario embebido si falta, o restaura un .bak (SPEC 4.2 y 5.3).
pub fn activar_ocultar_id(ruta_raiz: &Path, dll_embebida: Option<&[u8]>) -> Result<(), String> {
    let plugins = plugins_dir(ruta_raiz);
    std::fs::create_dir_all(&plugins).map_err(|e| e.to_string())?;
    let dll = plugins.join(DLL_ID_HIDER);
    let bak = dll.with_extension("dll.bak");
    if bak.is_file() {
        let _ = std::fs::remove_file(&dll);
        return std::fs::rename(&bak, &dll).map_err(|e| e.to_string());
    }
    if dll.is_file() { return Ok(()); }
    let bytes = dll_embebida.ok_or("Falta el binario embebido de P5XProfileIDHider")?;
    let tmp = dll.with_extension("tmp");
    std::fs::write(&tmp, bytes).map_err(|e| e.to_string())?;
    let _ = std::fs::remove_file(&dll);
    std::fs::rename(&tmp, &dll).map_err(|e| e.to_string())
}

/// `.dll` -> `.dll.bak`; BepInEx ignora los .bak (SPEC 4.2 y 5.3).
pub fn desactivar_ocultar_id(ruta_raiz: &Path) -> Result<(), String> {
    let dll = plugins_dir(ruta_raiz).join(DLL_ID_HIDER);
    if !dll.is_file() { return Ok(()); }
    let bak = dll.with_extension("dll.bak");
    let _ = std::fs::remove_file(&bak);
    std::fs::rename(&dll, &bak).map_err(|e| e.to_string())
}

// ---------- Mods por carpeta (SPEC 5.1 y 5.3) ----------
/// Subcarpetas de plugins/ con algun .dll o .dll.bak. Los .dll sueltos
/// (FastTranslator, YamlDotNet, P5XProfileIDHider) no son mods y se ignoran.
pub fn listar_mods(ruta_raiz: &Path) -> Vec<ModInstalado> {
    let mut mods = Vec::new();
    let Ok(entradas) = std::fs::read_dir(plugins_dir(ruta_raiz)) else { return mods; };
    for entrada in entradas.flatten() {
        let carpeta = entrada.path();
        if !carpeta.is_dir() { continue; }
        let (hay_dll, hay_bak, version_dll) = inspeccionar(&carpeta);
        if !hay_dll && !hay_bak { continue; }
        let nombre = entrada.file_name().to_string_lossy().into_owned();
        mods.push(ModInstalado { nombre: nombre.clone(), habilitado: hay_dll,
            version: version_dll.or_else(|| extraer_version(&nombre)).unwrap_or_default(),
            carpeta: carpeta.to_string_lossy().into_owned() });
    }
    mods.sort_by_key(|m| m.nombre.to_lowercase());
    mods
}
fn inspeccionar(dir: &Path) -> (bool, bool, Option<String>) {
    let (mut hay_dll, mut hay_bak, mut version) = (false, false, None);
    let Ok(entradas) = std::fs::read_dir(dir) else { return (false, false, None); };
    for entrada in entradas.flatten() {
        let ruta = entrada.path();
        if ruta.is_dir() {
            let (d, b, v) = inspeccionar(&ruta);
            hay_dll |= d; hay_bak |= b; version = version.or(v);
            continue;
        }
        let nombre = entrada.file_name().to_string_lossy().into_owned();
        let n = nombre.to_lowercase();
        let es_bak = n.ends_with(".dll.bak");
        hay_bak |= es_bak; hay_dll |= !es_bak && n.ends_with(".dll");
        if es_bak || n.ends_with(".dll") {
            version = version.or_else(|| extraer_version(&nombre));
        }
    }
    (hay_dll, hay_bak, version)
}
/// Solo carpetas directas de plugins/: nunca la raiz ni los .dll protegidos.
fn validar_carpeta(ruta_raiz: &Path, carpeta: &Path) -> Result<(), String> {
    let plugins = plugins_dir(ruta_raiz);
    if carpeta.is_dir() && carpeta.parent() == Some(plugins.as_path()) { return Ok(()); }
    Err(format!("Carpeta de mod no valida: {}", carpeta.display()))
}

/// Activa (`.bak` -> `.dll`) o desactiva (`.dll` -> `.bak`) un mod (SPEC 5.3).
pub fn alternar_mod(ruta_raiz: &Path, carpeta: &Path, activar: bool) -> Result<(), String> {
    validar_carpeta(ruta_raiz, carpeta)?;
    let (de, a) = if activar { (".dll.bak", ".dll") } else { (".dll", ".dll.bak") };
    renombrar_recursivo(carpeta, de, a)
}

pub fn desinstalar_mod(ruta_raiz: &Path, carpeta: &Path) -> Result<(), String> {
    validar_carpeta(ruta_raiz, carpeta)?;
    std::fs::remove_dir_all(carpeta).map_err(|e| format!("borrando {}: {e}", carpeta.display()))
}

fn renombrar_recursivo(dir: &Path, de: &str, a: &str) -> Result<(), String> {
    for entrada in std::fs::read_dir(dir).map_err(|e| e.to_string())?.flatten() {
        let ruta = entrada.path();
        if ruta.is_dir() { renombrar_recursivo(&ruta, de, a)?; continue; }
        let nombre = entrada.file_name().to_string_lossy().into_owned();
        let Some(base) = nombre.strip_suffix(de) else { continue; };
        let destino = ruta.with_file_name(format!("{base}{a}"));
        let _ = std::fs::remove_file(&destino);
        std::fs::rename(&ruta, &destino).map_err(|e| e.to_string())?;
    }
    Ok(())
}

// ---------- Instalacion/actualizacion (SPEC 5.4) ----------
/// Descarga el ZIP, reutiliza la carpeta existente con el mismo nombre,
/// la vacia y extrae quitando la carpeta envolvente si el ZIP tiene una.
pub async fn instalar_mod(ruta_raiz: &Path, nombre: &str, url: &str) -> Result<ModInstalado, String> {
    let plugins = plugins_dir(ruta_raiz);
    std::fs::create_dir_all(&plugins).map_err(|e| e.to_string())?;
    let clave = carpeta_limpia(nombre);
    let destino = std::fs::read_dir(&plugins).ok().into_iter().flatten().flatten().map(|e| e.path())
        .find(|p| p.is_dir() && p.file_name().is_some_and(|n| n.to_string_lossy().eq_ignore_ascii_case(&clave)))
        .unwrap_or_else(|| plugins.join(&clave));
    let tmp = std::env::temp_dir().join(format!("p5xmod_{clave}.zip"));
    let sin_progreso = |_: u64, _: Option<u64>| {};
    descargar_zip(url, &tmp, &sin_progreso).await?;
    let extraccion = (|| {
        limpiar_contenido(&destino)?;
        let prefijo = prefijo_envelope(&tmp);
        installer::extraer_zip(&tmp, &destino, &|n: &str| match &prefijo {
            Some(p) => n.strip_prefix(p.as_str()).map(str::to_string),
            None => Some(n.to_string()),
        })
    })();
    let _ = std::fs::remove_file(&tmp);
    extraccion?;
    Ok(ModInstalado { nombre: clave, carpeta: destino.to_string_lossy().into_owned(), habilitado: true,
        version: extraer_version(url).or_else(|| extraer_version(nombre)).unwrap_or_default() })
}

/// Nombre de carpeta seguro: sin separadores ni caracteres invalidos.
fn carpeta_limpia(nombre: &str) -> String {
    let limpio: String = nombre.chars().filter(|c| !matches!(*c, '<' | '>' | ':' | '"' | '/' | '\\' | '|' | '?' | '*') && !c.is_control()).collect();
    let limpio = limpio.trim();
    if limpio.is_empty() { "Mod".into() } else { limpio.into() }
}

fn limpiar_contenido(dir: &Path) -> Result<(), String> {
    std::fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    for entrada in std::fs::read_dir(dir).map_err(|e| e.to_string())?.flatten() {
        let p = entrada.path();
        let res = if p.is_dir() { std::fs::remove_dir_all(&p) } else { std::fs::remove_file(&p) };
        res.map_err(|e| format!("limpiando {}: {e}", p.display()))?;
    }
    Ok(())
}

/// Prefijo de la unica carpeta raiz del ZIP, si todas las entradas estan
/// dentro de ella (SPEC 5.4.4).
fn prefijo_envelope(zip_path: &Path) -> Option<String> {
    let mut zip = zip::ZipArchive::new(std::fs::File::open(zip_path).ok()?).ok()?;
    let mut nombres = (0..zip.len()).filter_map(|i| {
        let n = zip.by_index(i).ok()?.name().replace('\\', "/");
        (!n.is_empty() && !n.ends_with('/')).then_some(n)
    });
    let primero = nombres.next()?;
    let (raiz, resto) = primero.split_once('/')?;
    if raiz.is_empty() || resto.is_empty() { return None; }
    let prefijo = format!("{raiz}/");
    nombres.all(|n| n.starts_with(prefijo.as_str())).then_some(prefijo)
}
