use rusqlite::params;
use tauri::State;

use crate::db::AppDb;
use crate::models::{Exercise, NewExercise};

fn row_to_exercise(row: &rusqlite::Row) -> rusqlite::Result<Exercise> {
    Ok(Exercise {
        id: row.get(0)?,
        name: row.get(1)?,
        muscle_group: row.get(2)?,
        equipment: row.get(3)?,
        instructions: row.get(4)?,
        is_custom: row.get::<_, i64>(5)? != 0,
        created_at: row.get(6)?,
        media_url: row.get(7)?,
    })
}

const SELECT: &str =
    "SELECT id, name, muscle_group, equipment, instructions, is_custom, created_at, media_url FROM exercises";

#[tauri::command]
pub fn list_exercises(state: State<AppDb>) -> Result<Vec<Exercise>, String> {
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!("{SELECT} ORDER BY name COLLATE NOCASE"))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_exercise)
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_exercise(state: State<AppDb>, id: i64) -> Result<Exercise, String> {
    let conn = state.0.lock().unwrap();
    conn.query_row(&format!("{SELECT} WHERE id = ?1"), params![id], row_to_exercise)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn create_exercise(state: State<AppDb>, data: NewExercise) -> Result<Exercise, String> {
    let conn = state.0.lock().unwrap();
    conn.execute(
        "INSERT INTO exercises (name, muscle_group, equipment, instructions, media_url, is_custom)
         VALUES (?1, ?2, ?3, ?4, ?5, 1)",
        params![
            data.name,
            data.muscle_group,
            data.equipment,
            data.instructions,
            data.media_url
        ],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    conn.query_row(&format!("{SELECT} WHERE id = ?1"), params![id], row_to_exercise)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_exercise(
    state: State<AppDb>,
    id: i64,
    data: NewExercise,
) -> Result<Exercise, String> {
    let conn = state.0.lock().unwrap();
    conn.execute(
        "UPDATE exercises
         SET name = ?1, muscle_group = ?2, equipment = ?3, instructions = ?4, media_url = ?5
         WHERE id = ?6",
        params![
            data.name,
            data.muscle_group,
            data.equipment,
            data.instructions,
            data.media_url,
            id
        ],
    )
    .map_err(|e| e.to_string())?;
    conn.query_row(&format!("{SELECT} WHERE id = ?1"), params![id], row_to_exercise)
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_exercise(state: State<AppDb>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM exercises WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
