import { format } from "date-fns";
import { create } from "zustand";
import { useDashboard } from "./dashboard-store";
import type { Task } from "./dashboard-types";

// One reward picked for today, unlocked by finishing everything in the Today
// section. Kept on this device only, and starts over at midnight.
const KEY = "hatstack-todays-reward";

interface Saved {
  date: string;
  pick?: string;
  // The finished tasks that earned the unlock. While set, the reward stays
  // unlocked even if new tasks are moved into Today.
  unlockedBy?: string[];
}

const dayKey = (time = Date.now()) => format(time, "yyyy-MM-dd");

// The Today section's tasks: what's still open, and what was finished today.
export function todayProgress(tasks: Task[]) {
  const mine = tasks.filter(
    (t) => t.space !== "chi" && !t.parentTaskId && t.starred && t.starBucket === "today",
  );
  const today = dayKey();
  return {
    open: mine.filter((t) => !t.completed),
    done: mine.filter((t) => t.completed && t.completedAt && dayKey(t.completedAt) === today),
  };
}

function load(): Saved {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (raw?.date === dayKey()) return raw;
  } catch {
    // Unreadable or unavailable; start fresh.
  }
  return { date: dayKey() };
}

interface TodaysRewardState {
  saved: Saved;
  pick: (name: string) => void;
  check: (tasks: Task[]) => void;
}

export const useTodaysReward = create<TodaysRewardState>((set, get) => {
  const write = (saved: Saved) => {
    try {
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch {
      // Not persisted; still applies for this session.
    }
    set({ saved });
  };
  const current = () => (get().saved.date === dayKey() ? get().saved : { date: dayKey() });

  return {
    saved: load(),
    pick: (name) => write({ ...current(), pick: name }),
    check: (tasks) => {
      const saved = current();
      let unlockedBy = saved.unlockedBy;
      // Un-checking a task that earned the reward takes the unlock back.
      if (unlockedBy && tasks.some((t) => !t.completed && unlockedBy?.includes(t.id))) {
        unlockedBy = undefined;
      }
      if (!unlockedBy) {
        const { open, done } = todayProgress(tasks);
        if (open.length === 0 && done.length > 0) unlockedBy = done.map((t) => t.id);
      }
      if (saved !== get().saved || unlockedBy !== saved.unlockedBy) {
        write({ ...saved, unlockedBy });
      }
    },
  };
});

// Watch every task change, not just while the Rewards page is open, so the
// unlock isn't missed if tomorrow's tasks are moved into Today right after.
useDashboard.subscribe((state, prev) => {
  if (state.tasks !== prev.tasks) useTodaysReward.getState().check(state.tasks);
});
