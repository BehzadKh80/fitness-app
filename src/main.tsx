import React, { useMemo } from "react";
import ReactDOM from "react-dom/client";
import { MantineProvider } from "@mantine/core";
import { ModalsProvider } from "@mantine/modals";
import { Notifications } from "@mantine/notifications";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createBrowserRouter, RouterProvider } from "react-router";

import "@mantine/core/styles.css";
import "@mantine/charts/styles.css";
import "@mantine/dates/styles.css";
import "@mantine/notifications/styles.css";
import "./theme.css";

import { makeTheme } from "./theme";
import { SettingsProvider, useSettings } from "./settings";

import { AppLayout } from "./components/AppLayout";
import { Dashboard } from "./pages/Dashboard";
import { Workouts } from "./pages/Workouts";
import { Exercises } from "./pages/Exercises";
import { Routines } from "./pages/Routines";
import { Progress } from "./pages/Progress";
import { Settings } from "./pages/Settings";

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false } },
});

export const router = createBrowserRouter([
  {
    path: "/",
    element: <AppLayout />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "workouts", element: <Workouts /> },
      { path: "exercises", element: <Exercises /> },
      { path: "routines", element: <Routines /> },
      { path: "progress", element: <Progress /> },
      { path: "settings", element: <Settings /> },
    ],
  },
]);

/** Builds the Mantine theme from the user's accent-color setting. */
function ThemedApp() {
  const { settings } = useSettings();
  const theme = useMemo(
    () => makeTheme(settings.accentColor),
    [settings.accentColor],
  );

  return (
    <MantineProvider theme={theme} defaultColorScheme="dark">
      <Notifications />
      <ModalsProvider>
        <RouterProvider router={router} />
      </ModalsProvider>
    </MantineProvider>
  );
}

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <SettingsProvider>
        <ThemedApp />
      </SettingsProvider>
    </QueryClientProvider>
  </React.StrictMode>,
);
