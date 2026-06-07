use std::sync::Arc;

use axum::extract::{Path, Query, State};
use axum::http::StatusCode;
use axum::Json;
use rusqlite::{params, params_from_iter, types::Value as SqlValue, Connection};
use serde::Deserialize;
use serde_json::{Map, Value as JsonValue};

use crate::error::AppError;
use crate::models::*;
use crate::AppState;

type St = State<Arc<AppState>>;
type Res<T> = Result<Json<T>, AppError>;

// ---------- Exercises ----------

const EXERCISE_COLS: &str =
    "id, name, muscle_group, equipment, instructions, is_custom, created_at, media_url";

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

fn load_exercise(conn: &Connection, id: i64) -> Result<Exercise, AppError> {
    Ok(conn.query_row(
        &format!("SELECT {EXERCISE_COLS} FROM exercises WHERE id = ?1"),
        params![id],
        row_to_exercise,
    )?)
}

pub async fn list_exercises(State(state): St) -> Res<Vec<Exercise>> {
    let conn = state.db.lock().unwrap();
    let mut stmt =
        conn.prepare(&format!("SELECT {EXERCISE_COLS} FROM exercises ORDER BY name COLLATE NOCASE"))?;
    let items = stmt
        .query_map([], row_to_exercise)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(Json(items))
}

pub async fn get_exercise(State(state): St, Path(id): Path<i64>) -> Res<Exercise> {
    let conn = state.db.lock().unwrap();
    Ok(Json(load_exercise(&conn, id)?))
}

pub async fn create_exercise(State(state): St, Json(data): Json<NewExercise>) -> Res<Exercise> {
    let conn = state.db.lock().unwrap();
    conn.execute(
        "INSERT INTO exercises (name, muscle_group, equipment, instructions, media_url, is_custom)
         VALUES (?1, ?2, ?3, ?4, ?5, 1)",
        params![data.name, data.muscle_group, data.equipment, data.instructions, data.media_url],
    )?;
    let id = conn.last_insert_rowid();
    Ok(Json(load_exercise(&conn, id)?))
}

pub async fn update_exercise(
    State(state): St,
    Path(id): Path<i64>,
    Json(data): Json<NewExercise>,
) -> Res<Exercise> {
    let conn = state.db.lock().unwrap();
    conn.execute(
        "UPDATE exercises
         SET name = ?1, muscle_group = ?2, equipment = ?3, instructions = ?4, media_url = ?5
         WHERE id = ?6",
        params![data.name, data.muscle_group, data.equipment, data.instructions, data.media_url, id],
    )?;
    Ok(Json(load_exercise(&conn, id)?))
}

pub async fn delete_exercise(State(state): St, Path(id): Path<i64>) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    conn.execute("DELETE FROM exercises WHERE id = ?1", params![id])?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- Routines ----------

const ROUTINE_COLS: &str = "id, name, description, created_at";

fn load_routine_detail(conn: &Connection, id: i64) -> Result<RoutineDetail, AppError> {
    let routine = conn.query_row(
        &format!("SELECT {ROUTINE_COLS} FROM routines WHERE id = ?1"),
        params![id],
        |row| {
            Ok(Routine {
                id: row.get(0)?,
                name: row.get(1)?,
                description: row.get(2)?,
                created_at: row.get(3)?,
            })
        },
    )?;
    let mut stmt = conn.prepare(
        "SELECT re.id, re.routine_id, re.exercise_id, re.position, re.target_sets,
                re.target_reps, e.name
         FROM routine_exercises re JOIN exercises e ON e.id = re.exercise_id
         WHERE re.routine_id = ?1 ORDER BY re.position",
    )?;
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
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(RoutineDetail { routine, exercises })
}

