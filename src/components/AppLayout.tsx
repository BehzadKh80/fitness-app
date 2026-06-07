import {
  ActionIcon,
  AppShell,
  Avatar,
  Burger,
  Button,
  Group,
  Menu,
  ThemeIcon,
  Title,
  Tooltip,
} from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import {
  IconBarbell,
  IconChartLine,
  IconClipboardList,
  IconHome,
  IconListCheck,
  IconSettings,
  IconUser,
} from "@tabler/icons-react";
import { NavLink as RouterNavLink, Outlet, useLocation } from "react-router";

import { ColorSchemeToggle } from "./ColorSchemeToggle";
import { initialsFromName, useSettings } from "../settings";

const NAV = [
  { to: "/", label: "Dashboard", icon: IconHome },
  { to: "/workouts", label: "Workouts", icon: IconBarbell },
  { to: "/exercises", label: "Exercises", icon: IconListCheck },
  { to: "/routines", label: "Routines", icon: IconClipboardList },
  { to: "/progress", label: "Progress", icon: IconChartLine },
];

export function AppLayout() {
  const [opened, { close, open }] = useDisclosure(false);
  const location = useLocation();
  const { settings } = useSettings();

  const isActive = (to: string) =>
    to === "/" ? location.pathname === "/" : location.pathname.startsWith(to);

  return (
    <AppShell header={{ height: 56 }} padding="md">
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between" wrap="nowrap">
          <Group gap="sm" wrap="nowrap">
            {/* Mobile: burger opens a dropdown with the nav links */}
            <Menu
              opened={opened}
              onChange={(o) => (o ? open() : close())}
              position="bottom-start"
              width={200}
              withinPortal
            >
              <Menu.Target>
                <Burger opened={opened} hiddenFrom="md" size="sm" />
              </Menu.Target>
              <Menu.Dropdown hiddenFrom="md">
                {NAV.map(({ to, label, icon: Icon }) => (
                  <Menu.Item
                    key={to}
                    component={RouterNavLink}
                    to={to}
                    leftSection={<Icon size={18} />}
                    onClick={close}
                  >
                    {label}
                  </Menu.Item>
                ))}
                <Menu.Divider />
                <Menu.Item
                  component={RouterNavLink}
                  to="/settings"
                  leftSection={<IconSettings size={18} />}
                  onClick={close}
                >
                  Settings
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>

            <ThemeIcon variant="light" color="brand" size="md" radius="md">
              <IconBarbell size={18} />
            </ThemeIcon>
            <Title order={3}>Fitness</Title>

            {/* Desktop: horizontal nav links in the header */}
            <Group gap="xs" ml="md" visibleFrom="md" wrap="nowrap">
              {NAV.map(({ to, label, icon: Icon }) => (
                <Button
                  key={to}
                  component={RouterNavLink}
                  to={to}
                  variant={isActive(to) ? "light" : "subtle"}
                  color="brand"
                  size="sm"
                  leftSection={<Icon size={18} />}
                >
                  {label}
                </Button>
              ))}
            </Group>
          </Group>

          <Group gap="xs" wrap="nowrap">
            <Tooltip label="Settings">
              <ActionIcon
                component={RouterNavLink}
                to="/settings"
                variant={isActive("/settings") ? "light" : "default"}
                color="brand"
                size="lg"
                aria-label="Settings"
              >
                <IconSettings size={18} />
              </ActionIcon>
            </Tooltip>
            <ColorSchemeToggle />
            <Tooltip label={settings.name.trim() || "Profile"}>
              <Avatar
                component={RouterNavLink}
                to="/settings"
                src={settings.avatar || undefined}
                size="md"
                radius="xl"
                color="brand"
                variant="filled"
                style={{ cursor: "pointer" }}
                aria-label="Profile"
              >
                {initialsFromName(settings.name) || <IconUser size={18} />}
              </Avatar>
            </Tooltip>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}
