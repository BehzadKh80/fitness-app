import { useMemo, useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Checkbox,
  Divider,
  Group,
  Modal,
  NumberInput,
  Popover,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import {
  IconBarbell,
  IconCalculator,
  IconCheck,
  IconCopy,
  IconNote,
  IconPlayerPlay,
  IconPlus,
  IconRepeat,
  IconTrash,
} from "@tabler/icons-react";
import { notifications } from "@mantine/notifications";
import { useQueryClient } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useSearchParams } from "react-router";

import {
  useAddSet,
  useDeleteSet,
  useDeleteWorkout,
  useExerciseLastPerformance,
  useExercises,
  useFinishWorkout,
  useRoutines,
  useStartWorkout,
  useUpdateSet,
  useWorkout,
  useWorkouts,
} from "../api/hooks";
import { workoutsApi } from "../api/client";
import type { SetType, UpdateSet, WorkoutSet } from "../api/types";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { TableSkeleton } from "../components/Loaders";
import { RestTimer } from "../components/RestTimer";
import { PlateCalculator } from "../components/PlateCalculator";
import { confirmDelete } from "../components/confirmDelete";
import { useWeightUnit } from "../settings";

const SET_TYPE_OPTIONS: { value: SetType; label: string }[] = [
  { value: "normal", label: "Normal" },
  { value: "warmup", label: "Warm-up" },
  { value: "dropset", label: "Drop set" },
  { value: "failure", label: "To failure" },
];

/** "Last (Jun 3): 80×8, 80×8, 80×7" hint from the previous session. */
function LastTimeHint({
  exerciseId,
  workoutId,
}: {
  exerciseId: number;
  workoutId: number;
}) {
  const { data } = useExerciseLastPerformance(exerciseId, workoutId);
  if (!data || data.sets.length === 0) return null;
  const summary = data.sets
    .map((s) =>
      s.weight != null && s.reps != null
        ? `${s.weight}×${s.reps}`
        : s.reps != null
          ? `${s.reps}`
          : s.weight != null
            ? `${s.weight}`
            : "–",
    )
    .join(", ");
  return (
    <Text size="xs" c="dimmed">
      Last ({dayjs(data.date).format("MMM D")}): {summary}
    </Text>
  );
}

export function Workouts() {
  const [params, setParams] = useSearchParams();
  const activeId = params.get("active") ? Number(params.get("active")) : null;

  if (activeId != null) {
    return (
      <ActiveWorkout
        id={activeId}
        onClose={() => setParams({}, { replace: true })}
      />
    );
  }
  return <WorkoutHistory onOpen={(id) => setParams({ active: String(id) })} />;
}

// ---------- History ----------

