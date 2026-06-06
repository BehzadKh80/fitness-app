import { Card, SimpleGrid, Skeleton, Stack } from "@mantine/core";

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Stack gap="xs">
      <Skeleton height={32} radius="sm" />
      {Array.from({ length: rows }).map((_, i) => (
        <Skeleton key={i} height={44} radius="sm" />
      ))}
    </Stack>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <SimpleGrid cols={{ base: 1, sm: 2, lg: 3 }}>
      {Array.from({ length: count }).map((_, i) => (
        <Card key={i} padding="md">
          <Stack gap="sm">
            <Skeleton height={20} width="60%" radius="sm" />
            <Skeleton height={14} width="90%" radius="sm" />
            <Skeleton height={36} radius="sm" />
          </Stack>
        </Card>
      ))}
    </SimpleGrid>
  );
}
