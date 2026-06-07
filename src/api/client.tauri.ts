// Tauri IPC transport — used when running inside the desktop app.
import { invoke } from "@tauri-apps/api/core";
import type {
  BackupApi,
  ExercisesApi,
  MetricsApi,
  RoutinesApi,
  WorkoutsApi,
} from "./contracts";
import type {
  BackupData,
  Exercise,
  ExerciseProgressPoint,
  ExerciseRecords,
  LastPerformance,
  MuscleVolume,
  BodyMetric,
  Routine,
  RoutineDetail,
  Workout,
  WorkoutDetail,
  WorkoutSet,
} from "./types";

// ---------- Exercises ----------
export const exercisesApi: ExercisesApi = {
  list: () => invoke<Exercise[]>("list_exercises"),
  get: (id) => invoke<Exercise>("get_exercise", { id }),
  create: (data) => invoke<Exercise>("create_exercise", { data }),
  update: (id, data) => invoke<Exercise>("update_exercise", { id, data }),
  remove: (id) => invoke<void>("delete_exercise", { id }),
};

// ---------- Routines ----------
export const routinesApi: RoutinesApi = {
  list: () => invoke<Routine[]>("list_routines"),
  get: (id) => invoke<RoutineDetail>("get_routine", { id }),
  create: (data) => invoke<RoutineDetail>("create_routine", { data }),
  update: (id, data) => invoke<RoutineDetail>("update_routine", { id, data }),
  remove: (id) => invoke<void>("delete_routine", { id }),
};

// ---------- Workouts ----------
export const workoutsApi: WorkoutsApi = {
  list: () => invoke<Workout[]>("list_workouts"),
  get: (id) => invoke<WorkoutDetail>("get_workout", { id }),
  start: (args) => invoke<WorkoutDetail>("start_workout", args),
  addSet: (workoutId, data) => invoke<WorkoutSet>("add_set", { workoutId, data }),
  updateSet: (id, data) => invoke<void>("update_set", { id, data }),
  deleteSet: (id) => invoke<void>("delete_set", { id }),
  finish: (id, finishedAt, notes) =>
    invoke<void>("finish_workout", { id, finishedAt, notes }),
  remove: (id) => invoke<void>("delete_workout", { id }),
};

// ---------- Metrics ----------
export const metricsApi: MetricsApi = {
  list: () => invoke<BodyMetric[]>("list_body_metrics"),
  add: (data) => invoke<BodyMetric>("add_body_metric", { data }),
  remove: (id) => invoke<void>("delete_body_metric", { id }),
  exerciseProgress: (exerciseId) =>
    invoke<ExerciseProgressPoint[]>("exercise_progress", { exerciseId }),
  exerciseRecords: (exerciseId) =>
    invoke<ExerciseRecords>("exercise_records", { exerciseId }),
  exerciseLastPerformance: (exerciseId, beforeWorkoutId) =>
    invoke<LastPerformance | null>("exercise_last_performance", {
      exerciseId,
      beforeWorkoutId,
    }),
  muscleVolume: (days) => invoke<MuscleVolume[]>("muscle_volume", { days }),
};

// ---------- Backup ----------
export const backupApi: BackupApi = {
  export: () => invoke<BackupData>("export_data"),
  import: (payload) => invoke<void>("import_data", { payload }),
};
