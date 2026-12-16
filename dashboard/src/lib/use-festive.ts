import { create } from "zustand";

const KEY = "hatstack-festive";

// Christmas theme runs through December (and New Year's Day), then retires.
// __root.tsx repeats this check before first paint.
const isFestiveSeason = (d = new Date()) =>
  d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() === 1);

interface Festive {
  on: boolean;
  inSeason: boolean;
  init: () => void;
  toggle: () => void;
}

export const useFestive = create<Festive>()((set, get) => ({
  on: false,
  inSeason: false,
  init: () => {
    const inSeason = isFestiveSeason();
    let off = false;
    try {
      off = localStorage.getItem(KEY) === "off";
    } catch {
      // Storage unavailable — default to on in season.
    }
    const on = inSeason && !off;
    document.documentElement.classList.toggle("xmas", on);
    set({ inSeason, on });
  },
  toggle: () => {
    const on = !get().on;
    document.documentElement.classList.toggle("xmas", on);
    try {
      localStorage.setItem(KEY, on ? "on" : "off");
    } catch {
      // Not persisted; still applies for this session.
    }
    set({ on });
  },
}));
