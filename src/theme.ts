import { createTheme, type MantineColorsTuple } from "@mantine/core";

// Ocean blue — the default accent
const ocean: MantineColorsTuple = [
  "#e7f5ff",
  "#d0ebff",
  "#a5d8ff",
  "#74c0fc",
  "#4dabf7",
  "#339af0",
  "#228be6",
  "#1c7ed6",
  "#1971c2",
  "#1864ab",
];

const teal: MantineColorsTuple = [
  "#e6fcf5",
  "#c3fae8",
  "#96f2d7",
  "#63e6be",
  "#38d9a9",
  "#20c997",
  "#12b886",
  "#0ca678",
  "#099268",
  "#087f5b",
];

const grape: MantineColorsTuple = [
  "#f8f0fc",
  "#f3d9fa",
  "#eebefa",
  "#e599f7",
  "#da77f2",
  "#cc5de8",
  "#be4bdb",
  "#ae3ec9",
  "#9c36b5",
  "#862e9c",
];

const orange: MantineColorsTuple = [
  "#fff4e6",
  "#ffe8cc",
  "#ffd8a8",
  "#ffc078",
  "#ffa94d",
  "#ff922b",
  "#fd7e14",
  "#f76707",
  "#e8590c",
  "#d9480f",
];

const red: MantineColorsTuple = [
  "#fff5f5",
  "#ffe3e3",
  "#ffc9c9",
  "#ffa8a8",
  "#ff8787",
  "#ff6b6b",
  "#fa5252",
  "#f03e3e",
  "#e03131",
  "#c92a2a",
];

/**
 * Accent palettes keyed by the value stored in settings. The selected one is
 * mapped onto `brand` so every `color="brand"` prop and `--mantine-color-brand-*`
 * CSS variable follows the user's choice. The fixed names (ocean/teal/…) stay
 * available so the Settings swatches can show each accent's true color.
 */
export const ACCENT_PALETTES: Record<string, MantineColorsTuple> = {
  brand: ocean,
  teal,
  grape,
  orange,
  red,
};

export function makeTheme(accentColor: string = "brand") {
  const brand = ACCENT_PALETTES[accentColor] ?? ocean;
  return createTheme({
  primaryColor: "brand",
  primaryShade: { light: 6, dark: 5 },
  autoContrast: true,
  defaultRadius: "md",
  // Soft off-white for surfaces (Card/Paper) instead of glaring pure white
  white: "#f6f8fb",
  colors: { brand, ocean, teal, grape, orange, red },
  fontFamily:
    "Inter, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif",
  headings: {
    fontWeight: "700",
    sizes: {
      h1: { fontSize: "2rem", lineHeight: "1.2" },
      h2: { fontSize: "1.5rem", lineHeight: "1.25" },
    },
  },
  components: {
    Card: {
      defaultProps: { withBorder: true, radius: "md" },
      classNames: { root: "glow-card" },
    },
    Paper: {
      defaultProps: { radius: "md" },
    },
    Button: {
      defaultProps: { radius: "md" },
    },
    ActionIcon: {
      defaultProps: { radius: "md" },
    },
  },
  });
}
