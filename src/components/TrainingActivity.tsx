import { useMemo } from "react";
import { Box, Card, Group, Stack, Text, Title, Tooltip } from "@mantine/core";
import dayjs from "dayjs";

import type { Workout } from "../api/types";

const WEEKS = 13;

/** Background color for a day cell based on how many workouts happened that day. */
function cellColor(count: number): string {
  if (count <= 0) return "var(--mantine-color-default-border)";
  if (count === 1) return "var(--mantine-color-brand-4)";
  if (count === 2) return "var(--mantine-color-brand-6)";
  return "var(--mantine-color-brand-8)";
}

/** GitHub-style consistency heatmap + streak stats from workout start dates. */
export function TrainingActivity({ workouts }: { workouts: Workout[] }) {
  const { counts, streak, days } = useMemo(() => {
    const counts = new Map<string, number>();
    for (const w of workouts) {
      const key = dayjs(w.started_at).format("YYYY-MM-DD");
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    // Current streak: consecutive days with ≥1 workout, ending today or yesterday.
    let streak = 0;
    let cursor = dayjs().startOf("day");
    if (!counts.has(cursor.format("YYYY-MM-DD"))) cursor = cursor.subtract(1, "day");
    while (counts.has(cursor.format("YYYY-MM-DD"))) {
      streak += 1;
      cursor = cursor.subtract(1, "day");
    }

    // Grid of WEEKS columns × 7 day rows, ending on the current week.
    const today = dayjs().startOf("day");
    const firstSunday = today.startOf("week").subtract(WEEKS - 1, "week");
    const days: { date: dayjs.Dayjs; count: number; future: boolean }[] = [];
    for (let col = 0; col < WEEKS; col++) {
      for (let row = 0; row < 7; row++) {
        const date = firstSunday.add(col * 7 + row, "day");
        days.push({
          date,
          count: counts.get(date.format("YYYY-MM-DD")) ?? 0,
          future: date.isAfter(today),
        });
      }
    }
    return { counts, streak, days };
  }, [workouts]);

  const startOfWeek = dayjs().startOf("week");
  const startOfMonth = dayjs().startOf("month");
  const thisWeek = workouts.filter((w) =>
    dayjs(w.started_at).isAfter(startOfWeek),
  ).length;
  const thisMonth = workouts.filter((w) =>
    dayjs(w.started_at).isAfter(startOfMonth),
  ).length;

  return (
    <Card padding="md">
      <Stack gap="sm">
        <Group justify="space-between" align="flex-end">
          <Title order={4}>Training activity</Title>
          <Group gap="lg">
            <Stat label="Streak" value={`${streak}d`} />
            <Stat label="This week" value={String(thisWeek)} />
            <Stat label="This month" value={String(thisMonth)} />
          </Group>
        </Group>

        <Box
          style={{
            display: "grid",
            gridTemplateRows: "repeat(7, 1fr)",
            gridAutoFlow: "column",
            gridAutoColumns: "1fr",
            gap: 3,
          }}
        >
          {days.map(({ date, count, future }, i) =>
            future ? (
              <Box key={i} />
            ) : (
              <Tooltip
                key={i}
                withArrow
                label={`${count} workout${count === 1 ? "" : "s"} · ${date.format("MMM D")}`}
              >
                <Box
                  style={{
                    aspectRatio: "1 / 1",
                    borderRadius: 3,
                    backgroundColor: cellColor(count),
                  }}
                />
              </Tooltip>
            ),
          )}
        </Box>

        {counts.size === 0 && (
          <Text size="sm" c="dimmed">
            Finish a workout to start your streak.
          </Text>
        )}
      </Stack>
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <Stack gap={0} align="center">
      <Text fw={700} size="lg" lh={1}>
        {value}
      </Text>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
    </Stack>
  );
}
