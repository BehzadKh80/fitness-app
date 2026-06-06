import { useMemo, useState } from "react";
import {
  ActionIcon,
  Button,
  Card,
  Group,
  NumberInput,
  Select,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Textarea,
  Title,
} from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { LineChart } from "@mantine/charts";
import { IconTrash } from "@tabler/icons-react";
import dayjs from "dayjs";

import {
  useAddBodyMetric,
  useBodyMetrics,
  useDeleteBodyMetric,
  useExerciseProgress,
  useExercises,
} from "../api/hooks";
import { PageHeader } from "../components/PageHeader";
import { confirmDelete } from "../components/confirmDelete";

export function Progress() {
  return (
    <Stack>
      <PageHeader
        title="Progress"
        subtitle="Track body metrics and per-exercise trends"
      />
      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
        <BodyMetricsPanel />
        <ExerciseProgressPanel />
      </SimpleGrid>
    </Stack>
  );
}

function BodyMetricsPanel() {
  const { data: metrics = [] } = useBodyMetrics();
  const addMetric = useAddBodyMetric();
  const deleteMetric = useDeleteBodyMetric();

  const [date, setDate] = useState<Date | null>(new Date());
  const [weight, setWeight] = useState<number | "">("");
  const [bodyFat, setBodyFat] = useState<number | "">("");
  const [notes, setNotes] = useState("");

  const chartData = useMemo(
    () =>
      metrics
        .filter((m) => m.weight != null)
        .map((m) => ({
          date: dayjs(m.date).format("MMM D"),
          Weight: m.weight,
        })),
    [metrics],
  );

  function handleAdd() {
    if (!date) return;
    addMetric.mutate(
      {
        date: dayjs(date).format("YYYY-MM-DD"),
        weight: weight === "" ? null : Number(weight),
        body_fat: bodyFat === "" ? null : Number(bodyFat),
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => {
          setWeight("");
          setBodyFat("");
          setNotes("");
        },
      },
    );
  }

  return (
    <Card withBorder padding="md">
      <Stack>
        <Title order={4}>Body metrics</Title>

        {chartData.length > 0 ? (
          <LineChart
            h={200}
            data={chartData}
            dataKey="date"
            series={[{ name: "Weight", color: "brand.5" }]}
            curveType="natural"
            withDots
          />
        ) : (
          <Text c="dimmed" size="sm">
            Log body weight to see your trend.
          </Text>
        )}

        <Group align="flex-end" wrap="wrap">
          <DateInput
            label="Date"
            value={date}
            onChange={(v) => setDate(v ? new Date(v) : null)}
            w={140}
          />
          <NumberInput
            label="Weight"
            w={100}
            min={0}
            step={0.1}
            value={weight}
            onChange={(v) => setWeight(v === "" ? "" : Number(v))}
          />
          <NumberInput
            label="Body fat %"
            w={100}
            min={0}
            step={0.1}
            value={bodyFat}
            onChange={(v) => setBodyFat(v === "" ? "" : Number(v))}
          />
        </Group>
        <Textarea
          label="Notes"
          autosize
          minRows={1}
          value={notes}
          onChange={(e) => setNotes(e.currentTarget.value)}
        />
        <Group justify="flex-end">
          <Button onClick={handleAdd} loading={addMetric.isPending}>
            Add entry
          </Button>
        </Group>

        {metrics.length > 0 && (
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Date</Table.Th>
                <Table.Th>Weight</Table.Th>
                <Table.Th>Body fat</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {[...metrics].reverse().map((m) => (
                <Table.Tr key={m.id}>
                  <Table.Td>{dayjs(m.date).format("MMM D, YYYY")}</Table.Td>
                  <Table.Td>{m.weight ?? "—"}</Table.Td>
                  <Table.Td>{m.body_fat != null ? `${m.body_fat}%` : "—"}</Table.Td>
                  <Table.Td>
                    <ActionIcon
                      variant="subtle"
                      color="red"
                      onClick={() =>
                        confirmDelete({
                          target: `the entry from ${dayjs(m.date).format("MMM D, YYYY")}`,
                          onConfirm: () => deleteMetric.mutate(m.id),
                        })
                      }
                    >
                      <IconTrash size={16} />
                    </ActionIcon>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        )}
      </Stack>
    </Card>
  );
}

function ExerciseProgressPanel() {
  const { data: exercises = [] } = useExercises();
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [metric, setMetric] = useState<"max_weight" | "total_volume">(
    "max_weight",
  );
  const { data: points = [] } = useExerciseProgress(
    exerciseId ? Number(exerciseId) : null,
  );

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
    <Card withBorder padding="md">
      <Stack>
        <Title order={4}>Exercise progress</Title>
        <Select
          label="Exercise"
          placeholder="Pick an exercise"
          data={exercises.map((e) => ({ value: String(e.id), label: e.name }))}
          value={exerciseId}
          onChange={setExerciseId}
          searchable
        />
        <SegmentedControl
          value={metric}
          onChange={(v) => setMetric(v as "max_weight" | "total_volume")}
          data={[
            { value: "max_weight", label: "Max weight" },
            { value: "total_volume", label: "Volume" },
          ]}
        />
        {exerciseId == null ? (
          <Text c="dimmed" size="sm">
            Select an exercise to view progress.
          </Text>
        ) : chartData.length === 0 ? (
          <Text c="dimmed" size="sm">
            No completed sets logged for this exercise yet.
          </Text>
        ) : (
          <LineChart
            h={240}
            data={chartData}
            dataKey="date"
            series={[{ name: seriesName, color: "violet.5" }]}
            curveType="natural"
            withDots
          />
        )}
      </Stack>
    </Card>
  );
}
