// Manipulacion de archivos de la instalacion (SPEC 3, 4.2 y 8).
// Sin Tauri ni red: solo disco, para poder probar cada pieza por separado.

use std::path::{Path, PathBuf};

// ---------- Extraccion de ZIP (SPEC 1.2 y 1.3) ----------

/// Construye una ruta dentro de `base` a partir de un nombre de entrada ZIP
/// (separadores `/`). Devuelve None si la entrada escaparia de `base`.
fn ruta_segura(base: &Path, rel: &str) -> Option<PathBuf> {
    let mut ruta = base.to_path_buf();
    let mut componentes = 0;
    for parte in rel.split('/') {
        if parte.is_empty() || parte == "." {
            continue;
        }
        if parte == ".." {
            return None;
        }
        ruta.push(parte);
        componentes += 1;
    }
    (componentes > 0).then_some(ruta)
}

/// Extrae un ZIP en `destino`. `mapear` recibe el nombre de cada entrada
/// (con `/`) y devuelve la ruta relativa a extraer, o None para omitirla.
/// Se usa para reemplazar prefijos (`Translation/...`) o filtrar por
/// servidor en el zipball de P5XTranslate (SPEC 1.3).
pub fn extraer_zip(
    zip_path: &Path,
    destino: &Path,
    mapear: &dyn Fn(&str) -> Option<String>,
) -> Result<usize, String> {
    let archivo = std::fs::File::open(zip_path)
        .map_err(|e| format!("abriendo {}: {e}", zip_path.display()))?;
    let mut zip = zip::ZipArchive::new(archivo).map_err(|e| format!("ZIP corrupto: {e}"))?;
    let mut extraidos = 0;

    for i in 0..zip.len() {
        let mut entrada = zip
            .by_index(i)
            .map_err(|e| format!("leyendo ZIP: {e}"))?;
        let nombre = entrada.name().replace('\\', "/");
        if nombre.ends_with('/') {
            continue; // directorio: lo crean los archivos hijos
        }
        let Some(rel) = mapear(&nombre) else {
            continue;
        };
        let Some(ruta) = ruta_segura(destino, &rel) else {
            continue;
        };
        if let Some(padre) = ruta.parent() {
            std::fs::create_dir_all(padre).map_err(|e| e.to_string())?;
        }
        let mut salida = std::fs::File::create(&ruta)
            .map_err(|e| format!("creando {}: {e}", ruta.display()))?;
        std::io::copy(&mut entrada, &mut salida)
            .map_err(|e| format!("extrayendo {rel}: {e}"))?;
        extraidos += 1;
    }
    Ok(extraidos)
}

/// Extrae todas las entradas conservando su ruta interna.
pub fn extraer_zip_completo(zip_path: &Path, destino: &Path) -> Result<usize, String> {
    extraer_zip(zip_path, destino, &|nombre: &str| Some(nombre.to_string()))
}

// ---------- Limpieza de restos de XUnity (SPEC 8) ----------

fn borrar_dir(p: &Path) -> bool {
    p.is_dir() && std::fs::remove_dir_all(p).is_ok()
}

fn borrar_archivo(p: &Path) -> bool {
    p.is_file() && std::fs::remove_file(p).is_ok()
}

fn borrar_archivos_recursivo(dir: &Path, pred: &dyn Fn(&str) -> bool) -> usize {
    let mut borrados = 0;
    let Ok(entradas) = std::fs::read_dir(dir) else {
        return 0;
    };
    for entrada in entradas.flatten() {
        let ruta = entrada.path();
        if ruta.is_dir() {
            borrados += borrar_archivos_recursivo(&ruta, pred);
        } else if pred(&entrada.file_name().to_string_lossy()) && borrar_archivo(&ruta) {
            borrados += 1;
        }
    }
    borrados
}

/// Borra recursivamente las carpetas que cumplen `pred`. No entra en las que
/// elimina, asi que tambien limpia anidamientos como `XUnity.ResourceRedirector/`.
fn borrar_dirs_recursivo(dir: &Path, pred: &dyn Fn(&str) -> bool) -> usize {
    let mut borrados = 0;
    let Ok(entradas) = std::fs::read_dir(dir) else {
        return 0;
    };
    for entrada in entradas.flatten() {
        let ruta = entrada.path();
        if !ruta.is_dir() {
            continue;
        }
        if pred(&entrada.file_name().to_string_lossy()) {
            if borrar_dir(&ruta) {
                borrados += 1;
            }
        } else {
            borrados += borrar_dirs_recursivo(&ruta, pred);
        }
    }
    borrados
}

