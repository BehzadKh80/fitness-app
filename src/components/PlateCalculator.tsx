import { useMemo, useState } from "react";
import {
  Badge,
  Box,
  Group,
  Modal,
  NumberInput,
  Stack,
  Text,
} from "@mantine/core";

import { useWeightUnit, type WeightUnit } from "../settings";

/** Standard plate denominations and a sensible default bar weight per unit. */
const PLATES: Record<WeightUnit, number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};
const DEFAULT_BAR: Record<WeightUnit, number> = { kg: 20, lb: 45 };

/** Greedily break the per-side weight into plates; returns plates + leftover. */
function platesPerSide(perSide: number, unit: WeightUnit) {
  const result: number[] = [];
  let remaining = perSide;
  for (const plate of PLATES[unit]) {
    while (remaining >= plate - 1e-9) {
      result.push(plate);
      remaining -= plate;
    }
  }
  return { plates: result, leftover: Math.max(0, remaining) };
}

interface PlateCalculatorProps {
  opened: boolean;
  onClose: () => void;
}

export function PlateCalculator({ opened, onClose }: PlateCalculatorProps) {
  const unit = useWeightUnit();
  const [target, setTarget] = useState<number | "">("");
  const [bar, setBar] = useState<number | "">(DEFAULT_BAR[unit]);

  const calc = useMemo(() => {
    if (target === "" || bar === "") return null;
    const perSide = (Number(target) - Number(bar)) / 2;
    if (perSide < 0) return { error: "Target is below the bar weight." as const };
    return { perSide, ...platesPerSide(perSide, unit) };
  }, [target, bar, unit]);

  return (
    <Modal opened={opened} onClose={onClose} title="Plate calculator" centered>
      <Stack>
        <Group grow>
          <NumberInput
            label={`Target weight (${unit})`}
            placeholder="e.g. 100"
            min={0}
            step={2.5}
            value={target}
            onChange={(v) => setTarget(v === "" ? "" : Number(v))}
          />
          <NumberInput
            label={`Bar (${unit})`}
            min={0}
            step={5}
            value={bar}
            onChange={(v) => setBar(v === "" ? "" : Number(v))}
          />
        </Group>

        {calc && "error" in calc && (
          <Text c="red" size="sm">
            {calc.error}
          </Text>
        )}

        {calc && "plates" in calc && (
          <Stack gap="xs">
            <Text size="sm" c="dimmed">
              Load each side with ({calc.perSide} {unit} per side):
            </Text>
            {calc.plates.length === 0 ? (
              <Text size="sm">Just the bar.</Text>
            ) : (
              <Group gap="xs">
                {calc.plates.map((p, i) => (
                  <Badge
                    key={`${p}-${i}`}
                    size="lg"
                    variant="filled"
                    color="brand"
                    radius="sm"
                  >
                    {p}
                  </Badge>
                ))}
              </Group>
            )}
            {calc.leftover > 1e-6 && (
              <Text size="xs" c="orange">
                {calc.leftover.toFixed(2)} {unit} per side can't be matched with
                standard plates.
              </Text>
            )}
            <Box>
              <Text size="xs" c="dimmed">
                {calc.plates.length} plate{calc.plates.length === 1 ? "" : "s"}{" "}
                per side · {calc.plates.length * 2} total
              </Text>
            </Box>
          </Stack>
        )}
      </Stack>
    </Modal>
  );
}
