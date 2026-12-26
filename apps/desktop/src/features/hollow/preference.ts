import { create } from "zustand";

const key = "void-mind:hollow-mode";
export type CompanionMode = "free" | "fixed" | "off";

function readMode(): CompanionMode {
  try {
    const mode = localStorage.getItem(key);
    if (mode === "fixed" || mode === "off") return mode;
  } catch { /* Session-only when storage is blocked. */ }
  return "free";
}

export const useCompanion = create<{
  mode: CompanionMode;
  saved: boolean;
  change(mode: CompanionMode): void;
}>((set) => ({
  mode: readMode(),
  saved: true,
  change(mode) {
    try {
      localStorage.setItem(key, mode);
      set({ mode, saved: true });
    } catch {
      set({ mode, saved: false });
    }
  }
}));
