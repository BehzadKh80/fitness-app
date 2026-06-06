use std::sync::Mutex;

use rusqlite::Connection;
use tauri::{AppHandle, Manager};

use crate::{migrations, seed};

/// Managed Tauri state holding the single SQLite connection.
pub struct AppDb(pub Mutex<Connection>);

/// Opens (creating if needed) the SQLite database in the platform app-data dir,
/// applies migrations, and seeds the default exercise library.
pub fn init_db(app: &AppHandle) -> Result<Connection, Box<dyn std::error::Error>> {
    let dir = app.path().app_data_dir()?;
    std::fs::create_dir_all(&dir)?;
    let db_path = dir.join("fitness.db");

    let mut conn = Connection::open(db_path)?;
    conn.pragma_update(None, "foreign_keys", "ON")?;

    migrations::migrations().to_latest(&mut conn)?;
    seed::seed_exercises(&conn)?;

    Ok(conn)
}
