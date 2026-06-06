import { useMemo } from "react";
import {
  Badge,
  Button,
  Card,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { LineChart } from "@mantine/charts";
import {
  IconBarbell,
  IconChartLine,
  IconListNumbers,
  IconScale,
} from "@tabler/icons-react";
import dayjs from "dayjs";
import { useNavigate } from "react-router";

import { useBodyMetrics, useWorkouts } from "../api/hooks";
import { PageHeader } from "../components/PageHeader";
import { StatCard } from "../components/StatCard";

export function Dashboard() {
  const { data: workouts = [] } = useWorkouts();
  const { data: metrics = [] } = useBodyMetrics();
  const navigate = useNavigate();

  const latestWeight = useMemo(
    () => [...metrics].reverse().find((m) => m.weight != null)?.weight ?? null,
    [metrics],
  );

  const recent = workouts.slice(0, 5);

  const weightData = useMemo(
    () =>
      metrics
        .filter((m) => m.weight != null)
        .map((m) => ({ date: dayjs(m.date).format("MMM D"), Weight: m.weight })),
    [metrics],
  );

  return (
    <Stack>
      <PageHeader title="Dashboard" subtitle="Your training at a glance" />

      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <StatCard
          icon={IconBarbell}
          label="Total workouts"
          value={String(workouts.length)}
        />
        <StatCard
          icon={IconScale}
          label="Latest body weight"
          value={latestWeight != null ? String(latestWeight) : "—"}
          color="violet"
        />
        <StatCard
          icon={IconListNumbers}
          label="Logged entries"
          value={String(metrics.length)}
        />
      </SimpleGrid>

      <Group>
        <Button
          leftSection={<IconBarbell size={16} />}
          onClick={() => navigate("/workouts")}
        >
          Start workout
        </Button>
        <Button
          variant="light"
          leftSection={<IconChartLine size={16} />}
          onClick={() => navigate("/progress")}
        >
          Log metric
        </Button>
      </Group>

      <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="lg">
        <Card padding="md">
          <Stack>
            <Title order={4}>Recent workouts</Title>
            {recent.length === 0 ? (
              <Text c="dimmed" size="sm">
                No workouts yet.
              </Text>
            ) : (
              recent.map((w) => (
                <Group key={w.id} justify="space-between">
                  <Text size="sm">{w.name ?? `Workout #${w.id}`}</Text>
                  <Group gap="xs">
                    <Text size="sm" c="dimmed">
                      {dayjs(w.started_at).format("MMM D")}
                    </Text>
                    {!w.finished_at && (
                      <Badge color="yellow" size="sm" variant="light">
                        active
                      </Badge>
                    )}
                  </Group>
                </Group>
              ))
            )}
          </Stack>
        </Card>

        <Card padding="md">
          <Stack>
            <Title order={4}>Body weight</Title>
            {weightData.length > 0 ? (
              <LineChart
                h={200}
                data={weightData}
                dataKey="date"
                series={[{ name: "Weight", color: "brand.5" }]}
                curveType="natural"
                withDots
              />
            ) : (
              <Text c="dimmed" size="sm">
                Log body weight on the Progress page.
              </Text>
            )}
          </Stack>
        </Card>
      </SimpleGrid>
    </Stack>
  );
}
