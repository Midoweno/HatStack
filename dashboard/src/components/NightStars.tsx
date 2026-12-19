// Stable pseudo-random spread so server and browser draw the same stars.
const rand = (i: number, n: number) => {
  const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
  return v - Math.floor(v);
};

const STARS = Array.from({ length: 70 }, (_, i) => ({
  left: (rand(i, 1) * 100).toFixed(2),
  top: (rand(i, 2) * 100).toFixed(2),
  size: (0.75 + rand(i, 3) * 1.5).toFixed(2),
  duration: (2.5 + rand(i, 4) * 4).toFixed(1),
  delay: (-rand(i, 5) * 6).toFixed(1),
}));

// Twinkling night sky behind the page in dark mode (hidden in light mode, and
// while the Christmas theme is on, which brings its own snow).
export function NightStars() {
  return (
    <div aria-hidden className="night-stars">
      {STARS.map((s, i) => (
        <span
          key={i}
          className="night-star"
          style={{
            left: `${s.left}%`,
            top: `${s.top}%`,
            width: `${s.size}px`,
            height: `${s.size}px`,
            animationDuration: `${s.duration}s`,
            animationDelay: `${s.delay}s`,
          }}
        />
      ))}
      <span className="night-shoot" style={{ left: "78%", top: "8%" }} />
    </div>
  );
}
