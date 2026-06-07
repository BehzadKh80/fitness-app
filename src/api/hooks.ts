import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { notifications } from "@mantine/notifications";

import {
  backupApi,
  exercisesApi,
  metricsApi,
  routinesApi,
  workoutsApi,
} from "./client";
import type {
  NewBodyMetric,
  NewExercise,
  NewRoutine,
  NewSet,
  UpdateSet,
} from "./types";

const keys = {
  exercises: ["exercises"] as const,
  routines: ["routines"] as const,
  routine: (id: number) => ["routines", id] as const,
  workouts: ["workouts"] as const,
  workout: (id: number) => ["workouts", id] as const,
  metrics: ["metrics"] as const,
  progress: (id: number) => ["progress", id] as const,
  records: (id: number) => ["records", id] as const,
  lastPerf: (id: number, before: number | null) =>
    ["last-perf", id, before] as const,
  muscleVolume: (days: number) => ["muscle-volume", days] as const,
};

function toastError(e: unknown) {
  notifications.show({
    color: "red",
    title: "Error",
    message: String(e),
  });
}

function toastSuccess(message: string) {
  notifications.show({ color: "teal", message });
}

// ---------- Exercises ----------
export function useExercises() {
  return useQuery({ queryKey: keys.exercises, queryFn: exercisesApi.list });
}

export function useCreateExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NewExercise) => exercisesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.exercises });
      toastSuccess("Exercise added");
    },
    onError: toastError,
  });
}

export function useUpdateExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: NewExercise }) =>
      exercisesApi.update(id, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.exercises });
      toastSuccess("Exercise saved");
    },
    onError: toastError,
  });
}

export function useDeleteExercise() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => exercisesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.exercises });
      toastSuccess("Exercise deleted");
    },
    onError: toastError,
  });
}

// ---------- Routines ----------
export function useRoutines() {
  return useQuery({ queryKey: keys.routines, queryFn: routinesApi.list });
}

export function useRoutine(id: number | null) {
  return useQuery({
    queryKey: keys.routine(id ?? -1),
    queryFn: () => routinesApi.get(id as number),
    enabled: id != null,
  });
}

export function useCreateRoutine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NewRoutine) => routinesApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.routines });
      toastSuccess("Routine created");
    },
    onError: toastError,
  });
}

export function useUpdateRoutine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: NewRoutine }) =>
      routinesApi.update(id, data),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: keys.routines });
      qc.invalidateQueries({ queryKey: keys.routine(vars.id) });
      toastSuccess("Routine saved");
    },
    onError: toastError,
  });
}

export function useDeleteRoutine() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => routinesApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.routines });
      toastSuccess("Routine deleted");
    },
    onError: toastError,
  });
}

// ---------- Workouts ----------
export function useWorkouts() {
  return useQuery({ queryKey: keys.workouts, queryFn: workoutsApi.list });
}

export function useWorkout(id: number | null) {
  return useQuery({
    queryKey: keys.workout(id ?? -1),
    queryFn: () => workoutsApi.get(id as number),
    enabled: id != null,
  });
}

export function useStartWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (args: {
      name: string | null;
      routineId: number | null;
      startedAt: string;
    }) => workoutsApi.start(args),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workouts }),
    onError: toastError,
  });
}

export function useAddSet(workoutId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NewSet) => workoutsApi.addSet(workoutId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workout(workoutId) }),
    onError: toastError,
  });
}

export function useUpdateSet(workoutId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateSet }) =>
      workoutsApi.updateSet(id, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workout(workoutId) }),
    onError: toastError,
  });
}

export function useDeleteSet(workoutId: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => workoutsApi.deleteSet(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: keys.workout(workoutId) }),
    onError: toastError,
  });
}

export function useFinishWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      finishedAt,
      notes,
    }: {
      id: number;
      finishedAt: string;
      notes: string | null;
    }) => workoutsApi.finish(id, finishedAt, notes),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: keys.workouts });
      qc.invalidateQueries({ queryKey: keys.workout(vars.id) });
      toastSuccess("Workout finished");
    },
    onError: toastError,
  });
}

export function useDeleteWorkout() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => workoutsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.workouts });
      toastSuccess("Workout deleted");
    },
    onError: toastError,
  });
}

// ---------- Metrics ----------
export function useBodyMetrics() {
  return useQuery({ queryKey: keys.metrics, queryFn: metricsApi.list });
}

export function useAddBodyMetric() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: NewBodyMetric) => metricsApi.add(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.metrics });
      toastSuccess("Entry added");
    },
    onError: toastError,
  });
}

export function useDeleteBodyMetric() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => metricsApi.remove(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: keys.metrics });
      toastSuccess("Entry deleted");
    },
    onError: toastError,
  });
}

export function useExerciseProgress(exerciseId: number | null) {
  return useQuery({
    queryKey: keys.progress(exerciseId ?? -1),
    queryFn: () => metricsApi.exerciseProgress(exerciseId as number),
    enabled: exerciseId != null,
  });
}

export function useExerciseRecords(exerciseId: number | null) {
  return useQuery({
    queryKey: keys.records(exerciseId ?? -1),
    queryFn: () => metricsApi.exerciseRecords(exerciseId as number),
    enabled: exerciseId != null,
  });
}

export function useExerciseLastPerformance(
  exerciseId: number | null,
  beforeWorkoutId: number | null,
) {
  return useQuery({
    queryKey: keys.lastPerf(exerciseId ?? -1, beforeWorkoutId),
    queryFn: () =>
      metricsApi.exerciseLastPerformance(exerciseId as number, beforeWorkoutId),
    enabled: exerciseId != null,
  });
}

export function useMuscleVolume(days: number) {
  return useQuery({
    queryKey: keys.muscleVolume(days),
    queryFn: () => metricsApi.muscleVolume(days),
  });
}

// ---------- Backup ----------
export function useImportData() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: unknown) => backupApi.import(payload),
    onSuccess: () => {
      qc.invalidateQueries();
      toastSuccess("Data imported");
    },
    onError: toastError,
  });
}
