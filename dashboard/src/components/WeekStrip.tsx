import { useEffect, useState } from "react";
import { addDays, format, isSameDay, startOfWeek } from "date-fns";
import { cn } from "@/lib/utils";

// This week under the header title, with today filled in. It rolls over to the
// new day even if the page has been left open overnight.
export function WeekStrip() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const check = () =>
      setNow((shown) => {
        const current = new Date();
        return current.toDateString() === shown.toDateString() ? shown : current;
      });
    const timer = window.setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  const start = startOfWeek(now);
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i));

  return (
    <time
      dateTime={format(now, "yyyy-MM-dd")}
      aria-label={format(now, "EEEE, MMMM d")}
      className="mt-2 flex items-center gap-1 sm:gap-1.5"
    >
      <span className="mr-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-ink sm:mr-2">
        {format(now, "MMM")}
      </span>
      {days.map((d) => (
        <span
          key={d.getDay()}
          className={cn(
            "flex w-8 flex-col items-center rounded-lg py-1 leading-tight tabular-nums",
            isSameDay(d, now) ? "bg-ink text-background" : "text-ink-faint",
          )}
        >
          <span className="text-[10px] uppercase">{format(d, "EEEEE")}</span>
          <span className="text-sm">{format(d, "d")}</span>
        </span>
      ))}
    </time>
  );
}
