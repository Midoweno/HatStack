import { create } from "zustand";

// How the due tile reads in the Priority view: days left, or the calendar
// date. Remembered on this device.
export type DueStyle = "countdown" | "date";

const KEY = "hatstack-due-style";

function saved(): DueStyle {
  try {
    return localStorage.getItem(KEY) === "date" ? "date" : "countdown";
  } catch {
    return "countdown";
  }
}

export const useDueStyle = create<{ style: DueStyle; setStyle: (s: DueStyle) => void }>((set) => ({
  style: saved(),
  setStyle: (style) => {
    try {
      localStorage.setItem(KEY, style);
    } catch {
      // Not persisted; still applies for this session.
    }
    set({ style });
  },
}));
