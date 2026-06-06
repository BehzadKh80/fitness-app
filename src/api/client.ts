import { invoke } from "@tauri-apps/api/core";
import type {
  BodyMetric,
  Exercise,
  ExerciseProgressPoint,
  NewBodyMetric,
  NewExercise,
  NewRoutine,
  NewSet,
  Routine,
  RoutineDetail,
  UpdateSet,
  Workout,
  WorkoutDetail,
  WorkoutSet,
} from "./types";

// ---------- Exercises ----------
export const exercisesApi = {
  list: () => invoke<Exercise[]>("list_exercises"),
  get: (id: number) => invoke<Exercise>("get_exercise", { id }),
  create: (data: NewExercise) => invoke<Exercise>("create_exercise", { data }),
  update: (id: number, data: NewExercise) =>
    invoke<Exercise>("update_exercise", { id, data }),
  remove: (id: number) => invoke<void>("delete_exercise", { id }),
};

// ---------- Routines ----------
export const routinesApi = {
  list: () => invoke<Routine[]>("list_routines"),
  get: (id: number) => invoke<RoutineDetail>("get_routine", { id }),
  create: (data: NewRoutine) => invoke<RoutineDetail>("create_routine", { data }),
  update: (id: number, data: NewRoutine) =>
    invoke<RoutineDetail>("update_routine", { id, data }),
  remove: (id: number) => invoke<void>("delete_routine", { id }),
};

// ---------- Workouts ----------
export const workoutsApi = {
  list: () => invoke<Workout[]>("list_workouts"),
  get: (id: number) => invoke<WorkoutDetail>("get_workout", { id }),
  start: (args: {
    name: string | null;
    routineId: number | null;
    startedAt: string;
  }) => invoke<WorkoutDetail>("start_workout", args),
  addSet: (workoutId: number, data: NewSet) =>
    invoke<WorkoutSet>("add_set", { workoutId, data }),
  updateSet: (id: number, data: UpdateSet) =>
    invoke<void>("update_set", { id, data }),
  deleteSet: (id: number) => invoke<void>("delete_set", { id }),
  finish: (id: number, finishedAt: string, notes: string | null) =>
    invoke<void>("finish_workout", { id, finishedAt, notes }),
  remove: (id: number) => invoke<void>("delete_workout", { id }),
};

// ---------- Metrics ----------
export const metricsApi = {
  list: () => invoke<BodyMetric[]>("list_body_metrics"),
  add: (data: NewBodyMetric) => invoke<BodyMetric>("add_body_metric", { data }),
  remove: (id: number) => invoke<void>("delete_body_metric", { id }),
  exerciseProgress: (exerciseId: number) =>
    invoke<ExerciseProgressPoint[]>("exercise_progress", { exerciseId }),
};