/// Borra los restos de XUnity AutoTranslator antes de copiar FastTranslator
/// (SPEC 8). Idempotente y best-effort: solo actua sobre lo que existe y no
/// toca rutas hermanas (`Text_YAML`, `Texture_Dump`) ni el resto de `config/`.
pub fn limpiar_xunit(bepinex: &Path) -> usize {
    let mut borrados = 0;
    // Plugin completo y dependencias sueltas en plugins/.
    if borrar_dir(&bepinex.join("plugins").join("XUnity.AutoTranslator")) {
        borrados += 1;
    }
    for dll in ["XUnity.Common.dll", "ExIni.dll"] {
        if borrar_archivo(&bepinex.join("plugins").join(dll)) {
            borrados += 1;
        }
    }
    // Cualquier otro XUnity.*.dll suelto, recursivo en plugins/.
    borrados += borrar_archivos_recursivo(&bepinex.join("plugins"), &|nombre| {
        let n = nombre.to_lowercase();
        n.starts_with("xunity.") && n.ends_with(".dll")
    });
    // Carpetas de plugins que empiezan por XUnity, p. ej. XUnity.ResourceRedirector/.
    borrados += borrar_dirs_recursivo(&bepinex.join("plugins"), &|nombre| {
        nombre.to_lowercase().starts_with("xunity")
    });
    // Configuracion de XUnity (FastTranslator usa su propio .cfg).
    if borrar_archivo(&bepinex.join("config").join("AutoTranslatorConfig.ini")) {
        borrados += 1;
    }
    // Diccionarios .txt de XUnity dentro de Translation/es/Text.
    borrados += borrar_archivos_recursivo(
        &bepinex.join("Translation").join("es").join("Text"),
        &|nombre| nombre.to_lowercase().ends_with(".txt"),
    );
    // Mapa de atlas heredado y volcado legacy.
    if borrar_archivo(
        &bepinex
            .join("Translation")
            .join("es")
            .join("Texture")
            .join("atlas_map_es.json"),
    ) {
        borrados += 1;
    }
    if borrar_archivo(
        &bepinex
            .join("Translation")
            .join("es")
            .join("Text_YAML")
            .join("textos_nuevos.yaml"),
    ) {
        borrados += 1;
    }
    // Solo config/cache/: el resto de config/ se conserva (SPEC 8).
    if borrar_dir(&bepinex.join("config").join("cache")) {
        borrados += 1;
    }
    borrados
}

// ---------- Nombre del protagonista (SPEC 3) ----------

/// Regenera `Translation/es/Text/protagonista_es.json` con el diccionario
/// Nagisa/Kamisiro -> nombre/apellido (SPEC 3.2). Con el par por defecto o
/// valores vacios se elimina el archivo. UTF-8 sin BOM.
pub fn regenerar_protagonista(ruta_raiz: &Path, nombre: &str, apellido: &str) {
    let destino = ruta_raiz
        .join("BepInEx")
        .join("Translation")
        .join("es")
        .join("Text")
        .join("protagonista_es.json");
    let nombre = nombre.replace(' ', "").trim().to_string();
    let apellido = apellido.replace(' ', "").trim().to_string();
    let es_defecto = nombre == "Nagisa" && apellido == "Kamisiro";

    if nombre.is_empty() || apellido.is_empty() || es_defecto {
        let _ = std::fs::remove_file(&destino);
        return;
    }
    let json = serde_json::json!({
        "Nagisa Kamisiro": format!("{nombre} {apellido}"),
        "Nagisa": nombre,
        "Kamisiro": apellido,
    });
    // Solo se escribe si el paquete de Textos ya existe: crear la carpeta con
    // este unico archivo haria que la UI lo confundiera con Textos instalados.
    let Some(padre) = destino.parent() else { return; };
    if !padre.is_dir() {
        return;
    }
    if let Ok(texto) = serde_json::to_string_pretty(&json) {
        let _ = std::fs::write(&destino, texto);
    }
}

// ---------- Idioma de FastTranslator ----------

/// Aplica la preferencia del patcher al .cfg de FastTranslator sin tocar el
/// resto de claves. Devuelve false si BepInEx aun no existe: la preferencia
/// queda guardada y se vuelve a aplicar al instalar el CORE.
pub fn aplicar_idioma_traduccion(ruta_raiz: &Path, idioma: &str) -> Result<bool, String> {
    let bepinex = ruta_raiz.join("BepInEx");
    if !bepinex.is_dir() {
        return Ok(false);
    }
    let cfg = bepinex
        .join("config")
        .join("com.darkusze.p5xtes.fasttranslator.cfg");
    let mut texto = match std::fs::read_to_string(&cfg) {
        Ok(texto) => texto,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => String::new(),
        Err(e) => return Err(format!("leyendo {}: {e}", cfg.display())),
    };
    texto = actualizar_clave_general(
        &texto,
        "Enabled",
        if idioma == "off" { "false" } else { "true" },
    );
    if idioma != "off" {
        texto = actualizar_clave_general(&texto, "TargetLanguage", idioma);
    }
    if let Some(padre) = cfg.parent() {
        std::fs::create_dir_all(padre).map_err(|e| e.to_string())?;
    }
    std::fs::write(&cfg, texto).map_err(|e| format!("escribiendo {}: {e}", cfg.display()))?;
    Ok(true)
}

