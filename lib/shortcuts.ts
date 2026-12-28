export type GlobalShortcutAction = "search" | "quick-add" | "toggle-sidebar" | null;

export interface ShortcutKeyLike {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  target?: {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
  } | null;
}

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

export function isEditableTarget(target: ShortcutKeyLike["target"]): boolean {
  if (!target) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName?.toUpperCase();
  if (tag && EDITABLE_TAGS.has(tag)) return true;
  const ce = target.getAttribute?.("contenteditable");
  return ce === "" || ce === "true";
}

export function resolveGlobalShortcut(
  event: ShortcutKeyLike,
  options: { hasOpenDialog: boolean },
): GlobalShortcutAction {
  if (event.isComposing || event.repeat) return null;

  const key = event.key.toLowerCase();

  // Cmd/Ctrl + K opens global search even when focus is inside an input field.
  if (
    key === "k" &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey
  ) {
    return "search";
  }

  // Cmd/Ctrl + B toggles the desktop sidebar (matches shadcn / Notion / VS Code).
  if (
    key === "b" &&
    (event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    !event.shiftKey &&
    !options.hasOpenDialog
  ) {
    return "toggle-sidebar";
  }

  // Plain "N" opens Quick Add only outside inputs and when no modal dialog is open.
  if (
    key === "n" &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.shiftKey &&
    !options.hasOpenDialog &&
    !isEditableTarget(event.target)
  ) {
    return "quick-add";
  }

  return null;
}
