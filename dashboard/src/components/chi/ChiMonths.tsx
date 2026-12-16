import { useMemo } from "react";
import { Check, Trophy } from "lucide-react";
import type { Project, Task } from "@/lib/dashboard-types";
import { computeMonths, type MonthSummary } from "@/lib/chi-stats";
import { useWeeklyTarget } from "@/lib/use-weekly-target";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export function ChiMonths({ tasks, projects }: { tasks: Task[]; projects: Project[] }) {
  const [weeklyTarget] = useWeeklyTarget();
  const months = useMemo(
    () => computeMonths(tasks, projects, weeklyTarget),
    [tasks, projects, weeklyTarget],
  );
  const past = months.filter((m) => !m.isCurrent);
  const pastHit = past.filter((m) => m.hit).length;

  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-ink-soft">
        {weeklyTarget} days a week means {weeklyTarget * 4} days a month.
        {past.length > 0 && (
          <>
            {" "}
            <span className="text-ink">
              {pastHit} of {past.length} past {past.length === 1 ? "month" : "months"} hit.
            </span>
          </>
        )}
      </p>
      {months.map((m) => (
        <MonthCard key={m.key} month={m} />
      ))}
    </div>
  );
}

export function MonthCard({ month: m }: { month: MonthSummary }) {
  const pct = Math.min(100, Math.round((m.activeDays / m.target) * 100));
  const left = m.target - m.activeDays;

  return (
    <article
      className={cn(
        "rounded-2xl border p-4 sm:p-5",
        m.hit ? "border-chi/50 bg-chi-soft/40" : "border-hairline-strong bg-surface",
      )}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl text-ink">{m.label}</h3>
        <span className="flex shrink-0 items-center gap-2 text-sm tabular-nums text-ink">
          {m.activeDays} / {m.target} days
          {m.hit && (
            <span className="inline-flex items-center gap-1 rounded-full bg-chi px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              <Check className="h-3 w-3" /> Hit
            </span>
          )}
        </span>
      </header>

      <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-hairline">
        <div
          className="h-full rounded-full bg-chi transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="mt-5 grid max-w-sm grid-cols-7 gap-1.5">
        {WEEKDAYS.map((w, i) => (
          <span key={i} className="text-center text-[10px] uppercase text-ink-faint">
            {w}
          </span>
        ))}
        {Array.from({ length: m.leadingBlanks }, (_, i) => (
          <span key={`blank-${i}`} />
        ))}
        {m.days.map((d) => (
          <span
            key={d.key}
            title={
              d.goals.length > 0
                ? `${d.key}: completed ${d.goals.join(", ")}`
                : d.active
                  ? `${d.key}: showed up`
                  : d.key
            }
            className={cn(
              "relative flex aspect-square items-center justify-center rounded-md text-[10px] tabular-nums",
              d.active
                ? "bg-chi font-semibold text-white"
                : d.isFuture
                  ? "border border-dashed border-hairline text-ink-faint/50"
                  : "bg-hairline/60 text-ink-faint",
              d.isToday && "ring-2 ring-chi/50 ring-offset-1 ring-offset-surface",
            )}
          >
            {d.day}
            {d.goals.length > 0 && (
              <span className="absolute -right-2.5 -top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-chi text-white shadow-md ring-2 ring-surface">
                <Trophy className="h-4 w-4" strokeWidth={2.2} />
              </span>
            )}
          </span>
        ))}
      </div>

      {m.days.some((d) => d.goals.length > 0) && (
        // Listed too, since phones have no hover to reveal which goal it was.
        <ul className="mt-4 space-y-1">
          {m.days.flatMap((d) =>
            d.goals.map((name) => (
              <li key={`${d.key}-${name}`} className="flex items-center gap-1.5 text-xs text-ink">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-chi" />
                <span className="min-w-0 truncate">{name}</span>
                <span className="shrink-0 text-ink-faint">
                  · {m.label.split(" ")[0].slice(0, 3)} {d.day}
                </span>
              </li>
            )),
          )}
        </ul>
      )}

      <p className="mt-4 text-xs text-ink-faint">
        {m.things} {m.things === 1 ? "thing" : "things"} done · best streak {m.bestStreak}{" "}
        {m.bestStreak === 1 ? "day" : "days"}
        {m.isCurrent &&
          (m.hit
            ? " · target hit this month"
            : ` · ${left} more ${left === 1 ? "day" : "days"} to hit it`)}
      </p>
    </article>
  );
}
