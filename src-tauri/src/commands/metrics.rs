use rusqlite::params;
use tauri::State;

use crate::db::AppDb;
use crate::models::{BodyMetric, ExerciseProgressPoint, NewBodyMetric};

fn row_to_metric(row: &rusqlite::Row) -> rusqlite::Result<BodyMetric> {
    Ok(BodyMetric {
        id: row.get(0)?,
        date: row.get(1)?,
        weight: row.get(2)?,
        body_fat: row.get(3)?,
        notes: row.get(4)?,
    })
}

#[tauri::command]
pub fn list_body_metrics(state: State<AppDb>) -> Result<Vec<BodyMetric>, String> {
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare("SELECT id, date, weight, body_fat, notes FROM body_metrics ORDER BY date")
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_metric)
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn add_body_metric(state: State<AppDb>, data: NewBodyMetric) -> Result<BodyMetric, String> {
    let conn = state.0.lock().unwrap();
    conn.execute(
        "INSERT INTO body_metrics (date, weight, body_fat, notes) VALUES (?1, ?2, ?3, ?4)",
        params![data.date, data.weight, data.body_fat, data.notes],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    conn.query_row(
        "SELECT id, date, weight, body_fat, notes FROM body_metrics WHERE id = ?1",
        params![id],
        row_to_metric,
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn delete_body_metric(state: State<AppDb>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM body_metrics WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

/// Per-session progress for a given exercise: max weight and total volume
/// (sum of reps * weight) per completed workout, ordered by date.
#[tauri::command]
pub fn exercise_progress(
    state: State<AppDb>,
    exercise_id: i64,
) -> Result<Vec<ExerciseProgressPoint>, String> {
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare(
            "SELECT date(w.started_at) AS d,
                    MAX(ws.weight) AS max_weight,
                    COALESCE(SUM(COALESCE(ws.reps, 0) * COALESCE(ws.weight, 0)), 0) AS volume
             FROM workout_sets ws
             JOIN workouts w ON w.id = ws.workout_id
             WHERE ws.exercise_id = ?1 AND ws.completed = 1
             GROUP BY d
             ORDER BY d",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![exercise_id], |row| {
            Ok(ExerciseProgressPoint {
                date: row.get(0)?,
                max_weight: row.get(1)?,
                total_volume: row.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}
