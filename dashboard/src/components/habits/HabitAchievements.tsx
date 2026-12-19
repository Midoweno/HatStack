import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import {
  CalendarDays,
  Check,
  ChevronDown,
  CircleCheck,
  FolderCheck,
  Gift,
  Plus,
  Trash2,
  Trophy,
  type LucideIcon,
} from "lucide-react";
import type { Project, Task } from "@/lib/dashboard-types";
import { computeHabitStats, type DoneProject, type HabitMonth } from "@/lib/habit-stats";
import { projectColor } from "@/lib/project-colors";
import { useRewards, type Reward } from "@/lib/use-rewards";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { DonePanel, Hero } from "@/components/achievements/DonePanel";

export type HabitTab = "done" | "projects" | "calendar" | "rewards";
// G steps in at the first of these; left/right walk them.
export const HABIT_TAB_ORDER: HabitTab[] = ["done", "projects", "calendar", "rewards"];

const TABS: { id: HabitTab; label: string; icon: LucideIcon }[] = [
  { id: "done", label: "Done", icon: CircleCheck },
  { id: "projects", label: "Projects", icon: FolderCheck },
  { id: "calendar", label: "Calendar", icon: CalendarDays },
  { id: "rewards", label: "Rewards", icon: Gift },
];

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

function RewardRow({
  reward,
  total,
  weekCount,
}: {
  reward: Reward;
  total: number;
  weekCount: number;
}) {
  const remove = useRewards((s) => s.remove);
  const enjoy = useRewards((s) => s.enjoy);
  const markEarned = useRewards((s) => s.markEarned);
  const current = reward.kind === "votes" ? total : weekCount;
  const met = current >= reward.target;

  // Once earned it stays earned, even after a new week starts.
  useEffect(() => {
    if (met && !reward.earned) markEarned(reward.id);
  }, [met, reward.earned, reward.id, markEarned]);

  const earned = reward.earned || met;
  const when =
    reward.kind === "votes"
      ? `${plural(reward.target, "task")}`
      : `${plural(reward.target, "task")} in a week`;

  return (
    <div className={cn("text-sm", reward.enjoyed && "opacity-60")}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="min-w-0 truncate">
          <Gift className="mr-1.5 inline h-4 w-4 text-[oklch(0.572_0.12_48)]" />
          {reward.name} <span className="text-ink-faint">· {when}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {reward.enjoyed ? (
            <span className="text-xs text-ink-faint">Enjoyed</span>
          ) : earned ? (
            <button
              type="button"
              onClick={() => enjoy(reward.id)}
              className="rounded-full bg-ink px-3 py-0.5 text-xs font-medium text-background"
            >
              Earned! Enjoy it
            </button>
          ) : (
            <span className="text-xs tabular-nums text-ink-faint">
              {Math.min(current, reward.target)} / {reward.target}
            </span>
          )}
          <button
            type="button"
            onClick={() => remove(reward.id)}
            aria-label={`Delete reward ${reward.name}`}
            className="text-ink-faint hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </span>
      </div>
      <div className="h-1.5 rounded-full bg-ink/10">
        <div
          className="h-full rounded-full bg-[oklch(0.572_0.12_48)] transition-all duration-700"
          style={{ width: `${earned ? 100 : Math.min(100, (current / reward.target) * 100)}%` }}
        />
      </div>
    </div>
  );
}

