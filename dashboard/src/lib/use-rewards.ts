import { create } from "zustand";

// Treats you promise yourself. Kept on this device only.
export interface Reward {
  id: string;
  name: string;
  kind: "votes" | "week"; // total votes, or tasks finished in one week
  target: number;
  earned: boolean;
  enjoyed: boolean;
}

const KEY = "hatstack-rewards";

function load(): Reward[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function save(rewards: Reward[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(rewards));
  } catch {
    // Not persisted; still applies for this session.
  }
}

interface RewardsState {
  rewards: Reward[];
  add: (name: string, kind: Reward["kind"], target: number) => void;
  remove: (id: string) => void;
  markEarned: (id: string) => void;
  enjoy: (id: string) => void;
}

export const useRewards = create<RewardsState>((set, get) => {
  const update = (rewards: Reward[]) => {
    save(rewards);
    set({ rewards });
  };
  return {
    rewards: load(),
    add: (name, kind, target) =>
      update([
        ...get().rewards,
        { id: crypto.randomUUID(), name, kind, target, earned: false, enjoyed: false },
      ]),
    remove: (id) => update(get().rewards.filter((r) => r.id !== id)),
    markEarned: (id) =>
      update(get().rewards.map((r) => (r.id === id ? { ...r, earned: true } : r))),
    enjoy: (id) => update(get().rewards.map((r) => (r.id === id ? { ...r, enjoyed: true } : r))),
  };
});
