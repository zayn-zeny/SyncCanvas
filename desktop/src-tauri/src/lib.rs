use base64::{engine::general_purpose, Engine as _};
use std::fs;
use tauri::Manager;

/// Writes a base64-encoded PNG to the given file path on disk.
/// Called from the frontend via invoke('export_board_png', { png_base64, path }).
#[tauri::command]
fn export_board_png(png_base64: String, path: String) -> Result<(), String> {
    let bytes = general_purpose::STANDARD
        .decode(&png_base64)
        .map_err(|e| format!("Failed to decode base64: {}", e))?;

    fs::write(&path, &bytes).map_err(|e| format!("Failed to write file '{}': {}", path, e))?;

    log::info!("Board exported to {}", path);
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![export_board_png])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
