import {
  addDays,
  addMonths,
  differenceInCalendarDays,
  format,
  getDay,
  getDaysInMonth,
  parseISO,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subDays,
} from "date-fns";
import type { Project, Task } from "./dashboard-types";

export interface GoalProgress {
  goal: Project;
  // Tasks done / total (always), plus the logged number when the goal has a target.
  done: number;
  total: number;
  current: number;
  target?: number;
  unit?: string;
  pct: number;
  achieved: boolean;
}

export interface WeekDay {
  key: string;
  label: string;
  count: number;
  isToday: boolean;
}

export interface CalendarDay {
  key: string;
  label: string;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
}

export interface ChiStats {
  // Tasks finished, and every time you showed up (a task done or progress logged).
  tasksDone: number;
  activityTotal: number;
  streak: number;
  bestStreak: number;
  bestDay: number;
  weekCount: number;
  monthCount: number;
  // Rolling last 7 days, for the bar chart.
  week: WeekDay[];
  // This calendar week (Monday first), for the "days showed up" target.
  calendarWeek: CalendarDay[];
  weekActiveDays: number;
  // Goals still in progress (achieved goals live in Achievements).
  goals: GoalProgress[];
  goalsFinished: number;
  goalsCreated: number;
}

const dayKey = (d: Date) => format(d, "yyyy-MM-dd");

// The order goals appear in on the CHI page; the first one is the current goal.
// Dragged order first; goals never dragged follow by passion, then age.
export function activeGoalsInOrder(projects: Project[]): Project[] {
  return projects
    .filter((p) => p.space === "chi" && !p.completed)
    .sort((a, b) => {
      const ao = a.sortOrder ?? Number.POSITIVE_INFINITY;
      const bo = b.sortOrder ?? Number.POSITIVE_INFINITY;
      if (ao !== bo) return ao - bo;
      const byPassion = (a.passion ?? "\uffff").localeCompare(b.passion ?? "\uffff");
      return byPassion || a.createdAt - b.createdAt;
    });
}

export const goalCurrent = (goal: Project) =>
  (goal.progress ?? []).reduce((sum, e) => sum + e.amount, 0);

// A goal with a number is achieved when the logged total reaches it; a goal
// without one, when it has tasks and every one of them is done.
export function isGoalAchieved(goal: Project, goalTasks: Task[]): boolean {
  if (goal.target && goal.target > 0) return goalCurrent(goal) >= goal.target;
  return goalTasks.length > 0 && goalTasks.every((t) => t.completed);
}

// Everything on the Progress and Achievements tabs is derived from the CHI
// tasks (what's done, and when) and the progress you've logged — nothing is
// stored separately. Showing up on a day = finishing a task or logging progress.
// How many things you did on each day (yyyy-MM-dd): tasks finished plus
// progress entries logged. A day with any count is a day you showed up.
export function activityByDay(tasks: Task[], projects: Project[]): Map<string, number> {
  const perDay = new Map<string, number>();
  const bump = (key: string) => perDay.set(key, (perDay.get(key) ?? 0) + 1);
  for (const t of tasks) {
    if (t.space !== "chi" || t.parentTaskId) continue;
    if (t.completed && t.completedAt) bump(dayKey(new Date(t.completedAt)));
  }
  for (const g of projects) {
    if (g.space !== "chi") continue;
    for (const e of g.progress ?? []) bump(e.date);
  }
  return perDay;
}

