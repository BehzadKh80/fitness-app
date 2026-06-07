import { useMemo, useState } from "react";
import {
  ActionIcon,
  Anchor,
  Badge,
  Button,
  Card,
  FileButton,
  Group,
  Modal,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Textarea,
  Tooltip,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useMediaQuery } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconBarbell,
  IconEdit,
  IconExternalLink,
  IconEye,
  IconLink,
  IconPhoto,
  IconPlayerPlay,
  IconPlus,
  IconSearch,
  IconTrash,
  IconUpload,
  IconX,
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
import { ExerciseDetail } from "../components/ExerciseDetail";
import {
  MediaPreview,
  isUploaded,
  mediaKind,
  readFileAsDataUrl,
} from "../components/ExerciseMedia";
import { openExternal } from "../platform";

/** Largest file we'll inline as a data URL; bigger media should use a link. */
const MAX_MEDIA_MB = 25;
const MAX_MEDIA_BYTES = MAX_MEDIA_MB * 1024 * 1024;

type MediaMode = "link" | "upload";

interface FormValues {
  name: string;
  muscle_group: string;
  equipment: string;
  instructions: string;
  media_url: string;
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
  const [mediaMode, setMediaMode] = useState<MediaMode>("link");
  const [uploadName, setUploadName] = useState("");
  const [viewing, setViewing] = useState<Exercise | null>(null);
  const [detail, setDetail] = useState<Exercise | null>(null);

  const isMobile = useMediaQuery("(max-width: 48em)", false, {
    getInitialValueInEffect: false,
  });

  const form = useForm<FormValues>({
    initialValues: {
      name: "",
      muscle_group: "",
      equipment: "",
      instructions: "",
      media_url: "",
    },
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
    form.setValues({
      name: "",
      muscle_group: "",
      equipment: "",
      instructions: "",
      media_url: "",
    });
    setMediaMode("link");
    setUploadName("");
    setModalOpen(true);
  }

  function openEdit(ex: Exercise) {
    setEditing(ex);
    const media = ex.media_url ?? "";
    form.setValues({
      name: ex.name,
      muscle_group: ex.muscle_group ?? "",
      equipment: ex.equipment ?? "",
      instructions: ex.instructions ?? "",
      media_url: media,
    });
    setMediaMode(isUploaded(media) ? "upload" : "link");
    setUploadName(isUploaded(media) ? "Uploaded file" : "");
    setModalOpen(true);
  }

  async function handleFile(file: File | null) {
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) {
      notifications.show({
        color: "red",
        title: "File too large",
        message: `Please choose a file under ${MAX_MEDIA_MB} MB, or paste a link instead.`,
      });
      return;
    }
    const dataUrl = await readFileAsDataUrl(file);
    form.setFieldValue("media_url", dataUrl);
    setUploadName(file.name);
  }

  function clearMedia() {
    form.setFieldValue("media_url", "");
    setUploadName("");
  }

  /** Show inline when possible, otherwise open the link externally. */
  function viewMedia(ex: Exercise) {
    if (!ex.media_url) return;
    if (mediaKind(ex.media_url)) {
      setViewing(ex);
    } else {
      openExternal(ex.media_url).catch(() => setViewing(ex));
    }
  }

  /** Open the read-only detail view; editing from there reuses the form. */
  function openDetailEdit(ex: Exercise) {
    setDetail(null);
    openEdit(ex);
  }

