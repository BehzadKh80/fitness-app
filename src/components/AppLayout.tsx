import { AppShell, Burger, Group, NavLink, Text, ThemeIcon, Title } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconBarbell,
  IconChartLine,
  IconClipboardList,
  IconHome,
  IconListCheck,
} from "@tabler/icons-react";
import { NavLink as RouterNavLink, Outlet, useLocation } from "react-router";

import { ColorSchemeToggle } from "./ColorSchemeToggle";

const NAV = [
  { to: "/", label: "Dashboard", icon: IconHome },
  { to: "/workouts", label: "Workouts", icon: IconBarbell },
  { to: "/exercises", label: "Exercises", icon: IconListCheck },
  { to: "/routines", label: "Routines", icon: IconClipboardList },
  { to: "/progress", label: "Progress", icon: IconChartLine },
];

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const location = useLocation();

  return (
    <AppShell
      header={{ height: 56 }}
      navbar={{
        width: 240,
        breakpoint: "sm",
        collapsed: { mobile: !opened },
      }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group gap="sm">
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <ThemeIcon variant="light" color="brand" size="md" radius="md">
              <IconBarbell size={18} />
            </ThemeIcon>
            <Title order={3}>Fitness</Title>
          </Group>
          <ColorSchemeToggle />
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="md">
        <AppShell.Section grow>
          <Text size="xs" tt="uppercase" fw={700} c="dimmed" mb="xs" px="xs">
            Menu
          </Text>
          {NAV.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              className="app-navlink"
              component={RouterNavLink}
              to={to}
              label={label}
              leftSection={<Icon size={18} />}
              active={
                to === "/"
                  ? location.pathname === "/"
                  : location.pathname.startsWith(to)
              }
              onClick={close}
            />
          ))}
        </AppShell.Section>
        <AppShell.Section>
          <Text size="xs" c="dimmed" px="xs">
            Fitness v0.1.0
          </Text>
        </AppShell.Section>
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
