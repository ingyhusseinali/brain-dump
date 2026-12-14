import { useState } from "react";
import type { Item } from "../../supabase/functions/_shared/schedule";
import { AREA_ICON, AREA_LABEL } from "../lib/labels";
import { ago, type Health } from "../lib/health";
import { daysLeft, type Sprint } from "../lib/sprint";
import { minuteLabel, routineStreak, type Routine } from "../lib/routines";
import type { Win } from "../lib/wins";
import { lastWeek } from "../lib/wins";
import type { Area } from "../../supabase/functions/_shared/schedule";

/** A little light that says whether thoughts are being sorted. Tap it for the details. */
export function AwakeLight({ status, lastSorted, waiting }: { status: Health; lastSorted: string | null; waiting: number }) {
  const [open, setOpen] = useState(false);
  const label = status === "stopped" ? "Sorting stopped" : status === "late" ? "Sorting is late" : status === "new" ? "Ready" : "Brain awake";
  return (
    <div className={`awake awake-${status}`}>
      <button className="awake-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="awake-dot" aria-hidden />
        {label}
      </button>
      {open && (
        <div className="awake-pop" role="status">
          {lastSorted ? <p>Last sorted {ago(lastSorted)}.</p> : <p>Nothing sorted yet.</p>}
          {waiting > 0 && <p>{waiting === 1 ? "1 thought is" : `${waiting} thoughts are`} waiting.</p>}
          {status === "ok" && <p>Claude sorts new thoughts every hour. All good. 💚</p>}
          {status === "late" && <p>The last hourly round seems late. If it stays orange, I'll sort them myself soon.</p>}
          {status === "stopped" && (
            <p>
              Claude's hourly round has stopped, so the app is sorting thoughts by itself for now. To fix it, open your Claude project
              and write <b>"my app stopped sorting"</b>.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function StoppedBanner({ backupCount }: { backupCount: number }) {
  return (
    <div className="stopped-banner" role="alert">
      <span aria-hidden>🛟</span>
      <div>
        <strong>Claude's sorting has stopped</strong>
        <p>
          Don't worry, nothing is lost. {backupCount > 0 ? `I sorted ${backupCount} thought${backupCount > 1 ? "s" : ""} myself. ` : "I'm sorting new thoughts myself. "}
          To fix it, tell Claude in your project: <b>"my app stopped sorting"</b>.
        </p>
      </div>
    </div>
  );
}

/** Streak, wins this week and the next prayer, as three bright chips. */
export function StatStrip({ streak, week, prayer }: { streak: number; week: number; prayer: { name: string; at: Date } | null }) {
  const mins = prayer ? Math.max(0, Math.round((prayer.at.getTime() - Date.now()) / 60_000)) : 0;
  const inTxt = mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60 ? `${mins % 60} m` : ""}`.trim();
  return (
    <ul className="stats" aria-label="Your day at a glance">
      <li className="stat stat-streak">
        <span aria-hidden>🔥</span>
        <b>{streak}</b>
        <small>day streak</small>
      </li>
      <li className="stat stat-week">
        <span aria-hidden>⭐</span>
        <b>{week}</b>
        <small>this week</small>
      </li>
      {prayer && (
        <li className="stat stat-prayer">
          <span aria-hidden>🕌</span>
          <b>{prayer.name}</b>
          <small>in {inTxt}</small>
        </li>
      )}
    </ul>
  );
}

/** The one thing to do right now, big and bright. Everything else can wait. */
export function Hero({
  item,
  why,
  done,
  total,
  onDone,
  onLater,
  onFocus,
}: {
  item: Item | null;
  why?: string;
  done: number;
  total: number;
  onDone: () => void;
  onLater: () => void;
  onFocus: () => void;
}) {
  if (!item) {
    if (!total) return null;
    return (
      <section className="hero hero-done" aria-label="Today">
        <p className="hero-eyebrow">Today</p>
        <h2>All {total} done! 🎉</h2>
        <p>That's genuinely great. Rest, or pick something fun.</p>
      </section>
    );
  }
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <section className={`hero area-${item.area}`} aria-label="Right now">
      <div className="hero-top">
        <p className="hero-eyebrow">
          {AREA_ICON[item.area]} Right now · {AREA_LABEL[item.area]}
        </p>
        {total > 0 && (
          <span className="hero-count">
            {done}/{total}
          </span>
        )}
      </div>
      <h2 dir="auto">{item.title}</h2>
      {why && <p className="hero-why">{why}</p>}
      <div className="hero-actions">
        <button className="hero-done-btn" onClick={onDone}>
          ✓ Done
        </button>
        <button className="hero-later" onClick={onLater}>
          Later
        </button>
        <button className="hero-later" onClick={onFocus} aria-label="Focus mode, one thing at a time">
          🎯
        </button>
      </div>
      {total > 0 && (
        <div className="hero-bar" aria-hidden>
          <span style={{ width: `${pct}%` }} />
        </div>
      )}
    </section>
  );
}

/** Big deadline mode: a countdown and only the next step. */
export function SprintCard({ sprint, onTick, onOpen }: { sprint: Sprint; onTick: () => void; onOpen: () => void }) {
  const now = new Date();
  const left = sprint.deadline ? daysLeft(sprint.deadline, now) : null;
  const stepLeft = sprint.stepBy ? daysLeft(sprint.stepBy, now) : null;
  return (
    <section className="sprint" aria-label={`${sprint.title} sprint`}>
      <div className="sprint-count">
        {left !== null ? (
          <>
            <b>{Math.max(0, left)}</b>
            <small>{left === 1 ? "day left" : "days left"}</small>
          </>
        ) : (
          <b>🎓</b>
        )}
      </div>
      <div className="sprint-body">
        <p className="sprint-eyebrow">🎓 {sprint.title} sprint{sprint.total ? ` · ${sprint.done}/${sprint.total} steps` : ""}</p>
        <p className="sprint-step" dir="auto">
          {sprint.step}
        </p>
        {stepLeft !== null && (
          <p className={`sprint-by ${stepLeft < 0 ? "is-late" : ""}`}>
            {stepLeft < 0 ? `Was due ${-stepLeft} day${stepLeft === -1 ? "" : "s"} ago, still fine, just do it next` : stepLeft === 0 ? "Due today" : `Due in ${stepLeft} day${stepLeft === 1 ? "" : "s"}`}
          </p>
        )}
        <div className="sprint-actions">
          <button className="sprint-tick" onClick={onTick}>
            ✓ Did this step
          </button>
          {sprint.outputId && (
            <button className="link inline" onClick={onOpen}>
              See the whole plan
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

const KIND_ICON = { habit: "🌱", reminder: "🔁", medication: "💊" } as const;

/** Today's habits, repeating reminders and medications: tap to tick, they come back fresh tomorrow. */
export function HabitsCard({
  due,
  isChecked,
  checks,
  onToggle,
  onManage,
}: {
  due: Routine[];
  isChecked: (id: string) => boolean;
  checks: Map<string, Set<string>>;
  onToggle: (id: string) => void;
  onManage: () => void;
}) {
  const done = due.filter((r) => isChecked(r.id)).length;
  return (
    <section className="habits" aria-labelledby="habits-title">
      <header className="habits-head">
        <h2 id="habits-title">Every day stuff</h2>
        <span className="habits-count">
          {done}/{due.length}
        </span>
        <button className="link inline" onClick={onManage}>
          Edit
        </button>
      </header>
      {due.length === 0 ? (
        <button className="habits-empty" onClick={onManage}>
          ➕ Add a daily habit, a repeating reminder or a medication
        </button>
      ) : (
        <ul className="habit-grid">
          {due.map((r) => {
            const on = isChecked(r.id);
            const s = routineStreak(r, checks.get(r.id) ?? new Set(), new Date());
            return (
              <li key={r.id} className={`area-${r.area} kind-${r.kind}`}>
                <button className={`habit ${on ? "is-on" : ""}`} aria-pressed={on} onClick={() => onToggle(r.id)}>
                  <span className="habit-icon" aria-hidden>
                    {on ? "✓" : KIND_ICON[r.kind]}
                  </span>
                  <span className="habit-text">
                    <span className="habit-title" dir="auto">
                      {r.title}
                    </span>
                    <span className="habit-meta">
                      {[r.dose, minuteLabel(r.at_minute), s > 1 ? `🔥 ${s}` : null].filter(Boolean).join(" · ") || (on ? "Done today" : "Today")}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** The weekly recap, shown on Fridays and Saturdays: what got done, as a colourful bar. */
export function RecapCard({ wins }: { wins: Win[] }) {
  const { total, byArea } = lastWeek(wins, new Date());
  if (!total) return null;
  const top = byArea[0]?.[0] as Area | undefined;
  return (
    <section className="recap" aria-label="Your week">
      <p className="recap-eyebrow">🌈 Your week</p>
      <h2>
        You did <b>{total}</b> {total === 1 ? "thing" : "things"} this week!
      </h2>
      <div className="recap-bar" aria-hidden>
        {byArea.map(([a, n]) => (
          <span key={a} className={`area-${a}`} style={{ flex: n }} />
        ))}
      </div>
      <ul className="recap-legend">
        {byArea.map(([a, n]) => (
          <li key={a} className={`area-${a}`}>
            <span className="dot" /> {AREA_ICON[a]} {AREA_LABEL[a]} {n}
          </li>
        ))}
      </ul>
      {top && <p className="recap-note">Mostly {AREA_LABEL[top]}. Be proud of that. 💛</p>}
    </section>
  );
}
