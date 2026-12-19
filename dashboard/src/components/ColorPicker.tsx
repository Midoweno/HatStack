import { Check } from "lucide-react";
import { PROJECT_COLORS } from "@/lib/project-colors";
import { cn } from "@/lib/utils";

export function ColorPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div
      className="grid grid-cols-8 justify-items-center gap-2.5 py-1"
      role="radiogroup"
      aria-label="Color"
    >
      {PROJECT_COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          role="radio"
          aria-checked={value === c.id}
          aria-label={c.label}
          title={c.label}
          onClick={() => onChange(c.id)}
          className={cn(
            "flex h-8 w-8 items-center justify-center rounded-full border border-black/10",
            c.fill,
            value === c.id && "ring-2 ring-ink ring-offset-2 ring-offset-background",
          )}
        >
          {value === c.id && <Check className="h-4 w-4 text-white" />}
        </button>
      ))}
    </div>
  );
}
