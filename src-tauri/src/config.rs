// Configuracion local persistente (SPEC 2.1 y 2.2).
// INI en la carpeta del usuario con migracion automatica desde ubicaciones
// antiguas, y archivo p5xtes_version.txt junto al juego (UTF-8 sin BOM).

use crate::game;
use crate::model::LocalVersiones;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::io::Write;
use std::path::{Path, PathBuf};

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Config {
    pub ruta_raiz: String,
    pub mod_version: String,
    pub text_version: String,
    pub texture_version: String,
    pub text_sha_kr: String,
    pub text_sha_tw: String,
    pub text_sha_cn: String,
    pub prota_nombre: String,
    pub prota_apellido: String,
    pub app_lang: String,
    /// Idioma de FastTranslator: es/en/fr/pt/it; "off" lo desactiva.
    pub idioma_traduccion: String,
    pub fasttranslator_version: String,
    pub ocultar_id: String,
    pub servidor: String,
}

impl Default for Config {
    fn default() -> Self {
        Self {
            ruta_raiz: String::new(),
            mod_version: String::new(),
            text_version: String::new(),
            texture_version: String::new(),
            text_sha_kr: String::new(),
            text_sha_tw: String::new(),
            text_sha_cn: String::new(),
            prota_nombre: "Nagisa".into(),
            prota_apellido: "Kamisiro".into(),
            app_lang: "es".into(),
            idioma_traduccion: "es".into(),
            fasttranslator_version: String::new(),
            ocultar_id: "0".into(),
            servidor: "Global".into(),
        }
    }
}

impl Config {
    /// Nombre mostrado en la UI: las claves vacías significan "por defecto"
    /// (SPEC 3.2: al restaurar Nagisa/Kamisiro se vacían las claves).
    pub fn prota_mostrado(&self) -> (String, String) {
        let nombre = if self.prota_nombre.is_empty() {
            "Nagisa".to_string()
        } else {
            self.prota_nombre.clone()
        };
        let apellido = if self.prota_apellido.is_empty() {
            "Kamisiro".to_string()
        } else {
            self.prota_apellido.clone()
        };
        (nombre, apellido)
    }
}

// ---------- Rutas por plataforma (SPEC 7.1) ----------

/// Carpeta de configuracion: %AppData% en Windows, $XDG_CONFIG_HOME o
/// ~/.config en Linux.
fn dir_config() -> PathBuf {
    dirs::config_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("P5XTESPatcher")
}

pub fn ruta_config() -> PathBuf {
    dir_config().join("config_P5XTES.ini")
}

/// Ubicaciones antiguas de las que se migra la config si no existe la actual.
fn ubicaciones_antiguas(ruta_raiz: &Path) -> Vec<PathBuf> {
    let mut v = vec![ruta_raiz.join("config_P5XTES.ini")];
    if let Some(local) = dirs::data_local_dir() {
        v.push(local.join("P5XTESPatcher").join("config_P5XTES.ini"));
    }
    v
}

// ---------- INI (parser tolerante a secciones, claves planas) ----------

fn parse_ini(texto: &str) -> HashMap<String, String> {
    let mut mapa = HashMap::new();
    for linea in texto.lines() {
        let l = linea.trim();
        if l.is_empty() || l.starts_with([';', '#', '[']) {
            continue;
        }
        if let Some((k, v)) = l.split_once('=') {
            mapa.insert(k.trim().to_lowercase(), v.trim().to_string());
        }
    }
    mapa
}

fn get(mapa: &HashMap<String, String>, clave: &str, defecto: &str) -> String {
    mapa.get(clave).cloned().unwrap_or_else(|| defecto.to_string())
}

/// Acepta tambien `tl_lang` de configs antiguas: vacio significa Desactivado.
fn idioma_desde_mapa(mapa: &HashMap<String, String>) -> String {
    let valor = mapa
        .get("idioma_traduccion")
        .or_else(|| mapa.get("tl_lang"))
        .map(String::as_str)
        .unwrap_or("es");
    match valor {
        "es" | "en" | "fr" | "pt" | "it" => valor.to_string(),
        "" | "off" | "none" => "off".into(),
        _ => "es".into(),
    }
}