/// Lee una clave de [General] del .cfg de FastTranslator (case-insensitive).
fn leer_clave_general(texto: &str, clave: &str) -> Option<String> {
    let mut en_general = false;
    for linea in texto.lines() {
        let limpia = linea.trim();
        if limpia.starts_with('[') {
            en_general = limpia.eq_ignore_ascii_case("[general]");
            continue;
        }
        if !en_general {
            continue;
        }
        if let Some((k, v)) = limpia.split_once('=') {
            if k.trim().eq_ignore_ascii_case(clave) {
                return Some(v.trim().to_string());
            }
        }
    }
    None
}

/// Al instalar textos en KR/TW/CN: si el .cfg tenia `TargetLanguage = es`,
/// lo cambia automaticamente a `en`. Devuelve true si lo modifico.
pub fn cambiar_target_language_es_a_en(ruta_raiz: &Path) -> Result<bool, String> {
    let cfg = ruta_raiz
        .join("BepInEx")
        .join("config")
        .join("com.darkusze.p5xtes.fasttranslator.cfg");
    let texto = match std::fs::read_to_string(&cfg) {
        Ok(texto) => texto,
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => return Ok(false),
        Err(e) => return Err(format!("leyendo {}: {e}", cfg.display())),
    };
    let es_espanol = leer_clave_general(&texto, "TargetLanguage")
        .is_some_and(|valor| valor.eq_ignore_ascii_case("es"));
    if !es_espanol {
        return Ok(false);
    }
    let nuevo = actualizar_clave_general(&texto, "TargetLanguage", "en");
    std::fs::write(&cfg, nuevo).map_err(|e| format!("escribiendo {}: {e}", cfg.display()))?;
    Ok(true)
}

/// Edita una unica clave de [General], conservando comentarios y demas claves.
fn actualizar_clave_general(texto: &str, clave: &str, valor: &str) -> String {
    let mut salida = Vec::new();
    let mut en_general = false;
    let mut existe_general = false;
    let mut escrita = false;
    for linea in texto.lines() {
        let limpia = linea.trim();
        if limpia.starts_with('[') {
            if en_general && !escrita {
                salida.push(format!("{clave} = {valor}"));
                escrita = true;
            }
            en_general = limpia.eq_ignore_ascii_case("[general]");
            existe_general |= en_general;
        }
        let es_clave = en_general
            && limpia
                .split_once('=')
                .is_some_and(|(k, _)| k.trim().eq_ignore_ascii_case(clave));
        if es_clave {
            if !escrita {
                salida.push(format!("{clave} = {valor}"));
                escrita = true;
            }
            continue;
        }
        salida.push(linea.to_string());
    }
    if en_general && !escrita {
        salida.push(format!("{clave} = {valor}"));
    }
    if !existe_general {
        if !salida.is_empty() {
            salida.push(String::new());
        }
        salida.push("[General]".into());
        salida.push(format!("{clave} = {valor}"));
    }
    let mut resultado = salida.join("\n");
    resultado.push('\n');
    resultado
}

// ---------- Desinstalacion (SPEC 4.2) ----------

/// Elimina BepInEx, dotnet y los archivos del cargador para devolver el
/// juego a su estado original. Se detiene en el primer error real para que
/// la UI pueda informarlo.
pub fn desinstalar_todo(ruta_raiz: &Path) -> Result<(), String> {
    for dir in ["BepInEx", "dotnet"] {
        let ruta = ruta_raiz.join(dir);
        if ruta.is_dir() {
            std::fs::remove_dir_all(&ruta)
                .map_err(|e| format!("borrando {}: {e}", ruta.display()))?;
        }
    }
    for archivo in [
        "doorstop_config.ini",
        "winhttp.dll",
        ".doorstop_version",
        "changelog.txt",
        "p5xtes_version.txt",
    ] {
        let ruta = ruta_raiz.join(archivo);
        if ruta.is_file() {
            std::fs::remove_file(&ruta)
                .map_err(|e| format!("borrando {}: {e}", ruta.display()))?;
        }
    }
    Ok(())
}
