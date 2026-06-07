import { useMemo, useState, type ReactNode } from "react";
import {
  ActionIcon,
  Avatar,
  Box,
  Button,
  Card,
  ColorSwatch,
  Divider,
  FileButton,
  Group,
  NumberInput,
  Paper,
  SegmentedControl,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  Tooltip,
  useMantineColorScheme,
  type MantineColorScheme,
} from "@mantine/core";
import { notifications } from "@mantine/notifications";
import { modals } from "@mantine/modals";
import type { Icon } from "@tabler/icons-react";
import {
  IconAdjustments,
  IconBarbell,
  IconCamera,
  IconCheck,
  IconDatabase,
  IconDeviceDesktop,
  IconDeviceFloppy,
  IconDownload,
  IconMail,
  IconMoon,
  IconPalette,
  IconRotate,
  IconRuler2,
  IconSun,
  IconTargetArrow,
  IconUpload,
  IconUser,
  IconX,
} from "@tabler/icons-react";
import dayjs from "dayjs";

import { PageHeader } from "../components/PageHeader";
import { readFileAsDataUrl } from "../components/ExerciseMedia";
import { backupApi } from "../api/client";
import { useImportData } from "../api/hooks";
import { ACCENT_PALETTES } from "../theme";
import {
  ACCENT_OPTIONS,
  DEFAULT_SETTINGS,
  GOAL_OPTIONS,
  REST_PRESETS,
  SEX_OPTIONS,
  initialsFromName,
  useSettings,
  type FitnessGoal,
  type Settings as SettingsState,
  type Sex,
  type WeightUnit,
} from "../settings";

/** A titled, icon-labelled settings section card. */
function Section({
  icon: IconCmp,
  title,
  description,
  children,
}: {
  icon: Icon;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <Card withBorder padding="lg" radius="md">
      <Stack gap="md">
        <Group gap="sm" wrap="nowrap" align="flex-start">
          <ThemeIcon variant="light" color="brand" size={38} radius="md">
            <IconCmp size={20} />
          </ThemeIcon>
          <Box>
            <Title order={4}>{title}</Title>
            {description && (
              <Text size="sm" c="dimmed">
                {description}
              </Text>
            )}
          </Box>
        </Group>
        <Divider />
        {children}
      </Stack>
    </Card>
  );
}

/** A label + helper text pairing used above a control. */
function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <Stack gap={6}>
      <Box>
        <Text size="sm" fw={500}>
          {label}
        </Text>
        {hint && (
          <Text size="xs" c="dimmed">
            {hint}
          </Text>
        )}
      </Box>
      {children}
    </Stack>
  );
}

/** The editable draft: app settings plus the (separately-stored) color scheme. */
type Draft = SettingsState & { colorScheme: MantineColorScheme };

/** Avatars are stored inline as data URLs, so keep them small. */
const MAX_AVATAR_MB = 5;