function AddReward({ onDone }: { onDone: () => void }) {
  const add = useRewards((s) => s.add);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<Reward["kind"]>("votes");
  const [target, setTarget] = useState("");
  const n = Number(target);
  const ready = name.trim() !== "" && n >= 1;

  const submit = () => {
    if (!ready) return;
    add(name.trim(), kind, Math.round(n));
    onDone();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="mb-4 space-y-2 rounded-xl border border-hairline p-3"
    >
      <Input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="A new notebook"
        autoFocus
      />
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full border border-hairline bg-surface p-0.5">
          {(
            [
              ["votes", "Total tasks"],
              ["week", "Tasks in a week"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setKind(id)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium",
                kind === id ? "bg-ink text-background" : "text-ink-faint hover:text-ink-soft",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <Input
          type="number"
          min={1}
          value={target}
          onChange={(e) => setTarget(e.target.value)}
          placeholder={kind === "votes" ? "150" : "15"}
          className="h-8 w-24"
        />
        <Button type="submit" size="sm" className="ml-auto" disabled={!ready}>
          Add reward
        </Button>
      </div>
    </form>
  );
}

function ProjectRow({ item }: { item: DoneProject }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-hairline first:border-t-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-3 py-3 text-left"
      >
        <span
          className={cn("h-2.5 w-2.5 shrink-0 rounded-full", projectColor(item.project).fill)}
        />
        <span className="min-w-0 flex-1 truncate text-sm text-ink">{item.name}</span>
        <span className="shrink-0 text-xs text-ink-faint">
          {plural(item.tasks.length, "task")} · {format(item.completedAt, "MMM d")}
        </span>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-ink-faint transition-transform",
            open && "rotate-180",
          )}
        />
      </button>
      {open && (
        <ul className="space-y-1 pb-3 pl-5 text-sm text-ink-soft">
          {item.tasks.length === 0 && <li className="text-ink-faint">No finished tasks listed.</li>}
          {item.tasks.map((t) => (
            <li key={t.id} className="flex justify-between gap-3">
              <span className="min-w-0 truncate">{t.name}</span>
              {t.completedAt && (
                <span className="shrink-0 text-xs text-ink-faint">
                  {format(t.completedAt, "MMM d")}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProjectsPage({ items }: { items: DoneProject[] }) {
  return (
    <div className="space-y-4">
      <Hero
        tone="ink"
        value={items.length}
        label={items.length === 1 ? "project completed" : "projects completed"}
        note={
          items.length > 0
            ? "Tap a project to see what you got done in it."
            : "Finish a project and it lands here."
        }
      />
      {items.length > 0 && (
        <section className="rounded-2xl border border-hairline-strong bg-surface px-4">
          {items.map((p) => (
            <ProjectRow key={p.id} item={p} />
          ))}
        </section>
      )}
    </div>
  );
}

function MonthCard({ month: m }: { month: HabitMonth }) {
  const mon = m.label.split(" ")[0].slice(0, 3);
  return (
    <article className="rounded-2xl border border-hairline-strong bg-surface p-4 sm:p-5">
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl text-ink">{m.label}</h3>
        <span className="shrink-0 text-sm tabular-nums text-ink">
          {plural(m.activeDays, "day")}
        </span>
      </header>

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
              d.projects.length > 0
                ? `${d.key}: completed ${d.projects.join(", ")}`
                : d.active
                  ? `${d.key}: ${plural(d.count, "task")} done`
                  : d.key
            }
            className={cn(
              "relative flex aspect-square items-center justify-center rounded-md text-[10px] tabular-nums",
              d.active
                ? "bg-ink font-semibold text-background"
                : d.isFuture
                  ? "border border-dashed border-hairline text-ink-faint/50"
                  : d.missed
                    ? "border-[1.5px] border-[oklch(0.572_0.12_48)] text-[oklch(0.572_0.12_48)]"
                    : "bg-hairline/60 text-ink-faint",
              d.isToday && "ring-2 ring-ink/50 ring-offset-1 ring-offset-surface",
            )}
          >
            {d.day}
            {d.projects.length > 0 && (
              <span className="absolute -right-2.5 -top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-background shadow-md ring-2 ring-surface">
                <Trophy className="h-4 w-4" strokeWidth={2.2} />
              </span>
            )}
          </span>
        ))}
      </div>

      {m.days.some((d) => d.projects.length > 0) && (
        // Listed too, since phones have no hover to reveal which project it was.
        <ul className="mt-4 space-y-1">
          {m.days.flatMap((d) =>
            d.projects.map((name) => (
              <li key={`${d.key}-${name}`} className="flex items-center gap-1.5 text-xs text-ink">
                <Trophy className="h-3.5 w-3.5 shrink-0 text-ink" />
                <span className="min-w-0 truncate">{name}</span>
                <span className="shrink-0 text-ink-faint">
                  · {mon} {d.day}
                </span>
              </li>
            )),
          )}
        </ul>
      )}

      <p className="mt-4 text-xs text-ink-faint">{plural(m.things, "task")} done</p>
    </article>
  );
}

function CalendarPage({ stats }: { stats: ReturnType<typeof computeHabitStats> }) {
  return (
    <div className="space-y-5">
      <p className="text-center text-sm text-ink-soft">
        <span className="text-ink">
          {plural(stats.streak, "day")} in a row · best {stats.bestStreak}.
        </span>{" "}
        Everyone misses a day. Just don't miss two.
      </p>
      {stats.months.map((m) => (
        <MonthCard key={m.key} month={m} />
      ))}
    </div>
  );
}

function RewardsPage({ total, weekCount }: { total: number; weekCount: number }) {
  const rewards = useRewards((s) => s.rewards);
  const [adding, setAdding] = useState(false);
  return (
    <section className="rounded-2xl border border-hairline-strong bg-surface p-4">
      <div className="mb-3 flex items-baseline justify-between">
        <h3 className="font-display text-xl text-ink">Rewards you set</h3>
        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="inline-flex items-center gap-1 text-xs text-ink-soft hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" /> Add a reward
        </button>
      </div>
      {adding && <AddReward onDone={() => setAdding(false)} />}
      {rewards.length === 0 && !adding ? (
        <p className="text-sm text-ink-soft">
          Pick a treat you'd actually look forward to. A reward makes a habit stick.
        </p>
      ) : (
        <div className="space-y-4">
          {rewards.map((r) => (
            <RewardRow key={r.id} reward={r} total={total} weekCount={weekCount} />
          ))}
        </div>
      )}
    </section>
  );
}

interface Props {
  tasks: Task[];
  projects: Project[];
  tab: HabitTab;
  onTabChange: (tab: HabitTab) => void;
}

export function HabitAchievements({ tasks, projects, tab, onTabChange }: Props) {
  const stats = useMemo(() => computeHabitStats(tasks, projects), [tasks, projects]);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 pt-2 text-center">
        <h2 className="font-display text-4xl text-ink">Achievements</h2>
        <p className="mt-1 text-sm text-ink-soft">Everything you've finished, in one place.</p>
      </div>

      {tab === "done" && <DonePanel tone="ink" counts={stats.counts} label="tasks completed" />}
      {tab === "projects" && <ProjectsPage items={stats.projectsDone} />}
      {tab === "calendar" && <CalendarPage stats={stats} />}
      {tab === "rewards" && (
        <RewardsPage total={stats.counts.total} weekCount={stats.counts.weekCount} />
      )}

      <nav
        aria-label="Achievement sections"
        className="sticky bottom-4 z-20 mx-auto mt-10 flex w-fit items-center gap-1 rounded-full border border-hairline-strong bg-surface/90 p-1.5 shadow-lg backdrop-blur"
      >
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => onTabChange(id)}
            aria-current={tab === id ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-colors",
              tab === id ? "bg-ink text-background" : "text-ink-faint hover:text-ink-soft",
            )}
          >
            <Icon className="h-4 w-4" />
            <span className={cn(tab !== id && "hidden sm:inline")}>{label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
