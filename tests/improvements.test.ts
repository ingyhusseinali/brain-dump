import { describe, expect, it } from "vitest";
import { guessArea, guessKind, quickSort, splitThoughts } from "../src/lib/quicksort";
import { daysLeft, findSprint, parseLooseDate, tickLine } from "../src/lib/sprint";
import { lastWeek, streak } from "../src/lib/wins";
import { healthOf } from "../src/lib/health";
import { parseRecipe } from "../src/lib/food";
import { RECIPE_BOOK } from "../src/lib/recipeBook";
import type { Output } from "../src/lib/library";

const NOW = new Date(2026, 11, 14, 10, 0);

describe("backup sorting", () => {
  it("guesses life areas in English and Egyptian Arabic", () => {
    expect(guessArea("pay the internet bill")).toBe("money");
    expect(guessArea("ادفع فاتورة النت")).toBe("money");
    expect(guessArea("send chapter 3 to my supervisor")).toBe("education");
    expect(guessArea("محاضرة يوم الخميس")).toBe("education");
    expect(guessArea("book the dentist")).toBe("health");
    expect(guessArea("صلاة الجمعة")).toBe("religion");
    expect(guessArea("call mum")).toBe("home_family");
    expect(guessArea("buy a new notebook")).toBe("personal");
  });
  it("guesses the kind", () => {
    expect(guessKind("Idea: start a podcast")).toBe("idea");
    expect(guessKind("call the bank tomorrow")).toBe("reminder");
    expect(guessKind("buy milk")).toBe("task");
  });
  it("splits a messy dump into one item per line", () => {
    expect(splitThoughts("buy milk\n- call mum\n- pay rent")).toEqual(["buy milk", "call mum", "pay rent"]);
    const items = quickSort("Task: pay rent tomorrow", NOW);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ title: "pay rent tomorrow", area: "money", tags: ["quick-sorted"] });
    expect(items[0].remind_at).not.toBeNull();
  });
});

describe("sorting health", () => {
  const dump = (h: number) => ({ id: String(h), body: "x", created_at: new Date(NOW.getTime() - h * 3_600_000).toISOString(), processed_at: null, error: null });
  it("is fine, late, then stopped as thoughts wait longer", () => {
    expect(healthOf([], "2026-12-14T09:00:00Z", NOW).status).toBe("ok");
    expect(healthOf([dump(1)], "x", NOW).status).toBe("ok");
    expect(healthOf([dump(3)], "x", NOW).status).toBe("late");
    expect(healthOf([dump(5)], "x", NOW).status).toBe("stopped");
  });
});

describe("thesis sprint", () => {
  const plan = (content: string): Output => ({ id: "p", folder_id: null, type: "checklist", title: "Thesis plan: to 4 copies", content, email_to: null, email_subject: null, email_account: null, status: "draft", created_at: "", updated_at: "" });
  const content = "## By Mon 7 Dec\n- [x] Rework chapters\n\n## By Wed 16 Dec\n- [ ] Supervisor approval\n- [ ] Submit to the dean\n\n**Deadline: 21 December**";
  it("reads loose dates", () => {
    expect(parseLooseDate("Wed 16 Dec", NOW)?.getDate()).toBe(16);
    expect(parseLooseDate("21 December", NOW)?.getMonth()).toBe(11);
    expect(parseLooseDate("Jan 5", NOW)?.getFullYear()).toBe(2027);
  });
  it("shows only the next unticked step and the countdown", () => {
    const s = findSprint([plan(content)], [], NOW)!;
    expect(s.step).toBe("Supervisor approval");
    expect(s.done).toBe(1);
    expect(s.total).toBe(3);
    expect(daysLeft(s.deadline!, NOW)).toBe(7);
    expect(daysLeft(s.stepBy!, NOW)).toBe(2);
    const next = findSprint([plan(tickLine(content, s.stepLine))], [], NOW)!;
    expect(next.step).toBe("Submit to the dean");
  });
  it("hides when there's no thesis plan or item", () => {
    expect(findSprint([], [], NOW)).toBeNull();
  });
});

describe("wins", () => {
  const win = (daysAgo: number) => ({ completed_at: new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString(), area: "career" as const });
  it("counts the streak and the week", () => {
    expect(streak([win(0), win(1), win(2), win(4)], NOW)).toBe(3);
    expect(streak([win(1), win(2)], NOW)).toBe(2);
    expect(lastWeek([win(0), win(3), win(9)], NOW).total).toBe(2);
  });
});

describe("recipe book", () => {
  it("every recipe parses into ingredients and steps", () => {
    for (const r of RECIPE_BOOK) {
      const p = parseRecipe(r.content);
      expect(p.ingredients.length, r.slug).toBeGreaterThan(2);
      expect(p.steps.length, r.slug).toBeGreaterThan(0);
      expect(p.meta.length, r.slug).toBeGreaterThan(0);
    }
    expect(new Set(RECIPE_BOOK.map((r) => r.slug)).size).toBe(RECIPE_BOOK.length);
  });
});
