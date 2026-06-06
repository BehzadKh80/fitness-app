import { Card, Group, Stack, Text, ThemeIcon } from "@mantine/core";
import type { Icon } from "@tabler/icons-react";

interface StatCardProps {
  icon: Icon;
  label: string;
  value: string;
  subtext?: string;
  color?: string;
}

export function StatCard({
  icon: IconCmp,
  label,
  value,
  subtext,
  color = "brand",
}: StatCardProps) {
  return (
    <Card padding="lg">
      <Group wrap="nowrap">
        <ThemeIcon size={48} radius="md" variant="light" color={color}>
          <IconCmp size={26} />
        </ThemeIcon>
        <Stack gap={0}>
          <Text size="sm" c="dimmed">
            {label}
          </Text>
          <Text fw={700} size="1.6rem" lh={1.1}>
            {value}
          </Text>
          {subtext && (
            <Text size="xs" c="dimmed">
              {subtext}
            </Text>
          )}
        </Stack>
      </Group>
    </Card>
  );
}
