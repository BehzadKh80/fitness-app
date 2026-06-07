use std::sync::Mutex;

mod commands;
mod db;
mod migrations;
mod models;
mod seed;

use db::AppDb;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let conn = db::init_db(app.handle())?;
            app.manage(AppDb(Mutex::new(conn)));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::exercises::list_exercises,
            commands::exercises::get_exercise,
            commands::exercises::create_exercise,
            commands::exercises::update_exercise,
            commands::exercises::delete_exercise,
            commands::routines::list_routines,
            commands::routines::get_routine,
            commands::routines::create_routine,
            commands::routines::update_routine,
            commands::routines::delete_routine,
            commands::workouts::start_workout,
            commands::workouts::list_workouts,
            commands::workouts::get_workout,
            commands::workouts::add_set,
            commands::workouts::update_set,
            commands::workouts::delete_set,
            commands::workouts::finish_workout,
            commands::workouts::delete_workout,
            commands::metrics::list_body_metrics,
            commands::metrics::add_body_metric,
            commands::metrics::delete_body_metric,
            commands::metrics::exercise_progress,
            commands::metrics::exercise_records,
            commands::metrics::exercise_last_performance,
            commands::metrics::muscle_volume,
            commands::backup::export_data,
            commands::backup::import_data,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
