use rusqlite::Connection;

/// (name, muscle_group, equipment)
const EXERCISES: &[(&str, &str, &str)] = &[
    // Chest
    ("Barbell Bench Press", "Chest", "Barbell"),
    ("Incline Dumbbell Press", "Chest", "Dumbbell"),
    ("Push-up", "Chest", "Bodyweight"),
    ("Cable Chest Fly", "Chest", "Cable"),
    // Back
    ("Deadlift", "Back", "Barbell"),
    ("Pull-up", "Back", "Bodyweight"),
    ("Bent-over Barbell Row", "Back", "Barbell"),
    ("Lat Pulldown", "Back", "Cable"),
    ("Seated Cable Row", "Back", "Cable"),
    // Legs
    ("Barbell Back Squat", "Legs", "Barbell"),
    ("Leg Press", "Legs", "Machine"),
    ("Romanian Deadlift", "Legs", "Barbell"),
    ("Walking Lunge", "Legs", "Dumbbell"),
    ("Leg Curl", "Legs", "Machine"),
    ("Leg Extension", "Legs", "Machine"),
    ("Standing Calf Raise", "Legs", "Machine"),
    // Shoulders
    ("Overhead Press", "Shoulders", "Barbell"),
    ("Dumbbell Lateral Raise", "Shoulders", "Dumbbell"),
    ("Face Pull", "Shoulders", "Cable"),
    ("Arnold Press", "Shoulders", "Dumbbell"),
    // Arms
    ("Barbell Curl", "Arms", "Barbell"),
    ("Dumbbell Hammer Curl", "Arms", "Dumbbell"),
    ("Triceps Pushdown", "Arms", "Cable"),
    ("Skullcrusher", "Arms", "Barbell"),
    ("Dumbbell Bicep Curl", "Arms", "Dumbbell"),
    // Core
    ("Plank", "Core", "Bodyweight"),
    ("Hanging Leg Raise", "Core", "Bodyweight"),
    ("Cable Crunch", "Core", "Cable"),
    ("Russian Twist", "Core", "Bodyweight"),
    // Cardio
    ("Running", "Cardio", "None"),
    ("Cycling", "Cardio", "Machine"),
    ("Rowing", "Cardio", "Machine"),
];

/// Inserts the default exercise library if the table is currently empty.
pub fn seed_exercises(conn: &Connection) -> rusqlite::Result<()> {
    let count: i64 = conn.query_row("SELECT COUNT(*) FROM exercises", [], |r| r.get(0))?;
    if count > 0 {
        return Ok(());
    }

    let mut stmt = conn.prepare(
        "INSERT INTO exercises (name, muscle_group, equipment, is_custom) VALUES (?1, ?2, ?3, 0)",
    )?;
    for (name, muscle, equipment) in EXERCISES {
        stmt.execute(rusqlite::params![name, muscle, equipment])?;
    }
    Ok(())
}
