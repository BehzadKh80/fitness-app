import { useState } from "react";
import {
  ActionIcon,
  Button,
  Card,
  Group,
  Modal,
  NumberInput,
  Select,
  SimpleGrid,
  Stack,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import {
  IconClipboardList,
  IconEdit,
  IconGripVertical,
  IconPlayerPlay,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useNavigate } from "react-router";
import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import { routinesApi } from "../api/client";
import {
  useCreateRoutine,
  useDeleteRoutine,
  useExercises,
  useRoutines,
  useStartWorkout,
  useUpdateRoutine,
} from "../api/hooks";
import type { NewRoutineExercise, Routine } from "../api/types";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { CardGridSkeleton } from "../components/Loaders";
import { confirmDelete } from "../components/confirmDelete";

interface BuilderRow extends NewRoutineExercise {
  key: string;
}

export function Routines() {
  const { data: routines = [], isLoading } = useRoutines();
  const { data: exercises = [] } = useExercises();
  const createRoutine = useCreateRoutine();
  const updateRoutine = useUpdateRoutine();
  const deleteRoutine = useDeleteRoutine();
  const startWorkout = useStartWorkout();
  const navigate = useNavigate();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rows, setRows] = useState<BuilderRow[]>([]);
  const [picker, setPicker] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
  );

  function resetForm() {
    setName("");
    setDescription("");
    setRows([]);
    setPicker(null);
  }

  function openCreate() {
    setEditingId(null);
    resetForm();
    setModalOpen(true);
  }

  async function openEdit(routine: Routine) {
    setEditingId(routine.id);
    setName(routine.name);
    setDescription(routine.description ?? "");
    setPicker(null);
    setRows([]);
    setModalOpen(true);
    const detail = await routinesApi.get(routine.id);
    setRows(
      detail.exercises.map((e, i) => ({
        key: `${e.exercise_id}-${i}`,
        exercise_id: e.exercise_id,
        target_sets: e.target_sets,
        target_reps: e.target_reps,
      })),
    );
  }

  function addRow() {
    if (!picker) return;
    setRows((r) => [
      ...r,
      {
        key: `${picker}-${Date.now()}`,
        exercise_id: Number(picker),
        target_sets: 3,
        target_reps: 10,
      },
    ]);
    setPicker(null);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setRows((r) => {
      const from = r.findIndex((x) => x.key === active.id);
      const to = r.findIndex((x) => x.key === over.id);
      return from === -1 || to === -1 ? r : arrayMove(r, from, to);
    });
  }

  function exerciseName(id: number) {
    return exercises.find((e) => e.id === id)?.name ?? `#${id}`;
  }

  function handleSave() {
    if (!name.trim() || rows.length === 0) return;
    const payload = {
      name: name.trim(),
      description: description.trim() || null,
      exercises: rows.map((r) => ({
        exercise_id: r.exercise_id,
        target_sets: r.target_sets,
        target_reps: r.target_reps,
      })),
    };
    const onSuccess = () => setModalOpen(false);
    if (editingId) {
      updateRoutine.mutate({ id: editingId, data: payload }, { onSuccess });
    } else {
      createRoutine.mutate(payload, { onSuccess });
    }
  }

  function handleStart(routine: Routine) {
    startWorkout.mutate(
      {
        name: routine.name,
        routineId: routine.id,
        startedAt: new Date().toISOString(),
      },
      {
        onSuccess: (detail) =>
          navigate(`/workouts?active=${detail.workout.id}`),
      },
    );
  }

  return (
    <Stack>
      <PageHeader
        title="Routines"
        subtitle="Reusable templates you can start as a workout"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={openCreate}>
            New routine
          </Button>
        }
      />

      {isLoading ? (
        <CardGridSkeleton />
      ) : routines.length === 0 ? (
        <EmptyState
          icon={IconClipboardList}
          title="No routines yet"
          description="Create a routine to plan your sessions and start them with one tap."
          action={{
            label: "New routine",
            onClick: openCreate,
            icon: <IconPlus size={16} />,
          }}
        />
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
          {routines.map((routine) => (
            <Card key={routine.id} padding="md">
              <Stack gap="xs">
                <Group justify="space-between">
                  <Text fw={600}>{routine.name}</Text>
                  <Group gap={4}>
                    <ActionIcon
                      variant="subtle"
                      onClick={() => void openEdit(routine)}
                    >
                      <IconEdit size={16} />
                    </ActionIcon>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        confirmDelete({
                          target: routine.name,
                          onConfirm: () => deleteRoutine.mutate(routine.id),
                        })
                      }
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Group>
                </Group>
                {routine.description && (
                  <Text size="sm" c="dimmed">
                    {routine.description}
                  </Text>
                )}
                <Button
                  variant="light"
                  leftSection={<IconPlayerPlay size={16} />}
                  onClick={() => handleStart(routine)}
                  loading={startWorkout.isPending}
                >
                  Start workout
                </Button>
              </Stack>
            </Card>
          ))}
        </SimpleGrid>
      )}

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? "Edit routine" : "New routine"}
        size="lg"
      >
        <Stack>
          <TextInput
            label="Name"
            withAsterisk
            value={name}
            onChange={(e) => setName(e.currentTarget.value)}
          />
          <Textarea
            label="Description"
            autosize
            minRows={2}
            value={description}
            onChange={(e) => setDescription(e.currentTarget.value)}
          />

          <Text fw={500} size="sm">
            Exercises
          </Text>
          {rows.length === 0 && (
            <Text size="sm" c="dimmed">
              Add at least one exercise. Drag to reorder.
            </Text>
          )}
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={rows.map((r) => r.key)}
              strategy={verticalListSortingStrategy}
            >
              <Stack gap="xs">
                {rows.map((row) => (
                  <SortableExerciseRow
                    key={row.key}
                    row={row}
                    label={exerciseName(row.exercise_id)}
                    onChange={(patch) =>
                      setRows((r) =>
                        r.map((x) =>
                          x.key === row.key ? { ...x, ...patch } : x,
                        ),
                      )
                    }
                    onRemove={() =>
                      setRows((r) => r.filter((x) => x.key !== row.key))
                    }
                  />
                ))}
              </Stack>
            </SortableContext>
          </DndContext>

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
            <Button variant="default" onClick={addRow} disabled={!picker}>
              Add
            </Button>
          </Group>

          <Group justify="flex-end">
            <Button variant="default" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={!name.trim() || rows.length === 0}
              loading={createRoutine.isPending || updateRoutine.isPending}
            >
              Save
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}

