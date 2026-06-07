use serde::{Deserialize, Serialize};

// ---------- Exercises ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Exercise {
    pub id: i64,
    pub name: String,
    pub muscle_group: Option<String>,
    pub equipment: Option<String>,
    pub instructions: Option<String>,
    /// How-to demonstration: an external link or an uploaded `data:` URL.
    pub media_url: Option<String>,
    pub is_custom: bool,
    pub created_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewExercise {
    pub name: String,
    pub muscle_group: Option<String>,
    pub equipment: Option<String>,
    pub instructions: Option<String>,
    pub media_url: Option<String>,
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
    /// Rate of perceived exertion (e.g. 6.0–10.0).
    pub rpe: Option<f64>,
    /// One of: normal, warmup, dropset, failure.
    pub set_type: String,
    pub note: Option<String>,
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
    #[serde(default)]
    pub rpe: Option<f64>,
    #[serde(default)]
    pub set_type: Option<String>,
    #[serde(default)]
    pub note: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateSet {
    pub reps: Option<i64>,
    pub weight: Option<f64>,
    pub completed: bool,
    #[serde(default)]
    pub rpe: Option<f64>,
    #[serde(default)]
    pub set_type: Option<String>,
    #[serde(default)]
    pub note: Option<String>,
}

/// One exercise's all-time bests, computed from completed sets.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ExerciseRecords {
    pub best_weight: Option<f64>,
    pub best_reps: Option<i64>,
    pub best_volume: Option<f64>,
    /// Best estimated one-rep max (Epley) across all completed sets.
    pub best_e1rm: Option<f64>,
}

/// A single set from a previous session, for the "last time" hint.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PerfSet {
    pub set_number: i64,
    pub reps: Option<i64>,
    pub weight: Option<f64>,
}

/// The most recent prior session that logged a given exercise.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LastPerformance {
    pub workout_id: i64,
    pub date: String,
    pub sets: Vec<PerfSet>,
}

/// Total completed-set volume grouped by muscle group, for balance charts.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MuscleVolume {
    pub muscle_group: String,
    pub volume: f64,
}

// ---------- Body metrics ----------

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BodyMetric {
    pub id: i64,
    pub date: String,
    pub weight: Option<f64>,
    pub body_fat: Option<f64>,
    pub waist: Option<f64>,
    pub hips: Option<f64>,
    pub chest: Option<f64>,
    pub arm: Option<f64>,
    pub thigh: Option<f64>,
    pub notes: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NewBodyMetric {
    pub date: String,
    pub weight: Option<f64>,
    pub body_fat: Option<f64>,
    #[serde(default)]
    pub waist: Option<f64>,
    #[serde(default)]
    pub hips: Option<f64>,
    #[serde(default)]
    pub chest: Option<f64>,
    #[serde(default)]
    pub arm: Option<f64>,
    #[serde(default)]
    pub thigh: Option<f64>,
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
