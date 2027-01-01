// Orquestacion de instalacion/actualizacion (SPEC 1, 3, 8 y 9).
// Descarga, extrae, reemplaza carpetas y persiste versiones; el progreso se
// emite como evento para que React actualice las barras reales.

use crate::config::{self, Config};
use crate::github_api::{self, descargar_zip};
use crate::installer;
use crate::model;
use crate::translator_converter;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicU32, AtomicU8, Ordering};
use tauri::{AppHandle, Emitter};

const EVENTO: &str = "progreso-instalacion";

struct Emisor {
    app: AppHandle,
    componente: String,
}

impl Emisor {
    fn new(app: &AppHandle, componente: &str) -> Self {
        Self { app: app.clone(), componente: componente.to_string() }
    }

    fn etapa(&self, etapa: &str, progreso: Option<u8>, mensaje: impl Into<String>) {
        let _ = self.app.emit(
            EVENTO,
            model::Progreso {
                componente: self.componente.clone(),
                etapa: etapa.to_string(),
                progreso,
                mensaje: mensaje.into(),
            },
        );
    }

    fn descarga(&self) -> impl Fn(u64, Option<u64>) + Send + Sync + '_ {
        let ultimo = AtomicU8::new(255);
        let ticks = AtomicU32::new(0);
        move |bytes, total| {
            if let Some(t) = total {
                let pct = if t == 0 { 90 } else { (bytes.saturating_mul(90) / t).min(90) as u8 };
                if pct != ultimo.load(Ordering::Relaxed) && (pct % 2 == 0 || pct == 90) {
                    ultimo.store(pct, Ordering::Relaxed);
                    self.etapa("descargando", Some(pct), format!("Descargando paquete ({pct}%)"));
                }
            } else {
                let n = ticks.fetch_add(1, Ordering::Relaxed) + 1;
                if n % 64 == 1 {
                    self.etapa("descargando", None, "Descargando paquete");
                }
            }
        }
    }
}

/// Instala el componente indicado y devuelve la version instalada.
pub async fn instalar(app: &AppHandle, componente: &str, servidor: &str) -> Result<String, String> {
    let mut config = config::cargar();
    let ruta = crate::game::ruta_configurada(&config.ruta_raiz);
    if !crate::game::verificar_ruta_juego(&ruta) {
        return Err("La carpeta del juego no es valida. Revisa Ajustes.".into());
    }
    let emisor = Emisor::new(app, componente);
    let bepinex = ruta.join("BepInEx");
    let resultado = match componente {
        "traductor" => traductor(&emisor, &mut config, &ruta).await,
        "textos"
            if model::textos_disponibles(servidor)
                && (!model::es_servidor_asiatico(servidor)
                    || model::textos_asiaticos_disponibles(&config.idioma_traduccion))
                && (!model::es_servidor_oficial_es(servidor)
                    || model::paquetes_es_disponibles(&config.idioma_traduccion)) =>
        {
            match comprobar_bepinex(&bepinex) {
                Ok(()) if model::es_servidor_asiatico(servidor) => {
                    textos_asiatico(&emisor, &mut config, &ruta, servidor).await
                }
                Ok(()) => textos_es(&emisor, &mut config, &ruta).await,
                Err(error) => Err(error),
            }
        }
        "textos"
            if model::es_servidor_asiatico(servidor)
                && !model::textos_asiaticos_disponibles(&config.idioma_traduccion) =>
        {
            Err("Los textos de KR/TW/CN solo estan disponibles con Idioma de traduccion = en"
                .into())
        }
        "textos"
            if model::es_servidor_oficial_es(servidor)
                && !model::paquetes_es_disponibles(&config.idioma_traduccion) =>
        {
            Err(
                "Los textos de Global/SEA/JP solo estan disponibles con Idioma de traduccion = es"
                    .into(),
            )
        }
        "texturas"
            if model::texturas_disponibles(servidor)
                && (!model::es_servidor_oficial_es(servidor)
                    || model::paquetes_es_disponibles(&config.idioma_traduccion)) =>
        {
            match comprobar_bepinex(&bepinex) {
                Ok(()) => texturas(&emisor, &mut config, &ruta).await,
                Err(error) => Err(error),
            }
        }
        "texturas"
            if model::es_servidor_oficial_es(servidor)
                && !model::paquetes_es_disponibles(&config.idioma_traduccion) =>
        {
            Err(
                "Las texturas de Global/SEA/JP solo estan disponibles con Idioma de traduccion = es"
                    .into(),
            )
        }
        _ => Err(format!("Componente no disponible: {componente} en {servidor}")),
    };
    match &resultado {
        Ok(version) => {
            // SPEC 7.6: un fallo de permisos al guardar la config no invalida
            // una instalacion que ya se copio correctamente en disco.
            let _ = config::guardar(&config);
            config::guardar_version_txt(&ruta, &config);
            emisor.etapa("completado", Some(100), format!("Instalado {version}"));
        }
        Err(error) => emisor.etapa("error", None, error.clone()),
    }
    resultado
}

