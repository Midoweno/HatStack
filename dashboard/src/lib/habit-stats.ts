import {
  addDays,
  addMonths,
  format,
  getDay,
  getDaysInMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  subDays,
} from "date-fns";
import type { Project, Task } from "./dashboard-types";
import { computeDoneCounts, dayKey, type DoneCounts } from "./done-counts";

export interface HabitDay {
  key: string;
  day: number;
  count: number;
  active: boolean;
  missed: boolean; // a past day with nothing done, after you'd started
  isToday: boolean;
  isFuture: boolean;
  projects: string[]; // projects completed that day
}

export interface HabitMonth {
  key: string;
  label: string;
  leadingBlanks: number; // blank cells before day 1 (Sunday-first grid)
  days: HabitDay[];
  things: number;
  activeDays: number;
}

export interface DoneProject {
  id: string;
  name: string;
  project: Project;
  completedAt: number;
  tasks: { id: string; name: string; completedAt?: number }[];
}

export interface HabitStats {
  counts: DoneCounts;
  streak: number;
  bestStreak: number;
  months: HabitMonth[];
  projectsDone: DoneProject[];
}

// `tasks` and `projects` are the Hats / Priority ones (CHI has its own stats).
// Subtasks count toward the total: getting something done, however small,
// is the whole point.
export function computeHabitStats(
  tasks: Task[],
  projects: Project[],
  now = new Date(),
): HabitStats {
  const counts = computeDoneCounts(tasks, now);
  const { perDay } = counts;
  const countOn = (d: Date) => perDay.get(dayKey(d)) ?? 0;
  const today = startOfDay(now);
  const monthStart = startOfMonth(today);

  const completedProjects = projects.filter((p) => p.completed && p.completedAt);
  const completions = new Map<string, string[]>();
  for (const p of completedProjects) {
    const k = dayKey(new Date(p.completedAt!));
    completions.set(k, [...(completions.get(k) ?? []), p.name]);
  }

  // Streak counts back from today, or from yesterday if nothing's done yet
  // today, so it doesn't read 0 first thing in the morning.
  let cursor = countOn(today) > 0 ? today : subDays(today, 1);
  let streak = 0;
  while (countOn(cursor) > 0) {
    streak++;
    cursor = subDays(cursor, 1);
  }

  const keys = [...perDay.keys(), ...completions.keys()].sort();
  const first = keys.length > 0 ? parseISO(keys[0]) : today;

  let bestStreak = 0;
  let run = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) {
    run = countOn(d) > 0 ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }

  // Every month from the first activity up to this one, newest first.
  const todayKey = dayKey(today);
  const months: HabitMonth[] = [];
  for (let m = monthStart; m >= startOfMonth(first); m = addMonths(m, -1)) {
    const days: HabitDay[] = Array.from({ length: getDaysInMonth(m) }, (_, i) => {
      const d = addDays(m, i);
      const key = dayKey(d);
      const count = perDay.get(key) ?? 0;
      return {
        key,
        day: i + 1,
        count,
        active: count > 0,
        missed: count === 0 && key < todayKey && key > keys[0],
        isToday: key === todayKey,
        isFuture: key > todayKey,
        projects: completions.get(key) ?? [],
      };
    });
    months.push({
      key: format(m, "yyyy-MM"),
      label: format(m, "MMMM yyyy"),
      leadingBlanks: getDay(m),
      days,
      things: days.reduce((n, d) => n + d.count, 0),
      activeDays: days.filter((d) => d.active).length,
    });
  }

  const projectsDone: DoneProject[] = completedProjects
    .map((p) => ({
      id: p.id,
      name: p.name,
      project: p,
      completedAt: p.completedAt!,
      tasks: tasks
        .filter((t) => t.projectId === p.id && t.completed && !t.parentTaskId)
        .sort((a, b) => (a.completedAt ?? 0) - (b.completedAt ?? 0))
        .map((t) => ({ id: t.id, name: t.name, completedAt: t.completedAt })),
    }))
    .sort((a, b) => b.completedAt - a.completedAt);

  return {
    counts,
    streak,
    bestStreak,
    months,
    projectsDone,
  };
}
