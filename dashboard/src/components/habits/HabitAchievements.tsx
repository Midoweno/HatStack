import { useMemo, useState } from "react";
import { format } from "date-fns";
import {
  DndContext,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  CalendarDays,
  ChevronDown,
  CircleCheck,
  FolderCheck,
  Gift,
  Trophy,
  X,
  type LucideIcon,
} from "lucide-react";
import type { Project, Task } from "@/lib/dashboard-types";
import { computeHabitStats, type DoneProject, type HabitMonth } from "@/lib/habit-stats";
import { projectColor } from "@/lib/project-colors";
import { useRewards, type Reward, type RewardLevel } from "@/lib/use-rewards";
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

// The spectrum, mildest first; each card is darker than the one before.
const REWARD_LEVELS: { level: RewardLevel; label: string; card: string }[] = [
  { level: 0, label: "Little treat", card: "bg-hairline/50 text-ink" },
  { level: 1, label: "Proper treat", card: "bg-ink-faint/40 text-ink" },
  { level: 2, label: "Guiltiest pleasure", card: "bg-ink text-background" },
];

function RewardItem({ reward }: { reward: Reward }) {
  const remove = useRewards((s) => s.remove);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: reward.id,
  });
  return (
    <li
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={cn(
        "flex cursor-grab items-center gap-2 rounded-lg py-1 text-sm",
        isDragging && "relative z-20 cursor-grabbing bg-surface px-2 text-ink shadow-lg",
      )}
    >
      <span className="min-w-0 flex-1 break-words">{reward.name}</span>
      <button
        type="button"
        onClick={() => remove(reward.id)}
        className="shrink-0 rounded p-1 opacity-50 hover:opacity-100"
        aria-label={`Remove ${reward.name}`}
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </li>
  );
}

function RewardCard({ level, label, card }: (typeof REWARD_LEVELS)[number]) {
  const rewards = useRewards((s) => s.rewards);
  const add = useRewards((s) => s.add);
  const [name, setName] = useState("");
  const { setNodeRef, isOver } = useDroppable({ id: `level-${level}`, data: { level } });
  return (
    <div
      ref={setNodeRef}
      className={cn("flex flex-col rounded-xl p-3", card, isOver && "ring-2 ring-ink-soft")}
    >
      <h4 className="mb-1 text-sm font-semibold">{label}</h4>
      <ul className="mb-2 flex-1">
        {rewards
          .filter((r) => r.level === level)
          .map((r) => (
            <RewardItem key={r.id} reward={r} />
          ))}
      </ul>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          add(name.trim(), level);
          setName("");
        }}
      >
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add one…"
          aria-label={`New ${label.toLowerCase()}`}
          enterKeyHint="done"
          className="w-full border-b border-current/30 bg-transparent py-1 text-sm outline-none placeholder:text-current placeholder:opacity-60 focus:border-current"
        />
      </form>
    </div>
  );
}

// Fun things to do after finishing something, from mild to guilty.
function RewardsPage() {
  const move = useRewards((s) => s.move);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 8 } }),
  );
  const onDragEnd = (e: DragEndEvent) => {
    const level = e.over?.data.current?.level as RewardLevel | undefined;
    if (level !== undefined) move(String(e.active.id), level);
  };
  return (
    <section className="relative z-[11] rounded-2xl border border-hairline-strong bg-surface p-4">
      <h3 className="mb-3 font-display text-xl text-ink">Rewards</h3>
      <DndContext sensors={sensors} onDragEnd={onDragEnd}>
        <div className="grid gap-3 sm:grid-cols-3">
          {REWARD_LEVELS.map((l) => (
            <RewardCard key={l.level} {...l} />
          ))}
        </div>
      </DndContext>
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
      {tab === "rewards" && <RewardsPage />}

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
