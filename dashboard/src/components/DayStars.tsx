// Stable pseudo-random spread so server and browser draw the same stars.
const rand = (i: number, n: number) => {
  const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const STARS = Array.from({ length: 30 }, (_, i) => {
  const angle = (rand(i, 1) - 0.5) * 130; // degrees off straight down, never upward
  const rad = (angle * Math.PI) / 180;
  const duration = 55 + rand(i, 2) * 45;
  return {
    left: (rand(i, 3) * 105 - 3).toFixed(1),
    top: (rand(i, 4) * 100 - 6).toFixed(1),
    size: Math.round(15 + rand(i, 5) * 10),
    opacity: (0.6 + rand(i, 6) * 0.25).toFixed(2),
    dx: (Math.sin(rad) * 110).toFixed(1),
    dy: (Math.cos(rad) * 110).toFixed(1),
    rotate: (-angle).toFixed(1),
    duration: duration.toFixed(0),
    delay: (-rand(i, 7) * duration).toFixed(0),
  };
});

const STAR_PATH =
  "M12 1 C12.9 8 16 11.1 23 12 C16 12.9 12.9 16 12 23 C11.1 16 8 12.9 1 12 C8 11.1 11.1 8 12 1Z";

// Small outlined stars drifting slowly down over the page, in light and
// dark mode (the Christmas theme has its snow instead).
export function DayStars() {
  return (
    <div aria-hidden className="day-stars">
      {STARS.map((s, i) => (
        <span
          key={i}
          className={i >= 16 ? "day-star day-star-extra" : "day-star"}
          style={
            {
              left: `${s.left}%`,
              top: `${s.top}%`,
              width: `${s.size}px`,
              height: `${s.size}px`,
              animationDuration: `${s.duration}s`,
              animationDelay: `${s.delay}s`,
              "--o": s.opacity,
              "--dx": `${s.dx}vh`,
              "--dy": `${s.dy}vh`,
            } as React.CSSProperties
          }
        >
          <svg viewBox="0 0 24 24" width="100%" height="100%">
            <path d={STAR_PATH} stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          </svg>
        </span>
      ))}
    </div>
  );
}