impl Config {
    fn desde_mapa(mapa: &HashMap<String, String>) -> Self {
        let d = Config::default();
        Self {
            ruta_raiz: get(mapa, "ruta_raiz", ""),
            mod_version: get(mapa, "mod_version", ""),
            text_version: get(mapa, "text_version", ""),
            texture_version: get(mapa, "texture_version", ""),
            text_sha_kr: get(mapa, "text_sha_kr", ""),
            text_sha_tw: get(mapa, "text_sha_tw", ""),
            text_sha_cn: get(mapa, "text_sha_cn", ""),
            prota_nombre: get(mapa, "prota_nombre", &d.prota_nombre),
            prota_apellido: get(mapa, "prota_apellido", &d.prota_apellido),
            app_lang: get(mapa, "app_lang", "es"),
            idioma_traduccion: idioma_desde_mapa(mapa),
            fasttranslator_version: get(mapa, "fasttranslator_version", ""),
            ocultar_id: get(mapa, "ocultar_id", "0"),
            servidor: get(mapa, "servidor", "Global"),
        }
    }

    fn a_texto(&self) -> String {
        format!(
            "ruta_raiz={}\nmod_version={}\ntext_version={}\ntexture_version={}\n\
             text_sha_kr={}\ntext_sha_tw={}\ntext_sha_cn={}\nprota_nombre={}\n\
             prota_apellido={}\napp_lang={}\nidioma_traduccion={}\nfasttranslator_version={}\nocultar_id={}\nservidor={}\n",
            self.ruta_raiz,
            self.mod_version,
            self.text_version,
            self.texture_version,
            self.text_sha_kr,
            self.text_sha_tw,
            self.text_sha_cn,
            self.prota_nombre,
            self.prota_apellido,
            self.app_lang,
            self.idioma_traduccion,
            self.fasttranslator_version,
            self.ocultar_id,
            self.servidor
        )
    }
}

/// Carga la config, migrando desde ubicaciones antiguas si falta (SPEC 2.1).
pub fn cargar() -> Config {
    let ruta = ruta_config();
    if !ruta.exists() {
        migrar(&ruta);
    }
    let mut config = match fs::read_to_string(&ruta) {
        Ok(texto) => Config::desde_mapa(&parse_ini(&texto)),
        Err(_) => Config::default(),
    };
    sincronizar_versiones(&mut config);
    config
}

/// SPEC 2.2, paso 2: si la version del INI no es valida pero si la del
/// `p5xtes_version.txt`, se copia al INI y se persiste.
fn sincronizar_versiones(config: &mut Config) {
    let ruta = if config.ruta_raiz.is_empty() {
        game::ruta_defecto()
    } else {
        PathBuf::from(&config.ruta_raiz)
    };
    let txt = leer_version_txt(&ruta);
    let mut cambios = false;
    for (clave, valor) in [
        ("mod_version", &mut config.mod_version),
        ("text_version", &mut config.text_version),
        ("texture_version", &mut config.texture_version),
    ] {
        if version_valida(valor.as_str()) {
            continue;
        }
        if let Some(v) = txt.get(clave) {
            if version_valida(v) {
                *valor = v.clone();
                cambios = true;
            }
        }
    }
    if cambios {
        let _ = guardar(config);
    }
}

fn migrar(destino: &Path) {
    // La ruta del juego por defecto se usa para localizar configs antiguas
    // que vivian junto al cliente PC.
    let candidatos = ubicaciones_antiguas(&game::ruta_defecto());
    for origen in candidatos {
        if origen.exists() && origen != *destino {
            if let Some(padre) = destino.parent() {
                let _ = fs::create_dir_all(padre);
            }
            if fs::copy(&origen, destino).is_ok() {
                return;
            }
        }
    }
}

/// Guarda la config (UTF-8 sin BOM). Un fallo de permisos no bloquea la app
/// (SPEC 7.6): se devuelve el error solo para informar en la UI si hace falta.
pub fn guardar(config: &Config) -> Result<(), String> {
    let ruta = ruta_config();
    if let Some(padre) = ruta.parent() {
        fs::create_dir_all(padre).map_err(|e| e.to_string())?;
    }
    let mut archivo = fs::File::create(&ruta).map_err(|e| e.to_string())?;
    archivo
        .write_all(config.a_texto().as_bytes())
        .map_err(|e| e.to_string())
}

// ---------- Versiones locales (SPEC 2.2) ----------

fn version_valida(v: &str) -> bool {
    !v.is_empty() && v != "0.0.0"
}

