use rusqlite_migration::{Migrations, M};

/// All schema migrations, applied in order via the SQLite `user_version` pragma.
pub fn migrations() -> Migrations<'static> {
    Migrations::new(vec![M::up(
        r#"
        CREATE TABLE exercises (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            muscle_group TEXT,
            equipment TEXT,
            instructions TEXT,
            is_custom INTEGER NOT NULL DEFAULT 0,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE routines (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            description TEXT,
            created_at TEXT NOT NULL DEFAULT (datetime('now'))
        );

        CREATE TABLE routine_exercises (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            routine_id INTEGER NOT NULL REFERENCES routines(id) ON DELETE CASCADE,
            exercise_id INTEGER NOT NULL REFERENCES exercises(id),
            position INTEGER NOT NULL,
            target_sets INTEGER,
            target_reps INTEGER
        );

        CREATE TABLE workouts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            routine_id INTEGER REFERENCES routines(id),
            name TEXT,
            started_at TEXT NOT NULL,
            finished_at TEXT,
            notes TEXT
        );

        CREATE TABLE workout_sets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
            exercise_id INTEGER NOT NULL REFERENCES exercises(id),
            set_number INTEGER NOT NULL,
            reps INTEGER,
            weight REAL,
            completed INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE body_metrics (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            weight REAL,
            body_fat REAL,
            notes TEXT
        );

        CREATE INDEX idx_routine_exercises_routine ON routine_exercises(routine_id);
        CREATE INDEX idx_workout_sets_workout ON workout_sets(workout_id);
        CREATE INDEX idx_workout_sets_exercise ON workout_sets(exercise_id);
        "#,
    )])
}
