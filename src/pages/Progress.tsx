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
import { DonutChart, LineChart } from "@mantine/charts";
import { IconTrash } from "@tabler/icons-react";
import dayjs from "dayjs";

import {
  useAddBodyMetric,
  useBodyMetrics,
  useDeleteBodyMetric,
  useExerciseProgress,
  useExercises,
  useMuscleVolume,
} from "../api/hooks";
import { PageHeader } from "../components/PageHeader";
import { confirmDelete } from "../components/confirmDelete";
import { useWeightUnit } from "../settings";

/** Body-measurement fields that can be charted, with display labels. */
const METRIC_FIELDS = [
  { value: "weight", label: "Weight" },
  { value: "body_fat", label: "Body fat %" },
  { value: "waist", label: "Waist" },
  { value: "hips", label: "Hips" },
  { value: "chest", label: "Chest" },
  { value: "arm", label: "Arm" },
  { value: "thigh", label: "Thigh" },
] as const;

type MetricField = (typeof METRIC_FIELDS)[number]["value"];

/** Color palette cycled through donut slices. */
const DONUT_COLORS = [
  "brand.6",
  "teal.6",
  "grape.6",
  "orange.6",
  "red.6",
  "blue.6",
  "lime.6",
  "cyan.6",
];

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
      <MuscleBalancePanel />
    </Stack>
  );
}

function BodyMetricsPanel() {
  const { data: metrics = [] } = useBodyMetrics();
  const addMetric = useAddBodyMetric();
  const deleteMetric = useDeleteBodyMetric();
  const unit = useWeightUnit();

  const [date, setDate] = useState<Date | null>(new Date());
  const [weight, setWeight] = useState<number | "">("");
  const [bodyFat, setBodyFat] = useState<number | "">("");
  const [waist, setWaist] = useState<number | "">("");
  const [hips, setHips] = useState<number | "">("");
  const [chest, setChest] = useState<number | "">("");
  const [arm, setArm] = useState<number | "">("");
  const [thigh, setThigh] = useState<number | "">("");
  const [notes, setNotes] = useState("");
  const [field, setField] = useState<MetricField>("weight");

  const fieldLabel =
    METRIC_FIELDS.find((f) => f.value === field)?.label ?? "Weight";

  const chartData = useMemo(
    () =>
      metrics
        .filter((m) => m[field] != null)
        .map((m) => ({
          date: dayjs(m.date).format("MMM D"),
          [fieldLabel]: m[field] as number,
        })),
    [metrics, field, fieldLabel],
  );

  function handleAdd() {
    if (!date) return;
    const num = (v: number | "") => (v === "" ? null : Number(v));
    addMetric.mutate(
      {
        date: dayjs(date).format("YYYY-MM-DD"),
        weight: num(weight),
        body_fat: num(bodyFat),
        waist: num(waist),
        hips: num(hips),
        chest: num(chest),
        arm: num(arm),
        thigh: num(thigh),
        notes: notes.trim() || null,
      },
      {
        onSuccess: () => {
          setWeight("");
          setBodyFat("");
          setWaist("");
          setHips("");
          setChest("");
          setArm("");
          setThigh("");
          setNotes("");
        },
      },
    );
  }

  return (
    <Card withBorder padding="md">
      <Stack>
        <Group justify="space-between" align="flex-end">
          <Title order={4}>Body metrics</Title>
          <Select
            size="xs"
            w={150}
            data={METRIC_FIELDS as unknown as { value: string; label: string }[]}
            value={field}
            allowDeselect={false}
            onChange={(v) => setField((v as MetricField) ?? "weight")}
          />
        </Group>

        {chartData.length > 0 ? (
          <LineChart
            h={200}
            data={chartData}
            dataKey="date"
            series={[{ name: fieldLabel, color: "brand.5" }]}
            curveType="natural"
            withDots
          />
        ) : (
          <Text c="dimmed" size="sm">
            Log {fieldLabel.toLowerCase()} to see your trend.
          </Text>
        )}

        <Group align="flex-end" wrap="wrap" gap="sm">
          <DateInput
            label="Date"
            value={date}
            onChange={(v) => setDate(v ? new Date(v) : null)}
            w={140}
          />
          <NumberInput
            label={`Weight (${unit})`}
            w={110}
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

        <Group align="flex-end" wrap="wrap" gap="sm">
          <NumberInput
            label="Waist (cm)"
            w={100}
            min={0}
            step={0.5}
            value={waist}
            onChange={(v) => setWaist(v === "" ? "" : Number(v))}
          />
          <NumberInput
            label="Hips (cm)"
            w={100}
            min={0}
            step={0.5}
            value={hips}
            onChange={(v) => setHips(v === "" ? "" : Number(v))}
          />
          <NumberInput
            label="Chest (cm)"
            w={100}
            min={0}
            step={0.5}
            value={chest}
            onChange={(v) => setChest(v === "" ? "" : Number(v))}
          />
          <NumberInput
            label="Arm (cm)"
            w={90}
            min={0}
            step={0.5}
            value={arm}
            onChange={(v) => setArm(v === "" ? "" : Number(v))}
          />
          <NumberInput
            label="Thigh (cm)"
            w={100}
            min={0}
            step={0.5}
            value={thigh}
            onChange={(v) => setThigh(v === "" ? "" : Number(v))}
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
                <Table.Th>Weight ({unit})</Table.Th>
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
            series={[{ name: seriesName, color: "teal.5" }]}
            curveType="natural"
            withDots
          />
        )}
      </Stack>
    </Card>
  );
}

function MuscleBalancePanel() {
  const [days, setDays] = useState("90");
  const { data: volumes = [] } = useMuscleVolume(Number(days));

  const data = useMemo(
    () =>
      volumes.map((v, i) => ({
        name: v.muscle_group,
        value: Math.round(v.volume),
        color: DONUT_COLORS[i % DONUT_COLORS.length],
      })),
    [volumes],
  );

  return (
    <Card withBorder padding="md">
      <Stack>
        <Group justify="space-between" align="flex-end">
          <Title order={4}>Muscle group balance</Title>
          <SegmentedControl
            size="xs"
            value={days}
            onChange={setDays}
            data={[
              { value: "30", label: "30d" },
              { value: "90", label: "90d" },
              { value: "0", label: "All" },
            ]}
          />
        </Group>
        {data.length === 0 ? (
          <Text c="dimmed" size="sm">
            No completed sets in this period yet. Volume balance appears once you
            log some.
          </Text>
        ) : (
          <Group justify="center">
            <DonutChart
              data={data}
              size={220}
              thickness={32}
              withTooltip
              tooltipDataSource="segment"
            />
          </Group>
        )}
      </Stack>
    </Card>
  );
}
