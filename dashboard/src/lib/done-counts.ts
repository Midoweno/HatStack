import { addDays, format, startOfDay, startOfMonth, startOfWeek, subDays } from "date-fns";
import type { Task } from "./dashboard-types";

export const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

export interface DonePoint {
  key: string;
  label: string;
  count: number;
}

export interface DoneCounts {
  total: number;
  todayCount: number;
  weekCount: number;
  monthCount: number;
  last7: DonePoint[];
  perDay: Map<string, number>; // yyyy-MM-dd -> tasks finished that day
  tasksByDay: Map<string, Task[]>; // the tasks themselves, earliest first
}

// Finished tasks and how many landed today / this week / this month. Subtasks
// count: getting something done, however small, is the whole point.
export function computeDoneCounts(tasks: Task[], now = new Date()): DoneCounts {
  const done = tasks.filter((t) => t.completed);
  const perDay = new Map<string, number>();
  const tasksByDay = new Map<string, Task[]>();
  for (const t of done) {
    if (!t.completedAt) continue;
    const k = dayKey(new Date(t.completedAt));
    perDay.set(k, (perDay.get(k) ?? 0) + 1);
    tasksByDay.set(k, [...(tasksByDay.get(k) ?? []), t]);
  }
  for (const list of tasksByDay.values()) list.sort((a, b) => a.completedAt! - b.completedAt!);
  const countOn = (d: Date) => perDay.get(dayKey(d)) ?? 0;

  const today = startOfDay(now);
  const weekStart = startOfWeek(today, { weekStartsOn: 0 });
  let weekCount = 0;
  for (let i = 0; i < 7; i++) weekCount += countOn(addDays(weekStart, i));
  let monthCount = 0;
  for (let d = startOfMonth(today); d <= today; d = addDays(d, 1)) monthCount += countOn(d);

  const last7: DonePoint[] = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(today, 6 - i);
    return { key: dayKey(d), label: format(d, "EEE"), count: countOn(d) };
  });

  return {
    total: done.length,
    todayCount: countOn(today),
    weekCount,
    monthCount,
    last7,
    perDay,
    tasksByDay,
  };
}
