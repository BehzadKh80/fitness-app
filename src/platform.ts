import { isTauri } from "@tauri-apps/api/core";

/**
 * Whether the app is running as a plain web page (vs. inside the Tauri webview).
 * Drives which API transport `src/api/client.ts` selects, and how external links
 * are opened. Evaluated once at module load — the runtime never switches modes.
 */
export const isWebMode = !isTauri();

/** Open a URL in the user's browser, using the right mechanism for each mode. */
export async function openExternal(url: string): Promise<void> {
  if (isWebMode) {
    window.open(url, "_blank", "noopener,noreferrer");
    return;
  }
  // Dynamic import keeps the Tauri plugin off the web build's code path.
  const { openUrl } = await import("@tauri-apps/plugin-opener");
  await openUrl(url);
}
