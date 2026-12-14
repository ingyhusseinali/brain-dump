import { useCallback, useEffect, useState } from "react";
import { supabase, timeZone } from "./supabase";
import { localDate, type Area } from "../../supabase/functions/_shared/schedule";

export type RoutineKind = "habit" | "reminder" | "medication";

export interface Routine {
  id: string;
  title: string;
  kind: RoutineKind;
  area: Area;
  days: number[]; // 0 = Sunday
  at_minute: number | null;
  dose: string | null;
  active: boolean;
}

export type RoutineDraft = Omit<Routine, "id">;

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function dueOn(r: Routine, day: Date): boolean {
  return r.active && r.days.includes(day.getDay());
}

export function daysLabel(days: number[]): string {
  const s = [...days].sort();
  if (s.length === 7) return "Every day";
  if (s.join() === "0,1,2,3,4") return "Sun to Thu";
  if (s.join() === "1,2,3,4,5") return "Mon to Fri";
  if (s.join() === "5,6") return "Fri and Sat";
  return s.map((d) => WEEKDAYS[d]).join(", ");
}

export function minuteLabel(m: number | null): string | null {
  if (m === null) return null;
  const d = new Date();
  d.setHours(Math.floor(m / 60), m % 60, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** Days in a row this routine was ticked on the days it was due, up to today. */
export function routineStreak(r: Routine, checked: Set<string>, now: Date): number {
  const d = new Date(now);
  let n = 0;
  if (!checked.has(localDate(d, timeZone))) d.setDate(d.getDate() - 1);
  for (let i = 0; i < 120; i++) {
    if (r.days.includes(d.getDay())) {
      if (!checked.has(localDate(d, timeZone))) break;
      n++;
    }
    d.setDate(d.getDate() - 1);
  }
  return n;
}

/** Repeating reminders, habits and medications, and which days each was ticked. */
export function useRoutines(userId: string) {
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [checks, setChecks] = useState<Map<string, Set<string>>>(new Map());
  const [ready, setReady] = useState(true); // false until the database has the tables

  const load = useCallback(async () => {
    const since = localDate(new Date(Date.now() - 120 * 86_400_000), timeZone);
    const [r, c] = await Promise.all([
      supabase.from("routines").select("*").order("at_minute", { ascending: true, nullsFirst: false }).order("created_at"),
      supabase.from("routine_checks").select("routine_id, on_date").gte("on_date", since),
    ]);
    if (r.error) {
      setReady(false);
      return;
    }
    setReady(true);
    setRoutines((r.data ?? []) as Routine[]);
    const map = new Map<string, Set<string>>();
    for (const row of (c.data ?? []) as { routine_id: string; on_date: string }[]) {
      if (!map.has(row.routine_id)) map.set(row.routine_id, new Set());
      map.get(row.routine_id)!.add(row.on_date);
    }
    setChecks(map);
  }, []);

  useEffect(() => {
    void load();
    const channel = supabase
      .channel(`routines-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "routines", filter: `user_id=eq.${userId}` }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "routine_checks", filter: `user_id=eq.${userId}` }, () => void load())
      .subscribe();
    const onVisible = () => document.visibilityState === "visible" && void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void supabase.removeChannel(channel);
    };
  }, [userId, load]);

  const today = localDate(new Date(), timeZone);
  const isChecked = (id: string, day = today) => checks.get(id)?.has(day) ?? false;

  const toggle = useCallback(
    async (id: string) => {
      const was = checks.get(id)?.has(today) ?? false;
      setChecks((prev) => {
        const next = new Map(prev);
        const set = new Set(next.get(id) ?? []);
        if (was) set.delete(today);
        else set.add(today);
        next.set(id, set);
        return next;
      });
      const res = was
        ? await supabase.from("routine_checks").delete().eq("routine_id", id).eq("on_date", today)
        : await supabase.from("routine_checks").upsert({ routine_id: id, on_date: today }, { onConflict: "routine_id,on_date" });
      if (res.error) void load();
      return !was;
    },
    [checks, today, load],
  );

  const add = useCallback(
    async (draft: RoutineDraft) => {
      const { error } = await supabase.from("routines").insert(draft);
      void load();
      return !error;
    },
    [load],
  );

  const update = useCallback(
    async (id: string, changes: Partial<RoutineDraft>) => {
      setRoutines((prev) => prev.map((r) => (r.id === id ? { ...r, ...changes } : r)));
      const { error } = await supabase.from("routines").update(changes).eq("id", id);
      if (error) void load();
    },
    [load],
  );

  const remove = useCallback(
    async (id: string) => {
      setRoutines((prev) => prev.filter((r) => r.id !== id));
      await supabase.from("routines").delete().eq("id", id);
    },
    [],
  );

  return { routines, checks, ready, today, isChecked, toggle, add, update, remove };
}
