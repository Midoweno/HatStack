import { useEffect } from "react";
import { useFestive } from "@/lib/use-festive";

const BULBS = ["#e5484d", "#30a46c", "#f5b83d", "#3e83f6"];

// Positions are derived from the index so they're stable between renders.
const FLAKES = Array.from({ length: 34 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  size: 3 + (i % 4),
  duration: 10 + ((i * 7) % 10),
  delay: -((i * 1.7) % 16),
}));

export function FestiveDecor() {
  const on = useFestive((s) => s.on);
  const init = useFestive((s) => s.init);
  useEffect(() => init(), [init]);
  if (!on) return null;

  return (
    <div aria-hidden>
      <div className="xmas-garland">
        {Array.from({ length: 26 }, (_, i) => (
          <span
            key={i}
            className="xmas-bulb"
            style={{ color: BULBS[i % BULBS.length], animationDelay: `${(i % 5) * -0.5}s` }}
          />
        ))}
      </div>
      <div className="xmas-snow">
        {FLAKES.map((f, i) => (
          <span
            key={i}
            className="xmas-flake"
            style={{
              left: f.left,
              width: f.size,
              height: f.size,
              animationDuration: `${f.duration}s`,
              animationDelay: `${f.delay}s`,
            }}
          />
        ))}
      </div>
    </div>
  );
}
