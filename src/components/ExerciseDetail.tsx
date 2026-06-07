import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Divider,
  Group,
  Modal,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Text,
} from "@mantine/core";
import { LineChart } from "@mantine/charts";
import { IconEdit } from "@tabler/icons-react";
import dayjs from "dayjs";

import { useExerciseProgress, useExerciseRecords } from "../api/hooks";
import type { Exercise } from "../api/types";
import { useWeightUnit } from "../settings";
import { MediaPreview } from "./ExerciseMedia";

interface ExerciseDetailProps {
  exercise: Exercise | null;
  onClose: () => void;
  onEdit: (ex: Exercise) => void;
}

/** Small labelled block used for each section of the detail view. */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <Stack gap={4}>
      <Text size="xs" fw={600} c="dimmed" tt="uppercase">
        {label}
      </Text>
      {children}
    </Stack>
  );
}

/** A compact PR stat tile. */
function Record({ label, value }: { label: string; value: string }) {
  return (
    <Paper withBorder radius="md" p="xs">
      <Text fw={700} size="lg" lh={1.1}>
        {value}
      </Text>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
    </Paper>
  );
}

export function ExerciseDetail({ exercise, onClose, onEdit }: ExerciseDetailProps) {
  const unit = useWeightUnit();
  const [metric, setMetric] = useState<"max_weight" | "total_volume">(
    "max_weight",
  );
  const { data: points = [] } = useExerciseProgress(exercise?.id ?? null);
  const { data: records } = useExerciseRecords(exercise?.id ?? null);

  const chartData = useMemo(
    () =>
      points.map((p) => ({
        date: dayjs(p.date).format("MMM D"),
        "Max weight": p.max_weight ?? 0,
        Volume: p.total_volume,
      })),
    [points],
  );

  const seriesName = metric === "max_weight" ? "Max weight" : "Volume";

  return (
    <Modal
      opened={!!exercise}
      onClose={onClose}
      title={exercise?.name}
      size="lg"
      centered
    >
      {exercise && (
        <Stack gap="md">
          <Group gap="xs">
            {exercise.is_custom && (
              <Badge variant="light" color="grape">
                custom
              </Badge>
            )}
            {exercise.muscle_group && (
              <Badge variant="light" color="brand">
                {exercise.muscle_group}
              </Badge>
            )}
            {exercise.equipment && (
              <Badge variant="default">{exercise.equipment}</Badge>
            )}
          </Group>

          <Field label="Instructions">
            {exercise.instructions ? (
              <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                {exercise.instructions}
              </Text>
            ) : (
              <Text size="sm" c="dimmed">
                No instructions added.
              </Text>
            )}
          </Field>

          <Field label="How-to guide">
            {exercise.media_url ? (
              <MediaPreview url={exercise.media_url} large />
            ) : (
              <Text size="sm" c="dimmed">
                No guide added.
              </Text>
            )}
          </Field>

          <Divider />

          <Field label="Personal records">
            {records &&
            (records.best_weight != null ||
              records.best_e1rm != null ||
              records.best_volume != null) ? (
              <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
                <Record
                  label="Top weight"
                  value={
                    records.best_weight != null
                      ? `${records.best_weight} ${unit}`
                      : "—"
                  }
                />
                <Record
                  label="Most reps"
                  value={records.best_reps != null ? String(records.best_reps) : "—"}
                />
                <Record
                  label="Best set vol."
                  value={
                    records.best_volume != null
                      ? `${Math.round(records.best_volume)} ${unit}`
                      : "—"
                  }
                />
                <Record
                  label="Est. 1RM"
                  value={
                    records.best_e1rm != null
                      ? `${records.best_e1rm.toFixed(1)} ${unit}`
                      : "—"
                  }
                />
              </SimpleGrid>
            ) : (
              <Text size="sm" c="dimmed">
                Complete some sets to set records.
              </Text>
            )}
          </Field>

          <Divider />

          <Field label="Progress">
            <SegmentedControl
              size="xs"
              value={metric}
              onChange={(v) => setMetric(v as "max_weight" | "total_volume")}
              data={[
                { value: "max_weight", label: `Max weight (${unit})` },
                { value: "total_volume", label: "Volume" },
              ]}
            />
            {chartData.length === 0 ? (
              <Text size="sm" c="dimmed">
                No completed sets logged for this exercise yet.
              </Text>
            ) : (
              <LineChart
                h={220}
                data={chartData}
                dataKey="date"
                series={[{ name: seriesName, color: "teal.5" }]}
                curveType="natural"
                withDots
              />
            )}
          </Field>

          <Divider />

          <Group justify="space-between">
            <Text size="xs" c="dimmed">
              Added {dayjs(exercise.created_at).format("MMM D, YYYY")}
            </Text>
            <Button
              variant="light"
              leftSection={<IconEdit size={16} />}
              onClick={() => onEdit(exercise)}
            >
              Edit
            </Button>
          </Group>
        </Stack>
      )}
    </Modal>
  );
}
