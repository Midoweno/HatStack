import { useEffect, useState } from "react";
import { format } from "date-fns";

// Tear-off calendar tile for the header. It rolls over to the new day even if
// the page has been left open overnight.
export function DateTile() {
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

  return (
    <time
      dateTime={format(now, "yyyy-MM-dd")}
      aria-label={format(now, "EEEE, MMMM d")}
      className="w-16 shrink-0 overflow-hidden rounded-xl border border-hairline-strong bg-surface-elevated text-center sm:w-20"
    >
      <span className="block bg-chi py-0.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-white">
        {format(now, "MMM")}
      </span>
      <span className="block font-display text-4xl leading-tight text-ink sm:text-[2.75rem]">
        {format(now, "d")}
      </span>
      <span className="block pb-1.5 text-[11px] uppercase tracking-[0.14em] text-ink-faint">
        {format(now, "EEE")}
      </span>
    </time>
  );
}
