import { useEffect, useState } from "react";
import { useDashboard } from "@/lib/dashboard-store";
import { useTakeaways } from "@/lib/use-takeaways";

// A free note beside a month. Saves as you pause and when you leave the box.
export function TakeawayNote({ month, label }: { month: string; label: string }) {
  const userId = useDashboard((s) => s.userId);
  const status = useTakeaways((s) => s.status);
  const saved = useTakeaways((s) => s.notes[month] ?? "");
  const save = useTakeaways((s) => s.save);
  const [draft, setDraft] = useState<string | null>(null);
  const changed = draft !== null && draft !== saved;

  useEffect(() => {
    if (!changed || !userId) return;
    const timer = window.setTimeout(() => save(userId, month, draft), 1000);
    return () => window.clearTimeout(timer);
  }, [changed, draft, month, save, userId]);

  return (
    <div className="flex min-w-0 flex-1 flex-col border-l-[3px] border-ink pl-4">
      <span className="mb-1 text-xs font-semibold text-ink-faint">Takeaways</span>
      <textarea
        value={draft ?? saved}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          if (changed && userId) save(userId, month, draft);
        }}
        disabled={status !== "ready"}
        rows={5}
        aria-label={`Takeaways for ${label}`}
        placeholder={
          status === "ready"
            ? "What did this month give you?"
            : status === "missing"
              ? "Run the takeaways SQL in Supabase, then reopen this page."
              : status === "error"
                ? "Couldn't load your takeaways. Reopen this page to retry."
                : "Loading…"
        }
        className="w-full flex-1 resize-none bg-transparent text-sm leading-relaxed text-ink outline-none placeholder:text-ink-faint"
      />
    </div>
  );
}
