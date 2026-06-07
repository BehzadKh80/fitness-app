use rusqlite::Connection;

use crate::migrations;

/// Open (creating if needed) the SQLite database, enable foreign keys, and apply
/// all migrations so the schema matches the desktop app.
pub fn open(path: &str) -> Result<Connection, Box<dyn std::error::Error>> {
    let mut conn = Connection::open(path)?;
    conn.pragma_update(None, "foreign_keys", "ON")?;
    migrations::migrations().to_latest(&mut conn)?;
    Ok(conn)
}
