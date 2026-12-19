import { useMemo } from "react";
import { format } from "date-fns";
import { useDashboard } from "@/lib/dashboard-store";
import type { Project, Task } from "@/lib/dashboard-types";
import { goalCurrent } from "@/lib/chi-stats";
import { computeDoneCounts } from "@/lib/done-counts";
import { projectColor } from "@/lib/project-colors";
import { DonePanel } from "@/components/achievements/DonePanel";
import { cn } from "@/lib/utils";

export function ChiAchievements({ tasks, projects }: { tasks: Task[]; projects: Project[] }) {
  const uncompleteProject = useDashboard((s) => s.uncompleteProject);
  const counts = useMemo(() => computeDoneCounts(tasks.filter((t) => t.space === "chi")), [tasks]);

  const achievedGoals = useMemo(
    () =>
      projects
        .filter((p) => p.space === "chi" && p.completed)
        .sort((a, b) => (b.completedAt ?? 0) - (a.completedAt ?? 0)),
    [projects],
  );

  const resultOf = (goal: Project) => {
    if (goal.target) return `${goalCurrent(goal)} ${goal.unit ?? ""}`.trim();
    const done = tasks.filter(
      (t) => t.space === "chi" && !t.parentTaskId && t.projectId === goal.id && t.completed,
    ).length;
    return `${done} task${done === 1 ? "" : "s"} done`;
  };

  return (
    <div className="space-y-4">
      <DonePanel counts={counts} label="chi tasks completed" />

      <section className="rounded-2xl border border-hairline-strong bg-surface px-4 py-3">
        <div className="flex items-baseline justify-between">
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            Goals achieved
          </h3>
          <span className="text-sm tabular-nums text-ink-soft">{achievedGoals.length}</span>
        </div>
        {achievedGoals.length === 0 ? (
          <p className="py-3 text-sm text-ink-soft">Finish a goal and it lands here.</p>
        ) : (
          <div className="mt-1">
            {achievedGoals.map((g) => (
              <div
                key={g.id}
                className="flex items-center gap-3 border-t border-hairline py-3 first:border-t-0"
              >
                <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", projectColor(g).fill)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">{g.name}</span>
                  {g.passion && <span className="block text-xs text-ink-faint">{g.passion}</span>}
                </span>
                <span className="shrink-0 text-right text-xs text-ink-faint">
                  {resultOf(g)}
                  {g.completedAt ? ` · ${format(new Date(g.completedAt), "MMM d")}` : ""}
                </span>
                <button
                  type="button"
                  onClick={() => uncompleteProject(g.id)}
                  className="shrink-0 text-[11px] text-ink-faint underline-offset-2 hover:text-ink hover:underline"
                >
                  Reopen
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