// ---------- CORE / FastTranslator (SPEC 9) ----------

async fn traductor(emisor: &Emisor, config: &mut Config, ruta: &Path) -> Result<String, String> {
    let bepinex = ruta.join("BepInEx");
    let paquetes = github_api::paquetes_p5xtes().await?;
    let paquete = paquetes.core.ok_or("La ultima release no incluye el paquete CORE")?;
    emisor.etapa("descargando", Some(0), "Descargando CORE");
    let zip = temp_file("p5xtes_core", &paquete.version);
    let progreso = emisor.descarga();
    descargar_zip(&paquete.url, &zip, &progreso).await?;
    emisor.etapa("extrayendo", Some(92), "Extrayendo CORE");
    let staging = preparar_staging("p5xtes_core")?;
    let extraidos = installer::extraer_zip_completo(&zip, &staging);
    let _ = std::fs::remove_file(&zip);
    extraidos?;
    // Verificar el paquete antes de tocar la instalacion del juego.
    for dll in ["P5XTES.FastTranslator.dll", "YamlDotNet.dll"] {
        if !staging.join("BepInEx").join("plugins").join(dll).is_file() {
            let _ = std::fs::remove_dir_all(&staging);
            return Err(format!("El paquete CORE no incluye {dll}"));
        }
    }
    // SPEC 8: limpiar restos de XUnity antes de copiar los binarios.
    installer::limpiar_xunit(&bepinex);
    // El CORE trae la raiz completa del juego (BepInEx, dotnet, winhttp.dll,
    // doorstop_config.ini, etc.), asi que se copia todo el staging en `ruta`
    // y no solo la subcarpeta BepInEx (SPEC 1.2).
    let copia = copiar_arbol(&staging, ruta);
    let _ = std::fs::remove_dir_all(&staging);
    copia?;
    migrar_image_scan(&bepinex);
    // La preferencia del usuario tambien se aplica tras copiar el CORE.
    let _ = installer::aplicar_idioma_traduccion(ruta, &config.idioma_traduccion);
    config.mod_version = paquete.version.clone();
    config.fasttranslator_version = paquete.version.clone();
    Ok(paquete.version)
}

/// SPEC 9.7: unica edicion del .cfg; las claves nuevas las gestiona BepInEx.
fn migrar_image_scan(bepinex: &Path) {
    let cfg = bepinex.join("config").join("com.darkusze.p5xtes.fasttranslator.cfg");
    let Ok(texto) = std::fs::read_to_string(&cfg) else {
        return;
    };
    let nuevo = texto.replace("ImageScanInterval = 1.5", "ImageScanInterval = 0");
    if nuevo != texto {
        let _ = std::fs::write(&cfg, nuevo);
    }
}

// ---------- Textos ES (SPEC 1.2 y 3.3) ----------

async fn textos_es(emisor: &Emisor, config: &mut Config, ruta: &Path) -> Result<String, String> {
    let paquetes = github_api::paquetes_p5xtes().await?;
    let paquete = paquetes.texto.ok_or("La ultima release no incluye el paquete de Textos")?;
    emisor.etapa("descargando", Some(0), "Descargando Textos");
    let zip = temp_file("p5xtes_textos", &paquete.version);
    let progreso = emisor.descarga();
    descargar_zip(&paquete.url, &zip, &progreso).await?;
    emisor.etapa("extrayendo", Some(92), "Extrayendo Textos");
    let staging = preparar_staging("p5xtes_textos")?;
    let extraidos = installer::extraer_zip(
        &zip,
        &staging,
        &|nombre: &str| recortar(nombre, "Translation/es/Text/"),
    );
    let _ = std::fs::remove_file(&zip);
    let extraidos = extraidos?;
    if extraidos == 0 {
        let _ = std::fs::remove_dir_all(&staging);
        return Err("El paquete de Textos no contiene Translation/es/Text".into());
    }
    let destino = ruta.join("BepInEx").join("Translation").join("es").join("Text");
    let reemplazo = reemplazar_carpeta(&staging, &destino);
    let _ = std::fs::remove_dir_all(&staging);
    reemplazo?;
    installer::regenerar_protagonista(ruta, &config.prota_nombre, &config.prota_apellido);
    config.text_version = paquete.version.clone();
    Ok(paquete.version)
}

