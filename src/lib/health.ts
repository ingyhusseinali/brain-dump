import { useEffect, useRef, useState } from "react";
import { supabase } from "./supabase";
import { quickSort } from "./quicksort";
import type { Dump } from "./items";

export type Health = "ok" | "late" | "stopped" | "new";

/** Thoughts waiting longer than this are sorted by the app itself. */
export const BACKUP_AFTER_H = 4;
const LATE_AFTER_H = 2;

export function healthOf(unsorted: Dump[], lastSorted: string | null, now: Date): { status: Health; waitingH: number } {
  const waiting = unsorted.filter((d) => !d.error);
  const oldest = waiting.reduce((min, d) => Math.min(min, Date.parse(d.created_at)), Infinity);
  const waitingH = oldest === Infinity ? 0 : (now.getTime() - oldest) / 3_600_000;
  if (!lastSorted && !waiting.length) return { status: "new", waitingH };
  if (waitingH >= BACKUP_AFTER_H) return { status: "stopped", waitingH };
  if (waitingH >= LATE_AFTER_H) return { status: "late", waitingH };
  return { status: "ok", waitingH };
}

/** Files one waiting thought with keywords. Skips it if Claude is already on it. */
async function backupSort(dump: Dump, now: Date): Promise<boolean> {
  const stale = new Date(now.getTime() - 10 * 60_000).toISOString();
  const { data } = await supabase
    .from("dumps")
    .update({ processed_at: now.toISOString(), error: null })
    .eq("id", dump.id)
    .is("processed_at", null)
    .or(`processing_started_at.is.null,processing_started_at.lt.${stale}`)
    .select("id");
  if (!data?.length) return false;
  const rows = quickSort(dump.body || "Photo", now).map((i) => ({ ...i, dump_id: dump.id, origin: "dump" }));
  const { error } = await supabase.from("items").insert(rows);
  if (error) {
    // Put it back in the queue so nothing is lost.
    await supabase.from("dumps").update({ processed_at: null }).eq("id", dump.id);
    return false;
  }
  return true;
}

/**
 * Watches the sorting: when the last thought was filed, and whether some are stuck.
 * Thoughts stuck for hours are sorted by the app itself, so nothing piles up.
 */
export function useSortingHealth(unsorted: Dump[], refresh: () => Promise<void>) {
  const [lastSorted, setLastSorted] = useState<string | null>(null);
  const [backupCount, setBackupCount] = useState(0);
  const running = useRef(false);
  const now = new Date();
  const { status, waitingH } = healthOf(unsorted, lastSorted, now);
  const key = unsorted.map((d) => d.id).join();

  useEffect(() => {
    void supabase
      .from("dumps")
      .select("processed_at")
      .not("processed_at", "is", null)
      .order("processed_at", { ascending: false })
      .limit(1)
      .then(({ data }) => {
        const row = Array.isArray(data) ? (data[0] as { processed_at: string } | undefined) : undefined;
        if (row) setLastSorted(row.processed_at);
      });
  }, [key]);

  useEffect(() => {
    if (running.current) return;
    const cutoff = Date.now() - BACKUP_AFTER_H * 3_600_000;
    const stuck = unsorted.filter((d) => !d.error && Date.parse(d.created_at) < cutoff);
    if (!stuck.length) return;
    running.current = true;
    void (async () => {
      let n = 0;
      for (const d of stuck) if (await backupSort(d, new Date())) n++;
      running.current = false;
      if (n) {
        setBackupCount((c) => c + n);
        await refresh();
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { status, waitingH, lastSorted, backupCount };
}

export function ago(iso: string, now = new Date()): string {
  const m = Math.round((now.getTime() - Date.parse(iso)) / 60_000);
  if (m < 2) return "just now";
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  const d = Math.round(h / 24);
  return d === 1 ? "yesterday" : `${d} days ago`;
}
