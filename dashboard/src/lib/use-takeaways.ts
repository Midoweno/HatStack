import { create } from "zustand";
import { toast } from "sonner";
import { supabase } from "./supabase";

// What the user wrote about each month, keyed "yyyy-MM". Kept apart from the
// main dashboard load so a missing table can't stop anything else loading.
interface TakeawaysState {
  notes: Record<string, string>;
  status: "loading" | "ready" | "missing" | "error";
  load: (userId: string) => Promise<void>;
  save: (userId: string, month: string, note: string) => Promise<void>;
}

export const useTakeaways = create<TakeawaysState>((set) => ({
  notes: {},
  status: "loading",
  load: async (userId) => {
    const { data, error } = await supabase
      .from("monthly_takeaways")
      .select("month, note")
      .eq("user_id", userId);
    if (error) {
      // The table only exists once migration 016 has been run.
      const missing = error.code === "PGRST205" || error.code === "42P01";
      set({ status: missing ? "missing" : "error" });
      return;
    }
    set({
      status: "ready",
      notes: Object.fromEntries(data.map((r) => [r.month as string, r.note as string])),
    });
  },
  save: async (userId, month, note) => {
    set((s) => ({ notes: { ...s.notes, [month]: note } }));
    const { error } = await supabase
      .from("monthly_takeaways")
      .upsert(
        { user_id: userId, month, note, updated_at: new Date().toISOString() },
        { onConflict: "user_id,month" },
      );
    if (error) toast.error("Couldn't save your takeaway", { description: error.message });
  },
}));
