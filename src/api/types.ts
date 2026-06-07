// Mirrors the serde structs in src-tauri/src/models.rs

export interface Exercise {
  id: number;
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  instructions: string | null;
  /** How-to demonstration: an external link or an uploaded `data:` URL. */
  media_url: string | null;
  is_custom: boolean;
  created_at: string;
}

export interface NewExercise {
  name: string;
  muscle_group: string | null;
  equipment: string | null;
  instructions: string | null;
  media_url: string | null;
}

export interface Routine {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
}

export interface RoutineExercise {
  id: number;
  routine_id: number;
  exercise_id: number;
  position: number;
  target_sets: number | null;
  target_reps: number | null;
  exercise_name: string | null;
}

export interface RoutineDetail {
  routine: Routine;
  exercises: RoutineExercise[];
}

export interface NewRoutineExercise {
  exercise_id: number;
  target_sets: number | null;
  target_reps: number | null;
}

export interface NewRoutine {
  name: string;
  description: string | null;
  exercises: NewRoutineExercise[];
}

export interface Workout {
  id: number;
  routine_id: number | null;
  name: string | null;
  started_at: string;
  finished_at: string | null;
  notes: string | null;
}

export type SetType = "normal" | "warmup" | "dropset" | "failure";

export interface WorkoutSet {
  id: number;
  workout_id: number;
  exercise_id: number;
  set_number: number;
  reps: number | null;
  weight: number | null;
  completed: boolean;
  rpe: number | null;
  set_type: string;
  note: string | null;
  exercise_name: string | null;
}

export interface WorkoutDetail {
  workout: Workout;
  sets: WorkoutSet[];
}

export interface NewSet {
  exercise_id: number;
  set_number: number;
  reps: number | null;
  weight: number | null;
  rpe?: number | null;
  set_type?: string | null;
  note?: string | null;
}

export interface UpdateSet {
  reps: number | null;
  weight: number | null;
  completed: boolean;
  rpe?: number | null;
  set_type?: string | null;
  note?: string | null;
}

export interface BodyMetric {
  id: number;
  date: string;
  weight: number | null;
  body_fat: number | null;
  waist: number | null;
  hips: number | null;
  chest: number | null;
  arm: number | null;
  thigh: number | null;
  notes: string | null;
}

export interface NewBodyMetric {
  date: string;
  weight: number | null;
  body_fat: number | null;
  waist?: number | null;
  hips?: number | null;
  chest?: number | null;
  arm?: number | null;
  thigh?: number | null;
  notes: string | null;
}

export interface ExerciseProgressPoint {
  date: string;
  max_weight: number | null;
  total_volume: number;
}

export interface ExerciseRecords {
  best_weight: number | null;
  best_reps: number | null;
  best_volume: number | null;
  best_e1rm: number | null;
}

export interface PerfSet {
  set_number: number;
  reps: number | null;
  weight: number | null;
}

export interface LastPerformance {
  workout_id: number;
  date: string;
  sets: PerfSet[];
}

export interface MuscleVolume {
  muscle_group: string;
  volume: number;
}

/** Opaque full-database snapshot produced by `export`, consumed by `import`. */
export type BackupData = unknown;
