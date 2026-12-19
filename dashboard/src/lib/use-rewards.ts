import { create } from "zustand";

// Fun things to do after finishing something. Kept on this device only.
export type RewardLevel = 0 | 1 | 2; // little treat → guiltiest pleasure

export interface Reward {
  id: string;
  name: string;
  level: RewardLevel;
}

const KEY = "hatstack-rewards";

function load(): Reward[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    // Rewards saved before there were levels start as little treats.
    return Array.isArray(raw) ? raw.map((r) => ({ ...r, level: r.level ?? 0 })) : [];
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
  add: (name: string, level: RewardLevel) => void;
  move: (id: string, level: RewardLevel) => void;
  remove: (id: string) => void;
}

export const useRewards = create<RewardsState>((set, get) => {
  const update = (rewards: Reward[]) => {
    save(rewards);
    set({ rewards });
  };
  return {
    rewards: load(),
    add: (name, level) => update([...get().rewards, { id: crypto.randomUUID(), name, level }]),
    move: (id, level) => update(get().rewards.map((r) => (r.id === id ? { ...r, level } : r))),
    remove: (id) => update(get().rewards.filter((r) => r.id !== id)),
  };
});
