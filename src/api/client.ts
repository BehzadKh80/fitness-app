// Transport selector: picks the Tauri IPC or HTTP implementation based on whether
// the app is running inside the desktop webview. Consumers (api/hooks.ts) import the
// `*Api` objects from here and are unaware of which transport is active.
import { isWebMode } from "../platform";
import * as tauri from "./client.tauri";
import * as web from "./client.http";

export const exercisesApi = isWebMode ? web.exercisesApi : tauri.exercisesApi;
export const routinesApi = isWebMode ? web.routinesApi : tauri.routinesApi;
export const workoutsApi = isWebMode ? web.workoutsApi : tauri.workoutsApi;
export const metricsApi = isWebMode ? web.metricsApi : tauri.metricsApi;
export const backupApi = isWebMode ? web.backupApi : tauri.backupApi;
