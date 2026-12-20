import type { Project } from "./dashboard-types";

// Projects (and CHI goals) each have a color. `fill` and `text` are the deep
// shade, for dots and accents; task blocks use the softer .tint-* pairs in
// styles.css.
// Order matches the starting colors handed out in migration 015.
export const PROJECT_COLORS = [
  {
    id: "pink",
    label: "Rose",
    fill: "bg-[oklch(0.58_0.135_0)]",
    text: "text-[oklch(0.58_0.135_0)]",
  },
  {
    id: "blue",
    label: "Cobalt",
    fill: "bg-[oklch(0.562_0.12_255)]",
    text: "text-[oklch(0.562_0.12_255)]",
  },
  {
    id: "green",
    label: "Sage",
    fill: "bg-[oklch(0.552_0.085_150)]",
    text: "text-[oklch(0.552_0.085_150)]",
  },
  {
    id: "orange",
    label: "Terracotta",
    fill: "bg-[oklch(0.572_0.12_48)]",
    text: "text-[oklch(0.572_0.12_48)]",
  },
  {
    id: "purple",
    label: "Plum",
    fill: "bg-[oklch(0.576_0.12_315)]",
    text: "text-[oklch(0.576_0.12_315)]",
  },
  {
    id: "teal",
    label: "Teal",
    fill: "bg-[oklch(0.552_0.085_200)]",
    text: "text-[oklch(0.552_0.085_200)]",
  },
  {
    id: "yellow",
    label: "Ochre",
    fill: "bg-[oklch(0.564_0.1_85)]",
    text: "text-[oklch(0.564_0.1_85)]",
  },
  {
    id: "red",
    label: "Slate",
    fill: "bg-[oklch(0.562_0.04_265)]",
    text: "text-[oklch(0.562_0.04_265)]",
  },
  // Second row of the picker.
  {
    id: "crimson",
    label: "Crimson",
    fill: "bg-[oklch(0.54_0.16_22)]",
    text: "text-[oklch(0.54_0.16_22)]",
  },
  {
    id: "indigo",
    label: "Indigo",
    fill: "bg-[oklch(0.52_0.13_275)]",
    text: "text-[oklch(0.52_0.13_275)]",
  },
  {
    id: "forest",
    label: "Forest",
    fill: "bg-[oklch(0.5_0.09_160)]",
    text: "text-[oklch(0.5_0.09_160)]",
  },
  { id: "rust", label: "Rust", fill: "bg-[oklch(0.5_0.13_35)]", text: "text-[oklch(0.5_0.13_35)]" },
  {
    id: "olive",
    label: "Olive",
    fill: "bg-[oklch(0.52_0.09_115)]",
    text: "text-[oklch(0.52_0.09_115)]",
  },
  {
    id: "sky",
    label: "Sky",
    fill: "bg-[oklch(0.56_0.11_230)]",
    text: "text-[oklch(0.56_0.11_230)]",
  },
  {
    id: "orchid",
    label: "Orchid",
    fill: "bg-[oklch(0.55_0.15_345)]",
    text: "text-[oklch(0.55_0.15_345)]",
  },
  {
    id: "stone",
    label: "Stone",
    fill: "bg-[oklch(0.5_0.015_60)]",
    text: "text-[oklch(0.5_0.015_60)]",
  },
] as const;

export function projectColor(project: Pick<Project, "id" | "color">) {
  const chosen = PROJECT_COLORS.find((c) => c.id === project.color);
  if (chosen) return chosen;
  // No color saved: derive a steady one from the id (first row only, so it
  // doesn't shift when the palette grows).
  let hash = 0;
  for (const ch of project.id) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return PROJECT_COLORS[hash % 8];
}

// Classes for a task block: a pastel of the project color with dark text (deep
// with light text in dark mode). No project = an outlined block.
export const pillColor = (project: Pick<Project, "id" | "color"> | undefined) =>
  project ? `tint tint-${projectColor(project).id}` : "border border-ink/35 text-ink";

// The least used color among the open projects of a space, to preselect.
export function nextColor(projects: Project[], space: "hats" | "chi"): string {
  const open = projects.filter((p) => !p.completed && (p.space === "chi") === (space === "chi"));
  const uses = (id: string) => open.filter((p) => projectColor(p).id === id).length;
  return PROJECT_COLORS.reduce((best, c) => (uses(c.id) < uses(best.id) ? c : best)).id;
}
