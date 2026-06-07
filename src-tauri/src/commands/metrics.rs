use rusqlite::params;
use tauri::State;

use crate::db::AppDb;
use crate::models::{
    BodyMetric, ExerciseProgressPoint, ExerciseRecords, LastPerformance, MuscleVolume,
    NewBodyMetric, PerfSet,
};

const METRIC_COLS: &str =
    "id, date, weight, body_fat, waist, hips, chest, arm, thigh, notes";

fn row_to_metric(row: &rusqlite::Row) -> rusqlite::Result<BodyMetric> {
    Ok(BodyMetric {
        id: row.get(0)?,
        date: row.get(1)?,
        weight: row.get(2)?,
        body_fat: row.get(3)?,
        waist: row.get(4)?,
        hips: row.get(5)?,
        chest: row.get(6)?,
        arm: row.get(7)?,
        thigh: row.get(8)?,
        notes: row.get(9)?,
    })
}

#[tauri::command]
pub fn list_body_metrics(state: State<AppDb>) -> Result<Vec<BodyMetric>, String> {
    let conn = state.0.lock().unwrap();
    let mut stmt = conn
        .prepare(&format!("SELECT {METRIC_COLS} FROM body_metrics ORDER BY date"))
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
        "INSERT INTO body_metrics
            (date, weight, body_fat, waist, hips, chest, arm, thigh, notes)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            data.date,
            data.weight,
            data.body_fat,
            data.waist,
            data.hips,
            data.chest,
            data.arm,
            data.thigh,
            data.notes
        ],
    )
    .map_err(|e| e.to_string())?;
    let id = conn.last_insert_rowid();
    conn.query_row(
        &format!("SELECT {METRIC_COLS} FROM body_metrics WHERE id = ?1"),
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

/// All-time bests for an exercise across completed sets (PRs + estimated 1RM
/// via the Epley formula: weight * (1 + reps/30)).
#[tauri::command]
pub fn exercise_records(
    state: State<AppDb>,
    exercise_id: i64,
) -> Result<ExerciseRecords, String> {
    let conn = state.0.lock().unwrap();
    conn.query_row(
        "SELECT MAX(weight),
                MAX(reps),
                MAX(COALESCE(reps, 0) * COALESCE(weight, 0)),
                MAX(CASE WHEN weight IS NOT NULL AND reps IS NOT NULL
                         THEN weight * (1.0 + reps / 30.0) END)
         FROM workout_sets
         WHERE exercise_id = ?1 AND completed = 1",
        params![exercise_id],
        |row| {
            let best_volume: Option<f64> = row.get(2)?;
            Ok(ExerciseRecords {
                best_weight: row.get(0)?,
                best_reps: row.get(1)?,
                best_volume: best_volume.filter(|v| *v > 0.0),
                best_e1rm: row.get(3)?,
            })
        },
    )
    .map_err(|e| e.to_string())
}

/// The sets of the most recent *prior* session that logged this exercise, for the
/// "last time" hint shown while logging. Returns `None` if there's no history.
#[tauri::command]
pub fn exercise_last_performance(
    state: State<AppDb>,
    exercise_id: i64,
    before_workout_id: Option<i64>,
) -> Result<Option<LastPerformance>, String> {
    let conn = state.0.lock().unwrap();
    let exclude = before_workout_id.unwrap_or(-1);

    // Most recent workout (other than the current one) that has sets for this exercise.
    let found: Option<(i64, String)> = conn
        .query_row(
            "SELECT w.id, w.started_at
             FROM workouts w
             JOIN workout_sets ws ON ws.workout_id = w.id
             WHERE ws.exercise_id = ?1 AND w.id != ?2
             ORDER BY w.started_at DESC
             LIMIT 1",
            params![exercise_id, exclude],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .ok();

    let Some((workout_id, date)) = found else {
        return Ok(None);
    };

    let mut stmt = conn
        .prepare(
            "SELECT set_number, reps, weight FROM workout_sets
             WHERE workout_id = ?1 AND exercise_id = ?2
             ORDER BY set_number",
        )
        .map_err(|e| e.to_string())?;
    let sets = stmt
        .query_map(params![workout_id, exercise_id], |row| {
            Ok(PerfSet {
                set_number: row.get(0)?,
                reps: row.get(1)?,
                weight: row.get(2)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(Some(LastPerformance {
        workout_id,
        date,
        sets,
    }))
}

/// Total completed-set volume grouped by muscle group over the last `days` days
/// (0 = all time), for balance charts.
#[tauri::command]
pub fn muscle_volume(state: State<AppDb>, days: i64) -> Result<Vec<MuscleVolume>, String> {
    let conn = state.0.lock().unwrap();
    let since = if days > 0 {
        format!("-{days} days")
    } else {
        "-100 years".to_string()
    };
    let mut stmt = conn
        .prepare(
            "SELECT COALESCE(e.muscle_group, 'Other') AS mg,
                    COALESCE(SUM(COALESCE(ws.reps, 0) * COALESCE(ws.weight, 0)), 0) AS vol
             FROM workout_sets ws
             JOIN exercises e ON e.id = ws.exercise_id
             JOIN workouts w ON w.id = ws.workout_id
             WHERE ws.completed = 1 AND w.started_at >= datetime('now', ?1)
             GROUP BY mg
             HAVING vol > 0
             ORDER BY vol DESC",
        )
        .map_err(|e| e.to_string())?;
    let rows = stmt
        .query_map(params![since], |row| {
            Ok(MuscleVolume {
                muscle_group: row.get(0)?,
                volume: row.get(1)?,
            })
        })
        .map_err(|e| e.to_string())?;
    rows.collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())
}
