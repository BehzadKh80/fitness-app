import { useEffect, useMemo } from "react";
import {
  Badge,
  Button,
  Card,
  Group,
  RingProgress,
  SimpleGrid,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { LineChart } from "@mantine/charts";
import { notifications } from "@mantine/notifications";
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
import { TrainingActivity } from "../components/TrainingActivity";
import { formatWeight, useSettings, useWeightUnit } from "../settings";

export function Dashboard() {
  const { data: workouts = [], isSuccess: workoutsLoaded } = useWorkouts();
  const { data: metrics = [] } = useBodyMetrics();
  const unit = useWeightUnit();
  const { settings } = useSettings();
  const navigate = useNavigate();

  const latestWeight = useMemo(
    () => [...metrics].reverse().find((m) => m.weight != null)?.weight ?? null,
    [metrics],
  );

  const recent = workouts.slice(0, 5);

  // Weekly workout-goal progress.
  const startOfWeek = dayjs().startOf("week");
  const thisWeek = workouts.filter((w) =>
    dayjs(w.started_at).isAfter(startOfWeek),
  ).length;
  const weeklyGoal = settings.weeklyWorkoutGoal;
  const weeklyPct =
    weeklyGoal > 0 ? Math.min(100, (thisWeek / weeklyGoal) * 100) : 0;
  const weeklyRemaining = Math.max(0, weeklyGoal - thisWeek);

  // Target body-weight progress.
  const targetWeight = settings.targetWeight;
  const weightDelta =
    targetWeight > 0 && latestWeight != null
      ? latestWeight - targetWeight
      : null;

  // In-app reminder: once a day, nudge if behind the weekly goal and not trained today.
  useEffect(() => {
    if (!settings.workoutReminders || !workoutsLoaded) return;
    const today = dayjs().format("YYYY-MM-DD");
    if (localStorage.getItem("reminder-shown") === today) return;
    const trainedToday = workouts.some((w) =>
      dayjs(w.started_at).isSame(dayjs(), "day"),
    );
    if (trainedToday) return;
    if (weeklyGoal > 0 && thisWeek >= weeklyGoal) return;
    localStorage.setItem("reminder-shown", today);
    notifications.show({
      color: "brand",
      title: "Time to train? 💪",
      message:
        weeklyGoal > 0
          ? `You're ${weeklyRemaining} workout${weeklyRemaining === 1 ? "" : "s"} from your weekly goal.`
          : "Log a workout to keep your streak going.",
    });
  }, [
    settings.workoutReminders,
    workoutsLoaded,
    workouts,
    weeklyGoal,
    thisWeek,
    weeklyRemaining,
  ]);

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
          value={formatWeight(latestWeight, unit)}
          color="teal"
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
        <TrainingActivity workouts={workouts} />

        <Card padding="md">
          <Stack>
            <Title order={4}>Goals</Title>
            <Group wrap="nowrap" align="center">
              <RingProgress
                size={120}
                thickness={12}
                roundCaps
                sections={[{ value: weeklyPct, color: "brand" }]}
                label={
                  <Stack gap={0} align="center">
                    <Text fw={700} size="lg" lh={1}>
                      {thisWeek}/{weeklyGoal || "—"}
                    </Text>
                    <Text size="xs" c="dimmed">
                      this week
                    </Text>
                  </Stack>
                }
              />
              <Stack gap={6} style={{ flex: 1, minWidth: 0 }}>
                {weeklyGoal > 0 ? (
                  <Text size="sm">
                    {weeklyRemaining > 0
                      ? `${weeklyRemaining} workout${weeklyRemaining === 1 ? "" : "s"} to hit your weekly goal.`
                      : "Weekly goal met — nice work! 🎉"}
                  </Text>
                ) : (
                  <Text size="sm" c="dimmed">
                    Set a weekly workout goal in Settings.
                  </Text>
                )}

                {targetWeight > 0 ? (
                  weightDelta != null ? (
                    <Text size="sm">
                      Body weight {formatWeight(latestWeight, unit)} ·{" "}
                      {Math.abs(weightDelta) < 0.05
                        ? "at your target 🎯"
                        : `${Math.abs(weightDelta).toFixed(1)} ${unit} ${weightDelta > 0 ? "above" : "below"} target (${targetWeight} ${unit})`}
                    </Text>
                  ) : (
                    <Text size="sm" c="dimmed">
                      Log body weight to track your {targetWeight} {unit} target.
                    </Text>
                  )
                ) : null}
              </Stack>
            </Group>
          </Stack>
        </Card>
      </SimpleGrid>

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
