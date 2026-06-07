// Shared method signatures both transports (Tauri IPC and HTTP) must implement.
// Annotating `client.tauri.ts` and `client.http.ts` against these interfaces makes
// TypeScript flag any drift between the two implementations.

import type {
  BackupData,
  BodyMetric,
  Exercise,
  ExerciseProgressPoint,
  ExerciseRecords,
  LastPerformance,
  MuscleVolume,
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

export interface ExercisesApi {
  list(): Promise<Exercise[]>;
  get(id: number): Promise<Exercise>;
  create(data: NewExercise): Promise<Exercise>;
  update(id: number, data: NewExercise): Promise<Exercise>;
  remove(id: number): Promise<void>;
}

export interface RoutinesApi {
  list(): Promise<Routine[]>;
  get(id: number): Promise<RoutineDetail>;
  create(data: NewRoutine): Promise<RoutineDetail>;
  update(id: number, data: NewRoutine): Promise<RoutineDetail>;
  remove(id: number): Promise<void>;
}

export interface WorkoutsApi {
  list(): Promise<Workout[]>;
  get(id: number): Promise<WorkoutDetail>;
  start(args: {
    name: string | null;
    routineId: number | null;
    startedAt: string;
  }): Promise<WorkoutDetail>;
  addSet(workoutId: number, data: NewSet): Promise<WorkoutSet>;
  updateSet(id: number, data: UpdateSet): Promise<void>;
  deleteSet(id: number): Promise<void>;
  finish(id: number, finishedAt: string, notes: string | null): Promise<void>;
  remove(id: number): Promise<void>;
}

export interface MetricsApi {
  list(): Promise<BodyMetric[]>;
  add(data: NewBodyMetric): Promise<BodyMetric>;
  remove(id: number): Promise<void>;
  exerciseProgress(exerciseId: number): Promise<ExerciseProgressPoint[]>;
  exerciseRecords(exerciseId: number): Promise<ExerciseRecords>;
  exerciseLastPerformance(
    exerciseId: number,
    beforeWorkoutId: number | null,
  ): Promise<LastPerformance | null>;
  muscleVolume(days: number): Promise<MuscleVolume[]>;
}

export interface BackupApi {
  export(): Promise<BackupData>;
  import(payload: BackupData): Promise<void>;
}
