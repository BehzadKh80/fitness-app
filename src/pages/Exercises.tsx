import { useMemo, useState } from "react";
import {
  ActionIcon,
  Badge,
  Button,
  Card,
  Group,
  Modal,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useMediaQuery } from "@mantine/hooks";
import {
  IconBarbell,
  IconEdit,
  IconPlus,
  IconSearch,
  IconTrash,
} from "@tabler/icons-react";

import {
  useCreateExercise,
  useDeleteExercise,
  useExercises,
  useUpdateExercise,
} from "../api/hooks";
import type { Exercise } from "../api/types";
import { PageHeader } from "../components/PageHeader";
import { EmptyState } from "../components/EmptyState";
import { TableSkeleton } from "../components/Loaders";
import { confirmDelete } from "../components/confirmDelete";

interface FormValues {
  name: string;
  muscle_group: string;
  equipment: string;
  instructions: string;
}

export function Exercises() {
  const { data: exercises = [], isLoading } = useExercises();
  const createExercise = useCreateExercise();
  const updateExercise = useUpdateExercise();
  const deleteExercise = useDeleteExercise();

  const [search, setSearch] = useState("");
  const [muscleFilter, setMuscleFilter] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Exercise | null>(null);

  const isMobile = useMediaQuery("(max-width: 48em)", false, {
    getInitialValueInEffect: false,
  });

  const form = useForm<FormValues>({
    initialValues: { name: "", muscle_group: "", equipment: "", instructions: "" },
    validate: { name: (v) => (v.trim() ? null : "Name is required") },
  });

  const muscleGroups = useMemo(() => {
    const set = new Set<string>();
    exercises.forEach((e) => e.muscle_group && set.add(e.muscle_group));
    return Array.from(set).sort();
  }, [exercises]);

  const filtered = useMemo(
    () =>
      exercises.filter((e) => {
        const matchesSearch = e.name
          .toLowerCase()
          .includes(search.toLowerCase());
        const matchesMuscle =
          !muscleFilter || e.muscle_group === muscleFilter;
        return matchesSearch && matchesMuscle;
      }),
    [exercises, search, muscleFilter],
  );

  function openCreate() {
    setEditing(null);
    form.setValues({ name: "", muscle_group: "", equipment: "", instructions: "" });
    setModalOpen(true);
  }

  function openEdit(ex: Exercise) {
    setEditing(ex);
    form.setValues({
      name: ex.name,
      muscle_group: ex.muscle_group ?? "",
      equipment: ex.equipment ?? "",
      instructions: ex.instructions ?? "",
    });
    setModalOpen(true);
  }

  function renderActions(ex: Exercise) {
    return (
      <Group gap="xs" justify="flex-end" wrap="nowrap">
        <ActionIcon variant="subtle" onClick={() => openEdit(ex)}>
          <IconEdit size={16} />
        </ActionIcon>
        <ActionIcon
          variant="subtle"
          color="red"
          onClick={() =>
            confirmDelete({
              target: ex.name,
              onConfirm: () => deleteExercise.mutate(ex.id),
            })
          }
        >
          <IconTrash size={16} />
        </ActionIcon>
      </Group>
    );
  }

  function handleSubmit(values: FormValues) {
    const payload = {
      name: values.name.trim(),
      muscle_group: values.muscle_group.trim() || null,
      equipment: values.equipment.trim() || null,
      instructions: values.instructions.trim() || null,
    };
    const onSuccess = () => setModalOpen(false);
    if (editing) {
      updateExercise.mutate({ id: editing.id, data: payload }, { onSuccess });
    } else {
      createExercise.mutate(payload, { onSuccess });
    }
  }

  return (
    <Stack>
      <PageHeader
        title="Exercises"
        subtitle="Browse the library and add your own movements"
        actions={
          <Button leftSection={<IconPlus size={16} />} onClick={openCreate}>
            Add exercise
          </Button>
        }
      />

      <Group>
        <TextInput
          placeholder="Search exercises"
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(e) => setSearch(e.currentTarget.value)}
          flex={1}
        />
        <Select
          placeholder="All muscle groups"
          data={muscleGroups}
          value={muscleFilter}
          onChange={setMuscleFilter}
          clearable
        />
      </Group>

      {isLoading ? (
        <TableSkeleton />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={IconBarbell}
          title={search || muscleFilter ? "No matches" : "No exercises yet"}
          description={
            search || muscleFilter
              ? "Try a different search or filter."
              : "Add your first custom exercise to get started."
          }
          action={{
            label: "Add exercise",
            onClick: openCreate,
            icon: <IconPlus size={16} />,
          }}
        />
      ) : isMobile ? (
        <Stack gap="xs">
          {filtered.map((ex) => (
            <Card key={ex.id} padding="sm">
              <Group justify="space-between" wrap="nowrap" align="flex-start">
                <Stack gap={6} style={{ minWidth: 0 }}>
                  <Group gap="xs" wrap="nowrap">
                    <Text fw={600} truncate>
                      {ex.name}
                    </Text>
                    {ex.is_custom && (
                      <Badge size="xs" variant="light">
                        custom
                      </Badge>
                    )}
                  </Group>
                  <Group gap="xs">
                    {ex.muscle_group && (
                      <Badge size="sm" variant="light" color="brand">
                        {ex.muscle_group}
                      </Badge>
                    )}
                    {ex.equipment && (
                      <Badge size="sm" variant="default">
                        {ex.equipment}
                      </Badge>
                    )}
                  </Group>
                </Stack>
                {renderActions(ex)}
              </Group>
            </Card>
          ))}
        </Stack>
      ) : (
        <Table striped highlightOnHover layout="fixed">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>Name</Table.Th>
              <Table.Th w={180}>Muscle group</Table.Th>
              <Table.Th w={180}>Equipment</Table.Th>
              <Table.Th w={100} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {filtered.map((ex) => (
              <Table.Tr key={ex.id}>
                <Table.Td>
                  <Group gap="xs">
                    <Text truncate>{ex.name}</Text>
                    {ex.is_custom && (
                      <Badge size="xs" variant="light">
                        custom
                      </Badge>
                    )}
                  </Group>
                </Table.Td>
                <Table.Td>{ex.muscle_group ?? "—"}</Table.Td>
                <Table.Td>{ex.equipment ?? "—"}</Table.Td>
                <Table.Td>{renderActions(ex)}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      <Modal
        opened={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit exercise" : "Add exercise"}
      >
        <form onSubmit={form.onSubmit(handleSubmit)}>
          <Stack>
            <TextInput
              label="Name"
              withAsterisk
              {...form.getInputProps("name")}
            />
            <TextInput
              label="Muscle group"
              {...form.getInputProps("muscle_group")}
            />
            <TextInput
              label="Equipment"
              {...form.getInputProps("equipment")}
            />
            <Textarea
              label="Instructions"
              autosize
              minRows={2}
              {...form.getInputProps("instructions")}
            />
            <Group justify="flex-end">
              <Button variant="default" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                loading={createExercise.isPending || updateExercise.isPending}
              >
                Save
              </Button>
            </Group>
          </Stack>
        </form>
      </Modal>
    </Stack>
  );
}
