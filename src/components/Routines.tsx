import { useState } from "react";
import { AREAS, type Area } from "../../supabase/functions/_shared/schedule";
import { AREA_ICON, AREA_LABEL } from "../lib/labels";
import { WEEKDAYS, daysLabel, minuteLabel, type Routine, type RoutineKind, type useRoutines } from "../lib/routines";

const KINDS: [RoutineKind, string, string][] = [
  ["habit", "🌱", "Habit"],
  ["reminder", "🔁", "Reminder"],
  ["medication", "💊", "Medication"],
];

const EVERY = [0, 1, 2, 3, 4, 5, 6];

function blank(kind: RoutineKind = "habit") {
  return { title: "", kind, area: (kind === "medication" ? "health" : "personal") as Area, days: EVERY, time: "", dose: "" };
}

/** Repeating reminders, daily habits and medications: pick the days, switch them on or off. */
export function Routines({ state, onBack }: { state: ReturnType<typeof useRoutines>; onBack: () => void }) {
  const [form, setForm] = useState<ReturnType<typeof blank> | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const startEdit = (r: Routine) => {
    setEditing(r.id);
    setForm({
      title: r.title,
      kind: r.kind,
      area: r.area,
      days: r.days,
      time: r.at_minute === null ? "" : `${String(Math.floor(r.at_minute / 60)).padStart(2, "0")}:${String(r.at_minute % 60).padStart(2, "0")}`,
      dose: r.dose ?? "",
    });
  };

  async function submit() {
    if (!form || !form.title.trim() || !form.days.length) return;
    setSaving(true);
    const [h, m] = form.time.split(":").map(Number);
    const draft = {
      title: form.title.trim(),
      kind: form.kind,
      area: form.area,
      days: [...form.days].sort(),
      at_minute: form.time ? h * 60 + m : null,
      dose: form.kind === "medication" && form.dose.trim() ? form.dose.trim() : null,
      active: true,
    };
    if (editing) await state.update(editing, draft);
    else await state.add(draft);
    setSaving(false);
    setForm(null);
    setEditing(null);
  }

  return (
    <div className="page routines-page">
      <header className="screen-head">
        <button className="back" onClick={onBack} aria-label="Back">
          ‹
        </button>
        <h1>
          <span className="head-icon" aria-hidden>
            🔁
          </span>{" "}
          Habits & reminders
        </h1>
      </header>

      {!state.ready && (
        <p className="empty">This part is still being switched on. It will appear here soon, no need to do anything.</p>
      )}

      {state.ready && !form && (
        <div className="kind-starters">
          {KINDS.map(([k, icon, label]) => (
            <button key={k} className={`kind-start kind-${k}`} onClick={() => setForm(blank(k))}>
              <span aria-hidden>{icon}</span>
              <span>+ {label}</span>
            </button>
          ))}
        </div>
      )}

      {form && (
        <section className="card routine-form" aria-label={editing ? "Edit" : "New"}>
          <div className="segmented" role="group" aria-label="Type">
            {KINDS.map(([k, icon, label]) => (
              <button key={k} className={form.kind === k ? "is-on" : ""} onClick={() => setForm({ ...form, kind: k })}>
                {icon} {label}
              </button>
            ))}
          </div>
          <input
            className="search"
            dir="auto"
            autoFocus
            placeholder={form.kind === "medication" ? "e.g. Folic acid" : form.kind === "habit" ? "e.g. Drink 8 glasses of water" : "e.g. Take the bins out"}
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
          />
          {form.kind === "medication" && (
            <input className="search" placeholder="Dose (optional), e.g. 1 tablet" value={form.dose} onChange={(e) => setForm({ ...form, dose: e.target.value })} />
          )}
          <div>
            <p className="field-label">Which days?</p>
            <div className="day-picks">
              <button className={`day-pick wide ${form.days.length === 7 ? "is-on" : ""}`} onClick={() => setForm({ ...form, days: EVERY })}>
                Every day
              </button>
              {WEEKDAYS.map((d, i) => {
                const on = form.days.includes(i) && form.days.length < 7;
                return (
                  <button
                    key={d}
                    className={`day-pick ${on ? "is-on" : ""}`}
                    aria-pressed={on}
                    onClick={() => {
                      const base = form.days.length === 7 ? [] : form.days;
                      setForm({ ...form, days: base.includes(i) ? base.filter((x) => x !== i) : [...base, i] });
                    }}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
          <label className="field">
            Time (optional)
            <input className="search" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </label>
          <label className="field">
            Life area
            <select value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value as Area })}>
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {AREA_ICON[a]} {AREA_LABEL[a]}
                </option>
              ))}
            </select>
          </label>
          <div className="row-actions">
            <button className="primary" disabled={saving || !form.title.trim() || !form.days.length} onClick={() => void submit()}>
              {saving ? "Saving…" : editing ? "Save" : "Add it"}
            </button>
            <button
              className="pill quiet"
              onClick={() => {
                setForm(null);
                setEditing(null);
              }}
            >
              Cancel
            </button>
            {editing && (
              <button
                className="pill quiet"
                onClick={() => {
                  void state.remove(editing);
                  setForm(null);
                  setEditing(null);
                }}
              >
                🗑 Delete
              </button>
            )}
          </div>
        </section>
      )}

      {KINDS.map(([k, icon, label]) => {
        const list = state.routines.filter((r) => r.kind === k);
        if (!list.length) return null;
        return (
          <section key={k}>
            <h2 className="section-title">
              {icon} {label === "Medication" ? "Medications" : `${label}s`}
            </h2>
            <ul className="menu">
              {list.map((r) => (
                <li key={r.id} className={`area-${r.area} ${r.active ? "" : "is-off"}`}>
                  <div className="routine-row">
                    <button className="routine-main" onClick={() => startEdit(r)}>
                      <span className="menu-icon tinted" aria-hidden>
                        {AREA_ICON[r.area]}
                      </span>
                      <span className="menu-label">
                        <span dir="auto">{r.title}</span>
                        <span className="muted small block">
                          {[r.dose, daysLabel(r.days), minuteLabel(r.at_minute)].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                    </button>
                    <label className="switch">
                      <input
                        type="checkbox"
                        checked={r.active}
                        aria-label={`${r.title} ${r.active ? "on" : "off"}`}
                        onChange={(e) => void state.update(r.id, { active: e.target.checked })}
                      />
                      <span aria-hidden />
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}

      {state.ready && !state.routines.length && !form && (
        <p className="muted small">
          Things you add here show up on Home on the days you pick. Tick them, and they come back fresh the next day. Switch one off to pause it without
          losing it.
        </p>
      )}
    </div>
  );
}
