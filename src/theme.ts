import { createTheme, type MantineColorsTuple } from "@mantine/core";

// Purple — primary accent
const brand: MantineColorsTuple = [
  "#f3e9ff",
  "#e2cdff",
  "#c69dff",
  "#a968ff",
  "#9040ff",
  "#7f27ff",
  "#7717ff",
  "#6510e6",
  "#590bcf",
  "#4d05b8",
];

// Neon violet — secondary accent
const violet: MantineColorsTuple = [
  "#f3edff",
  "#e0d4ff",
  "#bfa6ff",
  "#9d75ff",
  "#7f4bff",
  "#6d31ff",
  "#6425ff",
  "#531ae6",
  "#4914cf",
  "#3d0bb8",
];

export const theme = createTheme({
  primaryColor: "brand",
  primaryShade: { light: 6, dark: 5 },
  autoContrast: true,
  defaultRadius: "md",
  colors: { brand, violet },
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
