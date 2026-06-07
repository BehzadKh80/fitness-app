// HTTP/REST transport — used when running as a plain web app.
// Endpoints mirror the contract documented in CLAUDE.md; request bodies reuse the
// same camelCase JSON shapes the Tauri commands already accept.
import { http } from "./http";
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
  list: () => http<Exercise[]>("GET", "/exercises"),
  get: (id) => http<Exercise>("GET", `/exercises/${id}`),
  create: (data) => http<Exercise>("POST", "/exercises", data),
  update: (id, data) => http<Exercise>("PUT", `/exercises/${id}`, data),
  remove: (id) => http<void>("DELETE", `/exercises/${id}`),
};

// ---------- Routines ----------
export const routinesApi: RoutinesApi = {
  list: () => http<Routine[]>("GET", "/routines"),
  get: (id) => http<RoutineDetail>("GET", `/routines/${id}`),
  create: (data) => http<RoutineDetail>("POST", "/routines", data),
  update: (id, data) => http<RoutineDetail>("PUT", `/routines/${id}`, data),
  remove: (id) => http<void>("DELETE", `/routines/${id}`),
};

// ---------- Workouts ----------
export const workoutsApi: WorkoutsApi = {
  list: () => http<Workout[]>("GET", "/workouts"),
  get: (id) => http<WorkoutDetail>("GET", `/workouts/${id}`),
  start: (args) => http<WorkoutDetail>("POST", "/workouts", args),
  addSet: (workoutId, data) =>
    http<WorkoutSet>("POST", `/workouts/${workoutId}/sets`, data),
  updateSet: (id, data) => http<void>("PUT", `/sets/${id}`, data),
  deleteSet: (id) => http<void>("DELETE", `/sets/${id}`),
  finish: (id, finishedAt, notes) =>
    http<void>("POST", `/workouts/${id}/finish`, { finishedAt, notes }),
  remove: (id) => http<void>("DELETE", `/workouts/${id}`),
};

// ---------- Metrics ----------
export const metricsApi: MetricsApi = {
  list: () => http<BodyMetric[]>("GET", "/body-metrics"),
  add: (data) => http<BodyMetric>("POST", "/body-metrics", data),
  remove: (id) => http<void>("DELETE", `/body-metrics/${id}`),
  exerciseProgress: (exerciseId) =>
    http<ExerciseProgressPoint[]>("GET", `/exercises/${exerciseId}/progress`),
  exerciseRecords: (exerciseId) =>
    http<ExerciseRecords>("GET", `/exercises/${exerciseId}/records`),
  exerciseLastPerformance: (exerciseId, beforeWorkoutId) =>
    http<LastPerformance | null>(
      "GET",
      `/exercises/${exerciseId}/last-performance${
        beforeWorkoutId != null ? `?before=${beforeWorkoutId}` : ""
      }`,
    ),
  muscleVolume: (days) =>
    http<MuscleVolume[]>("GET", `/muscle-volume?days=${days}`),
};

// ---------- Backup ----------
export const backupApi: BackupApi = {
  export: () => http<BackupData>("GET", "/export"),
  import: (payload) => http<void>("POST", "/import", payload),
};
