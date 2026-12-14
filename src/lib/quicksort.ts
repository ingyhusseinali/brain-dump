import type { Area, ItemKind } from "../../supabase/functions/_shared/schedule";

// Backup sorting: when Claude's hourly round is down, the app files thoughts
// itself with simple keywords (English and Egyptian Arabic), so nothing piles up.

const AREA_WORDS: [Area, RegExp][] = [
  ["religion", /pray|prayer|quran|salah|mosque|ramadan|fast(ing)?\b|zakat|dua|صلا|قرآن|قران|مسجد|جامع|رمضان|صيام|زكا|دعاء|أذكار|اذكار/i],
  ["money", /pay|paid|bill|bank|salary|budget|sav(e|ing)|money|egp|pound|invoice|rent|فلوس|دفع|ادفع|فاتور|مرتب|بنك|ميزاني|جنيه|إيجار|ايجار/i],
  ["education", /thesis|class|lecture|student|slides|exam|grade|course|study|universit|faculty|dean|supervisor|paper|رسال|محاضر|سكشن|طلب|طالب|امتحان|جامع[ةه]|كلي[ةه]|عميد|مشرف|مذاكر/i],
  ["career", /sap|client|meeting|project|deadline|work|boss|manager|teams|outlook|email|report|pmp|activate|شغل|اجتماع|ميتنج|عميل|مدير|تقرير|ايميل|إيميل/i],
  ["health", /doctor|dentist|gym|walk|sleep|water|medicine|pill|clinic|workout|diet|دكتور|طبيب|دوا|جيم|رياض|مشي|نوم|عياد|تحليل/i],
  ["home_family", /mum|mom|dad|husband|family|home|house|clean|cook|groceries|laundry|kids|ماما|بابا|جوزي|زوجي|عيل[ةه]|أهل|اهل|بيت|تنظيف|طبخ|غسيل|سوبر ?ماركت|بقال/i],
  ["friends", /friend|birthday|party|text .* back|call .* back|صاحب|صديق|أصحاب|اصحاب|عيد ميلاد|خروج/i],
  ["spiritual", /gratitude|journal|meditat|reflect|calm|امتنان|تأمل|هدوء/i],
];

const IDEA = /\bidea\b|maybe|what if|could (try|start)|فكر[ةه]|ممكن|يا ريت/i;
const NOTE = /^note:|remember that|\bfyi\b|ملحوظ[ةه]|افتكر إن/i;
const GOAL = /\bgoal\b|this year|i want to (become|be|learn|save)|هدف|السنة دي/i;
const SOON = /\btomorrow\b|بكر[ةه]|بكرا/i;

export function guessArea(text: string): Area {
  for (const [area, re] of AREA_WORDS) if (re.test(text)) return area;
  return "personal";
}

export function guessKind(text: string): ItemKind {
  if (/^idea:|^worry:/i.test(text)) return /^idea:/i.test(text) ? "idea" : "note";
  if (/^goal:/i.test(text) || GOAL.test(text)) return "goal";
  if (/^remind:/i.test(text) || SOON.test(text)) return "reminder";
  if (NOTE.test(text)) return "note";
  if (IDEA.test(text)) return "idea";
  return "task";
}

/** "Tomorrow" means 9 am tomorrow, local time. Otherwise no date. */
export function guessRemindAt(text: string, now: Date): string | null {
  if (!SOON.test(text)) return null;
  const d = new Date(now);
  d.setDate(d.getDate() + 1);
  d.setHours(9, 0, 0, 0);
  return d.toISOString();
}

/** One item per line or bullet; a single long line stays one item. */
export function splitThoughts(body: string): string[] {
  const parts = body
    .split(/\n+/)
    .map((s) => s.trim().replace(/^([-•*]|\d+[.)])\s*/, "").trim())
    .filter((s) => s.length > 1);
  return (parts.length ? parts : [body.trim()]).slice(0, 12);
}

const HINT = /^(Task|Note|Idea|Worry|Goal|Remind):\s*/i;

export interface QuickItem {
  kind: ItemKind;
  area: Area;
  title: string;
  details: string | null;
  remind_at: string | null;
  tags: string[];
}

export function quickSort(body: string, now: Date): QuickItem[] {
  const hint = body.match(HINT)?.[0] ?? "";
  return splitThoughts(body.slice(hint.length)).map((line) => {
    const withHint = hint + line;
    const title = line.length > 120 ? `${line.slice(0, 117).trimEnd()}…` : line;
    return {
      kind: guessKind(withHint),
      area: guessArea(line),
      title,
      details: line.length > 120 ? line : null,
      remind_at: guessRemindAt(line, now),
      tags: ["quick-sorted"],
    };
  });
}
