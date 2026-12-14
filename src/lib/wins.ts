import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import type { Area, Item } from "../../supabase/functions/_shared/schedule";

export interface Win {
  completed_at: string;
  area: Area;
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

/** Days in a row with at least one thing done, counting today if something is done, else up to yesterday. */
export function streak(wins: Win[], now: Date): number {
  const days = new Set(wins.map((w) => dayKey(new Date(w.completed_at))));
  const d = new Date(now);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days.has(dayKey(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function lastWeek(wins: Win[], now: Date): { total: number; byArea: [Area, number][] } {
  const since = now.getTime() - 7 * 86_400_000;
  const recent = wins.filter((w) => Date.parse(w.completed_at) >= since);
  const counts = new Map<Area, number>();
  for (const w of recent) counts.set(w.area, (counts.get(w.area) ?? 0) + 1);
  return { total: recent.length, byArea: [...counts].sort((a, b) => b[1] - a[1]) };
}

/** Things done in the last 60 days, refreshed whenever the list changes. */
export function useWins(items: Item[]): Win[] {
  const [wins, setWins] = useState<Win[]>([]);
  const doneKey = items.filter((i) => i.status === "done").map((i) => i.id).join();
  useEffect(() => {
    const since = new Date(Date.now() - 60 * 86_400_000).toISOString();
    void supabase
      .from("items")
      .select("completed_at, area")
      .not("completed_at", "is", null)
      .gte("completed_at", since)
      .then(({ data, error }) => {
        if (!error && Array.isArray(data)) setWins(data as Win[]);
      });
  }, [doneKey]);
  // Ticks show up straight away, before the server answers.
  const local = (items as (Item & { completed_at?: string | null })[])
    .filter((i) => i.status === "done" && i.completed_at)
    .map((i) => ({ completed_at: i.completed_at!, area: i.area }));
  const seen = new Set(wins.map((w) => w.completed_at));
  return [...wins, ...local.filter((w) => !seen.has(w.completed_at))];
}
