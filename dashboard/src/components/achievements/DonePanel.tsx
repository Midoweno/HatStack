import { useState } from "react";
import { format, parseISO } from "date-fns";
import type { DoneCounts } from "@/lib/done-counts";
import { nextMilestone } from "@/lib/milestones";
import { cn } from "@/lib/utils";

// "ink" is the dark brown look used on Hats / Priority; "chi" the coral one.
export type Tone = "ink" | "chi";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function Hero({
  value,
  label,
  note,
  milestone,
  tone = "chi",
}: {
  value: number;
  label: string;
  note: string;
  // Only for the running total: shows how far to the next round number.
  milestone?: boolean;
  tone?: Tone;
}) {
  const m = milestone ? nextMilestone(value) : null;
  const ink = tone === "ink";
  return (
    <section
      className={cn(
        "rounded-2xl border p-5",
        ink ? "border-ink bg-ink text-background" : "border-chi/60 bg-chi-soft/40",
      )}
    >
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <div>
          <div
            className={cn(
              "font-display text-6xl leading-none tabular-nums",
              ink ? "text-background" : "text-chi",
            )}
          >
            {value}
          </div>
          <div
            className={cn(
              "mt-1 text-xs uppercase tracking-[0.14em]",
              ink ? "opacity-80" : "text-ink-soft",
            )}
          >
            {label}
          </div>
        </div>
        <p className={cn("min-w-[180px] flex-1 text-sm", ink ? "opacity-85" : "text-ink-soft")}>
          {note}
        </p>
      </div>
      {m && (
        <div className="mt-4">
          <div
            className={cn(
              "h-1.5 overflow-hidden rounded-full",
              ink ? "bg-background/20" : "bg-hairline",
            )}
          >
            <div
              className={cn(
                "h-full rounded-full transition-all duration-700",
                ink ? "bg-background" : "bg-chi",
              )}
              style={{ width: `${m.pct}%` }}
            />
          </div>
          <p className={cn("mt-1.5 text-xs", ink ? "opacity-80" : "text-ink-soft")}>
            {m.toGo} more to reach {m.next}
          </p>
        </div>
      )}
    </section>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-xl bg-hairline/50 px-4 py-3">
      <div className="font-display text-2xl tabular-nums text-ink">{value}</div>
      <div className="text-xs text-ink-soft">{label}</div>
    </div>
  );
}

// The total going up, plus today / this week / this month and the last 7 days.
// Shared by the Hats / Priority Achievements page and the CHI one.
export function DonePanel({
  counts,
  label,
  tone = "chi",
}: {
  counts: DoneCounts;
  label: string;
  tone?: Tone;
}) {
  const max = Math.max(1, ...counts.last7.map((d) => d.count));
  const [selected, setSelected] = useState<string | null>(null);
  const selectedTasks = selected ? (counts.tasksByDay.get(selected) ?? []) : [];
  const barColor = tone === "ink" ? "bg-ink" : "bg-chi";
  return (
    <div className="space-y-4">
      <Hero
        milestone
        tone={tone}
        value={counts.total}
        label={label}
        note={
          counts.todayCount > 0
            ? `${plural(counts.todayCount, "task")} done today. Small tasks count the same as big ones.`
            : "Nothing yet today. Pick the smallest task. Two minutes is enough."
        }
      />
      <div className="grid grid-cols-3 gap-3">
        <Stat value={counts.todayCount} label="done today" />
        <Stat value={counts.weekCount} label="this week" />
        <Stat value={counts.monthCount} label="this month" />
      </div>
      <section className="rounded-2xl border border-hairline-strong bg-surface p-4">
        <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-faint">
          Last 7 days
        </h3>
        <div className="flex h-28 items-end gap-3">
          {counts.last7.map((d) => (
            <button
              key={d.key}
              type="button"
              onClick={() => setSelected(selected === d.key ? null : d.key)}
              aria-pressed={selected === d.key}
              aria-label={`${format(parseISO(d.key), "EEEE, MMM d")}: ${plural(d.count, "task")}`}
              className={cn(
                "flex h-full flex-1 flex-col items-center justify-end gap-1 transition-opacity",
                selected && selected !== d.key && "opacity-50",
              )}
            >
              <span className="text-[11px] tabular-nums text-ink-faint">{d.count || ""}</span>
              <div
                className={cn("w-full rounded-t", d.count > 0 ? barColor : "bg-hairline")}
                style={{ height: d.count > 0 ? `${Math.max(8, (d.count / max) * 70)}%` : "4px" }}
              />
              <span
                className={cn(
                  "text-[11px]",
                  selected === d.key ? "font-semibold text-ink" : "text-ink-faint",
                )}
              >
                {d.label}
              </span>
            </button>
          ))}
        </div>
        <div className="mt-3 border-t border-hairline pt-3">
          {selected ? (
            <>
              <p className="text-sm text-ink">
                {format(parseISO(selected), "EEEE, MMM d")}
                <span className="text-ink-faint"> · {plural(selectedTasks.length, "task")}</span>
              </p>
              {selectedTasks.length === 0 ? (
                <p className="mt-1 text-sm text-ink-soft">Nothing finished that day.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {selectedTasks.map((t) => (
                    <li key={t.id} className="flex justify-between gap-3 text-sm text-ink-soft">
                      <span className="min-w-0 truncate">{t.name}</span>
                      <span className="shrink-0 text-xs text-ink-faint">
                        {format(t.completedAt!, "h:mm a")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-xs text-ink-faint">Tap a bar to see what you finished that day.</p>
          )}
        </div>
      </section>
    </div>
  );
}
