// Conversor nativo de diccionarios .txt de XUnity.AutoTranslator (P5XTranslate)
// a los .json que consume P5XTES.FastTranslator (SPEC 1.3).
//
// - Las lineas vacias y los comentarios `//` se ignoran.
// - Cada entrada se divide por el primer `=` no escapado (`\=`).
// - Se desescapan `\n`, `\r`, `\=` y `\\`; el resto de escapes se conserva.
// - Las claves `r:` / `sr:` se convierten en entradas de regex_en.json.
// - El resto de pares clave-valor se guardan en traducciones_en.json.
// - Los JSON se escriben en UTF-8 sin BOM.

use serde::Serialize;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

pub const ARCHIVO_TRADUCCIONES: &str = "traducciones_en.json";
pub const ARCHIVO_REGEX: &str = "regex_en.json";
pub const ARCHIVO_PROTAGONISTA: &str = "protagonista_en.json";

#[derive(Clone, Debug, PartialEq, Eq, Serialize)]
pub struct EntradaRegex {
    pub p: String,
    pub r: String,
}

#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct ResumenConversion {
    pub archivos_txt: usize,
    pub traducciones: usize,
    pub regex: usize,
}

/// Devuelve la posicion del primer `=` que no esta escapado por un numero
/// impar de barras invertidas.
fn indice_separador(linea: &str) -> Option<usize> {
    let mut barras = 0usize;
    for (i, c) in linea.char_indices() {
        match c {
            '\\' => barras += 1,
            '=' => {
                if barras % 2 == 0 {
                    return Some(i);
                }
                barras = 0;
            }
            _ => barras = 0,
        }
    }
    None
}

/// Desescapa las secuencias de XUnity.AutoTranslator. Cualquier otro escape
/// (por ejemplo `\d` o `\s` dentro de una regex) se conserva tal cual.
pub fn desescapar_xunit(texto: &str) -> String {
    let mut salida = String::with_capacity(texto.len());
    let mut caracteres = texto.chars();
    while let Some(c) = caracteres.next() {
        if c != '\\' {
            salida.push(c);
            continue;
        }
        match caracteres.next() {
            Some('n') => salida.push('\n'),
            Some('r') => salida.push('\r'),
            Some('=') => salida.push('='),
            Some('\\') => salida.push('\\'),
            Some(otro) => {
                salida.push('\\');
                salida.push(otro);
            }
            None => salida.push('\\'),
        }
    }
    salida
}

fn quitar_comillas(texto: &str) -> &str {
    if texto.len() >= 2 && texto.starts_with('"') && texto.ends_with('"') {
        &texto[1..texto.len() - 1]
    } else {
        texto
    }
}

/// Procesa una linea individual. Devuelve None si la linea se ignora.
pub fn parsear_linea_xunit(linea: &str) -> Option<(String, String)> {
    let limpia = linea.trim_start();
    if limpia.is_empty() || limpia.starts_with("//") {
        return None;
    }
    let pos = indice_separador(linea)?;
    Some((
        desescapar_xunit(&linea[..pos]),
        desescapar_xunit(&linea[pos + 1..]),
    ))
}

/// Acumula las entradas de un archivo .txt completo en los mapas de salida.
pub fn convertir_texto_xunity(
    contenido: &str,
    traducciones: &mut BTreeMap<String, String>,
    regex: &mut Vec<EntradaRegex>,
) {
    let contenido = contenido.strip_prefix('\u{feff}').unwrap_or(contenido);
    for linea in contenido.lines() {
        let Some((clave, valor)) = parsear_linea_xunit(linea) else {
            continue;
        };
        if let Some(resto) = clave
            .strip_prefix("sr:")
            .or_else(|| clave.strip_prefix("r:"))
        {
            regex.push(EntradaRegex {
                p: quitar_comillas(resto).to_string(),
                r: valor,
            });
        } else {
            traducciones.insert(clave, valor);
        }
    }
}

fn recolectar_txt(dir: &Path, salida: &mut Vec<PathBuf>) -> Result<(), String> {
    let mut entradas: Vec<PathBuf> = std::fs::read_dir(dir)
        .map_err(|e| format!("leyendo {}: {e}", dir.display()))?
        .flatten()
        .map(|e| e.path())
        .collect();
    entradas.sort();
    for ruta in entradas {
        if ruta.is_dir() {
            recolectar_txt(&ruta, salida)?;
        } else if ruta
            .extension()
            .and_then(|e| e.to_str())
            .is_some_and(|e| e.eq_ignore_ascii_case("txt"))
        {
            salida.push(ruta);
        }
    }
    Ok(())
}