function WorkoutHistory({ onOpen }: { onOpen: (id: number) => void }) {
  const { data: workouts = [], isLoading } = useWorkouts();
  const { data: routines = [] } = useRoutines();
  const startWorkout = useStartWorkout();
  const deleteWorkout = useDeleteWorkout();
  const qc = useQueryClient();

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [routineId, setRoutineId] = useState<string | null>(null);
  const [repeating, setRepeating] = useState<number | null>(null);

  /** Clone a past session's exercises and weights into a fresh workout. */
  async function handleRepeat(w: (typeof workouts)[number]) {
    setRepeating(w.id);
    try {
      const detail = await workoutsApi.get(w.id);
      const created = await workoutsApi.start({
        name: w.name ?? null,
        routineId: null,
        startedAt: new Date().toISOString(),
      });
      for (const s of detail.sets) {
        await workoutsApi.addSet(created.workout.id, {
          exercise_id: s.exercise_id,
          set_number: s.set_number,
          reps: s.reps,
          weight: s.weight,
        });
      }
      qc.invalidateQueries({ queryKey: ["workouts"] });
      onOpen(created.workout.id);
    } catch (e) {
      notifications.show({
        color: "red",
        title: "Couldn't repeat workout",
        message: String(e),
      });
    } finally {
      setRepeating(null);
    }
  }

  function handleStart() {
    startWorkout.mutate(
      {
        name: name.trim() || null,
        routineId: routineId ? Number(routineId) : null,
        startedAt: new Date().toISOString(),
      },
      {
        onSuccess: (detail) => {
          setModalOpen(false);
          setName("");
          setRoutineId(null);
          onOpen(detail.workout.id);
        },
      },
    );
  }

  return (
    <Stack>
      <PageHeader
        title="Workouts"
        subtitle="Log a session and review your history"
        actions={
          <Button
            leftSection={<IconPlayerPlay size={16} />}
            onClick={() => setModalOpen(true)}
          >
            Start workout
          </Button>
        }
      />

      {isLoading ? (
        <TableSkeleton />
      ) : workouts.length === 0 ? (
        <EmptyState
          icon={IconBarbell}
          title="No workouts yet"
          description="Start a blank workout or launch one from a routine."
          action={{
            label: "Start workout",
            onClick: () => setModalOpen(true),
            icon: <IconPlayerPlay size={16} />,
          }}
        />
      ) : (
        <Stack gap="xs">
          {workouts.map((w) => (
            <Card key={w.id} withBorder padding="sm">
              <Group justify="space-between">
                <Stack gap={2}>
                  <Group gap="xs">
                    <Text fw={600}>
                      {w.name ?? `Workout #${w.id}`}
                    </Text>
                    {w.finished_at ? (
                      <Badge color="green" variant="light" size="sm">
                        finished
                      </Badge>
                    ) : (
                      <Badge color="yellow" variant="light" size="sm">
                        in progress
                      </Badge>
                    )}
                  </Group>
                  <Text size="sm" c="dimmed">
                    {new Date(w.started_at).toLocaleString()}
                  </Text>
                </Stack>
                <Group gap="xs">
                  <Button
                    variant="light"
                    size="xs"
                    onClick={() => onOpen(w.id)}
                  >
                    {w.finished_at ? "View" : "Continue"}
                  </Button>
                  <Tooltip label="Repeat as new workout" withArrow>
                    <ActionIcon
                      variant="subtle"
                      loading={repeating === w.id}
                      onClick={() => handleRepeat(w)}
                      aria-label="Repeat workout"
                    >
                      <IconRepeat size={16} />
                    </ActionIcon>
                  </Tooltip>
                  <ActionIcon
                    variant="subtle"
                    color="red"
                    onClick={() =>
                      confirmDelete({
                        target: w.name ?? `Workout #${w.id}`,
                        onConfirm: () => deleteWorkout.mutate(w.id),
                      })
                    }
                  >
                    <IconTrash size={16} />
                  </ActionIcon>
                </Group>
              </Group>
            </Card>
          ))}
        </Stack>
      )}

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Start workout"
      >
        <Stack>
          <TextInput
            label="Name (optional)"
            placeholder="e.g. Push day"
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />
          <Select
            label="From routine (optional)"
            placeholder="Blank workout"
            data={routines.map((r) => ({
              value: String(r.id),
              label: r.name,
            }))}
            value={routineId}
            onChange={setRoutineId}
            clearable
          />
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleStart} loading={startWorkout.isPending}>
              Start
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}

// ---------- Active session ----------

