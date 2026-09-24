import type { DragEvent as ReactDragEvent } from "react";

type DropEvent = DragEvent | ReactDragEvent;

export function getDroppedFile(event: DropEvent): File | undefined {
  const transfer = event.dataTransfer;
  if (!transfer) return undefined;

  const files = Array.from(transfer.files ?? []);
  const named = files.find((file) => file.size > 0);
  if (named) return named;

  for (const item of Array.from(transfer.items ?? [])) {
    if (item.kind !== "file") continue;
    const file = item.getAsFile();
    if (file) return file;
  }

  return files[0];
}

export function preventBrowserFileOpen(event: DropEvent) {
  event.preventDefault();
  event.stopPropagation();
}

/** Stop the browser from navigating away when a file is dropped on the page. */
export function bindWindowFileDropGuard() {
  const prevent = (event: DragEvent) => {
    event.preventDefault();
  };
  window.addEventListener("dragover", prevent);
  window.addEventListener("drop", prevent);
  return () => {
    window.removeEventListener("dragover", prevent);
    window.removeEventListener("drop", prevent);
  };
}
