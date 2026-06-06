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
  Select,
  Stack,
  Table,
  Text,
  TextInput,
} from "@mantine/core";
import {
  IconBarbell,
  IconCheck,
  IconCopy,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useSearchParams } from "react-router";

import {
  useAddSet,
  useDeleteSet,
  useDeleteWorkout,
  useExercises,
  useFinishWorkout,
  useRoutines,
  useStartWorkout,
  useUpdateSet,
  useWorkout,
  useWorkouts,
} from "../api/hooks";
import type { WorkoutSet } from "../api/types";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { TableSkeleton } from "../components/Loaders";
import { RestTimer } from "../components/RestTimer";
import { confirmDelete } from "../components/confirmDelete";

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

  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState("");
  const [routineId, setRoutineId] = useState<string | null>(null);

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

  const [picker, setPicker] = useState<string | null>(null);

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
        <Group justify="flex-end">
          <RestTimer />
        </Group>
      )}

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
            <Group justify="space-between">
              <Text fw={600}>{sets[0].exercise_name}</Text>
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
                  <Table.Th w={50}>Set</Table.Th>
                  <Table.Th>Reps</Table.Th>
                  <Table.Th>Weight</Table.Th>
                  <Table.Th w={60}>Done</Table.Th>
                  <Table.Th w={40} />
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
}: {
  set: WorkoutSet;
  disabled: boolean;
  onUpdate: (data: {
    reps: number | null;
    weight: number | null;
    completed: boolean;
  }) => void;
  onDelete: () => void;
}) {
  const [reps, setReps] = useState<number | "">(set.reps ?? "");
  const [weight, setWeight] = useState<number | "">(set.weight ?? "");

  function commit(completed: boolean) {
    onUpdate({
      reps: reps === "" ? null : Number(reps),
      weight: weight === "" ? null : Number(weight),
      completed,
    });
  }

  return (
    <Table.Tr>
      <Table.Td>{set.set_number}</Table.Td>
      <Table.Td>
        <NumberInput
          size="xs"
          w={90}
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
          w={90}
          min={0}
          step={0.5}
          disabled={disabled}
          value={weight}
          onChange={(v) => setWeight(v === "" ? "" : Number(v))}
          onBlur={() => commit(set.completed)}
        />
      </Table.Td>
      <Table.Td>
        <Checkbox
          checked={set.completed}
          disabled={disabled}
          onChange={(e) => commit(e.currentTarget.checked)}
        />
      </Table.Td>
      <Table.Td>
        {!disabled && (
          <ActionIcon variant="subtle" color="red" onClick={onDelete}>
            <IconTrash size={16} />
          </ActionIcon>
        )}
      </Table.Td>
    </Table.Tr>
  );
}
