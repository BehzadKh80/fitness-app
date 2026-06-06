use serde::{Deserialize, Serialize};

// ---------- Exercises ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Exercise {
    pub id: i64,
    pub name: String,
    pub muscle_group: Option<String>,
    pub equipment: Option<String>,
    pub instructions: Option<String>,
    pub is_custom: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewExercise {
    pub name: String,
    pub muscle_group: Option<String>,
    pub equipment: Option<String>,
    pub instructions: Option<String>,
}

// ---------- Routines ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Routine {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoutineExercise {
    pub id: i64,
    pub routine_id: i64,
    pub exercise_id: i64,
    pub position: i64,
    pub target_sets: Option<i64>,
    pub target_reps: Option<i64>,
    /// Joined from the exercises table for display convenience.
    pub exercise_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RoutineDetail {
    pub routine: Routine,
    pub exercises: Vec<RoutineExercise>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewRoutineExercise {
    pub exercise_id: i64,
    pub target_sets: Option<i64>,
    pub target_reps: Option<i64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewRoutine {
    pub name: String,
    pub description: Option<String>,
    pub exercises: Vec<NewRoutineExercise>,
}

// ---------- Workouts ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Workout {
    pub id: i64,
    pub routine_id: Option<i64>,
    pub name: Option<String>,
    pub started_at: String,
    pub finished_at: Option<String>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkoutSet {
    pub id: i64,
    pub workout_id: i64,
    pub exercise_id: i64,
    pub set_number: i64,
    pub reps: Option<i64>,
    pub weight: Option<f64>,
    pub completed: bool,
    /// Joined from the exercises table for display convenience.
    pub exercise_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct WorkoutDetail {
    pub workout: Workout,
    pub sets: Vec<WorkoutSet>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewSet {
    pub exercise_id: i64,
    pub set_number: i64,
    pub reps: Option<i64>,
    pub weight: Option<f64>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateSet {
    pub reps: Option<i64>,
    pub weight: Option<f64>,
    pub completed: bool,
}

// ---------- Body metrics ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BodyMetric {
    pub id: i64,
    pub date: String,
    pub weight: Option<f64>,
    pub body_fat: Option<f64>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewBodyMetric {
    pub date: String,
    pub weight: Option<f64>,
    pub body_fat: Option<f64>,
    pub notes: Option<String>,
}

// ---------- Progress ----------

/// One session's aggregate for a given exercise, for charting.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExerciseProgressPoint {
    pub date: String,
    pub max_weight: Option<f64>,
    pub total_volume: f64,
}