function ActiveWorkout({ id, onClose }: { id: number; onClose: () => void }) {
  const { data: detail, isLoading } = useWorkout(id);
  const { data: exercises = [] } = useExercises();
  const addSet = useAddSet(id);
  const updateSet = useUpdateSet(id);
  const deleteSet = useDeleteSet(id);
  const finishWorkout = useFinishWorkout();
  const unit = useWeightUnit();

  const [picker, setPicker] = useState<string | null>(null);
  const [platesOpen, setPlatesOpen] = useState(false);
  // Bumped whenever a set is checked complete, to auto-start the rest timer.
  const [restSignal, setRestSignal] = useState(0);

  const grouped = useMemo(() => {
    const map = new Map<number, WorkoutSet[]>();
    detail?.sets.forEach((s) => {
      const list = map.get(s.exercise_id) ?? [];
      list.push(s);
      map.set(s.exercise_id, list);
    });
    return Array.from(map.entries());
  }, [detail]);

  if (isLoading || !detail) {
    return <TableSkeleton />;
  }

  const finished = detail.workout.finished_at != null;

  function nextSetNumber(exerciseId: number): number {
    const sets = detail!.sets.filter((s) => s.exercise_id === exerciseId);
    return sets.length === 0
      ? 1
      : Math.max(...sets.map((s) => s.set_number)) + 1;
  }

  /** Reps/weight of the last set logged for an exercise, for quick re-entry. */
  function lastSetValues(exerciseId: number): {
    reps: number | null;
    weight: number | null;
  } {
    const sets = detail!.sets.filter((s) => s.exercise_id === exerciseId);
    const last = sets[sets.length - 1];
    return { reps: last?.reps ?? null, weight: last?.weight ?? null };
  }

  function addExercise() {
    if (!picker) return;
    addSet.mutate({
      exercise_id: Number(picker),
      set_number: nextSetNumber(Number(picker)),
      reps: null,
      weight: null,
    });
    setPicker(null);
  }

  return (
    <Stack>
      <PageHeader
        title={detail.workout.name ?? `Workout #${detail.workout.id}`}
        subtitle={new Date(detail.workout.started_at).toLocaleString()}
        actions={
          <>
            <Button variant="default" onClick={onClose}>
              Back
            </Button>
            {!finished && (
              <Button
                color="green"
                leftSection={<IconCheck size={16} />}
                loading={finishWorkout.isPending}
                onClick={() =>
                  finishWorkout.mutate(
                    {
                      id,
                      finishedAt: new Date().toISOString(),
                      notes: null,
                    },
                    { onSuccess: onClose },
                  )
                }
              >
                Finish
              </Button>
            )}
          </>
        }
      />

      {finished ? (
        <Badge color="green" variant="light">
          Finished {new Date(detail.workout.finished_at!).toLocaleString()}
        </Badge>
      ) : (
        <Group justify="flex-end" align="center">
          <Button
            variant="default"
            leftSection={<IconCalculator size={16} />}
            onClick={() => setPlatesOpen(true)}
          >
            Plates
          </Button>
          <RestTimer startSignal={restSignal} />
        </Group>
      )}

      <PlateCalculator
        opened={platesOpen}
        onClose={() => setPlatesOpen(false)}
      />

      {grouped.length === 0 && (
        <EmptyState
          icon={IconBarbell}
          title="No exercises yet"
          description="Add an exercise below to start logging sets."
        />
      )}

      {grouped.map(([exerciseId, sets]) => (
        <Card key={exerciseId} withBorder padding="sm">
          <Stack gap="xs">
            <Group justify="space-between" align="flex-start">
              <Stack gap={0}>
                <Text fw={600}>{sets[0].exercise_name}</Text>
                <LastTimeHint exerciseId={exerciseId} workoutId={detail.workout.id} />
              </Stack>
              {!finished && (
                <Group gap="xs">
                  <Button
                    size="xs"
                    variant="subtle"
                    leftSection={<IconCopy size={14} />}
                    onClick={() => {
                      const prev = lastSetValues(exerciseId);
                      addSet.mutate({
                        exercise_id: exerciseId,
                        set_number: nextSetNumber(exerciseId),
                        reps: prev.reps,
                        weight: prev.weight,
                      });
                    }}
                  >
                    Copy last
                  </Button>
                  <Button
                    size="xs"
                    variant="light"
                    leftSection={<IconPlus size={14} />}
                    onClick={() =>
                      addSet.mutate({
                        exercise_id: exerciseId,
                        set_number: nextSetNumber(exerciseId),
                        reps: null,
                        weight: null,
                      })
                    }
                  >
                    Add set
                  </Button>
                </Group>
              )}
            </Group>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th w={44}>Set</Table.Th>
                  <Table.Th w={120}>Type</Table.Th>
                  <Table.Th>Reps</Table.Th>
                  <Table.Th>Weight ({unit})</Table.Th>
                  <Table.Th w={72}>RPE</Table.Th>
                  <Table.Th w={54}>Done</Table.Th>
                  <Table.Th w={72} />
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {sets.map((s) => (
                  <SetRow
                    key={s.id}
                    set={s}
                    disabled={finished}
                    onUpdate={(data) => updateSet.mutate({ id: s.id, data })}
                    onDelete={() => deleteSet.mutate(s.id)}
                    onComplete={() => setRestSignal((n) => n + 1)}
                  />
                ))}
              </Table.Tbody>
            </Table>
          </Stack>
        </Card>
      ))}

      {!finished && (
        <>
          <Divider />
          <Group align="flex-end">
            <Select
              label="Add exercise"
              placeholder="Pick an exercise"
              data={exercises.map((e) => ({
                value: String(e.id),
                label: e.name,
              }))}
              value={picker}
              onChange={setPicker}
              searchable
              flex={1}
            />
            <Button variant="default" onClick={addExercise} disabled={!picker}>
              Add
            </Button>
          </Group>
        </>
      )}
    </Stack>
  );
}

