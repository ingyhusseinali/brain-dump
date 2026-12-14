import type { Output } from "./library";
import type { Item } from "../../supabase/functions/_shared/schedule";

// The big-deadline sprint card: finds the plan Claude wrote for a big project
// (thesis first), and shows only the next unticked step and a countdown.

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Reads "21 December", "Mon 21 Dec", "Dec 21" or "2026-12-21". Picks the next such date on or after `from` when no year is given. */
export function parseLooseDate(text: string, from: Date): Date | null {
  const iso = text.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return new Date(+iso[1], +iso[2] - 1, +iso[3]);
  const m =
    text.match(/(\d{1,2})(?:st|nd|rd|th)?\s+([A-Za-z]{3,9})(?:\s+(\d{4}))?/) ??
    text.match(/([A-Za-z]{3,9})\s+(\d{1,2})(?:st|nd|rd|th)?(?:,?\s+(\d{4}))?/);
  if (!m) return null;
  const [dayStr, monStr] = /^\d/.test(m[1]) ? [m[1], m[2]] : [m[2], m[1]];
  const month = MONTHS.indexOf(monStr.slice(0, 3).toLowerCase());
  if (month < 0) return null;
  const day = +dayStr;
  if (m[3]) return new Date(+m[3], month, day);
  const start = new Date(from.getFullYear(), from.getMonth(), from.getDate());
  let d = new Date(from.getFullYear(), month, day);
  if (d < new Date(start.getTime() - 60 * 86_400_000)) d = new Date(from.getFullYear() + 1, month, day);
  return d;
}

export interface Sprint {
  outputId: string | null;
  title: string;
  step: string;
  stepLine: number; // line index in the plan, -1 for an item
  itemId: string | null;
  stepBy: Date | null;
  deadline: Date | null;
  done: number;
  total: number;
}

const BIG = /thesis|رسال[ةه]|dissertation/i;

export function daysLeft(deadline: Date, now: Date): number {
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const b = new Date(deadline.getFullYear(), deadline.getMonth(), deadline.getDate()).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function findSprint(outputs: Output[], items: Item[], now: Date): Sprint | null {
  const plans = outputs.filter((o) => o.type === "checklist" && o.status !== "archived" && /plan/i.test(o.title) && /- \[ \]/.test(o.content));
  const plan = plans.find((o) => BIG.test(o.title)) ?? plans.find((o) => BIG.test(o.content));
  if (plan) {
    const lines = plan.content.split("\n");
    let section: Date | null = null;
    let deadline: Date | null = null;
    let next: { line: number; text: string; by: Date | null } | null = null;
    let done = 0;
    let total = 0;
    lines.forEach((raw, i) => {
      const line = raw.trim();
      const head = line.match(/^#+\s*(?:by\s+)?(.*)$/i);
      if (head) section = parseLooseDate(head[1], now);
      const dl = line.match(/deadline:?\**\s*(.*)$/i);
      if (dl) deadline = parseLooseDate(dl[1], now) ?? deadline;
      const box = line.match(/^[-*]\s*\[( |x|X)\]\s*(.*)$/);
      if (!box) return;
      total++;
      if (box[1] !== " ") return done++;
      if (next) return;
      const by = box[2].match(/,?\s*by\s+(.+)$/i);
      next = { line: i, text: by ? box[2].slice(0, by.index).trim() : box[2].trim(), by: by ? parseLooseDate(by[1], now) : section };
    });
    if (!next) return null;
    const n = next as { line: number; text: string; by: Date | null };
    return {
      outputId: plan.id,
      title: plan.title.replace(/:.*$/, "").replace(/\s*plan$/i, "") || "Thesis",
      step: n.text.replace(/\*\*/g, ""),
      stepLine: n.line,
      itemId: null,
      stepBy: n.by,
      deadline: deadline ?? lastDate(lines, now),
      done,
      total,
    };
  }
  // No plan yet: use open thesis items, soonest first.
  const open = items
    .filter((i) => (i.status === "open" || i.status === "snoozed") && BIG.test(`${i.title} ${i.details ?? ""} ${i.tags.join(" ")}`))
    .sort((a, b) => (a.remind_at ?? "9").localeCompare(b.remind_at ?? "9"));
  const step = open.find((i) => i.kind !== "goal") ?? open[0];
  if (!step) return null;
  const goal = open.find((i) => i.kind === "goal" && i.remind_at);
  return {
    outputId: null,
    title: "Thesis",
    step: step.title,
    stepLine: -1,
    itemId: step.id,
    stepBy: step.remind_at ? new Date(step.remind_at) : null,
    deadline: goal?.remind_at ? new Date(goal.remind_at) : null,
    done: 0,
    total: open.length,
  };
}

function lastDate(lines: string[], now: Date): Date | null {
  let last: Date | null = null;
  for (const l of lines) {
    const by = l.match(/by\s+(.+)$/i);
    const d = by ? parseLooseDate(by[1], now) : null;
    if (d && (!last || d > last)) last = d;
  }
  return last;
}

/** Ticks one line of a Markdown checklist. */
export function tickLine(content: string, line: number): string {
  const lines = content.split("\n");
  lines[line] = lines[line].replace(/\[ \]/, "[x]");
  return lines.join("\n");
}