/// Escribe los JSON resultantes en `destino` (UTF-8 sin BOM). No borra otros
/// archivos de la carpeta, de modo que `protagonista_en.json` se conserva.
pub fn escribir_json(
    destino: &Path,
    traducciones: &BTreeMap<String, String>,
    regex: &[EntradaRegex],
) -> Result<(), String> {
    std::fs::create_dir_all(destino)
        .map_err(|e| format!("creando {}: {e}", destino.display()))?;

    let traducciones_json = serde_json::to_string_pretty(traducciones)
        .map_err(|e| format!("serializando traducciones: {e}"))?;
    let regex_json =
        serde_json::to_string_pretty(regex).map_err(|e| format!("serializando regex: {e}"))?;

    std::fs::write(destino.join(ARCHIVO_TRADUCCIONES), traducciones_json.as_bytes())
        .map_err(|e| format!("escribiendo {ARCHIVO_TRADUCCIONES}: {e}"))?;
    std::fs::write(destino.join(ARCHIVO_REGEX), regex_json.as_bytes())
        .map_err(|e| format!("escribiendo {ARCHIVO_REGEX}: {e}"))?;
    Ok(())
}

/// Convierte todos los .txt (recursivos) de `origen` en los JSON de FastTranslator
/// dentro de `destino`.
pub fn convertir_directorio_txt(
    origen: &Path,
    destino: &Path,
) -> Result<ResumenConversion, String> {
    let mut archivos = Vec::new();
    recolectar_txt(origen, &mut archivos)?;
    if archivos.is_empty() {
        return Err(format!(
            "No se encontraron archivos .txt en {}",
            origen.display()
        ));
    }

    let mut traducciones = BTreeMap::new();
    let mut regex = Vec::new();
    for archivo in &archivos {
        let bytes = std::fs::read(archivo)
            .map_err(|e| format!("leyendo {}: {e}", archivo.display()))?;
        let contenido = String::from_utf8_lossy(&bytes);
        convertir_texto_xunity(&contenido, &mut traducciones, &mut regex);
    }

    escribir_json(destino, &traducciones, &regex)?;
    Ok(ResumenConversion {
        archivos_txt: archivos.len(),
        traducciones: traducciones.len(),
        regex: regex.len(),
    })
}

#[cfg(test)]
mod pruebas {
    use super::*;

    #[test]
    fn ignora_comentarios_y_lineas_vacias() {
        let mut traducciones = BTreeMap::new();
        let mut regex = Vec::new();
        convertir_texto_xunity(
            "// comentario\n\n  // otro\nHola=Mundo\n",
            &mut traducciones,
            &mut regex,
        );
        assert_eq!(traducciones.get("Hola").map(String::as_str), Some("Mundo"));
        assert_eq!(traducciones.len(), 1);
        assert!(regex.is_empty());
    }

    #[test]
    fn divide_por_primer_igual_no_escapado_y_desescapa() {
        let mut traducciones = BTreeMap::new();
        let mut regex = Vec::new();
        convertir_texto_xunity(
            "A\\=B=C\\=D\\nE\\rF\\\\G\n",
            &mut traducciones,
            &mut regex,
        );
        assert_eq!(
            traducciones.get("A=B").map(String::as_str),
            Some("C=D\nE\rF\\G")
        );
    }

    #[test]
    fn clasifica_regex_y_quita_prefijo_y_comillas() {
        let mut traducciones = BTreeMap::new();
        let mut regex = Vec::new();
        convertir_texto_xunity(
            "r:\"^Hola (.*)$\"=Hello $1\nsr:\"^Adios$\"=Bye\nNormal=Value\n",
            &mut traducciones,
            &mut regex,
        );
        assert_eq!(traducciones.get("Normal").map(String::as_str), Some("Value"));
        assert_eq!(traducciones.len(), 1);
        assert_eq!(
            regex,
            vec![
                EntradaRegex { p: "^Hola (.*)$".into(), r: "Hello $1".into() },
                EntradaRegex { p: "^Adios$".into(), r: "Bye".into() },
            ]
        );
    }

    #[test]
    fn conserva_escapes_de_regex() {
        let mut traducciones = BTreeMap::new();
        let mut regex = Vec::new();
        convertir_texto_xunity(
            "sr:\"^<color\\=#FFC000>(.*?)\\s*</color>$\"=<color\\=#FFC000>$1</color>\n",
            &mut traducciones,
            &mut regex,
        );
        assert!(traducciones.is_empty());
        assert_eq!(regex.len(), 1);
        assert_eq!(regex[0].p, "^<color=#FFC000>(.*?)\\s*</color>$");
        assert_eq!(regex[0].r, "<color=#FFC000>$1</color>");
    }
}