// ---------- Textos asiaticos KR/TW/CN (SPEC 1.3) ----------

/// Ruta relativa de un .txt dentro de P5XTranslate-main/<SERVIDOR>/ del ZIP.
fn ruta_txt_servidor(nombre: &str, servidor: &str) -> Option<String> {
    let ruta_zip = nombre.replace('\\', "/");
    if ruta_zip.ends_with('/') {
        return None;
    }
    let prefijo = format!("P5XTranslate-main/{servidor}/");
    let rel = match ruta_zip.strip_prefix(&prefijo) {
        Some(rel) => rel,
        None => {
            // Tolerancia con zipballs de GitHub cuya raiz lleva un hash.
            let marcador = format!("/{servidor}/");
            let pos = ruta_zip.find(marcador.as_str())?;
            &ruta_zip[pos + marcador.len()..]
        }
    };
    if rel.is_empty() || !rel.to_ascii_lowercase().ends_with(".txt") {
        return None;
    }
    Some(rel.to_string())
}

async fn textos_asiatico(
    emisor: &Emisor,
    config: &mut Config,
    ruta: &Path,
    servidor: &str,
) -> Result<String, String> {
    let commit = github_api::ultimo_commit(servidor).await?;
    let sha = commit.sha;
    let corto: String = sha.chars().take(7).collect();
    emisor.etapa("descargando", Some(0), "Descargando textos de P5XTranslate");
    let zip = temp_file("p5xtes_textos", &corto);
    let progreso = emisor.descarga();
    descargar_zip(&github_api::url_zipball(), &zip, &progreso).await?;
    emisor.etapa("extrayendo", Some(92), "Extrayendo textos de P5XTranslate");
    let staging_txt = preparar_staging("p5xtes_textos_txt")?;
    let extraidos = installer::extraer_zip(&zip, &staging_txt, &|nombre: &str| {
        ruta_txt_servidor(nombre, servidor)
    });
    let _ = std::fs::remove_file(&zip);
    let extraidos = match extraidos {
        Ok(n) => n,
        Err(error) => {
            let _ = std::fs::remove_dir_all(&staging_txt);
            return Err(error);
        }
    };
    if extraidos == 0 {
        let _ = std::fs::remove_dir_all(&staging_txt);
        return Err(format!(
            "P5XTranslate no contiene archivos .txt en la carpeta {servidor}"
        ));
    }

    let destino = ruta
        .join("BepInEx")
        .join("Translation")
        .join("en")
        .join("Text");
    // SPEC 1.3: conservar un protagonista_en.json personalizado si existe.
    let protagonista_en =
        std::fs::read(destino.join(translator_converter::ARCHIVO_PROTAGONISTA)).ok();

    emisor.etapa("extrayendo", Some(96), "Convirtiendo textos .txt a .json");
    let staging_json = preparar_staging("p5xtes_textos_json")?;
    let conversion = translator_converter::convertir_directorio_txt(&staging_txt, &staging_json);
    let _ = std::fs::remove_dir_all(&staging_txt);
    if let Err(error) = conversion {
        let _ = std::fs::remove_dir_all(&staging_json);
        return Err(error);
    }
    if let Some(bytes) = protagonista_en {
        if let Err(e) = std::fs::write(
            staging_json.join(translator_converter::ARCHIVO_PROTAGONISTA),
            bytes,
        ) {
            let _ = std::fs::remove_dir_all(&staging_json);
            return Err(format!("conservando protagonista_en.json: {e}"));
        }
    }
    let reemplazo = reemplazar_carpeta(&staging_json, &destino);
    let _ = std::fs::remove_dir_all(&staging_json);
    reemplazo?;

    // SPEC 1.3: si TargetLanguage estaba en es, pasar automaticamente a en.
    if installer::cambiar_target_language_es_a_en(ruta)? {
        config.idioma_traduccion = "en".into();
    }

    match servidor {
        "KR" => config.text_sha_kr = sha,
        "TW" => config.text_sha_tw = sha,
        _ => config.text_sha_cn = sha,
    }
    Ok(corto)
}

// ---------- Texturas ES (SPEC 1.2) ----------

