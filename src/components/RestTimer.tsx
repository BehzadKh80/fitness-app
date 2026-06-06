import { useEffect, useRef, useState } from "react";
import {
  ActionIcon,
  Card,
  Group,
  RingProgress,
  Text,
  Tooltip,
} from "@mantine/core";
import { useInterval } from "@mantine/hooks";
import { notifications } from "@mantine/notifications";
import {
  IconPlayerPause,
  IconPlayerPlay,
  IconRefresh,
} from "@tabler/icons-react";

const PRESETS = [60, 90, 120];

function fmt(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function RestTimer() {
  const [duration, setDuration] = useState(90);
  const [remaining, setRemaining] = useState(90);
  const remainingRef = useRef(remaining);
  remainingRef.current = remaining;

  const interval = useInterval(() => {
    if (remainingRef.current <= 1) {
      interval.stop();
      setRemaining(0);
      notifications.show({
        color: "brand",
        title: "Rest over",
        message: "Time for your next set 💪",
      });
      return;
    }
    setRemaining((r) => r - 1);
  }, 1000);

  // Clean up the interval when the timer unmounts.
  useEffect(() => interval.stop, []); // eslint-disable-line react-hooks/exhaustive-deps

  function selectPreset(seconds: number) {
    interval.stop();
    setDuration(seconds);
    setRemaining(seconds);
  }

  function reset() {
    interval.stop();
    setRemaining(duration);
  }

  const pct = duration > 0 ? (remaining / duration) * 100 : 0;

  return (
    <Card padding="sm" w={{ base: "100%", sm: 280 }}>
      <Group wrap="nowrap" justify="space-between">
        <Group wrap="nowrap" gap="sm">
          <RingProgress
            size={64}
            thickness={6}
            roundCaps
            sections={[{ value: pct, color: "brand" }]}
            label={
              <Text ta="center" fw={700} size="sm">
                {fmt(remaining)}
              </Text>
            }
          />
          <Group gap={4}>
            {PRESETS.map((p) => (
              <ActionIcon
                key={p}
                size="sm"
                variant={duration === p ? "filled" : "default"}
                onClick={() => selectPreset(p)}
              >
                <Text size="xs">{p}</Text>
              </ActionIcon>
            ))}
          </Group>
        </Group>
        <Group gap={4} wrap="nowrap">
          <Tooltip label={interval.active ? "Pause" : "Start"}>
            <ActionIcon
              variant="light"
              onClick={() => {
                if (interval.active) {
                  interval.stop();
                } else {
                  if (remaining === 0) setRemaining(duration);
                  interval.start();
                }
              }}
            >
              {interval.active ? (
                <IconPlayerPause size={16} />
              ) : (
                <IconPlayerPlay size={16} />
              )}
            </ActionIcon>
          </Tooltip>
          <Tooltip label="Reset">
            <ActionIcon variant="subtle" onClick={reset}>
              <IconRefresh size={16} />
            </ActionIcon>
          </Tooltip>
        </Group>
      </Group>
    </Card>
  );
}