fn insert_routine_exercises(
    conn: &Connection,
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

pub async fn list_routines(State(state): St) -> Res<Vec<Routine>> {
    let conn = state.db.lock().unwrap();
    let mut stmt =
        conn.prepare(&format!("SELECT {ROUTINE_COLS} FROM routines ORDER BY created_at DESC"))?;
    let items = stmt
        .query_map([], |row| {
            Ok(Routine {
                id: row.get(0)?,
                name: row.get(1)?,
                description: row.get(2)?,
                created_at: row.get(3)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(Json(items))
}

pub async fn get_routine(State(state): St, Path(id): Path<i64>) -> Res<RoutineDetail> {
    let conn = state.db.lock().unwrap();
    Ok(Json(load_routine_detail(&conn, id)?))
}

pub async fn create_routine(State(state): St, Json(data): Json<NewRoutine>) -> Res<RoutineDetail> {
    let mut conn = state.db.lock().unwrap();
    let tx = conn.transaction()?;
    tx.execute(
        "INSERT INTO routines (name, description) VALUES (?1, ?2)",
        params![data.name, data.description],
    )?;
    let id = tx.last_insert_rowid();
    insert_routine_exercises(&tx, id, &data)?;
    tx.commit()?;
    Ok(Json(load_routine_detail(&conn, id)?))
}

pub async fn update_routine(
    State(state): St,
    Path(id): Path<i64>,
    Json(data): Json<NewRoutine>,
) -> Res<RoutineDetail> {
    let mut conn = state.db.lock().unwrap();
    let tx = conn.transaction()?;
    tx.execute(
        "UPDATE routines SET name = ?1, description = ?2 WHERE id = ?3",
        params![data.name, data.description, id],
    )?;
    tx.execute("DELETE FROM routine_exercises WHERE routine_id = ?1", params![id])?;
    insert_routine_exercises(&tx, id, &data)?;
    tx.commit()?;
    Ok(Json(load_routine_detail(&conn, id)?))
}

pub async fn delete_routine(State(state): St, Path(id): Path<i64>) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    conn.execute("DELETE FROM routines WHERE id = ?1", params![id])?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- Workouts ----------

const WORKOUT_COLS: &str = "id, routine_id, name, started_at, finished_at, notes";
const SET_COLS: &str = "ws.id, ws.workout_id, ws.exercise_id, ws.set_number, ws.reps,
        ws.weight, ws.completed, ws.rpe, ws.set_type, ws.note, e.name";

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

fn load_workout_detail(conn: &Connection, id: i64) -> Result<WorkoutDetail, AppError> {
    let workout = conn.query_row(
        &format!("SELECT {WORKOUT_COLS} FROM workouts WHERE id = ?1"),
        params![id],
        row_to_workout,
    )?;
    let mut stmt = conn.prepare(&format!(
        "SELECT {SET_COLS} FROM workout_sets ws JOIN exercises e ON e.id = ws.exercise_id
         WHERE ws.workout_id = ?1 ORDER BY ws.exercise_id, ws.set_number"
    ))?;
    let sets = stmt
        .query_map(params![id], row_to_set)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(WorkoutDetail { workout, sets })
}

pub async fn list_workouts(State(state): St) -> Res<Vec<Workout>> {
    let conn = state.db.lock().unwrap();
    let mut stmt =
        conn.prepare(&format!("SELECT {WORKOUT_COLS} FROM workouts ORDER BY started_at DESC"))?;
    let items = stmt
        .query_map([], row_to_workout)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(Json(items))
}

pub async fn get_workout(State(state): St, Path(id): Path<i64>) -> Res<WorkoutDetail> {
    let conn = state.db.lock().unwrap();
    Ok(Json(load_workout_detail(&conn, id)?))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StartBody {
    name: Option<String>,
    routine_id: Option<i64>,
    started_at: String,
}

pub async fn start_workout(State(state): St, Json(body): Json<StartBody>) -> Res<WorkoutDetail> {
    let mut conn = state.db.lock().unwrap();
    let tx = conn.transaction()?;
    tx.execute(
        "INSERT INTO workouts (routine_id, name, started_at) VALUES (?1, ?2, ?3)",
        params![body.routine_id, body.name, body.started_at],
    )?;
    let id = tx.last_insert_rowid();
    if let Some(rid) = body.routine_id {
        let plan: Vec<(i64, i64)> = {
            let mut stmt = tx.prepare(
                "SELECT exercise_id, COALESCE(target_sets, 1)
                 FROM routine_exercises WHERE routine_id = ?1 ORDER BY position",
            )?;
            let rows = stmt
                .query_map(params![rid], |row| Ok((row.get(0)?, row.get(1)?)))?
                .collect::<rusqlite::Result<Vec<_>>>()?;
            rows
        };
        let mut ins = tx.prepare(
            "INSERT INTO workout_sets (workout_id, exercise_id, set_number, completed)
             VALUES (?1, ?2, ?3, 0)",
        )?;
        for (exercise_id, target_sets) in plan {
            for set_number in 1..=target_sets.max(1) {
                ins.execute(params![id, exercise_id, set_number])?;
            }
        }
    }
    tx.commit()?;
    Ok(Json(load_workout_detail(&conn, id)?))
}

pub async fn add_set(
    State(state): St,
    Path(workout_id): Path<i64>,
    Json(data): Json<NewSet>,
) -> Res<WorkoutSet> {
    let conn = state.db.lock().unwrap();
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
    )?;
    let id = conn.last_insert_rowid();
    let set = conn.query_row(
        &format!(
            "SELECT {SET_COLS} FROM workout_sets ws
             JOIN exercises e ON e.id = ws.exercise_id WHERE ws.id = ?1"
        ),
        params![id],
        row_to_set,
    )?;
    Ok(Json(set))
}

pub async fn update_set(
    State(state): St,
    Path(id): Path<i64>,
    Json(data): Json<UpdateSet>,
) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    let set_type = data.set_type.unwrap_or_else(|| "normal".to_string());
    conn.execute(
        "UPDATE workout_sets
         SET reps = ?1, weight = ?2, completed = ?3, rpe = ?4, set_type = ?5, note = ?6
         WHERE id = ?7",
        params![data.reps, data.weight, data.completed as i64, data.rpe, set_type, data.note, id],
    )?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn delete_set(State(state): St, Path(id): Path<i64>) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    conn.execute("DELETE FROM workout_sets WHERE id = ?1", params![id])?;
    Ok(StatusCode::NO_CONTENT)
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct FinishBody {
    finished_at: String,
    notes: Option<String>,
}

pub async fn finish_workout(
    State(state): St,
    Path(id): Path<i64>,
    Json(body): Json<FinishBody>,
) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    conn.execute(
        "UPDATE workouts SET finished_at = ?1, notes = ?2 WHERE id = ?3",
        params![body.finished_at, body.notes, id],
    )?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn delete_workout(State(state): St, Path(id): Path<i64>) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    conn.execute("DELETE FROM workouts WHERE id = ?1", params![id])?;
    Ok(StatusCode::NO_CONTENT)
}

// ---------- Metrics ----------

const METRIC_COLS: &str = "id, date, weight, body_fat, waist, hips, chest, arm, thigh, notes";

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

pub async fn list_body_metrics(State(state): St) -> Res<Vec<BodyMetric>> {
    let conn = state.db.lock().unwrap();
    let mut stmt = conn.prepare(&format!("SELECT {METRIC_COLS} FROM body_metrics ORDER BY date"))?;
    let items = stmt
        .query_map([], row_to_metric)?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(Json(items))
}

pub async fn add_body_metric(State(state): St, Json(data): Json<NewBodyMetric>) -> Res<BodyMetric> {
    let conn = state.db.lock().unwrap();
    conn.execute(
        "INSERT INTO body_metrics
            (date, weight, body_fat, waist, hips, chest, arm, thigh, notes)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            data.date, data.weight, data.body_fat, data.waist, data.hips, data.chest, data.arm,
            data.thigh, data.notes
        ],
    )?;
    let id = conn.last_insert_rowid();
    let metric = conn.query_row(
        &format!("SELECT {METRIC_COLS} FROM body_metrics WHERE id = ?1"),
        params![id],
        row_to_metric,
    )?;
    Ok(Json(metric))
}

pub async fn delete_body_metric(
    State(state): St,
    Path(id): Path<i64>,
) -> Result<StatusCode, AppError> {
    let conn = state.db.lock().unwrap();
    conn.execute("DELETE FROM body_metrics WHERE id = ?1", params![id])?;
    Ok(StatusCode::NO_CONTENT)
}

pub async fn exercise_progress(
    State(state): St,
    Path(id): Path<i64>,
) -> Res<Vec<ExerciseProgressPoint>> {
    let conn = state.db.lock().unwrap();
    let mut stmt = conn.prepare(
        "SELECT date(w.started_at) AS d,
                MAX(ws.weight) AS max_weight,
                COALESCE(SUM(COALESCE(ws.reps, 0) * COALESCE(ws.weight, 0)), 0) AS volume
         FROM workout_sets ws JOIN workouts w ON w.id = ws.workout_id
         WHERE ws.exercise_id = ?1 AND ws.completed = 1
         GROUP BY d ORDER BY d",
    )?;
    let items = stmt
        .query_map(params![id], |row| {
            Ok(ExerciseProgressPoint {
                date: row.get(0)?,
                max_weight: row.get(1)?,
                total_volume: row.get(2)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(Json(items))
}

pub async fn exercise_records(State(state): St, Path(id): Path<i64>) -> Res<ExerciseRecords> {
    let conn = state.db.lock().unwrap();
    let rec = conn.query_row(
        "SELECT MAX(weight), MAX(reps),
                MAX(COALESCE(reps, 0) * COALESCE(weight, 0)),
                MAX(CASE WHEN weight IS NOT NULL AND reps IS NOT NULL
                         THEN weight * (1.0 + reps / 30.0) END)
         FROM workout_sets WHERE exercise_id = ?1 AND completed = 1",
        params![id],
        |row| {
            let best_volume: Option<f64> = row.get(2)?;
            Ok(ExerciseRecords {
                best_weight: row.get(0)?,
                best_reps: row.get(1)?,
                best_volume: best_volume.filter(|v| *v > 0.0),
                best_e1rm: row.get(3)?,
            })
        },
    )?;
    Ok(Json(rec))
}

#[derive(Deserialize)]
pub struct BeforeQuery {
    #[serde(default)]
    before: Option<i64>,
}

pub async fn exercise_last_performance(
    State(state): St,
    Path(id): Path<i64>,
    Query(q): Query<BeforeQuery>,
) -> Res<Option<LastPerformance>> {
    let conn = state.db.lock().unwrap();
    let exclude = q.before.unwrap_or(-1);
    let found: Option<(i64, String)> = conn
        .query_row(
            "SELECT w.id, w.started_at FROM workouts w
             JOIN workout_sets ws ON ws.workout_id = w.id
             WHERE ws.exercise_id = ?1 AND w.id != ?2
             ORDER BY w.started_at DESC LIMIT 1",
            params![id, exclude],
            |row| Ok((row.get(0)?, row.get(1)?)),
        )
        .ok();

    let Some((workout_id, date)) = found else {
        return Ok(Json(None));
    };

    let mut stmt = conn.prepare(
        "SELECT set_number, reps, weight FROM workout_sets
         WHERE workout_id = ?1 AND exercise_id = ?2 ORDER BY set_number",
    )?;
    let sets = stmt
        .query_map(params![workout_id, id], |row| {
            Ok(PerfSet {
                set_number: row.get(0)?,
                reps: row.get(1)?,
                weight: row.get(2)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;

    Ok(Json(Some(LastPerformance {
        workout_id,
        date,
        sets,
    })))
}

#[derive(Deserialize)]
pub struct DaysQuery {
    #[serde(default)]
    days: i64,
}

pub async fn muscle_volume(State(state): St, Query(q): Query<DaysQuery>) -> Res<Vec<MuscleVolume>> {
    let conn = state.db.lock().unwrap();
    let since = if q.days > 0 {
        format!("-{} days", q.days)
    } else {
        "-100 years".to_string()
    };
    let mut stmt = conn.prepare(
        "SELECT COALESCE(e.muscle_group, 'Other') AS mg,
                COALESCE(SUM(COALESCE(ws.reps, 0) * COALESCE(ws.weight, 0)), 0) AS vol
         FROM workout_sets ws
         JOIN exercises e ON e.id = ws.exercise_id
         JOIN workouts w ON w.id = ws.workout_id
         WHERE ws.completed = 1 AND w.started_at >= datetime('now', ?1)
         GROUP BY mg HAVING vol > 0 ORDER BY vol DESC",
    )?;
    let items = stmt
        .query_map(params![since], |row| {
            Ok(MuscleVolume {
                muscle_group: row.get(0)?,
                volume: row.get(1)?,
            })
        })?
        .collect::<rusqlite::Result<Vec<_>>>()?;
    Ok(Json(items))
}

// ---------- Backup ----------

const TABLES: &[&str] = &[
    "exercises",
    "routines",
    "routine_exercises",
    "workouts",
    "workout_sets",
    "body_metrics",
];

fn sql_to_json(v: SqlValue) -> JsonValue {
    match v {
        SqlValue::Null => JsonValue::Null,
        SqlValue::Integer(i) => JsonValue::from(i),
        SqlValue::Real(f) => JsonValue::from(f),
        SqlValue::Text(s) => JsonValue::from(s),
        SqlValue::Blob(_) => JsonValue::Null,
    }
}

fn json_to_sql(v: &JsonValue) -> SqlValue {
    match v {
        JsonValue::Null => SqlValue::Null,
        JsonValue::Bool(b) => SqlValue::Integer(*b as i64),
        JsonValue::Number(n) => {
            if let Some(i) = n.as_i64() {
                SqlValue::Integer(i)
            } else {
                SqlValue::Real(n.as_f64().unwrap_or(0.0))
            }
        }
        JsonValue::String(s) => SqlValue::Text(s.clone()),
        other => SqlValue::Text(other.to_string()),
    }
}

pub async fn export_data(State(state): St) -> Res<JsonValue> {
    let conn = state.db.lock().unwrap();
    let mut tables = Map::new();
    for &table in TABLES {
        let mut stmt = conn.prepare(&format!("SELECT * FROM {table}"))?;
        let cols: Vec<String> = stmt.column_names().iter().map(|s| s.to_string()).collect();
        let rows = stmt
            .query_map([], |row| {
                let mut obj = Map::new();
                for (i, name) in cols.iter().enumerate() {
                    obj.insert(name.clone(), sql_to_json(row.get::<_, SqlValue>(i)?));
                }
                Ok(JsonValue::Object(obj))
            })?
            .collect::<rusqlite::Result<Vec<_>>>()?;
        tables.insert(table.to_string(), JsonValue::Array(rows));
    }
    let mut root = Map::new();
    root.insert("version".to_string(), JsonValue::from(1));
    root.insert("tables".to_string(), JsonValue::Object(tables));
    Ok(Json(JsonValue::Object(root)))
}

pub async fn import_data(
    State(state): St,
    Json(payload): Json<JsonValue>,
) -> Result<StatusCode, AppError> {
    let tables = payload
        .get("tables")
        .and_then(JsonValue::as_object)
        .ok_or_else(|| AppError::bad_request("Invalid backup: missing `tables`."))?
        .clone();

    let mut conn = state.db.lock().unwrap();
    conn.pragma_update(None, "foreign_keys", "OFF")?;
    let tx = conn.transaction()?;

    for &table in TABLES.iter().rev() {
        tx.execute(&format!("DELETE FROM {table}"), [])?;
    }
    for &table in TABLES {
        let Some(rows) = tables.get(table).and_then(JsonValue::as_array) else {
            continue;
        };
        for row in rows {
            let obj = row
                .as_object()
                .ok_or_else(|| AppError::bad_request("Invalid backup: row is not an object."))?;
            let cols: Vec<&String> = obj.keys().collect();
            if cols.is_empty() {
                continue;
            }
            let placeholders = (1..=cols.len())
                .map(|i| format!("?{i}"))
                .collect::<Vec<_>>()
                .join(", ");
            let col_list = cols.iter().map(|c| c.as_str()).collect::<Vec<_>>().join(", ");
            let values: Vec<SqlValue> = cols.iter().map(|c| json_to_sql(&obj[*c])).collect();
            tx.execute(
                &format!("INSERT INTO {table} ({col_list}) VALUES ({placeholders})"),
                params_from_iter(values),
            )?;
        }
    }
    tx.commit()?;
    conn.pragma_update(None, "foreign_keys", "ON")?;
    Ok(StatusCode::NO_CONTENT)
}