async fn texturas(emisor: &Emisor, config: &mut Config, ruta: &Path) -> Result<String, String> {
    let paquetes = github_api::paquetes_p5xtes().await?;
    let paquete = paquetes.textura.ok_or("La ultima release no incluye el paquete de Texturas")?;
    emisor.etapa("descargando", Some(0), "Descargando Texturas");
    let zip = temp_file("p5xtes_texturas", &paquete.version);
    let progreso = emisor.descarga();
    descargar_zip(&paquete.url, &zip, &progreso).await?;
    emisor.etapa("extrayendo", Some(92), "Extrayendo Texturas");
    let staging = preparar_staging("p5xtes_texturas")?;
    let extraidos = installer::extraer_zip(
        &zip,
        &staging,
        &|nombre: &str| recortar(nombre, "Translation/es/Texture/"),
    );
    let _ = std::fs::remove_file(&zip);
    let extraidos = extraidos?;
    if extraidos == 0 {
        let _ = std::fs::remove_dir_all(&staging);
        return Err("El paquete de Texturas no contiene Translation/es/Texture".into());
    }
    let destino = ruta.join("BepInEx").join("Translation").join("es").join("Texture");
    let reemplazo = reemplazar_carpeta(&staging, &destino);
    let _ = std::fs::remove_dir_all(&staging);
    reemplazo?;
    config.texture_version = paquete.version.clone();
    Ok(paquete.version)
}

// ---------- Utilidades de disco ----------

/// Textos y Texturas requieren BepInEx instalado (SPEC 9.1). El CORE no lo
/// exige porque su propio paquete incluye BepInEx y el runtime de dotnet.
fn comprobar_bepinex(bepinex: &Path) -> Result<(), String> {
    if bepinex.join("core").is_dir() && bepinex.join("plugins").is_dir() {
        Ok(())
    } else {
        Err("BepInEx no esta instalado. Instala primero el Traductor (CORE).".into())
    }
}

fn temp_file(prefijo: &str, version: &str) -> PathBuf {
    std::env::temp_dir().join(format!("{prefijo}_{version}.zip"))
}

fn preparar_staging(prefijo: &str) -> Result<PathBuf, String> {
    let dir = std::env::temp_dir().join(format!("{prefijo}_{}", std::process::id()));
    let _ = std::fs::remove_dir_all(&dir);
    std::fs::create_dir_all(&dir).map_err(|e| e.to_string())?;
    Ok(dir)
}

/// Recorta el prefijo conocido aunque el ZIP traiga una carpeta envolvente.
fn recortar(nombre: &str, marcador: &str) -> Option<String> {
    let ruta = nombre.replace('\\', "/");
    let pos = ruta.find(marcador)?;
    let rel = &ruta[pos + marcador.len()..];
    (!rel.is_empty()).then(|| rel.to_string())
}

/// Copia recursiva con archivo temporal + rename para no dejar DLL a medias.
fn copiar_arbol(origen: &Path, destino: &Path) -> Result<(), String> {
    std::fs::create_dir_all(destino).map_err(|e| e.to_string())?;
    let entradas = std::fs::read_dir(origen)
        .map_err(|e| format!("leyendo {}: {e}", origen.display()))?
        .flatten();
    for entrada in entradas {
        let ruta = entrada.path();
        let final_ = destino.join(entrada.file_name());
        if ruta.is_dir() {
            copiar_arbol(&ruta, &final_)?;
            continue;
        }
        if let Some(padre) = final_.parent() {
            std::fs::create_dir_all(padre).map_err(|e| e.to_string())?;
        }
        let nombre = entrada.file_name().to_string_lossy().into_owned();
        let temporal = final_.with_file_name(format!("{nombre}.tmp"));
        std::fs::copy(&ruta, &temporal)
            .map_err(|e| format!("copiando {}: {e}", ruta.display()))?;
        let _ = std::fs::remove_file(&final_);
        std::fs::rename(&temporal, &final_)
            .map_err(|e| format!("renombrando {}: {e}", final_.display()))?;
    }
    Ok(())
}

/// Sustituye la carpeta destino completa (SPEC 1.2: sin archivos obsoletos).
fn reemplazar_carpeta(origen: &Path, destino: &Path) -> Result<(), String> {
    if destino.exists() {
        std::fs::remove_dir_all(destino)
            .map_err(|e| format!("borrando {}: {e}", destino.display()))?;
    }
    copiar_arbol(origen, destino)
}