  function renderActions(ex: Exercise) {
    return (
      <Group gap="xs" justify="flex-end" wrap="nowrap">
        <Tooltip label="View details" withArrow>
          <ActionIcon
            variant="subtle"
            color="gray"
            onClick={() => setDetail(ex)}
            aria-label="View details"
          >
            <IconEye size={16} />
          </ActionIcon>
        </Tooltip>
        {ex.media_url && (
          <Tooltip label="View how-to" withArrow>
            <ActionIcon
              variant="subtle"
              color="brand"
              onClick={() => viewMedia(ex)}
              aria-label="View how-to"
            >
              {mediaKind(ex.media_url) === "image" ? (
                <IconPhoto size={16} />
              ) : mediaKind(ex.media_url) === "video" ? (
                <IconPlayerPlay size={16} />
              ) : (
                <IconExternalLink size={16} />
              )}
            </ActionIcon>
          </Tooltip>
        )}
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
      media_url: values.media_url.trim() || null,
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
                    <Anchor
                      component="button"
                      type="button"
                      fw={600}
                      c="inherit"
                      underline="hover"
                      onClick={() => setDetail(ex)}
                      style={{ minWidth: 0, textAlign: "left" }}
                      truncate
                    >
                      {ex.name}
                    </Anchor>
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
                  <Group gap="xs" wrap="nowrap">
                    <Anchor
                      component="button"
                      type="button"
                      c="inherit"
                      underline="hover"
                      onClick={() => setDetail(ex)}
                      style={{ minWidth: 0, textAlign: "left" }}
                      truncate
                    >
                      {ex.name}
                    </Anchor>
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

            <Stack gap={6}>
              <Text size="sm" fw={500}>
                How-to guide
              </Text>
              <Text size="xs" c="dimmed">
                Add a link or upload an image/video showing how to perform this
                movement.
              </Text>
              <SegmentedControl
                value={mediaMode}
                onChange={(v) => setMediaMode(v as MediaMode)}
                data={[
                  {
                    value: "link",
                    label: (
                      <Group gap={6} justify="center" wrap="nowrap">
                        <IconLink size={14} />
                        <span>Link</span>
                      </Group>
                    ),
                  },
                  {
                    value: "upload",
                    label: (
                      <Group gap={6} justify="center" wrap="nowrap">
                        <IconUpload size={14} />
                        <span>Upload</span>
                      </Group>
                    ),
                  },
                ]}
              />

              {mediaMode === "link" ? (
                <TextInput
                  placeholder="https://youtube.com/watch?v=…"
                  leftSection={<IconLink size={16} />}
                  value={
                    isUploaded(form.values.media_url)
                      ? ""
                      : form.values.media_url
                  }
                  onChange={(e) => {
                    form.setFieldValue("media_url", e.currentTarget.value);
                    setUploadName("");
                  }}
                />
              ) : (
                <Group gap="sm" wrap="nowrap">
                  <FileButton accept="image/*,video/*" onChange={handleFile}>
                    {(props) => (
                      <Button
                        {...props}
                        variant="default"
                        leftSection={<IconUpload size={16} />}
                      >
                        {uploadName ? "Replace file" : "Choose file"}
                      </Button>
                    )}
                  </FileButton>
                  {uploadName && (
                    <Text size="sm" c="dimmed" truncate style={{ maxWidth: 180 }}>
                      {uploadName}
                    </Text>
                  )}
                  <Text size="xs" c="dimmed">
                    Max {MAX_MEDIA_MB} MB
                  </Text>
                </Group>
              )}

              {form.values.media_url && (
                <Card withBorder padding="xs" radius="md">
                  <Group justify="space-between" wrap="nowrap" mb={6}>
                    <Text size="xs" c="dimmed">
                      Preview
                    </Text>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      size="sm"
                      onClick={clearMedia}
                      aria-label="Remove media"
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </Group>
                  <MediaPreview url={form.values.media_url} />
                </Card>
              )}
            </Stack>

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

      <Modal
        opened={!!viewing}
        onClose={() => setViewing(null)}
        title={viewing ? `${viewing.name} — how to` : ""}
        size="lg"
        centered
      >
        {viewing?.media_url && <MediaPreview url={viewing.media_url} large />}
      </Modal>

      <ExerciseDetail
        exercise={detail}
        onClose={() => setDetail(null)}
        onEdit={openDetailEdit}
      />
    </Stack>
  );
}
