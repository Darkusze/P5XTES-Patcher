// Tipos compartidos entre el backend y el frontend (SPEC 1, 2 y 9).

use serde::{Deserialize, Serialize};
use std::cmp::Ordering;

pub const COMPONENTES: [&str; 3] = ["traductor", "textos", "texturas"];

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Remoto {
    /// Version remota (SemVer o sha7 en servidores asiaticos).
    /// None: no hay paquete para este servidor.
    pub version: Option<String>,
    /// Nombre del paquete origen (release o repositorio).
    pub paquete: Option<String>,
    /// Fecha corta (YYYY-MM-DD) del ultimo commit (solo KR/TW/CN).
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub fecha: Option<String>,
}

impl Remoto {
    pub fn no_disponible() -> Self {
        Self { version: None, paquete: None, fecha: None }
    }
}

#[derive(Clone, Debug, Default, Serialize, Deserialize)]
pub struct LocalVersiones {
    pub traductor: String,
    pub textos: String,
    pub texturas: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Comprobacion {
    pub traductor: Remoto,
    pub textos: Remoto,
    pub texturas: Remoto,
    pub local: LocalVersiones,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct EstadoInicial {
    pub ruta_juego: String,
    pub ruta_valida: bool,
    pub servidor: String,
    pub prota_nombre: String,
    pub prota_apellido: String,
    pub ocultar_id: bool,
    pub app_lang: String,
    /// es | en | fr | pt | it | off (plugin desactivado).
    pub idioma_traduccion: String,
    pub local: LocalVersiones,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ActualizacionPatcher {
    pub version: String,
    pub url: String,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct Progreso {
    pub componente: String,
    /// "descargando" | "extrayendo" | "completado" | "error"
    pub etapa: String,
    /// None = progreso indeterminado (GitHub no informa del tamano).
    pub progreso: Option<u8>,
    pub mensaje: String,
}

/// Servidores asiaticos cuyos textos llegan por commit (SPEC 1.3).
pub fn es_servidor_asiatico(servidor: &str) -> bool {
    matches!(servidor, "KR" | "TW" | "CN")
}

/// Textos en ingles via P5XTranslate para KR/TW/CN; en espanol para Global/SEA.
/// JP no tiene paquete de textos definido en la especificacion.
pub fn textos_disponibles(servidor: &str) -> bool {
    servidor != "JP"
}

/// En KR/TW/CN la descarga/conversion de P5XTranslate solo se habilita con
/// Idioma de traduccion = en (SPEC 1.3).
pub fn textos_asiaticos_disponibles(idioma_traduccion: &str) -> bool {
    idioma_traduccion == "en"
}

/// Servidores cuyos paquetes oficiales de Textos/Texturas son en espanol
/// (SPEC 1.2).
pub fn es_servidor_oficial_es(servidor: &str) -> bool {
    matches!(servidor, "Global" | "SEA" | "JP")
}

/// Los paquetes oficiales en espanol solo se habilitan con Idioma de
/// traduccion = es.
pub fn paquetes_es_disponibles(idioma_traduccion: &str) -> bool {
    idioma_traduccion == "es"
}

/// Las texturas ES se publican solo para Global/SEA (SPEC 1.2).
pub fn texturas_disponibles(servidor: &str) -> bool {
    matches!(servidor, "Global" | "SEA")
}

/// Compara dos versiones como hace la app original (SPEC 2.3):
/// primero SemVer; si alguna no parsea (sha7), lexicografico case-insensitive.
pub fn cmp_version(a: &str, b: &str) -> Ordering {
    match (parse_semver(a), parse_semver(b)) {
        (Some(va), Some(vb)) => va.cmp(&vb),
        _ => a.to_lowercase().cmp(&b.to_lowercase()),
    }
}

/// Un componente esta al dia si local >= remota (SPEC 2.3). Si alguna no
/// parsea como SemVer (SHA7, `instalado-sin-version`) se exige igualdad
/// case-insensitive, igual que `EsComponenteAlDia` del cliente original.
pub fn es_al_dia(local: &str, remota: &str) -> bool {
    if local.is_empty() || remota.is_empty() {
        return false;
    }
    match (parse_semver(local), parse_semver(remota)) {
        (Some(vl), Some(vr)) => vl >= vr,
        _ => local.eq_ignore_ascii_case(remota),
    }
}

fn parse_semver(v: &str) -> Option<Vec<u32>> {
    let v = v.trim().trim_start_matches(['v', 'V']);
    if v.is_empty() {
        return None;
    }
    let mut partes = Vec::new();
    for parte in v.split('.') {
        if parte.is_empty() || !parte.chars().all(|c| c.is_ascii_digit()) {
            return None;
        }
        partes.push(parte.parse::<u32>().ok()?);
    }
    if partes.len() < 2 || partes.len() > 4 {
        return None;
    }
    partes.resize(4, 0);
    Some(partes)
}

// ---------- Estado por componente para la UI ----------

/// Coincide con `ChipEstado` de React (serde los emite en kebab-case).
#[derive(Clone, Copy, Debug, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "kebab-case")]
pub enum EstadoComponente {
    AlDia,
    Actualizacion,
    NoInstalado,
    NoDisponible,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct EstadosComponente {
    pub traductor: EstadoComponente,
    pub textos: EstadoComponente,
    pub texturas: EstadoComponente,
}

/// Respuesta de `comprobar_versiones`: la comprobacion plana mas el estado
/// ya resuelto de cada componente (para no duplicar la logica en React).
#[derive(Clone, Debug, Serialize)]
pub struct ResultadoComprobacion {
    #[serde(flatten)]
    pub comprobacion: Comprobacion,
    pub estados: EstadosComponente,
}

/// Mod publicado en los releases de Darkusze/P5X-Mod (SPEC 5.2).
#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct ModRemoto {
    pub nombre: String,
    pub version: String,
    pub url: String,
}

pub fn estado_componente(local: &str, remoto: &Remoto) -> EstadoComponente {
    match &remoto.version {
        None => EstadoComponente::NoDisponible,
        Some(_) if local.is_empty() => EstadoComponente::NoInstalado,
        Some(r) if es_al_dia(local, r) => EstadoComponente::AlDia,
        Some(_) => EstadoComponente::Actualizacion,
    }
}

impl Comprobacion {
    pub fn estados(&self) -> EstadosComponente {
        EstadosComponente {
            traductor: estado_componente(&self.local.traductor, &self.traductor),
            textos: estado_componente(&self.local.textos, &self.textos),
            texturas: estado_componente(&self.local.texturas, &self.texturas),
        }
    }
}
