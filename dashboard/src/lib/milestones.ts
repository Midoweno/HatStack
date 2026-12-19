// Round numbers worth looking forward to on the way up.
const LADDER = [10, 25, 50, 100, 150, 250, 500, 750, 1000, 1500, 2000, 3000, 4000, 5000];

export interface Milestone {
  next: number;
  toGo: number;
  pct: number; // 0–100 of the way from the previous milestone to the next
}

export function nextMilestone(total: number): Milestone {
  const next = LADDER.find((m) => total < m) ?? (Math.floor(total / 1000) + 1) * 1000;
  const prev = [...LADDER].reverse().find((m) => m <= total) ?? 0;
  const base = LADDER.includes(next) ? prev : Math.floor(total / 1000) * 1000;
  return {
    next,
    toGo: next - total,
    pct: Math.round(((total - base) / (next - base)) * 100),
  };
}