export function Settings() {
  const { settings, update } = useSettings();
  const { colorScheme, setColorScheme } = useMantineColorScheme();

  // Saved baseline the draft is compared against to detect changes.
  const saved = useMemo<Draft>(
    () => ({ ...settings, colorScheme }),
    [settings, colorScheme],
  );

  // Working copy edited by the fields; only committed on Save.
  const [draft, setDraft] = useState<Draft>(saved);
  const patch = (p: Partial<Draft>) => setDraft((d) => ({ ...d, ...p }));

  const dirty = useMemo(
    () =>
      (Object.keys(saved) as (keyof Draft)[]).some((k) => draft[k] !== saved[k]),
    [draft, saved],
  );

  const save = () => {
    const { colorScheme: scheme, ...rest } = draft;
    update(rest);
    setColorScheme(scheme);
    notifications.show({
      color: "teal",
      title: "Settings saved",
      message: "Your changes have been applied.",
    });
  };

  const discard = () => setDraft(saved);

  const loadDefaults = () =>
    setDraft((d) => ({ ...DEFAULT_SETTINGS, colorScheme: d.colorScheme }));

  async function handleAvatar(file: File | null) {
    if (!file) return;
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) {
      notifications.show({
        color: "red",
        title: "Image too large",
        message: `Please choose an image under ${MAX_AVATAR_MB} MB.`,
      });
      return;
    }
    patch({ avatar: await readFileAsDataUrl(file) });
  }

  const importData = useImportData();

  async function handleExport() {
    try {
      const data = await backupApi.export();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fitness-backup-${dayjs().format("YYYY-MM-DD")}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      notifications.show({
        color: "red",
        title: "Export failed",
        message: String(e),
      });
    }
  }

  async function handleImportFile(file: File | null) {
    if (!file) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(await file.text());
    } catch {
      notifications.show({
        color: "red",
        title: "Invalid file",
        message: "That file isn't valid JSON.",
      });
      return;
    }
    modals.openConfirmModal({
      title: "Replace all data?",
      children: (
        <Text size="sm">
          Importing replaces all current exercises, routines, workouts and
          metrics with the backup's contents. This can't be undone.
        </Text>
      ),
      labels: { confirm: "Import & replace", cancel: "Cancel" },
      confirmProps: { color: "red" },
      onConfirm: () => importData.mutate(parsed),
    });
  }

  const goalLabel = GOAL_OPTIONS.find((g) => g.value === draft.goal)?.label;

  return (
    <Stack gap="lg" pb={dirty ? 72 : 0}>
      <PageHeader
        title="Settings"
        subtitle="Personalize the app to your liking"
        actions={
          <Button
            variant="default"
            leftSection={<IconRotate size={16} />}
            onClick={loadDefaults}
          >
            Reset to defaults
          </Button>
        }
      />

      {/* Profile */}
      <Card withBorder padding="lg" radius="md">
        <Stack gap="md">
          <Group gap="md" wrap="nowrap" align="flex-start">
            <Stack gap={6} align="center">
              <Avatar
                size={72}
                radius="50%"
                color="brand"
                variant="filled"
                src={draft.avatar || undefined}
              >
                {initialsFromName(draft.name) || <IconUser size={34} />}
              </Avatar>
              <Group gap={2} wrap="nowrap">
                <FileButton accept="image/*" onChange={handleAvatar}>
                  {(props) => (
                    <Button
                      {...props}
                      size="compact-xs"
                      variant="subtle"
                      leftSection={<IconCamera size={14} />}
                    >
                      {draft.avatar ? "Change" : "Add photo"}
                    </Button>
                  )}
                </FileButton>
                {draft.avatar && (
                  <Tooltip label="Remove photo" withArrow>
                    <ActionIcon
                      size="sm"
                      variant="subtle"
                      color="red"
                      onClick={() => patch({ avatar: "" })}
                      aria-label="Remove photo"
                    >
                      <IconX size={14} />
                    </ActionIcon>
                  </Tooltip>
                )}
              </Group>
            </Stack>
            <Box style={{ flex: 1, minWidth: 0 }}>
              <Title order={3} lineClamp={1}>
                {draft.name.trim() || "Your profile"}
              </Title>
              <Group gap="xs" mt={2}>
                {draft.email ? (
                  <Group gap={4} wrap="nowrap">
                    <IconMail size={14} color="var(--mantine-color-dimmed)" />
                    <Text size="sm" c="dimmed" lineClamp={1}>
                      {draft.email}
                    </Text>
                  </Group>
                ) : (
                  <Text size="sm" c="dimmed">
                    Add your details below
                  </Text>
                )}
                {goalLabel && (
                  <Group gap={4} wrap="nowrap">
                    <IconTargetArrow
                      size={14}
                      color="var(--mantine-color-dimmed)"
                    />
                    <Text size="sm" c="dimmed">
                      {goalLabel}
                    </Text>
                  </Group>
                )}
              </Group>
            </Box>
          </Group>

          <Divider />

          <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
            <TextInput
              label="Name"
              placeholder="Jane Doe"
              leftSection={<IconUser size={16} />}
              value={draft.name}
              onChange={(e) => patch({ name: e.currentTarget.value })}
            />
            <TextInput
              label="Email"
              placeholder="you@example.com"
              type="email"
              leftSection={<IconMail size={16} />}
              value={draft.email}
              onChange={(e) => patch({ email: e.currentTarget.value })}
            />
            <Select
              label="Sex"
              placeholder="Select"
              clearable
              data={SEX_OPTIONS}
              value={draft.sex || null}
              onChange={(v) => patch({ sex: (v ?? "") as Sex })}
            />
            <Select
              label="Primary goal"
              placeholder="Select"
              clearable
              leftSection={<IconTargetArrow size={16} />}
              data={GOAL_OPTIONS}
              value={draft.goal || null}
              onChange={(v) => patch({ goal: (v ?? "") as FitnessGoal })}
            />
            <NumberInput
              label="Age"
              placeholder="—"
              min={0}
              max={120}
              suffix=" yrs"
              value={draft.age || ""}
              onChange={(v) => patch({ age: v === "" ? 0 : Number(v) })}
            />
            <NumberInput
              label="Height"
              placeholder="—"
              min={0}
              max={272}
              suffix=" cm"
              value={draft.heightCm || ""}
              onChange={(v) => patch({ heightCm: v === "" ? 0 : Number(v) })}
            />
          </SimpleGrid>
        </Stack>
      </Card>

      {/* Goals */}
      <Section
        icon={IconTargetArrow}
        title="Goals"
        description="Targets used to track progress on your dashboard."
      >
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Field
            label="Weekly workout goal"
            hint="Sessions you aim to complete each week."
          >
            <NumberInput
              min={0}
              max={14}
              placeholder="e.g. 3"
              value={draft.weeklyWorkoutGoal || ""}
              onChange={(v) =>
                patch({ weeklyWorkoutGoal: v === "" ? 0 : Number(v) })
              }
            />
          </Field>
          <Field label="Target body weight" hint="Your goal weight.">
            <NumberInput
              min={0}
              step={0.5}
              placeholder="—"
              suffix={` ${draft.weightUnit}`}
              value={draft.targetWeight || ""}
              onChange={(v) =>
                patch({ targetWeight: v === "" ? 0 : Number(v) })
              }
            />
          </Field>
        </SimpleGrid>
        <Switch
          mt="xs"
          label="Workout reminders"
          description="Nudge me once a day when I'm behind my weekly goal."
          checked={draft.workoutReminders}
          onChange={(e) =>
            patch({ workoutReminders: e.currentTarget.checked })
          }
        />
      </Section>

      {/* Appearance */}
      <Section
        icon={IconPalette}
        title="Appearance"
        description="Tune the look and feel of the app."
      >
        <Field label="Color scheme">
          <SegmentedControl
            value={draft.colorScheme}
            onChange={(v) => patch({ colorScheme: v as MantineColorScheme })}
            data={[
              {
                value: "light",
                label: (
                  <Group gap={6} justify="center" wrap="nowrap">
                    <IconSun size={16} />
                    <span>Light</span>
                  </Group>
                ),
              },
              {
                value: "dark",
                label: (
                  <Group gap={6} justify="center" wrap="nowrap">
                    <IconMoon size={16} />
                    <span>Dark</span>
                  </Group>
                ),
              },
              {
                value: "auto",
                label: (
                  <Group gap={6} justify="center" wrap="nowrap">
                    <IconDeviceDesktop size={16} />
                    <span>System</span>
                  </Group>
                ),
              },
            ]}
          />
        </Field>

        <Field label="Accent color" hint="Used for highlights and primary actions.">
          <Group gap="sm">
            {ACCENT_OPTIONS.map((opt) => {
              const selected = draft.accentColor === opt.value;
              const swatch = ACCENT_PALETTES[opt.value][6];
              return (
                <Tooltip key={opt.value} label={opt.label} withArrow>
                  <ColorSwatch
                    component="button"
                    color={swatch}
                    onClick={() => patch({ accentColor: opt.value })}
                    size={34}
                    style={{
                      cursor: "pointer",
                      color: "#fff",
                      border: selected
                        ? `2px solid ${swatch}`
                        : "2px solid transparent",
                      outline: selected
                        ? "2px solid var(--mantine-color-default-border)"
                        : "none",
                      outlineOffset: 2,
                    }}
                    aria-label={opt.label}
                  >
                    {selected && <IconCheck size={18} />}
                  </ColorSwatch>
                </Tooltip>
              );
            })}
          </Group>
        </Field>
      </Section>

      {/* Units */}
      <Section
        icon={IconRuler2}
        title="Units"
        description="How measurements are displayed across the app."
      >
        <Field label="Weight unit" hint="The label shown next to weights everywhere.">
          <SegmentedControl
            w={260}
            value={draft.weightUnit}
            onChange={(v) => patch({ weightUnit: v as WeightUnit })}
            data={[
              { value: "kg", label: "Kilograms (kg)" },
              { value: "lb", label: "Pounds (lb)" },
            ]}
          />
        </Field>
      </Section>

      {/* Workout */}
      <Section
        icon={IconBarbell}
        title="Workout"
        description="Defaults applied while you train."
      >
        <Field
          label="Default rest timer"
          hint="The duration the rest timer starts at during a workout."
        >
          <Group align="flex-end" gap="sm">
            <SegmentedControl
              value={
                REST_PRESETS.includes(draft.defaultRestSeconds)
                  ? String(draft.defaultRestSeconds)
                  : ""
              }
              onChange={(v) => patch({ defaultRestSeconds: Number(v) })}
              data={REST_PRESETS.map((p) => ({
                value: String(p),
                label: `${p}s`,
              }))}
            />
            <NumberInput
              label="Custom"
              leftSection={<IconAdjustments size={16} />}
              w={140}
              min={5}
              max={3600}
              step={5}
              suffix=" s"
              value={draft.defaultRestSeconds}
              onChange={(v) =>
                patch({ defaultRestSeconds: v === "" ? 5 : Number(v) })
              }
            />
          </Group>
        </Field>
      </Section>

      {/* Data */}
      <Section
        icon={IconDatabase}
        title="Data"
        description="Back up your training data or restore it from a file."
      >
        <Group>
          <Button
            variant="default"
            leftSection={<IconDownload size={16} />}
            onClick={handleExport}
          >
            Export backup
          </Button>
          <FileButton accept="application/json,.json" onChange={handleImportFile}>
            {(props) => (
              <Button
                {...props}
                variant="default"
                leftSection={<IconUpload size={16} />}
                loading={importData.isPending}
              >
                Import backup
              </Button>
            )}
          </FileButton>
        </Group>
        <Text size="xs" c="dimmed">
          Export downloads a JSON snapshot of everything. Import replaces all
          current data with that snapshot.
        </Text>
      </Section>

      {/* Sticky action bar — only visible once something changed. */}
      {dirty && (
        <Paper
          withBorder
          radius="md"
          p="sm"
          shadow="md"
          style={{
            position: "sticky",
            bottom: "calc(var(--mantine-spacing-md) + var(--safe-bottom, 0px))",
            zIndex: 10,
          }}
        >
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" c="dimmed">
              You have unsaved changes
            </Text>
            <Group gap="sm" wrap="nowrap">
              <Button variant="default" onClick={discard}>
                Discard
              </Button>
              <Button
                leftSection={<IconDeviceFloppy size={16} />}
                onClick={save}
              >
                Save changes
              </Button>
            </Group>
          </Group>
        </Paper>
      )}
    </Stack>
  );
}
