// Capa de comandos Tauri: traduce invocaciones de React a la logica de
// negocio de config, github_api, installer, mods y launcher (SPEC 1-9).

use crate::config::{self, Config};
use crate::game;
use crate::github_api::{self, PaqueteRemoto};
use crate::installer;
use crate::launcher;
use crate::model::{
    self, ActualizacionPatcher, Comprobacion, EstadoInicial, ModRemoto, Remoto,
    ResultadoComprobacion,
};
use crate::mods::{self, ModInstalado};
use std::path::PathBuf;
use tauri::AppHandle;

fn ruta(config: &Config) -> PathBuf {
    game::ruta_configurada(&config.ruta_raiz)
}

fn estado(config: &Config) -> EstadoInicial {
    let ruta = ruta(config);
    let (prota_nombre, prota_apellido) = config.prota_mostrado();
    EstadoInicial {
        ruta_juego: ruta.to_string_lossy().into_owned(),
        ruta_valida: game::verificar_ruta_juego(&ruta),
        servidor: config.servidor.clone(),
        prota_nombre,
        prota_apellido,
        ocultar_id: mods::estado_ocultar_id(&ruta),
        app_lang: config.app_lang.clone(),
        idioma_traduccion: config.idioma_traduccion.clone(),
        local: config::versiones_locales(config, &config.servidor),
    }
}

fn remoto(paquete: Option<PaqueteRemoto>) -> Remoto {
    match paquete {
        Some(p) => Remoto {
            version: Some(p.version),
            paquete: Some(p.nombre),
            fecha: None,
        },
        None => Remoto::no_disponible(),
    }
}

// ---------- Estado y ajustes ----------

#[tauri::command]
pub fn estado_inicial() -> Result<EstadoInicial, String> {
    Ok(estado(&config::cargar()))
}

#[tauri::command]
pub fn validar_ruta_juego(ruta: String) -> bool {
    game::verificar_ruta_juego(&PathBuf::from(ruta.trim()))
}

#[tauri::command]
pub fn guardar_ruta_juego(ruta: String) -> Result<EstadoInicial, String> {
    let destino = PathBuf::from(ruta.trim());
    if !game::verificar_ruta_juego(&destino) {
        return Err("La carpeta no parece el cliente PC de P5X".into());
    }
    let mut config = config::cargar();
    config.ruta_raiz = destino.to_string_lossy().into_owned();
    config.ocultar_id = if mods::estado_ocultar_id(&destino) { "1" } else { "0" }.into();
    installer::aplicar_idioma_traduccion(&destino, &config.idioma_traduccion)?;
    // SPEC 7.6: un fallo al persistir no debe bloquear la operacion.
    let _ = config::guardar(&config);
    Ok(estado(&config))
}

#[tauri::command]
pub fn guardar_servidor(servidor: String) -> Result<EstadoInicial, String> {
    if !es_servidor_valido(&servidor) {
        return Err(format!("Servidor no valido: {servidor}"));
    }
    let mut config = config::cargar();
    config.servidor = servidor;
    // SPEC 7.6: un fallo al persistir no debe bloquear la operacion.
    let _ = config::guardar(&config);
    Ok(estado(&config))
}

fn es_servidor_valido(servidor: &str) -> bool {
    matches!(servidor, "Global" | "SEA" | "KR" | "TW" | "CN" | "JP")
}

#[tauri::command]
pub async fn seleccionar_carpeta(app: AppHandle) -> Option<String> {
    use tauri_plugin_dialog::DialogExt;
    app.dialog()
        .file()
        .blocking_pick_folder()
        .map(|ruta| ruta.to_string())
}

#[tauri::command]
pub fn guardar_idioma_traduccion(idioma: String) -> Result<EstadoInicial, String> {
    if !matches!(idioma.as_str(), "es" | "en" | "fr" | "pt" | "it" | "off") {
        return Err(format!("Idioma de traduccion no valido: {idioma}"));
    }
    let mut config = config::cargar();
    config.idioma_traduccion = idioma;
    installer::aplicar_idioma_traduccion(&ruta(&config), &config.idioma_traduccion)?;
    let _ = config::guardar(&config);
    Ok(estado(&config))
}

#[tauri::command]
pub async fn comprobar_actualizacion_patcher() -> Result<Option<ActualizacionPatcher>, String> {
    crate::updater::comprobar().await
}

#[tauri::command]
pub async fn comprobar_versiones(servidor: String) -> Result<ResultadoComprobacion, String> {
    let config = config::cargar();
    let paquetes = github_api::paquetes_p5xtes().await?;
    let traductor = remoto(paquetes.core);
    let textos = if !model::textos_disponibles(&servidor)
        || (model::es_servidor_asiatico(&servidor)
            && !model::textos_asiaticos_disponibles(&config.idioma_traduccion))
        || (model::es_servidor_oficial_es(&servidor)
            && !model::paquetes_es_disponibles(&config.idioma_traduccion))
    {
        Remoto::no_disponible()
    } else if model::es_servidor_asiatico(&servidor) {
        let commit = github_api::ultimo_commit(&servidor).await?;
        Remoto {
            version: Some(commit.sha.chars().take(7).collect()),
            paquete: Some(format!("P5XTranslate/{servidor}")),
            fecha: (!commit.fecha.is_empty()).then_some(commit.fecha),
        }
    } else {
        remoto(paquetes.texto)
    };
    let texturas = if model::texturas_disponibles(&servidor)
        && (!model::es_servidor_oficial_es(&servidor)
            || model::paquetes_es_disponibles(&config.idioma_traduccion))
    {
        remoto(paquetes.textura)
    } else {
        Remoto::no_disponible()
    };
    let comprobacion = Comprobacion {
        traductor,
        textos,
        texturas,
        local: config::versiones_locales(&config, &servidor),
    };
    Ok(ResultadoComprobacion { estados: comprobacion.estados(), comprobacion })
}