export function computeChiStats(tasks: Task[], projects: Project[], now = new Date()): ChiStats {
  const chiTasks = tasks.filter((t) => t.space === "chi" && !t.parentTaskId);
  const goals = projects.filter((p) => p.space === "chi");

  const perDay = activityByDay(tasks, projects);
  const hasDay = (d: Date) => (perDay.get(dayKey(d)) ?? 0) > 0;

  // Current streak counts back from today, or from yesterday if nothing has
  // been done yet today (so the streak doesn't read 0 first thing in the morning).
  let cursor = startOfDay(now);
  if (!hasDay(cursor)) cursor = subDays(cursor, 1);
  let streak = 0;
  while (hasDay(cursor)) {
    streak++;
    cursor = subDays(cursor, 1);
  }

  let bestStreak = 0;
  let run = 0;
  let prev: Date | null = null;
  for (const key of [...perDay.keys()].sort()) {
    const d = parseISO(key);
    run = prev && differenceInCalendarDays(d, prev) === 1 ? run + 1 : 1;
    bestStreak = Math.max(bestStreak, run);
    prev = d;
  }

  const week: WeekDay[] = Array.from({ length: 7 }, (_, i) => {
    const d = subDays(now, 6 - i);
    const key = dayKey(d);
    return { key, label: format(d, "EEEEE"), count: perDay.get(key) ?? 0, isToday: i === 6 };
  });

  const monday = startOfWeek(now, { weekStartsOn: 1 });
  const todayKey = dayKey(now);
  const calendarWeek: CalendarDay[] = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(monday, i);
    const key = dayKey(d);
    return {
      key,
      label: format(d, "EEEEE"),
      active: (perDay.get(key) ?? 0) > 0,
      isToday: key === todayKey,
      isFuture: key > todayKey,
    };
  });

  const monthPrefix = format(now, "yyyy-MM");
  let monthCount = 0;
  for (const [key, n] of perDay) if (key.startsWith(monthPrefix)) monthCount += n;

  const goalProgress: GoalProgress[] = goals.map((goal) => {
    const own = chiTasks.filter((t) => t.projectId === goal.id);
    const done = own.filter((t) => t.completed).length;
    const total = own.length;
    const hasTarget = !!goal.target && goal.target > 0;
    const current = goalCurrent(goal);
    const pct = hasTarget
      ? Math.min(100, Math.round((current / goal.target!) * 100))
      : total > 0
        ? Math.round((done / total) * 100)
        : 0;
    return {
      goal,
      done,
      total,
      current,
      target: hasTarget ? goal.target : undefined,
      unit: goal.unit,
      pct,
      achieved: isGoalAchieved(goal, own),
    };
  });

  return {
    tasksDone: chiTasks.filter((t) => t.completed).length,
    activityTotal: [...perDay.values()].reduce((a, b) => a + b, 0),
    streak,
    bestStreak,
    bestDay: Math.max(0, ...perDay.values()),
    weekCount: week.reduce((n, d) => n + d.count, 0),
    monthCount,
    week,
    calendarWeek,
    weekActiveDays: calendarWeek.filter((d) => d.active).length,
    goals: goalProgress.filter((g) => !g.goal.completed),
    goalsFinished: goalProgress.filter((g) => g.goal.completed || g.achieved).length,
    goalsCreated: goals.length,
  };
}

export interface MonthDay {
  key: string;
  day: number;
  active: boolean;
  isToday: boolean;
  isFuture: boolean;
  // Names of goals completed that day.
  goals: string[];
}

export interface MonthSummary {
  key: string; // yyyy-MM
  label: string; // "November 2026"
  target: number;
  activeDays: number;
  things: number;
  bestStreak: number;
  hit: boolean;
  isCurrent: boolean;
  // Blank cells before day 1 in a Sunday-first calendar grid.
  leadingBlanks: number;
  days: MonthDay[];
}

// The monthly goal is four weeks of the weekly one (4 days a week -> 16 days),
// the same every month regardless of its length.
export const monthlyTarget = (month: Date, weeklyTarget: number) =>
  Math.min(getDaysInMonth(month), weeklyTarget * 4);

export function summarizeMonth(
  perDay: Map<string, number>,
  month: Date,
  weeklyTarget: number,
  now = new Date(),
  completions: Map<string, string[]> = new Map(),
): MonthSummary {
  const start = startOfMonth(month);
  const todayKey = dayKey(now);
  const days: MonthDay[] = Array.from({ length: getDaysInMonth(start) }, (_, i) => {
    const d = addDays(start, i);
    const key = dayKey(d);
    return {
      key,
      day: i + 1,
      active: (perDay.get(key) ?? 0) > 0,
      isToday: key === todayKey,
      isFuture: key > todayKey,
      goals: completions.get(key) ?? [],
    };
  });

  let bestStreak = 0;
  let run = 0;
  for (const d of days) {
    run = d.active ? run + 1 : 0;
    bestStreak = Math.max(bestStreak, run);
  }

  const target = monthlyTarget(start, weeklyTarget);
  const activeDays = days.filter((d) => d.active).length;
  return {
    key: format(start, "yyyy-MM"),
    label: format(start, "MMMM yyyy"),
    target,
    activeDays,
    things: days.reduce((n, d) => n + (perDay.get(d.key) ?? 0), 0),
    bestStreak,
    hit: activeDays >= target,
    isCurrent: format(start, "yyyy-MM") === format(now, "yyyy-MM"),
    leadingBlanks: getDay(start),
    days,
  };
}

// Every month from your first activity up to this one, newest first.
export function computeMonths(
  tasks: Task[],
  projects: Project[],
  weeklyTarget: number,
  now = new Date(),
): MonthSummary[] {
  const perDay = activityByDay(tasks, projects);
  const completions = new Map<string, string[]>();
  for (const g of projects) {
    if (g.space !== "chi" || !g.completed || !g.completedAt) continue;
    const key = dayKey(new Date(g.completedAt));
    completions.set(key, [...(completions.get(key) ?? []), g.name]);
  }
  const keys = [...perDay.keys(), ...completions.keys()].sort();
  const first = keys.length > 0 ? startOfMonth(parseISO(keys[0])) : startOfMonth(now);
  const months: MonthSummary[] = [];
  for (let m = startOfMonth(now); m >= first; m = addMonths(m, -1)) {
    months.push(summarizeMonth(perDay, m, weeklyTarget, now, completions));
  }
  return months;
}
