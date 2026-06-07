use rusqlite::params;
use tauri::State;

use crate::db::AppDb;
use crate::models::{NewSet, UpdateSet, Workout, WorkoutDetail, WorkoutSet};

fn row_to_workout(row: &rusqlite::Row) -> rusqlite::Result<Workout> {
    Ok(Workout {
        id: row.get(0)?,
        routine_id: row.get(1)?,
        name: row.get(2)?,
        started_at: row.get(3)?,
        finished_at: row.get(4)?,
        notes: row.get(5)?,
    })
}

const SELECT: &str =
    "SELECT id, routine_id, name, started_at, finished_at, notes FROM workouts";

/// Shared column list / row mapper for `workout_sets` joined with the exercise name.
const SET_COLS: &str = "ws.id, ws.workout_id, ws.exercise_id, ws.set_number, ws.reps,
        ws.weight, ws.completed, ws.rpe, ws.set_type, ws.note, e.name";

fn row_to_set(row: &rusqlite::Row) -> rusqlite::Result<WorkoutSet> {
    Ok(WorkoutSet {
        id: row.get(0)?,
        workout_id: row.get(1)?,
        exercise_id: row.get(2)?,
        set_number: row.get(3)?,
        reps: row.get(4)?,
        weight: row.get(5)?,
        completed: row.get::<_, i64>(6)? != 0,
        rpe: row.get(7)?,
        set_type: row.get(8)?,
        note: row.get(9)?,
        exercise_name: row.get(10)?,
    })
}

fn load_sets(conn: &rusqlite::Connection, workout_id: i64) -> rusqlite::Result<Vec<WorkoutSet>> {
    let mut stmt = conn.prepare(&format!(
        "SELECT {SET_COLS}
         FROM workout_sets ws
         JOIN exercises e ON e.id = ws.exercise_id
         WHERE ws.workout_id = ?1
         ORDER BY ws.exercise_id, ws.set_number",
    ))?;
    let rows = stmt.query_map(params![workout_id], row_to_set)?;
    rows.collect()
}

#[tauri::command]
pub fn list_workouts(state: State<AppDb>) -> Result<Vec<Workout>, String> {
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!("{SELECT} ORDER BY started_at DESC"))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_workout)
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_workout(state: State<AppDb>, id: i64) -> Result<WorkoutDetail, String> {
    let conn = state.0.lock().unwrap();
    let workout = conn
        .query_row(&format!("{SELECT} WHERE id = ?1"), params![id], row_to_workout)
        .map_err(|e| e.to_string())?;
    let sets = load_sets(&conn, id).map_err(|e| e.to_string())?;
    Ok(WorkoutDetail { workout, sets })
}

/// Starts a new workout session. If `routine_id` is given, pre-fills empty sets
/// from the routine's target sets for each exercise.
#[tauri::command]
pub fn start_workout(
    state: State<AppDb>,
    name: Option<String>,
    routine_id: Option<i64>,
    started_at: String,
) -> Result<WorkoutDetail, String> {
    let id = {
        let mut conn = state.0.lock().unwrap();
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "INSERT INTO workouts (routine_id, name, started_at) VALUES (?1, ?2, ?3)",
            params![routine_id, name, started_at],
        )
        .map_err(|e| e.to_string())?;
        let id = tx.last_insert_rowid();

        if let Some(rid) = routine_id {
            let plan: Vec<(i64, i64)> = {
                let mut stmt = tx
                    .prepare(
                        "SELECT exercise_id, COALESCE(target_sets, 1)
                         FROM routine_exercises WHERE routine_id = ?1 ORDER BY position",
                    )
                    .map_err(|e| e.to_string())?;
                let rows = stmt
                    .query_map(params![rid], |row| Ok((row.get(0)?, row.get(1)?)))
                    .map_err(|e| e.to_string())?;
                rows.collect::<rusqlite::Result<Vec<_>>>()
                    .map_err(|e| e.to_string())?
            };
            let mut ins = tx
                .prepare(
                    "INSERT INTO workout_sets (workout_id, exercise_id, set_number, completed)
                     VALUES (?1, ?2, ?3, 0)",
                )
                .map_err(|e| e.to_string())?;
            for (exercise_id, target_sets) in plan {
                for set_number in 1..=target_sets.max(1) {
                    ins.execute(params![id, exercise_id, set_number])
                        .map_err(|e| e.to_string())?;
                }
            }
        }

        tx.commit().map_err(|e| e.to_string())?;
        id
    };
    get_workout(state, id)
}

#[tauri::command]
pub fn add_set(state: State<AppDb>, workout_id: i64, data: NewSet) -> Result<WorkoutSet, String> {
    let conn = state.0.lock().unwrap();
    let set_type = data.set_type.unwrap_or_else(|| "normal".to_string());
    conn.execute(
        "INSERT INTO workout_sets
            (workout_id, exercise_id, set_number, reps, weight, completed, rpe, set_type, note)
         VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6, ?7, ?8)",
        params![
            workout_id,
            data.exercise_id,
            data.set_number,
            data.reps,
            data.weight,
            data.rpe,
            set_type,
            data.note
        ],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    conn.query_row(
        &format!(
            "SELECT {SET_COLS} FROM workout_sets ws
             JOIN exercises e ON e.id = ws.exercise_id WHERE ws.id = ?1"
        ),
        params![id],
        row_to_set,
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn update_set(state: State<AppDb>, id: i64, data: UpdateSet) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    let set_type = data.set_type.unwrap_or_else(|| "normal".to_string());
    conn.execute(
        "UPDATE workout_sets
         SET reps = ?1, weight = ?2, completed = ?3, rpe = ?4, set_type = ?5, note = ?6
         WHERE id = ?7",
        params![
            data.reps,
            data.weight,
            data.completed as i64,
            data.rpe,
            set_type,
            data.note,
            id
        ],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_set(state: State<AppDb>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM workout_sets WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn finish_workout(
    state: State<AppDb>,
    id: i64,
    finished_at: String,
    notes: Option<String>,
) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    conn.execute(
        "UPDATE workouts SET finished_at = ?1, notes = ?2 WHERE id = ?3",
        params![finished_at, notes, id],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn delete_workout(state: State<AppDb>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM workouts WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
