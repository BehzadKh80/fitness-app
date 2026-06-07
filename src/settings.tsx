import { createContext, useContext, type ReactNode } from "react";
import { useLocalStorage } from "@mantine/hooks";

export type WeightUnit = "kg" | "lb";
export type Sex = "male" | "female" | "other" | "";
export type FitnessGoal =
  | "lose_fat"
  | "build_muscle"
  | "gain_strength"
  | "endurance"
  | "maintain"
  | "";

export interface Settings {
  /** Display name shown on the profile. */
  name: string;
  /** Profile image as a `data:` URL (uploaded) or external link; empty if unset. */
  avatar: string;
  /** Contact email (optional, profile only). */
  email: string;
  /** Biological sex, used for context on the profile. */
  sex: Sex;
  /** Age in years (0 = unset). */
  age: number;
  /** Height in centimetres (0 = unset). */
  heightCm: number;
  /** The user's primary training objective. */
  goal: FitnessGoal;
  /** Target number of workouts per week (0 = no goal). */
  weeklyWorkoutGoal: number;
  /** Target body weight in the active unit (0 = no goal). */
  targetWeight: number;
  /** Show an in-app nudge when you're behind your weekly workout goal. */
  workoutReminders: boolean;
  /** Mantine primary color name (see ACCENT_OPTIONS). */
  accentColor: string;
  /** Unit label shown next to weights throughout the app. */
  weightUnit: WeightUnit;
  /** Initial duration the rest timer starts at, in seconds. */
  defaultRestSeconds: number;
}

export const DEFAULT_SETTINGS: Settings = {
  name: "",
  avatar: "",
  email: "",
  sex: "",
  age: 0,
  heightCm: 0,
  goal: "",
  weeklyWorkoutGoal: 3,
  targetWeight: 0,
  workoutReminders: true,
  accentColor: "brand",
  weightUnit: "kg",
  defaultRestSeconds: 90,
};

/** Fitness goals selectable on the profile. */
export const GOAL_OPTIONS: { value: FitnessGoal; label: string }[] = [
  { value: "lose_fat", label: "Lose fat" },
  { value: "build_muscle", label: "Build muscle" },
  { value: "gain_strength", label: "Gain strength" },
  { value: "endurance", label: "Improve endurance" },
  { value: "maintain", label: "Maintain" },
];

export const SEX_OPTIONS: { value: Exclude<Sex, "">; label: string }[] = [
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

/** Initials derived from a display name, e.g. "Jane Doe" → "JD". */
export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

/** Accent colors selectable in Settings. Values are Mantine color names. */
export const ACCENT_OPTIONS = [
  { value: "brand", label: "Ocean" },
  { value: "teal", label: "Teal" },
  { value: "grape", label: "Grape" },
  { value: "orange", label: "Orange" },
  { value: "red", label: "Red" },
] as const;

export const REST_PRESETS = [60, 90, 120, 180];

interface SettingsContextValue {
  settings: Settings;
  /** Patch one or more fields. */
  update: (patch: Partial<Settings>) => void;
  reset: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useLocalStorage<Settings>({
    key: "fitness-settings",
    defaultValue: DEFAULT_SETTINGS,
    getInitialValueInEffect: false,
  });

  // Merge with defaults so older stored shapes pick up new fields.
  const merged = { ...DEFAULT_SETTINGS, ...settings };

  const update = (patch: Partial<Settings>) =>
    setSettings((prev) => ({ ...DEFAULT_SETTINGS, ...prev, ...patch }));

  const reset = () => setSettings(DEFAULT_SETTINGS);

  return (
    <SettingsContext.Provider value={{ settings: merged, update, reset }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return ctx;
}

/** Convenience hook for the weight unit label (e.g. "kg"). */
export function useWeightUnit(): WeightUnit {
  return useSettings().settings.weightUnit;
}

/** Format a weight value with the active unit, e.g. `formatWeight(80, "kg")`. */
export function formatWeight(
  value: number | null | undefined,
  unit: WeightUnit,
): string {
  if (value == null) return "—";
  return `${value} ${unit}`;
}
