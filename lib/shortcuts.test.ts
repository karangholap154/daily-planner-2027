import { describe, expect, it } from "vitest";
import { isEditableTarget, resolveGlobalShortcut } from "./shortcuts";

const base = {
  metaKey: false,
  ctrlKey: false,
  altKey: false,
  shiftKey: false,
  repeat: false,
  isComposing: false,
  target: { tagName: "BODY" },
};

describe("isEditableTarget", () => {
  it("recognizes input, textarea, select, and contenteditable elements", () => {
    expect(isEditableTarget({ tagName: "input" })).toBe(true);
    expect(isEditableTarget({ tagName: "TEXTAREA" })).toBe(true);
    expect(isEditableTarget({ tagName: "SELECT" })).toBe(true);
    expect(isEditableTarget({ tagName: "DIV", isContentEditable: true })).toBe(
      true,
    );
    expect(
      isEditableTarget({
        tagName: "DIV",
        getAttribute: (name) => (name === "contenteditable" ? "true" : null),
      }),
    ).toBe(true);
  });

  it("ignores non-editable elements", () => {
    expect(isEditableTarget({ tagName: "BUTTON" })).toBe(false);
    expect(isEditableTarget({ tagName: "BODY" })).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});

describe("resolveGlobalShortcut", () => {
  it("triggers search on Cmd+K or Ctrl+K even inside inputs", () => {
    expect(
      resolveGlobalShortcut(
        { ...base, key: "k", metaKey: true, target: { tagName: "INPUT" } },
        { hasOpenDialog: false },
      ),
    ).toBe("search");
    expect(
      resolveGlobalShortcut(
        { ...base, key: "K", ctrlKey: true, target: { tagName: "TEXTAREA" } },
        { hasOpenDialog: true },
      ),
    ).toBe("search");
  });

  it("ignores Cmd/Ctrl+K when Shift or Alt is also pressed", () => {
    expect(
      resolveGlobalShortcut(
        { ...base, key: "k", ctrlKey: true, shiftKey: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "k", metaKey: true, altKey: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
  });

  it("triggers quick-add on plain N outside inputs with no open dialog", () => {
    expect(
      resolveGlobalShortcut({ ...base, key: "n" }, { hasOpenDialog: false }),
    ).toBe("quick-add");
  });

  it("triggers toggle-sidebar on Cmd+B or Ctrl+B when no dialog is open", () => {
    expect(
      resolveGlobalShortcut(
        { ...base, key: "b", ctrlKey: true },
        { hasOpenDialog: false },
      ),
    ).toBe("toggle-sidebar");
    expect(
      resolveGlobalShortcut(
        { ...base, key: "B", metaKey: true },
        { hasOpenDialog: false },
      ),
    ).toBe("toggle-sidebar");
    expect(
      resolveGlobalShortcut(
        { ...base, key: "b", ctrlKey: true },
        { hasOpenDialog: true },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "b", ctrlKey: true, shiftKey: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
  });

  it("ignores N inside editable targets, with modifiers, or when a dialog is open", () => {
    expect(
      resolveGlobalShortcut(
        { ...base, key: "n", target: { tagName: "INPUT" } },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "n", target: { tagName: "TEXTAREA" } },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut({ ...base, key: "n" }, { hasOpenDialog: true }),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "n", ctrlKey: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "N", shiftKey: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "n", repeat: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
    expect(
      resolveGlobalShortcut(
        { ...base, key: "n", isComposing: true },
        { hasOpenDialog: false },
      ),
    ).toBeNull();
  });
});