#[tauri::command]
pub async fn instalar_componente(
    app: AppHandle,
    componente: String,
    servidor: String,
) -> Result<String, String> {
    crate::install::instalar(&app, &componente, &servidor).await
}

#[tauri::command]
pub fn desinstalar_todo() -> Result<(), String> {
    let mut config = config::cargar();
    let ruta = ruta(&config);
    if !ruta.is_dir() {
        return Err("La carpeta del juego no existe".into());
    }
    installer::desinstalar_todo(&ruta)?;
    config.mod_version.clear();
    config.text_version.clear();
    config.texture_version.clear();
    config.text_sha_kr.clear();
    config.text_sha_tw.clear();
    config.text_sha_cn.clear();
    config.fasttranslator_version.clear();
    config.ocultar_id = "0".into();
    // SPEC 7.6: un fallo al persistir no debe bloquear la operacion.
    let _ = config::guardar(&config);
    Ok(())
}

#[tauri::command]
pub fn guardar_protagonista(nombre: String, apellido: String) -> Result<EstadoInicial, String> {
    let nombre = nombre.replace(' ', "").trim().to_string();
    let apellido = apellido.replace(' ', "").trim().to_string();
    if nombre.is_empty() || apellido.is_empty() {
        return Err("El nombre y el apellido son obligatorios".into());
    }
    let mut config = config::cargar();
    // SPEC 3.2: al restaurar Nagisa/Kamisiro se vacían las claves del INI.
    let es_defecto = nombre == "Nagisa" && apellido == "Kamisiro";
    config.prota_nombre = if es_defecto { String::new() } else { nombre.clone() };
    config.prota_apellido = if es_defecto { String::new() } else { apellido.clone() };
    installer::regenerar_protagonista(&ruta(&config), &nombre, &apellido);
    // SPEC 7.6: un fallo al persistir no debe bloquear la operacion.
    let _ = config::guardar(&config);
    Ok(estado(&config))
}

#[tauri::command]
pub fn alternar_ocultar_id(activo: bool) -> Result<bool, String> {
    let mut config = config::cargar();
    let ruta = ruta(&config);
    if !ruta.is_dir() {
        return Err("La carpeta del juego no existe".into());
    }
    if activo {
        mods::activar_ocultar_id(&ruta, Some(mods::DLL_ID_HIDER_BYTES))?;
    } else {
        mods::desactivar_ocultar_id(&ruta)?;
    }
    let activo = mods::estado_ocultar_id(&ruta);
    config.ocultar_id = if activo { "1" } else { "0" }.into();
    // SPEC 7.6: un fallo al persistir no debe bloquear la operacion.
    let _ = config::guardar(&config);
    Ok(activo)
}

// ---------- Mods y lanzamiento ----------

#[tauri::command]
pub fn listar_mods() -> Result<Vec<ModInstalado>, String> {
    let config = config::cargar();
    Ok(mods::listar_mods(&ruta(&config)))
}

#[tauri::command]
pub fn alternar_mod(carpeta: String, activar: bool) -> Result<(), String> {
    let config = config::cargar();
    mods::alternar_mod(&ruta(&config), std::path::Path::new(&carpeta), activar)
}

#[tauri::command]
pub fn desinstalar_mod(carpeta: String) -> Result<(), String> {
    let config = config::cargar();
    mods::desinstalar_mod(&ruta(&config), std::path::Path::new(&carpeta))
}

#[tauri::command]
pub async fn consultar_mods_remotos() -> Result<Vec<ModRemoto>, String> {
    github_api::mods_remotos().await
}

#[tauri::command]
pub async fn instalar_mod(nombre: String, url: String) -> Result<ModInstalado, String> {
    let config = config::cargar();
    let raiz = ruta(&config);
    if !game::verificar_ruta_juego(&raiz) {
        return Err("Configura una ruta de juego valida en Ajustes.".into());
    }
    mods::instalar_mod(&raiz, &nombre, &url).await
}

#[tauri::command]
pub fn lanzar_juego(servidor: String) -> Result<String, String> {
    let config = config::cargar();
    launcher::lanzar_juego(&ruta(&config), &servidor)
}

/// Abre enlaces HTTP(S) en el navegador del sistema, tambien bajo Proton.
#[tauri::command]
pub fn abrir_url(url: String) -> Result<(), String> {
    let url = url.trim();
    if !(url.starts_with("https://") || url.starts_with("http://"))
        || url.chars().any(char::is_control)
    {
        return Err("URL externa no valida".into());
    }
    #[cfg(target_os = "windows")]
    let resultado = std::process::Command::new("rundll32")
        .arg("url.dll,FileProtocolHandler")
        .arg(url)
        .spawn();
    #[cfg(target_os = "linux")]
    let resultado = std::process::Command::new("xdg-open").arg(url).spawn();
    #[cfg(not(any(target_os = "windows", target_os = "linux")))]
    return Err("Plataforma no soportada para abrir enlaces".into());
    #[cfg(any(target_os = "windows", target_os = "linux"))]
    resultado
        .map(|_| ())
        .map_err(|e| format!("no se pudo abrir el navegador: {e}"))
}
