// P5XTES Patcher v4: backend Tauri v2.
// La logica de negocio de SPEC.md vive en modulos sin Tauri; commands.rs
// expone las operaciones a React y aqui se registran en el invoke_handler.

mod commands;
mod config;
mod game;
mod github_api;
mod install;
mod installer;
mod launcher;
mod model;
mod mods;
mod translator_converter;
mod updater;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            commands::estado_inicial,
            commands::validar_ruta_juego,
            commands::guardar_ruta_juego,
            commands::guardar_servidor,
            commands::seleccionar_carpeta,
            commands::guardar_idioma_traduccion,
            commands::comprobar_actualizacion_patcher,
            commands::comprobar_versiones,
            commands::instalar_componente,
            commands::desinstalar_todo,
            commands::guardar_protagonista,
            commands::alternar_ocultar_id,
            commands::listar_mods,
            commands::alternar_mod,
            commands::desinstalar_mod,
            commands::consultar_mods_remotos,
            commands::instalar_mod,
            commands::lanzar_juego,
            commands::abrir_url,
        ])
        .run(tauri::generate_context!())
        .expect("error mientras se ejecutaba la aplicacion tauri");
}
