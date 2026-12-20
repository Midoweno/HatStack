import { useEffect, useState } from "react";
import { useDashboard } from "@/lib/dashboard-store";
import { todayProgress, useTodaysReward } from "@/lib/use-todays-reward";
import { cn } from "@/lib/utils";

export function TodaysReward() {
  const tasks = useDashboard((s) => s.tasks);
  const { saved, pick, check } = useTodaysReward();
  const [changing, setChanging] = useState(false);
  const [draft, setDraft] = useState("");
  const [, setMinute] = useState(0);

  // Re-checked each minute so a page left open rolls over at midnight.
  useEffect(() => {
    check(tasks);
    const timer = setInterval(() => {
      check(useDashboard.getState().tasks);
      setMinute((m) => m + 1);
    }, 60_000);
    return () => clearInterval(timer);
  }, [tasks, check]);

  const { open, done } = todayProgress(tasks);
  const total = open.length + done.length;
  const unlocked = !!saved.unlockedBy;
  const choosing = !saved.pick || changing;
  const earned = unlocked && !choosing;

  const status = unlocked
    ? choosing
      ? "All of Today is done. Name your treat."
      : "All of Today is done. Go enjoy."
    : total === 0
      ? "Locked · put tasks in Today to earn it"
      : `Locked · ${done.length} of ${total} Today tasks done`;

  return (
    <section
      className={cn(
        "relative z-[11] mb-4 rounded-2xl border p-4",
        earned ? "border-ink bg-ink text-background" : "border-hairline-strong bg-surface text-ink",
        !unlocked && !choosing && "border-dashed",
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="font-display text-xl">{earned ? "You earned it" : "Today's reward"}</h3>
        {saved.pick && (
          <button
            type="button"
            onClick={() => setChanging((c) => !c)}
            className="shrink-0 text-xs opacity-60 hover:opacity-100"
          >
            {changing ? "Cancel" : "Change"}
          </button>
        )}
      </div>

      {!choosing ? (
        <p className="mt-2 break-words text-lg font-medium">{saved.pick}</p>
      ) : (
        <form
          className="mt-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!draft.trim()) return;
            pick(draft.trim());
            setDraft("");
            setChanging(false);
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            // Only after "Change": focusing on arrival would pop up a phone's keyboard.
            autoFocus={changing}
            placeholder="Type a reward and press Enter"
            aria-label="Today's reward"
            enterKeyHint="done"
            className="w-full border-b border-hairline-strong bg-transparent py-1 text-lg outline-none placeholder:text-base placeholder:text-ink-faint focus:border-ink"
          />
        </form>
      )}

      <p className="mt-2 text-xs opacity-70">{status}</p>
    </section>
  );
}