function SetRow({
  set,
  disabled,
  onUpdate,
  onDelete,
  onComplete,
}: {
  set: WorkoutSet;
  disabled: boolean;
  onUpdate: (data: UpdateSet) => void;
  onDelete: () => void;
  onComplete?: () => void;
}) {
  const [reps, setReps] = useState<number | "">(set.reps ?? "");
  const [weight, setWeight] = useState<number | "">(set.weight ?? "");
  const [rpe, setRpe] = useState<number | "">(set.rpe ?? "");
  const [setType, setSetType] = useState<string>(set.set_type || "normal");
  const [note, setNote] = useState(set.note ?? "");

  function commit(completed: boolean, overrides?: Partial<UpdateSet>) {
    onUpdate({
      reps: reps === "" ? null : Number(reps),
      weight: weight === "" ? null : Number(weight),
      completed,
      rpe: rpe === "" ? null : Number(rpe),
      set_type: setType,
      note: note.trim() || null,
      ...overrides,
    });
  }

  return (
    <Table.Tr>
      <Table.Td>{set.set_number}</Table.Td>
      <Table.Td>
        <Select
          size="xs"
          w={108}
          disabled={disabled}
          data={SET_TYPE_OPTIONS}
          value={setType}
          allowDeselect={false}
          onChange={(v) => {
            const next = v ?? "normal";
            setSetType(next);
            commit(set.completed, { set_type: next });
          }}
        />
      </Table.Td>
      <Table.Td>
        <NumberInput
          size="xs"
          w={80}
          min={0}
          disabled={disabled}
          value={reps}
          onChange={(v) => setReps(v === "" ? "" : Number(v))}
          onBlur={() => commit(set.completed)}
        />
      </Table.Td>
      <Table.Td>
        <NumberInput
          size="xs"
          w={80}
          min={0}
          step={0.5}
          disabled={disabled}
          value={weight}
          onChange={(v) => setWeight(v === "" ? "" : Number(v))}
          onBlur={() => commit(set.completed)}
        />
      </Table.Td>
      <Table.Td>
        <NumberInput
          size="xs"
          w={64}
          min={1}
          max={10}
          step={0.5}
          disabled={disabled}
          value={rpe}
          onChange={(v) => setRpe(v === "" ? "" : Number(v))}
          onBlur={() => commit(set.completed)}
        />
      </Table.Td>
      <Table.Td>
        <Checkbox
          checked={set.completed}
          disabled={disabled}
          onChange={(e) => {
            const checked = e.currentTarget.checked;
            commit(checked);
            if (checked) onComplete?.();
          }}
        />
      </Table.Td>
      <Table.Td>
        <Group gap={2} wrap="nowrap">
          <Popover width={240} position="left" withArrow trapFocus>
            <Popover.Target>
              <ActionIcon
                variant={note ? "light" : "subtle"}
                color={note ? "brand" : "gray"}
                aria-label="Set note"
              >
                <IconNote size={16} />
              </ActionIcon>
            </Popover.Target>
            <Popover.Dropdown>
              <Textarea
                autosize
                minRows={2}
                placeholder="Note for this set"
                disabled={disabled}
                value={note}
                onChange={(e) => setNote(e.currentTarget.value)}
                onBlur={() => commit(set.completed)}
              />
            </Popover.Dropdown>
          </Popover>
          {!disabled && (
            <ActionIcon variant="subtle" color="red" onClick={onDelete}>
              <IconTrash size={16} />
            </ActionIcon>
          )}
        </Group>
      </Table.Td>
    </Table.Tr>
  );
}
