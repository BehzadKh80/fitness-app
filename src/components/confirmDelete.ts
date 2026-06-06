import { modals } from "@mantine/modals";

interface ConfirmDeleteOptions {
  /** What is being deleted, e.g. "Bench Press" or "this workout". */
  target: string;
  /** Optional extra warning shown below the main message. */
  message?: string;
  onConfirm: () => void;
}

/** Opens a standard red confirm dialog before a destructive action. */
export function confirmDelete({ target, message, onConfirm }: ConfirmDeleteOptions) {
  modals.openConfirmModal({
    title: "Confirm deletion",
    centered: true,
    children: message ?? `Are you sure you want to delete ${target}? This cannot be undone.`,
    labels: { confirm: "Delete", cancel: "Cancel" },
    confirmProps: { color: "red" },
    onConfirm,
  });
}