/// Lee p5xtes_version.txt de la carpeta del juego.
fn leer_version_txt(ruta_raiz: &Path) -> HashMap<String, String> {
    let ruta = ruta_raiz.join("p5xtes_version.txt");
    fs::read_to_string(ruta)
        .map(|t| parse_ini(&t))
        .unwrap_or_default()
}

/// Escribe p5xtes_version.txt (UTF-8 sin BOM, SPEC 2.1).
pub fn guardar_version_txt(ruta_raiz: &Path, config: &Config) {
    let contenido = format!(
        "mod_version={}\ntext_version={}\ntexture_version={}\n",
        config.mod_version, config.text_version, config.texture_version
    );
    let _ = fs::write(ruta_raiz.join("p5xtes_version.txt"), contenido);
}

/// Resuelve la version instalada de un componente (SPEC 2.2):
/// INI valido, luego p5xtes_version.txt, luego presencia de archivos en disco.
fn resolver_version_local(
    config: &Config,
    clave: &str,
    subcarpeta: &str,
    ruta_raiz: &Path,
) -> String {
    let valor_ini = match clave {
        "mod_version" => &config.mod_version,
        "text_version" => &config.text_version,
        "texture_version" => &config.texture_version,
        _ => return String::new(),
    };
    if version_valida(valor_ini) {
        return valor_ini.clone();
    }

    if ruta_raiz.as_os_str().is_empty() {
        return String::new();
    }

    let txt = leer_version_txt(ruta_raiz);
    if let Some(v) = txt.get(clave) {
        if version_valida(v) {
            return v.clone();
        }
    }

    if existe_en_disco(ruta_raiz, subcarpeta) {
        return "instalado-sin-version".into();
    }
    String::new()
}

/// Presencia fisica como en el cliente original: `BepInEx` basta con que
/// exista como carpeta; Text/Texture exigen archivos recursivos y Texture
/// tambien acepta la variante heredada `Texture2D`.
fn existe_en_disco(ruta_raiz: &Path, subcarpeta: &str) -> bool {
    if subcarpeta == "BepInEx" {
        return ruta_raiz.join(subcarpeta).is_dir();
    }
    if carpeta_tiene_archivos(&ruta_raiz.join(subcarpeta)) {
        return true;
    }
    subcarpeta.ends_with("Texture") && carpeta_tiene_archivos(&ruta_raiz.join(format!("{subcarpeta}2D")))
}

/// ¿Hay al menos un archivo (recursivo) en la carpeta? (SPEC 2.2, paso 3)
fn carpeta_tiene_archivos(dir: &Path) -> bool {
    let Ok(entradas) = fs::read_dir(dir) else {
        return false;
    };
    for entrada in entradas.flatten() {
        let ruta = entrada.path();
        if ruta.is_dir() {
            if carpeta_tiene_archivos(&ruta) {
                return true;
            }
        } else {
            return true;
        }
    }
    false
}

/// Versiones locales de los tres componentes para el servidor indicado.
/// En KR/TW/CN los textos se identifican por sha7 del commit (SPEC 2.3).
pub fn versiones_locales(config: &Config, servidor: &str) -> LocalVersiones {
    let ruta = if config.ruta_raiz.is_empty() {
        game::ruta_defecto()
    } else {
        PathBuf::from(&config.ruta_raiz)
    };

    let textos = if crate::model::es_servidor_asiatico(servidor) {
        let sha = match servidor {
            "KR" => &config.text_sha_kr,
            "TW" => &config.text_sha_tw,
            _ => &config.text_sha_cn,
        };
        // El cliente original exige archivos en disco antes de mirar el SHA:
        // un INI con SHA no basta si la carpeta de textos se borro.
        let carpeta = ruta.join("BepInEx").join("Translation").join("en").join("Text");
        if !carpeta_tiene_archivos(&carpeta) {
            String::new()
        } else if !sha.is_empty() {
            sha.chars().take(7).collect()
        } else {
            "instalado-sin-version".into()
        }
    } else {
        resolver_version_local(config, "text_version", "BepInEx/Translation/es/Text", &ruta)
    };

    LocalVersiones {
        traductor: resolver_version_local(config, "mod_version", "BepInEx", &ruta),
        textos,
        texturas: resolver_version_local(
            config,
            "texture_version",
            "BepInEx/Translation/es/Texture",
            &ruta,
        ),
    }
}
