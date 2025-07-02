use tauri::{Manager, PhysicalSize};

#[tauri::command]
async fn resize_and_center_window(window: tauri::Window, width: u32, height: u32) -> Result<(), String> {
  let _ = window.set_size(PhysicalSize::new(width, height));
  let _ = window.center();
  Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
  tauri::Builder::default()
    .invoke_handler(tauri::generate_handler![resize_and_center_window])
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
    .run(tauri::generate_context!())
    .expect("error while running tauri application");
}
