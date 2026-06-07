use rusqlite::types::Value as SqlValue;
use serde_json::{Map, Value as Json};
use tauri::State;

use crate::db::AppDb;

/// Tables dumped/restored, in foreign-key-safe insertion order. Restore deletes in
/// the reverse of this order so child rows go before their parents.
const TABLES: &[&str] = &[
    "exercises",
    "routines",
    "routine_exercises",
    "workouts",
    "workout_sets",
    "body_metrics",
];

fn sql_to_json(v: SqlValue) -> Json {
    match v {
        SqlValue::Null => Json::Null,
        SqlValue::Integer(i) => Json::from(i),
        SqlValue::Real(f) => Json::from(f),
        SqlValue::Text(s) => Json::from(s),
        // No BLOB columns exist in this schema; represent defensively as null.
        SqlValue::Blob(_) => Json::Null,
    }
}

fn json_to_sql(v: &Json) -> SqlValue {
    match v {
        Json::Null => SqlValue::Null,
        Json::Bool(b) => SqlValue::Integer(*b as i64),
        Json::Number(n) => {
            if let Some(i) = n.as_i64() {
                SqlValue::Integer(i)
            } else {
                SqlValue::Real(n.as_f64().unwrap_or(0.0))
            }
        }
        Json::String(s) => SqlValue::Text(s.clone()),
        // Arrays/objects shouldn't appear in a flat row; store their text form.
        other => SqlValue::Text(other.to_string()),
    }
}

/// Serialize the entire database to a JSON object: `{ version, tables: { name: [rows] } }`.
#[tauri::command]
pub fn export_data(state: State<AppDb>) -> Result<Json, String> {
    let conn = state.0.lock().unwrap();
    let mut tables = Map::new();

    for &table in TABLES {
        let mut stmt = conn
            .prepare(&format!("SELECT * FROM {table}"))
            .map_err(|e| e.to_string())?;
        let cols: Vec<String> = stmt.column_names().iter().map(|s| s.to_string()).collect();
        let n = cols.len();
        let rows = stmt
            .query_map([], |row| {
                let mut obj = Map::new();
                for (i, name) in cols.iter().enumerate() {
                    obj.insert(name.clone(), sql_to_json(row.get::<_, SqlValue>(i)?));
                }
                Ok(Json::Object(obj))
            })
            .map_err(|e| e.to_string())?;
        let list = rows
            .collect::<rusqlite::Result<Vec<_>>>()
            .map_err(|e| e.to_string())?;
        let _ = n;
        tables.insert(table.to_string(), Json::Array(list));
    }

    let mut root = Map::new();
    root.insert("version".to_string(), Json::from(1));
    root.insert("tables".to_string(), Json::Object(tables));
    Ok(Json::Object(root))
}

/// Replace all data with the contents of a previously exported JSON object.
/// Runs in a single transaction with foreign keys deferred, so a malformed
/// payload leaves the existing database untouched.
#[tauri::command]
pub fn import_data(state: State<AppDb>, payload: Json) -> Result<(), String> {
    let tables = payload
        .get("tables")
        .and_then(Json::as_object)
        .ok_or("Invalid backup: missing `tables`.")?;

    let mut conn = state.0.lock().unwrap();
    conn.pragma_update(None, "foreign_keys", "OFF")
        .map_err(|e| e.to_string())?;
    let tx = conn.transaction().map_err(|e| e.to_string())?;

    // Clear child-first.
    for &table in TABLES.iter().rev() {
        tx.execute(&format!("DELETE FROM {table}"), [])
            .map_err(|e| e.to_string())?;
    }

    // Insert parent-first.
    for &table in TABLES {
        let Some(rows) = tables.get(table).and_then(Json::as_array) else {
            continue;
        };
        for row in rows {
            let obj = row
                .as_object()
                .ok_or("Invalid backup: row is not an object.")?;
            let cols: Vec<&String> = obj.keys().collect();
            if cols.is_empty() {
                continue;
            }
            let placeholders = (1..=cols.len())
                .map(|i| format!("?{i}"))
                .collect::<Vec<_>>()
                .join(", ");
            let col_list = cols
                .iter()
                .map(|c| c.as_str())
                .collect::<Vec<_>>()
                .join(", ");
            let values: Vec<SqlValue> = cols.iter().map(|c| json_to_sql(&obj[*c])).collect();
            tx.execute(
                &format!("INSERT INTO {table} ({col_list}) VALUES ({placeholders})"),
                rusqlite::params_from_iter(values),
            )
            .map_err(|e| e.to_string())?;
        }
    }

    tx.commit().map_err(|e| e.to_string())?;
    conn.pragma_update(None, "foreign_keys", "ON")
        .map_err(|e| e.to_string())?;
    Ok(())
}
