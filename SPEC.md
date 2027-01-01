# Especificación Técnica de Lógica de Trabajo — P5XTES Patcher

Este documento detalla con precisión técnica la lógica de trabajo, manipulación de archivos, integración con GitHub, gestión de versiones, configuración y ejecución del juego implementadas en **P5XTES Patcher**.

> **Estado del documento (migración a Tauri v2):** especificación actualizada a la arquitectura **post-XUnity**. El motor de traducción es **P5XTES.FastTranslator** (secciones 1, 3, 8 y 9) y la ocultación de ID se delega al plugin **P5XProfileIDHider** (sección 4). Toda regla ligada a XUnity AutoTranslator (`AutoTranslatorConfig.ini`, `tl_lang`, fix de rutas `\` → `/` en Linux, regex sobre `UI.txt`) ha sido eliminada de la especificación. Esta especificación es la referencia de lógica de trabajo para el port a Tauri v2; el framework de UI no forma parte del contrato.

---

## 1. Endpoints, Repositorios y Descargas de GitHub

La aplicación interactúa con repositorios de GitHub para obtener releases, metadatos y paquetes ZIP de traducción y mods.

### 1.1 Repositorios y Endpoints Consumidos

| Componente / Lógica | Repositorio GitHub | Endpoint / URL de API | Cabeceras HTTP |
|---|---|---|---|
| **Traductor, Textos ES, Texturas ES** | `Darkusze/P5XTES` | `https://api.github.com/repos/Darkusze/P5XTES/releases/latest` | `User-Agent: P5XTES-Patcher` |
| **Último commit (SHA/fecha, KR, TW, CN)** | `JayJay34/P5XTranslate` | `https://api.github.com/repos/JayJay34/P5XTranslate/commits?path={SRV}&sha=main&per_page=1` | `User-Agent: P5XTES-Patcher` |
| **Textos EN (KR, TW, CN)** | `JayJay34/P5XTranslate` | `https://github.com/JayJay34/P5XTranslate/archive/refs/heads/main.zip` | `User-Agent: P5XTES-Patcher`<br>`Accept: application/zip` |
| **Gestor de Mods de BepInEx** | `Darkusze/P5X-Mod` | `https://api.github.com/repos/Darkusze/P5X-Mod/releases` | `User-Agent: P5XTES-Patcher` |

*Donde `{SRV}` toma el valor `"KR"`, `"TW"` o `"CN"`.

### 1.2 Reglas de Selección de Assets en `Darkusze/P5XTES`

La API de GitHub Releases devuelve un JSON del que se extraen todas las URLs (`browser_download_url`). El asignador de assets identifica cada paquete mediante coincidencias sobre el nombre de archivo (case-insensitive):

- **Traductor (CORE)**: Nombre contiene `"P5XTES"` y NO empieza por `"Only"`. Ej: `2.7.2.P5XTES.zip`.
  - Estructura interna del ZIP: prefijo `BepInEx/...`. A partir de la migración a FastTranslator, el CORE incluye en `BepInEx/plugins/` los binarios del motor: `P5XTES.FastTranslator.dll` **y** `YamlDotNet.dll` (ambos obligatorios en PC).
  - Directorio destino: Directorio raíz del juego (`rutaRaiz`).
  - Tras extraer: ejecutar el flujo de instalación de FastTranslator (sección 9). **Ya no se re-escribe `AutoTranslatorConfig.ini`** (el archivo se elimina por la limpieza de la sección 8).
- **Disponibilidad por idioma de traducción (Global / SEA / JP)**:
  - Los paquetes oficiales de Textos y Texturas de `Darkusze/P5XTES` están en español y solo están disponibles cuando `idioma_traduccion == "es"` (ver §1.3 para servidores asiáticos).
  - Con cualquier otro valor (`en`, `fr`, `br`, `it`, `off`): `comprobar_versiones` devuelve Textos y Texturas como `No disponible` sin consultar GitHub, `install.rs` rechaza instalarlos y la UI muestra ambas tarjetas con estado No disponible / Unavailable, botón deshabilitado y la nota indicando que deben seleccionar Español (ES) en Ajustes → Idioma de traducción.
  - El Traductor (CORE) sigue disponible independientemente del idioma de traducción.
- **Textos (TEXTO) - Servidores Global / SEA / JP**: Nombre empieza por `"Only"`, contiene `"text"` y NO contiene `"texture"`. Ej: `Only.text.2.5.0.zip`. (El patrón de assets se comparte con el resto de servidores; la selección de servidor determina qué paquete se instala).
  - Estructura interna del ZIP: prefijo `Translation/es/Text/...`. Contenido: los **3 JSON** — diccionario(s) `{"original": "traducción"}`, `sustituciones_es.json` (`{"original": "traducción"}` de palabras) y `regex_es.json` (`[{"p": "patrón", "r": "reemplazo"}]`).
  - Directorio destino: `<rutaRaiz>\BepInEx`.
  - Limpieza previa: se reemplaza **entera** la carpeta `<rutaRaiz>\BepInEx\Translation\es\Text` (el plugin carga recursivamente todos los `.json`/`.txt` de esa carpeta: no debe quedar ningún archivo obsoleto). `Translation\es\Text_YAML\` es una ruta hermana y no se ve afectada.
- **Texturas (TEXTURA) - Servidores Global / SEA / JP**: Nombre empieza por `"Only"` y contiene `"texture"`. Ej: `Only.texture.4.0.6.zip`. Sujeto a la misma regla de disponibilidad por idioma (`idioma_traduccion == "es"`).
  - Estructura interna del ZIP: prefijo `Translation/es/Texture/...`. Contenido: `*.png` (texturas y atlas traducidos) + `pc_sprite_map.json`.
  - Directorio destino: `<rutaRaiz>\BepInEx`.
  - Limpieza previa: se reemplaza **entera** `<rutaRaiz>\BepInEx\Translation\es\Texture`. `Translation\es\Texture_Dump\` es una ruta hermana y no se ve afectada. **Se elimina la regla antigua** de limpiar `Translation\es\Texture2D` (ruta de la era XUnity).

### 1.3 Descarga y Conversión para Servidores Asiáticos (KR, TW, CN)

Para los servidores KR, TW y CN los textos en inglés provienen de `JayJay34/P5XTranslate` (formato XUnity.AutoTranslator `.txt`) y se convierten nativamente al formato `.json` de P5XTES.FastTranslator.

**Disponibilidad**: la descarga y conversión solo está habilitada cuando el servidor es `KR`, `TW` o `CN` **y** `idioma_traduccion == "en"`. Con cualquier otro idioma (`es`, `fr`, `pt`/`br`, `it` u `off`) no se consulta el commit ni se descarga nada: la comprobación devuelve Textos como `No disponible`, la tarjeta TEXTOS muestra el botón deshabilitado y una nota indica que los textos para KR/TW/CN solo están disponibles seleccionando Inglés (EN) en Ajustes → Idioma de traducción. La instalación también se rechaza en el backend si no se cumple la condición.

1. **Versión disponible**: se consulta el último commit que tocó la carpeta del servidor (`path={SRV}` con `{SRV}` = `KR`, `TW` o `CN`) y se obtiene su SHA y su fecha. La UI muestra el SHA corto (`sha[..7]`) y la fecha (`YYYY-MM-DD`) como versión disponible de Textos; el SHA completo de 40 caracteres se persiste en `text_sha_kr` / `text_sha_tw` / `text_sha_cn`.
2. **Descarga**: se descarga el ZIP de la rama `main` (`https://github.com/JayJay34/P5XTranslate/archive/refs/heads/main.zip`). Su estructura interna es `P5XTranslate-main/<SERVIDOR>/...`.
3. **Lectura de fuentes**: se recogen todos los archivos `.txt` (recursivamente) contenidos en `P5XTranslate-main/<SERVIDOR>/` (`KR/`, `TW/` o `CN/`); se descartan el resto de entradas del ZIP.
4. **Conversor nativo (`src-tauri/src/translator_converter.rs`)**: procesa cada `.txt` con estas reglas:
   - Ignora líneas vacías y comentarios que empiezan por `//` (tras espacios iniciales). También elimina un BOM UTF-8 inicial si existe.
   - Divide cada línea por el primer `=` no escapado (`\=` no cuenta como separador).
   - Desescapa las secuencias `\n`, `\r`, `\=` y `\\` tanto en la clave como en el valor; cualquier otro escape (por ejemplo `\s` o `\d` de una regex) se conserva literal.
   - Clasifica como regex las entradas cuya clave (ya desescapada) empieza por `r:` o `sr:`: quita ese prefijo y las comillas envolventes `"..."` si existen, y guarda el patrón y el reemplazo como `{"p": "<patrón>", "r": "<reemplazo>"}` en `regex_en.json` (array JSON).
   - El resto de pares clave-valor se guarda como diccionario `{"original": "traducción"}` en `traducciones_en.json`.
   - Ambos archivos se escriben en `<rutaRaiz>\BepInEx\Translation\en\Text\` con codificación UTF-8 sin BOM.
5. **Protagonista en inglés**: si existe `<rutaRaiz>\BepInEx\Translation\en\Text\protagonista_en.json` antes de reemplazar la carpeta, se conserva y se restaura tras la conversión.
6. **Limpieza previa**: se reemplaza por completo `<rutaRaiz>\BepInEx\Translation\en\Text` (sin archivos obsoletos) por los JSON generados y el `protagonista_en.json` preservado.
7. **Idioma de FastTranslator**: tras instalar los textos en KR/TW/CN, si `TargetLanguage` en `BepInEx\config\com.darkusze.p5xtes.fasttranslator.cfg` estaba en `es`, se cambia automáticamente a `en` (y se sincroniza `idioma_traduccion = en` en `config_P5XTES.ini`).

---

## 2. Gestión de Versiones y Estado Local

### 2.1 Almacenamiento del Estado Local

La configuración persistente se almacena en la carpeta del usuario:
- **Ruta principal**: `%AppData%\P5XTESPatcher\config_P5XTES.ini`
- **Migración automática**: Al iniciar, si `config_P5XTES.ini` no existe en `%AppData%`, busca y copia el archivo desde `<rutaRaiz>\config_P5XTES.ini` o `%LocalAppData%\P5XTESPatcher\config_P5XTES.ini`.

#### Claves en `config_P5XTES.ini`:
- `ruta_raiz`: Ruta al cliente PC del juego.
- `mod_version`: Versión del Traductor base (SemVer).
- `text_version`: Versión de Textos en español (SemVer).
- `texture_version`: Versión de Texturas en español (SemVer).
- `text_sha_kr`, `text_sha_tw`, `text_sha_cn`: Commit SHA (40 caracteres hex) de los textos asiáticos.
- `prota_nombre`: Nombre personalizado del protagonista (default: `"Nagisa"`).
- `prota_apellido`: Apellido personalizado del protagonista (default: `"Kamisiro"`).
- `app_lang`: Idioma de la interfaz del patcher (`"es"` o `"en"`).
- `fasttranslator_version`: Versión del plugin P5XTES.FastTranslator instalada (tomada del nombre del paquete, **no** de los metadatos de la DLL — ver §9).
- `ocultar_id`: Estado del checkbox "Ocultar ID en la interfaz del juego" (`"1"`/`"0"`; fuente de verdad complementaria a la existencia de `P5XProfileIDHider.dll`, ver §4.2).
- `servidor`: Servidor seleccionado (`"Global"`, `"SEA"`, `"KR"`, `"TW"`, `"CN"`, `"JP"`).

- `idioma_traduccion`: Idioma de traducción de FastTranslator (`"es"`, `"en"`, `"fr"`, `"br"`, `"it"`, `"off"`). Determina la disponibilidad de paquetes: Global/SEA/JP requieren `"es"` para Textos y Texturas; KR/TW/CN requieren `"en"` para Textos (P5XTranslate).

**Clave eliminada**: `tl_lang` (idioma objetivo de XUnity AutoTranslator). El gating de UI basado en `tl_lang` desaparece en el port; en su lugar se aplica la regla de disponibilidad por `idioma_traduccion` descrita en §1.2, §1.3 y §9.

#### Archivo local en la carpeta del juego:
- **Ruta**: `<rutaRaiz>\p5xtes_version.txt`
- **Codificación**: UTF-8 sin BOM (`new UTF8Encoding(false)`).
- **Formato**:
  ```ini
  mod_version=<version>
  text_version=<version>
  texture_version=<version>
  ```

### 2.2 Resolución Local de Versiones (`ResolverVersionLocal`)

Para determinar la versión instalada de un componente:
1. Consulta la clave correspondiente en `config_P5XTES.ini`. Si es válida (`!string.IsNullOrEmpty(v) && v != "0.0.0"`), la devuelve.
2. Si no es válida o está vacía, lee `<rutaRaiz>\p5xtes_version.txt`. Si es válida, la guarda en el INI y la devuelve.
3. Si tampoco existe en el TXT, verifica si existen archivos físicos en el disco en la subcarpeta relativa (`BepInEx` para CORE, `BepInEx\Translation\es\Text` para TEXTO, `BepInEx\Translation\es\Texture` para TEXTURA).
   - Si hay archivos en disco: devuelve `"instalado-sin-version"`.
   - Si no hay archivos: devuelve `""` (no instalado).

### 2.3 Comparación de Versiones Instaladas vs. Remotas

- **Extracción de versión**: `ExtraerVersion(filename)` utiliza la expresión regular `@"\d+\.\d+(?:\.\d+)?"`.
- **Evaluación de componente "al día" (`EsComponenteAlDia`)**:
  - Si ambas versiones parsean con `Version.TryParse`, un componente se considera al día si `versionLocal >= versionRemota`.
  - Si el parseo falla (caso de los hashes SHA7 en servidores asiáticos), realiza una comparación lexicográfica case-insensitive (`string.Equals`).
- **Detección de actualización (`VersionMayor`)**:
  - Devuelve `true` si `vRemota > vLocal` mediante `Version.TryParse` o comparación lexicográfica.
- **Servidores Asiáticos (KR, TW, CN)**:
  - Comparan la versión contra los primeros 7 caracteres (`sha[..7]`) del hash obtenido vía la API de GitHub Commits de `JayJay34/P5XTranslate`. Se guarda el hash completo de 40 caracteres en `text_sha_<servidor>`.
  - La UI acompaña el `sha7` con la fecha corta (`YYYY-MM-DD`) del último commit de la carpeta del servidor.

---

## 3. Modificación del Nombre del Protagonista

### 3.1 Mecanismo (post-XUnity)

Con P5XTES.FastTranslator ya no se editan `General.txt` ni `_Substitutions.txt` (formato XUnity; ambos se eliminan con la limpieza de la sección 8 y el paquete nuevo ya no los incluye). El cambio de nombre se materializa como un **diccionario JSON** en el paquete de texto, que el plugin carga igual que cualquier otro diccionario `{"original": "traducción"}` (sección 3 del README de FastTranslator: cualquier `.json` de `Translation/<idioma>/Text/` se interpreta como diccionario).

- **Archivo objetivo**: `<rutaRaiz>\BepInEx\Translation\es\Text\protagonista_es.json`
- **Codificación**: UTF-8 sin BOM (`new UTF8Encoding(false)`).
- **Formato**: objeto JSON plano `{"original": "traducción"}`.
- **Claves persistidas**: `prota_nombre` / `prota_apellido` en `config_P5XTES.ini` (defaults `Nagisa` / `Kamisiro`).
- **Limpieza de entrada**: se eliminan espacios internos y bordes del nombre y del apellido (`.Replace(" ", "").Trim()`); ambos son obligatorios.

### 3.2 Contenido del diccionario

- **Restaurar los valores por defecto** (`Nagisa Kamisiro`): se **elimina** `protagonista_es.json` (no hay nada que sustituir; las claves de config se vacían).
- **Nombre personalizado**: se escribe el archivo con mapeos desde los valores por defecto hacia los nuevos:
  ```json
  {
    "Nagisa Kamisiro": "<Nombre> <Apellido>",
    "Nagisa": "<Nombre>",
    "Kamisiro": "<Apellido>"
  }
  ```
  Las claves fijas son el nombre completo por defecto y sus dos componentes; los valores son los nuevos. Así se resuelven tanto el nombre completo como las apariciones sueltas del nombre o del apellido en los textos.
- Nota de carga: una entrada con clave igual al valor cuenta como traducida (el texto queda igual y no se envía a Google), por lo que el archivo es seguro incluso con mapeos parciales.

### 3.3 Re-aplicación automática

Tras cada instalación/actualización exitosa del componente `TEXTO` (Global/SEA) se regenera `protagonista_es.json` a partir de `prota_nombre`/`prota_apellido`, porque la carpeta `Translation\es\Text\` se reemplaza entera durante la instalación (§1.2). Si el nombre en config es el par por defecto, no se escribe ningún archivo.

---

## 4. Ocultación de ID en la Interfaz del Juego — Plugin P5XProfileIDHider

La ocultación del ID de jugador ya no se hace con regex sobre `UI.txt` (mecanismo XUnity eliminado junto con el resto de `Translation\es\Text\*.txt`). Se delega en el plugin BepInEx **P5XProfileIDHider**, instalado como un `.dll` suelto en `BepInEx\plugins\`.

### 4.1 Identidad y compilación del plugin

Fuente inspeccionada: `E:\Proyectos\P5XProfileIDHider\P5XProfileIDHider` (`ProfileIDHider.cs` + `P5XProfileIDHider.csproj`).

| Propiedad | Valor |
|---|---|
| GUID BepInEx | `com.josh.p5xprofileidhider` |
| Nombre / Versión | `P5X Profile ID Hider` / `1.0.1` (`<Version>` del `.csproj`; `[BepInPlugin]` declara `1.0.0`) |
| TargetFramework | `net6.0` (BepInEx 6 IL2CPP, igual que FastTranslator PC) |
| Referencias | `BepInEx.Core`, `BepInEx.Unity.IL2CPP`, `Il2CppInterop.Runtime`, `Il2Cppmscorlib`, `UnityEngine.CoreModule`, `UnityEngine.UIModule` — todas desde `libs\` con `Private=false` |
| Compilación | `dotnet build -c Release` → salida única `bin\Release\net6.0\P5XProfileIDHider.dll` (sin dependencias que copiar: todo es `Private=false`) |
| Instalación | Copiar `P5XProfileIDHider.dll` a `<rutaRaiz>\BepInEx\plugins\` (un solo archivo) |

Distribución desde el patcher: el binario se **embebe como recurso de la app** (equivalente a los assets `avares://` actuales; en Tauri v2, recurso del bundle) y se extrae bajo demanda en `BepInEx\plugins\P5XProfileIDHider.dll`. Alternativa: descargarlo de su release dedicada (punto de distribución abierto, ver §9).

### 4.2 Activación / Desactivación (checkbox "Ocultar ID en la interfaz del juego")

- **Estado persistido**: clave `ocultar_id` en `config_P5XTES.ini`.
- **Detección del estado actual** (al iniciar la app o cambiar la ruta del juego):
  - `File.Exists(<rutaRaiz>\BepInEx\plugins\P5XProfileIDHider.dll)` → checkbox activado.
  - Si solo existe `P5XProfileIDHider.dll.bak` → checkbox desactivado.
  - Si no existe ninguno → desactivado (plugin no instalado).
- **Activar (checkbox ON)**:
  1. Si no existe `.dll` ni `.bak`, extraer el recurso embebido a `BepInEx\plugins\P5XProfileIDHider.dll`.
  2. Si existe `P5XProfileIDHider.dll.bak`, aplicar el patrón `ActivarMod` del gestor de mods (§5.3): borrar un `.dll` residual si lo hubiera y `File.Move(bak, dll)`.
- **Desactivar (checkbox OFF)**: aplicar el patrón `DesactivarMod` (§5.3): `File.Move(dll, dll + ".bak")`. BepInEx ignora los `.bak`, así que el plugin deja de cargarse.
- **Efectividad**: los cambios requieren **reiniciar el juego** (BepInEx carga los plugins al arranque).
- **Independencia**: ya no depende de `UI.txt` ni del paquete de Textos; funciona aunque Textos/Texturas no estén instalados. El estado sobrevive a reinstalaciones de Textos/Texturas porque el plugin vive en `plugins\` (ya no es necesario re-aplicar nada tras instalar `TEXTO`).
- **Desinstalación general**: el flujo "Desinstalar" del patcher (borrado recursivo de `BepInEx` y `dotnet`, más `doorstop_config.ini`, `winhttp.dll`, `.doorstop_version`, `changelog.txt` y `p5xtes_version.txt`) elimina el plugin junto con el resto.

### 4.3 Comportamiento en runtime (qué hace el plugin)

- En `Load()` se suscribe a `SceneManager.sceneLoaded`, inyecta dos tipos en IL2CPP (`ProfileIDRetryBehaviour`, `ForceHiddenCanvasGroup`) y crea un GameObject persistente `P5XProfileIDHiderRunner` (`DontDestroyOnLoad`).
- `ProfileIDRetryBehaviour.Update()` re-escanea la escena cada **0.3 s** (`Time.unscaledDeltaTime`) y en cada `sceneLoaded` (el escaneo limpia la caché de IDs adjuntados).
- Busca por jerarquía exacta de transforms los objetos del ID de jugador y les adjunta `ForceHiddenCanvasGroup`:

| Objetivo | Ruta de jerarquía | Servidor |
|---|---|---|
| `ProfileID` | `UI Root/UI-gerenxinxi-new-ver2_EN(Clone)/content-you/mingpian/uid` | Global |
| `ProfileID_Generic` | `UI Root/UI-tongyong-uid(Clone)/shipei` | Genérico |
| `ProfileIDKR` | `UI Root/UI-gerenxinxi-new-ver2(Clone)/content-you/mingpian/uid` | KR |

- `ForceHiddenCanvasGroup` obtiene (o añade) un `CanvasGroup` en el propio GameObject y fuerza `alpha = 0`, `interactable = false`, `blocksRaycasts = false`; lo re-aplica en `Awake`, `OnEnable` y en cada `LateUpdate` mientras `alpha != 0`, para resistir reactivaciones del panel y reescrituras del juego.
- **Alcance**: los objetivos definidos cubren Global y KR; no hay rutas para TW/CN/JP. La regla de disponibilidad del checkbox deja de depender de `tl_lang` (eliminada) y pasa a depender solo de que exista `BepInEx\plugins\` (es decir, del Traductor instalado).

---

## 5. Gestor de Mods de BepInEx

El gestor de mods administra carpetas de plugins de BepInEx independientes del sistema de traducción.

### 5.1 Rutas y Escaneo Local (`EscanearInstalados`)

- **Directorio base**: `<rutaRaiz>\BepInEx\plugins`
- **Escaneo**: Inspecciona cada **subcarpeta** dentro del directorio base. Los `.dll` sueltos en la raíz de `plugins\` — `P5XTES.FastTranslator.dll`, `YamlDotNet.dll`, `P5XProfileIDHider.dll` — **no** aparecen en el gestor (solo mods basados en carpeta); el patcher los gestiona por sus propios flujos (§4, §9) y la limpieza XUnity (§8) no debe tocarlos.
- **Criterio de validación de mod instalado**: La subcarpeta debe contener al menos un archivo `.dll` o `.dll.bak` en su estructura interna.
- **Detección de versión local (`LeerVersionDll`)**:
  1. Busca el primer `.dll` (o `.dll.bak`) en la carpeta.
  2. Lee la versión del producto mediante `FileVersionInfo.GetVersionInfo(dll)` (`ProductVersion` o `FileVersion`).
  3. Recorta sufijos de compilación/pre-release (`+build...` o `-beta...`).
  4. Si la versión leída no es válida, intenta extraerla del nombre del archivo o carpeta mediante regex.
- **Estado de habilitación**: `Habilitado = true` si contiene archivos `.dll` activos; `false` si solo contiene archivos `.dll.bak`.

### 5.2 Consulta Remota y Deduplicación (`CargarRemotosDesdeGitHub`)

- **Endpoint API**: `https://api.github.com/repos/Darkusze/P5X-Mod/releases`
- **Parseo de Assets**: Extrae URLs de descargas `.zip` de los releases. Se ignoran paquetes que empiecen por `"Source"`.
- **Deduplicación por versión**: Los nombres de mods se limpian quitando números de versión (`[-_v]?\d+\.\d+[\.\d]*`) y separadores (`.`, `_`, `-`). Si un mod posee múltiples releases en GitHub, se comparan sus versiones SemVer mediante `EsVersionMayorOIgual` y se conserva únicamente el paquete con la versión más alta.

### 5.3 Activación y Desactivación (`ActivarMod` / `DesactivarMod`)

Al confirmar cambios con el botón OK:
- **Activar Mod (`ActivarMod`)**: Busca recursivamente todos los archivos `*.dll.bak` en la carpeta del mod. Si existe un `.dll` con el mismo nombre lo borra, y renombras `archivo.dll.bak` $\rightarrow$ `archivo.dll`.
- **Desactivar Mod (`DesactivarMod`)**: Busca recursivamente todos los archivos `*.dll` en la carpeta del mod. Si existe un `.dll.bak` con el mismo nombre lo borra, y renombras `archivo.dll` $\rightarrow$ `archivo.dll.bak`.

### 5.4 Instalación y Actualización de Mods (`BtnInstalar_Click`)

1. Descarga el paquete ZIP a la carpeta temporal (`Path.GetTempPath()`).
2. **Determinación de carpeta destino**: Coincidencia por nombre limpio contra instalados. Si el mod ya existe, reutiliza su ruta existente (`CarpetaPath`); si es nuevo, extrae en `<pluginsDir>\<NombreMod>`.
3. **Limpieza previa (`LimpiarContenido`)**: Si es una actualización sobre un mod existente, borra todos los archivos y subdirectorios de la carpeta del mod antes de extraer para evitar acumulación de archivos huérfanos.
4. **Desempaquetado (`ZipFile.OpenRead`)**:
   - Detecta si el ZIP contiene un único directorio raíz envelope (`carpetaRaiz`). En tal caso, remueve el prefijo de la carpeta envelope para extraer los archivos directamente en el directorio del mod.
   - Extrae todos los archivos permitiendo sobrescritura (`entry.ExtractToFile(dest, overwrite: true)`).

### 5.5 Desinstalación de Mods (`ConfirmarDesinstalarMod`)

En el modo desinstalación (`🗑 Desinstalar`), al presionar la papelera de un mod se solicita confirmación y se elimina la carpeta completa recursivamente con `Directory.Delete(mod.CarpetaPath, true)`.

---

## 6. Detección de Ruta de Instalación y Lanzamiento del Juego

### 6.1 Ruta por Defecto y Validación (`EsCarpetaDeJuegoValida`)

- **Ruta por defecto en código**:
  `C:\Program Files (x86)\Steam\steamapps\common\P5X\client\pc`
- **Criterios de validación del directorio**:
  Una carpeta seleccionada se considera válida si se cumple **cualquiera** de las siguientes condiciones:
  1. Existe la subcarpeta `BepInEx`.
  2. Existe alguno de los archivos/carpetas identificadores: `P5X.exe`, `UnityPlayer.dll`, o `P5X_Data`.
  3. Existe al menos un archivo `.exe` en la raíz del directorio que contenga `"P5X"` en su nombre.

### 6.2 Detección del Launcher por Región / Servidor (`RutaLauncher`)

Para ubicar el ejecutable del launcher, la aplicación retrocede dos niveles en la jerarquía de directorios desde la ruta del cliente PC (`rutaRaiz`):
```csharp
var p5xDir = Directory.GetParent(Directory.GetParent(rutaRaiz)!.FullName)!.FullName;
```
*(Ejemplo: de `C:\Program Files (x86)\Steam\steamapps\common\P5X\client\pc` se obtiene `C:\Program Files (x86)\Steam\steamapps\common\P5X`)*.

A continuación, selecciona el subdirectorio y el ejecutable del launcher según la propiedad `Servidor` de la configuración:

| Servidor / Región | Subcarpeta del Launcher | Ejecutable | Ruta Completa Calculada |
|---|---|---|---|
| **Global / SEA / CN / JP** | `P5XLaunch` | `P5XLauncher.exe` | `<p5xDir>\P5XLaunch\P5XLauncher.exe` |
| **Korea (KR)** | `P5XKOR` | `P5XKORLauncher.exe` | `<p5xDir>\P5XKOR\P5XKORLauncher.exe` |
| **Taiwan (TW)** | `P5XGAT` | `P5XGATLauncher.exe` | `<p5xDir>\P5XGAT\P5XGATLauncher.exe` |

### 6.3 Mecanismo de Lanzamiento (`BtnIniciarJuego_Click`)

Cuando el usuario pulsa **INICIAR JUEGO**:
1. Obtiene la ruta del ejecutable calculada por `RutaLauncher`.
2. Verifica si el archivo existe en el sistema. Si no existe, muestra un mensaje de error.
3. Inicia el ejecutable mediante el Shell de Windows:
   ```csharp
   Process.Start(new ProcessStartInfo(launcher) { UseShellExecute = true });
   ```

---

## 7. Diferencias en la Build Linux (`P5XTES Patcher 2.0.0 Linux`)

Existe una variante del proyecto destinada exclusivamente a **Linux / Steam Deck** (`net8.0`, `RuntimeIdentifier: linux-x64`, `SelfContained: true`, `PublishSingleFile: true`). La lógica de trabajo (endpoints, versiones, nombre, Ocultar ID, gestor de mods) es idéntica; lo que cambia es lo siguiente:

### 7.1 Rutas de Steam y Configuración

| Qué | Windows | Linux |
|---|---|---|
| Ruta por defecto del juego | `C:\Program Files (x86)\Steam\steamapps\common\P5X\client\pc` | `~/.steam/steam/steamapps/common/P5X/client/pc` (`UserProfile` + `.steam/steam/steamapps/common/P5X/client/pc`) |
| Config del patcher | `%AppData%\P5XTESPatcher\config_P5XTES.ini` | `$XDG_CONFIG_HOME/P5XTESPatcher/config_P5XTES.ini`, o `$HOME/.config/P5XTESPatcher/config_P5XTES.ini` si no está definida la variable |
| Migración de config antigua | Desde `<rutaRaiz>\config_P5XTES.ini` o `%LocalAppData%\P5XTESPatcher\...` | Desde `<rutaRaiz>/config_P5XTES.ini` o `$XDG_DATA_HOME` (fallback `$HOME/.local/share`)+`/P5XTESPatcher/config_P5XTES.ini` |
| Rutas internas (ZIPs, código) | Separador `\` | Mismo código fuente, pero `IOPath.Combine` genera rutas con `/` en disco; la validación normaliza `\` → `/` antes de comparar |

### 7.2 Validación de la Carpeta del Juego (Steam / Proton)

`VerificarRutaJuego()` acepta la ruta si se cumple **cualquiera** de estas condiciones:
1. **Ruta canónica Steam Linux**: la ruta normalizada (trim de `\` y `/`, sustitución de `\` por `/`, minúsculas) termina en `/p5x/client/pc` y existe.
2. **Contenido válido (cubre Proton y rutas renombradas)**: `EsCarpetaDeJuegoValida()` — existe `BepInEx`, o `P5X.exe` / `UnityPlayer.dll` / `P5X_Data`, o cualquier `.exe` con `"P5X"` en el nombre.

### 7.3 (Eliminado) Fix de rutas en `AutoTranslatorConfig.ini`

Las funciones `AsegurarRutasLinux()` / `AplicarRutasLinux()` y su reescritura de separadores `\` → `/` desaparecen en el port: ese INI pertenece a XUnity y la limpieza de la sección 8 lo borra. **P5XTES.FastTranslator no usa `AutoTranslatorConfig.ini`** (usa `config\com.darkusze.p5xtes.fasttranslator.cfg`, generado por BepInEx) y sus rutas de paquete son relativas a la raíz de BepInEx, por lo que no requieren ajuste por plataforma.

### 7.4 Comando de Lanzamiento en Steam (Sección 5c)

Para que BepInEx cargue bajo Wine/Proton es obligatorio forzar `winhttp` como DLL nativa (el doorstop de BepInEx se inyecta vía `winhttp.dll`). La app muestra una sección **"STEAM DECK / LINUX"** con dos pasos y un botón **"⎘ Copiar"** (`BtnCopiarComando_Click`) que copia al portapapeles:

```
WINEDLLOVERRIDES="winhttp=n,b" %command%
```

- **Paso 1**: En Steam → clic derecho en el juego → Propiedades → General → Opciones de lanzamiento → pegar el comando.
- **Paso 2**: Instalar Traductor, Textos y Texturas desde la sección Acciones (con FastTranslator no hay ningún ajuste de rutas manual que hacer).

### 7.5 Lanzamiento del Juego desde el Patcher (`BtnIniciarJuego_Click`)

El `RutaLauncher` se calcula igual que en Windows (subiendo dos niveles desde `rutaRaiz` hacia `.../P5X`, luego `P5XLaunch|P5XKOR|P5XGAT` según servidor). Lo que cambia es el arranque del proceso:

- **Windows**: `Process.Start(new ProcessStartInfo(launcher) { UseShellExecute = true })`.
- **Linux** (`OperatingSystem.IsLinux()`): se lanza el `.exe` **directamente** con `UseShellExecute = false` y `WorkingDirectory` = carpeta del launcher. No se usa el shell porque no propagaría la variable de entorno; en su lugar se inyecta en el entorno del proceso:
  ```csharp
  var psi = new ProcessStartInfo {
      FileName = launcher,
      UseShellExecute = false,
      WorkingDirectory = IOPath.GetDirectoryName(launcher) ?? string.Empty,
  };
  psi.Environment["WINEDLLOVERRIDES"] = "winhttp=n,b";
  Process.Start(psi);
  ```
  Si el `.exe` del launcher no se encuentra (instalaciones Proton), el flujo recomendado es lanzar directamente desde Steam con el comando del punto 7.4.

### 7.6 Permisos y Dependencias

- **Permisos**: no se realizan `chmod` ni elevaciones desde el código. La app escribe en `~/.steam/steam/...` (property del usuario, accesible sin root tanto en Steam nativo como en Proton con ProtonFS montado) y en `$XDG_CONFIG_HOME`/`$HOME/.config`, que se crean con `Directory.CreateDirectory` si no existen. Todas las escrituras de config están envueltas en `try/catch` silencioso: un fallo de permisos no bloquea la app, solo deja la clave sin persistir.
- **Dependencias**: no se descarga ninguna dependencia externa en runtime. El binario es **self-contained** (.NET 8 embebido), por lo que no requiere `dotnet` instalado en el sistema; solo necesita las librerías gráficas habituales de Avalonia en Linux (libX11/wayland, libSkiaSharp, fontconfig). El runtime de .NET que instala el propio Traductor dentro del juego (`<rutaRaiz>/dotnet`) es el que usa BepInEx bajo Proton, no el patcher.
- **Icono de ventana**: además del recurso embebido `avares://P5XTESPatcher/Assets/P5XTES_Patcher.png`, hay un fallback que carga `P5XTES_Patcher.png` desde la carpeta del ejecutable (`AppContext.BaseDirectory`), necesario porque `PublishSingleFile` en Linux no siempre expone los recursos embebidos al titlebar.

---

## 8. Limpieza Automática de Restos de XUnity AutoTranslator (migración)

P5XTES.FastTranslator **no coexiste** con XUnity: ambos intentarían traducir los mismos componentes. El instalador ejecuta esta limpieza **antes** de copiar los binarios, solo si los restos existen (flujo idempotente). Rutas relativas a `<rutaRaiz>\BepInEx\`:

| Ruta | Qué es |
|---|---|
| `plugins\XUnity.AutoTranslator\` | Carpeta del plugin de XUnity (borrar entera) |
| `XUnity.Common.dll` | Dependencia de XUnity; si está suelta en `plugins\`, borrar también |
| `ExIni.dll` | Dependencia de XUnity (lector de INI); misma consideración |
| `config\AutoTranslatorConfig.ini` | Configuración de XUnity (FastTranslator no usa este INI) |
| `Translation\es\Text\*.txt` | Diccionarios de XUnity, incluidos `_AutoGeneratedTranslations.txt`, `_Substitutions*.txt`, `_Preprocessors*.txt`, `_Postprocessors*.txt` (el plugin sí lee `.txt` en formato XUnity de esa carpeta, recursivamente: si se dejan, se mezclan con el diccionario nuevo, alargan la carga y reintroducen traducciones obsoletas) |
| `Translation\es\Texture\atlas_map_es.json` | Mapa de atlas heredado de la instalación anterior (borrar **antes** de copiar el paquete nuevo de Texturas) |
| `config\cache\` | Caché de XUnity — **solo la subcarpeta `cache/`**, nunca el resto de `config\` (ahí viven `com.darkusze.p5xtes.fasttranslator.cfg` y `P5XTES.TranslationCache.<idioma>.json`, que se preservan) |
| `Translation\es\Text_YAML\textos_nuevos.yaml` | Volcado legacy; el volcado actual es `autogenerados.yaml` y un `textos_nuevos.yaml` antiguo se cargaría como traducciones idénticas al original |

Regla general adicional: buscar por nombre en `plugins\` (recursivo) cualquier otro `XUnity.*.dll` o `XUnity.AutoTranslator.*` suelto y borrarlo. Las rutas de `Translation\` usan el idioma `es`; si se soportara otro `TargetLanguage`, sustituir `es` por ese código.

---

## 9. Flujo de Instalación/Actualización de P5XTES.FastTranslator (referencia para el port Tauri v2)

Instalar y actualizar son **el mismo flujo** (idempotente), según la sección 4 del README de FastTranslator. Fuente de los binarios: el paquete **CORE** del repo `Darkusze/P5XTES` (§1.2), que a partir de esta migración incluye los DLL del plugin en `BepInEx/plugins/`. Si se publican en un release/repo dedicado, añadir el endpoint en §1.1. Para el versionado **no** se leen los metadatos de la DLL: `Meta.VERSION` (hoy `1.1.3`, en `Plugin.cs`) y el `<Version>` del `.csproj` (hoy `0.1.0`) están desincronizados por diseño; la versión se toma del nombre del paquete y se persiste en `fasttranslator_version` (§2.1).

1. **Comprobar el entorno**: que existan `<rutaRaiz>\BepInEx\core\` y `BepInEx\plugins\` (y la carpeta del juego validada, §6.1).
2. **Limpiar restos de XUnity** (sección 8), solo si existen.
3. **Copiar los binarios** a `BepInEx\plugins\`: `P5XTES.FastTranslator.dll` **y** `YamlDotNet.dll` (ambos obligatorios en PC). Copiar a nombre temporal y renombrar para evitar archivos a medias.
4. **Textos (`TEXTO`)**: reemplazar **entera** `Translation\es\Text\` (borrar todo y extraer los 3 JSON del paquete). Regenerar `protagonista_es.json` desde `prota_nombre`/`prota_apellido` (§3.3) si procede.
   En KR/TW/CN se instalan los textos en inglés convertidos de `.txt` a `.json` según §1.3 (incluida la preservación de `protagonista_en.json` y el cambio automático `TargetLanguage: es → en`).
5. **Texturas (`TEXTURA`)**: reemplazar **entera** `Translation\es\Texture\` (borrar todo y extraer PNG + `pc_sprite_map.json`).
6. **Preservar** (no borrar nunca durante una instalación/actualización):

   | Ruta | Dueño | Razón |
   |---|---|---|
   | `Translation\es\Text_YAML\` completo, incl. `autogenerados.yaml` | Usuario | Traducciones modulares del traductor (ruta hermana de `Text\`: no se toca al reemplazar) |
   | `Translation\es\Texture_Dump\` | Plugin | Volcados de texturas originales (ruta hermana de `Texture\`) |
   | `config\com.darkusze.p5xtes.fasttranslator.cfg` | Plugin | Configuración (no distribuir un `.cfg` completo: BepInEx ya no actualiza claves existentes) |
   | `config\P5XTES.TranslationCache.<idioma>.json` | Plugin | Caché de traducciones automáticas (solo se borra si el usuario quiere forzar retraducción) |

7. **Migración de config puntual**: si el `.cfg` existente contiene `ImageScanInterval = 1.5` (legacy de las versiones 1.1.1/1.1.2), reescribir **solo esa clave** a `0`. Única edición de config que hace el instalador.
8. **Verificación**: en `BepInEx\LogOutput.log` deben aparecer `Plataforma: PC (BepInEx 6 IL2CPP)`, varias líneas `Hook aplicado: …` y la línea de carga del diccionario.

**Reglas eliminadas respecto a la versión anterior del patcher** (XUnity):

- `ReaplicarConfigATraductor` / `AplicarAutoTranslatorConfig` y cualquier escritura en `AutoTranslatorConfig.ini` (el archivo se borra; FastTranslator usa su propio `.cfg` generado por BepInEx).
- `tl_lang` (idioma del auto-traductor) y todo el gating de UI que dependía de él: el idioma destino es fijo `es` (`TargetLanguage`, carpetas `Translation\es\…`, `sustituciones_es.json`, `regex_es.json`).
- Limpieza de `Translation\es\Texture2D\` (ruta de la era XUnity).
- `AsegurarRutasLinux` / `AplicarRutasLinux` (fix `\` → `/` del INI de XUnity en Linux, §7.3): no hay INI que corregir.
- Re-aplicación de "Ocultar ID" tras instalar `TEXTO` (§4.2): el estado vive en `plugins\` y sobrevive a las reinstalaciones.

---

## 10. Interfaz Bilingüe de Usuario (ES / EN)

La interfaz del patcher está internacionalizada en **inglés** (idioma principal por defecto en sistemas no españoles) y **español** (segundo idioma seleccionable), con cambio inmediato sin reiniciar la aplicación.

### 10.1 Arquitectura de i18n

- **Diccionarios tipados**: `src/i18n/es.ts` es la fuente de verdad de las claves (`TranslationKey = keyof typeof es`); `src/i18n/en.ts` implementa exactamente el mismo conjunto de claves mediante `Record<TranslationKey, string>`, de modo que cualquier clave ausente o sobrante es un error de compilación. Los textos admiten interpolación con marcadores `{nombre}`.
- **Contexto y hook**: `src/i18n/useI18n.tsx` expone `I18nProvider` y `useI18n()`, que devuelve `{ lang, setLang, t }`. `I18nProvider` envuelve la aplicación en `src/main.tsx`.
- **Selector de idioma**: componente `src/components/LanguageSwitch.tsx` con dos variantes:
  - Completa (`ES` / `EN` con nombre del idioma) en **Ajustes → Idioma de la interfaz**.
  - Compacta (`ES | EN`) en la parte inferior del **Sidebar**.
- **Cobertura**: Sidebar, Inicio/Parches, Ajustes, Gestor de mods, Comunidad / Steam Deck, aviso de actualización (`UpdateNotice`), modales de confirmación/información, toasts, chips de estado, etiquetas ARIA y descripciones de repositorios.
- **Textos de KR/TW/CN**: Inicio y Ajustes indican mediante claves i18n que los textos en inglés provienen de `JayJay34/P5XTranslate`, que se convierten de `.txt` (XUnity) a `.json` (FastTranslator) y que solo están disponibles con Inglés (EN) seleccionado en Ajustes → Idioma de traducción; en caso contrario la tarjeta TEXTOS muestra estado No disponible, botón deshabilitado y la nota correspondiente.
- **Paquetes oficiales de Global/SEA/JP**: Inicio y Ajustes indican mediante claves i18n (`home.globalNoteEsOnly` y `settings.translationLang.hintEsOnly`) que Textos y Texturas oficiales están en español y solo están disponibles con Español (ES) seleccionado; en otro caso ambas tarjetas muestran estado No disponible, botón deshabilitado y la nota correspondiente. El Traductor (CORE) permanece disponible siempre.

### 10.2 Detección y persistencia

1. En el primer arranque, si no existe preferencia guardada, se detecta el idioma del navegador/sistema con `navigator.language.startsWith("es") ? "es" : "en"`.
2. Al cambiar el idioma (o al inicializar), la preferencia se persiste en `localStorage` bajo la clave `p5xtes_ui_lang` (`"es"` o `"en"`).
3. En arranques posteriores se prioriza el valor válido de `p5xtes_ui_lang` sobre la detección del navegador.
4. `document.documentElement.lang` se actualiza dinámicamente al idioma activo.

La preferencia de idioma de la interfaz vive en el cliente (`localStorage`) y es independiente de `idioma_traduccion` (§2.1, `TargetLanguage` de FastTranslator), que sí se persiste en la configuración del backend.

### 10.3 Alcance de la traducción

- Todo texto visible y accesible de la UI se sirve desde `es.ts` / `en.ts`; los componentes no contienen cadenas de interfaz hardcodeadas salvo nombres propios, rutas, versiones y comandos técnicos.
- Los mensajes de error del backend se normalizan en `mensajeError(error, fallback)` usando el texto traducido `common.operationFailed` cuando el error no aporta un mensaje propio.
- El formato de hora de la última comprobación (`Última comprobación` / `Last checked`) usa la configuración regional correspondiente (`es-ES` / `en-US`).