function SortableExerciseRow({
  row,
  label,
  onChange,
  onRemove,
}: {
  row: BuilderRow;
  label: string;
  onChange: (patch: Partial<NewRoutineExercise>) => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: row.key });

  return (
    <Card
      withBorder
      padding="xs"
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.6 : 1,
      }}
    >
      <Group justify="space-between" wrap="nowrap" gap="xs">
        <ActionIcon
          variant="subtle"
          color="gray"
          style={{ cursor: "grab" }}
          {...attributes}
          {...listeners}
        >
          <IconGripVertical size={16} />
        </ActionIcon>
        <Text size="sm" flex={1}>
          {label}
        </Text>
        <NumberInput
          label="Sets"
          size="xs"
          w={70}
          min={1}
          value={row.target_sets ?? undefined}
          onChange={(v) =>
            onChange({ target_sets: v === "" ? null : Number(v) })
          }
        />
        <NumberInput
          label="Reps"
          size="xs"
          w={70}
          min={1}
          value={row.target_reps ?? undefined}
          onChange={(v) =>
            onChange({ target_reps: v === "" ? null : Number(v) })
          }
        />
        <ActionIcon variant="subtle" color="red" onClick={onRemove}>
          <IconTrash size={16} />
        </ActionIcon>
      </Group>
    </Card>
  );
}
