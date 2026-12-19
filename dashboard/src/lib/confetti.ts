// A small burst of confetti, for checking off a task (from its checkbox) or
// completing a project or goal (from the middle of the screen). Same speed.
const COLORS = [
  "oklch(0.58 0.135 0)",
  "oklch(0.562 0.12 255)",
  "oklch(0.552 0.085 150)",
  "oklch(0.572 0.12 48)",
  "oklch(0.576 0.12 315)",
  "oklch(0.564 0.1 85)",
];

export function burstConfetti(from: HTMLElement | null) {
  if (typeof window === "undefined") return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  const rect = from?.getBoundingClientRect();
  const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
  const y = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;z-index:100;pointer-events:none;overflow:hidden";

  let longest = 0;
  for (let i = 0; i < 24; i++) {
    const piece = document.createElement("span");
    const w = 5 + Math.random() * 3;
    piece.style.cssText = `position:absolute;left:${x}px;top:${y}px;width:${w}px;height:${w * 1.7}px;border-radius:1px;background:${COLORS[i % COLORS.length]}`;

    // Fan upward, then fall back down while fading.
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
    const speed = 70 + Math.random() * 110;
    const dx = Math.cos(angle) * speed;
    const dy = Math.sin(angle) * speed;
    const spin = (Math.random() < 0.5 ? -1 : 1) * (240 + Math.random() * 480);
    const duration = 1900 + Math.random() * 900;
    longest = Math.max(longest, duration);

    piece.animate(
      [
        { transform: "translate(0,0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${spin / 2}deg)`, opacity: 1, offset: 0.4 },
        {
          transform: `translate(${dx * 1.2}px,${dy + 150 + Math.random() * 90}px) rotate(${spin}deg)`,
          opacity: 0,
        },
      ],
      { duration, easing: "cubic-bezier(0.25, 0.6, 0.35, 1)", fill: "forwards" },
    );
    layer.appendChild(piece);
  }

  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), longest + 100);
}
