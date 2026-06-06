use rusqlite::params;
use tauri::State;

use crate::db::AppDb;
use crate::models::{NewRoutine, Routine, RoutineDetail, RoutineExercise};

fn row_to_routine(row: &rusqlite::Row) -> rusqlite::Result<Routine> {
    Ok(Routine {
        id: row.get(0)?,
        name: row.get(1)?,
        description: row.get(2)?,
        created_at: row.get(3)?,
    })
}

const SELECT: &str = "SELECT id, name, description, created_at FROM routines";

#[tauri::command]
pub fn list_routines(state: State<AppDb>) -> Result<Vec<Routine>, String> {
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!("{SELECT} ORDER BY created_at DESC"))
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map([], row_to_routine)
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn get_routine(state: State<AppDb>, id: i64) -> Result<RoutineDetail, String> {
    let conn = state.0.lock().unwrap();
    let routine = conn
        .query_row(&format!("{SELECT} WHERE id = ?1"), params![id], row_to_routine)
        .map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT re.id, re.routine_id, re.exercise_id, re.position, re.target_sets,
                    re.target_reps, e.name
             FROM routine_exercises re
             JOIN exercises e ON e.id = re.exercise_id
             WHERE re.routine_id = ?1
             ORDER BY re.position",
        )
        .map_err(|e| e.to_string())?;
    let exercises = stmt
        .query_map(params![id], |row| {
            Ok(RoutineExercise {
                id: row.get(0)?,
                routine_id: row.get(1)?,
                exercise_id: row.get(2)?,
                position: row.get(3)?,
                target_sets: row.get(4)?,
                target_reps: row.get(5)?,
                exercise_name: row.get(6)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(RoutineDetail { routine, exercises })
}

fn insert_routine_exercises(
    conn: &rusqlite::Connection,
    routine_id: i64,
    data: &NewRoutine,
) -> rusqlite::Result<()> {
    let mut stmt = conn.prepare(
        "INSERT INTO routine_exercises (routine_id, exercise_id, position, target_sets, target_reps)
         VALUES (?1, ?2, ?3, ?4, ?5)",
    )?;
    for (i, ex) in data.exercises.iter().enumerate() {
        stmt.execute(params![
            routine_id,
            ex.exercise_id,
            i as i64,
            ex.target_sets,
            ex.target_reps
        ])?;
    }
    Ok(())
}

#[tauri::command]
pub fn create_routine(state: State<AppDb>, data: NewRoutine) -> Result<RoutineDetail, String> {
    let mut conn = state.0.lock().unwrap();
    let tx = conn.transaction().map_err(|e| e.to_string())?;
    tx.execute(
        "INSERT INTO routines (name, description) VALUES (?1, ?2)",
        params![data.name, data.description],
    )
    .map_err(|e| e.to_string())?;
    let id = tx.last_insert_rowid();
    insert_routine_exercises(&tx, id, &data).map_err(|e| e.to_string())?;
    tx.commit().map_err(|e| e.to_string())?;
    drop(conn);
    get_routine(state, id)
}

#[tauri::command]
pub fn update_routine(
    state: State<AppDb>,
    id: i64,
    data: NewRoutine,
) -> Result<RoutineDetail, String> {
    {
        let mut conn = state.0.lock().unwrap();
        let tx = conn.transaction().map_err(|e| e.to_string())?;
        tx.execute(
            "UPDATE routines SET name = ?1, description = ?2 WHERE id = ?3",
            params![data.name, data.description, id],
        )
        .map_err(|e| e.to_string())?;
        tx.execute(
            "DELETE FROM routine_exercises WHERE routine_id = ?1",
            params![id],
        )
        .map_err(|e| e.to_string())?;
        insert_routine_exercises(&tx, id, &data).map_err(|e| e.to_string())?;
        tx.commit().map_err(|e| e.to_string())?;
    }
    get_routine(state, id)
}

#[tauri::command]
pub fn delete_routine(state: State<AppDb>, id: i64) -> Result<(), String> {
    let conn = state.0.lock().unwrap();
    conn.execute("DELETE FROM routines WHERE id = ?1", params![id])
        .map_err(|e| e.to_string())?;
    Ok(())
}
