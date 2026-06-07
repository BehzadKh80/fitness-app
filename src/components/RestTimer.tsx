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

import { REST_PRESETS, useSettings } from "../settings";

function fmt(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

/** Short two-tone beep via the Web Audio API (no asset needed). */
function beep() {
  try {
    const Ctx =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.5);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
    osc.onended = () => ctx.close();
  } catch {
    /* audio is best-effort */
  }
}

/**
 * @param startSignal Bump this number (e.g. when a set is completed) to reset the
 *   timer to its duration and start counting down automatically.
 */
export function RestTimer({ startSignal = 0 }: { startSignal?: number }) {
  const { settings } = useSettings();
  const [duration, setDuration] = useState(settings.defaultRestSeconds);
  const [remaining, setRemaining] = useState(settings.defaultRestSeconds);
  const remainingRef = useRef(remaining);
  remainingRef.current = remaining;

  const interval = useInterval(() => {
    if (remainingRef.current <= 1) {
      interval.stop();
      setRemaining(0);
      beep();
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

  // Auto-start (reset + run) whenever the parent bumps `startSignal`.
  const durationRef = useRef(duration);
  durationRef.current = duration;
  useEffect(() => {
    if (startSignal === 0) return;
    interval.stop();
    setRemaining(durationRef.current);
    interval.start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startSignal]);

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
            {REST_PRESETS.map((p) => (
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
