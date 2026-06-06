import type { ReactNode } from "react";
import { Button, Card, Center, Stack, Text, ThemeIcon } from "@mantine/core";
import type { Icon } from "@tabler/icons-react";

interface EmptyStateProps {
  icon: Icon;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void; icon?: ReactNode };
}

export function EmptyState({ icon: IconCmp, title, description, action }: EmptyStateProps) {
  return (
    <Card padding="xl">
      <Center mih={180}>
        <Stack align="center" gap="sm">
          <ThemeIcon size={56} radius="xl" variant="light" color="brand">
            <IconCmp size={30} />
          </ThemeIcon>
          <Text fw={600} size="lg">
            {title}
          </Text>
          {description && (
            <Text c="dimmed" size="sm" ta="center" maw={360}>
              {description}
            </Text>
          )}
          {action && (
            <Button
              mt="xs"
              variant="light"
              leftSection={action.icon}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          )}
        </Stack>
      </Center>
    </Card>
  );
}
