import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { configured, supabase, timeZone } from "./lib/supabase";
import { localDate } from "../supabase/functions/_shared/schedule";
import { registerServiceWorker, serviceWorkers } from "./lib/push";
import { useBrain } from "./lib/items";
import { usePlan } from "./lib/plan";
import { useLibrary } from "./lib/library";
import { useProfile } from "./lib/profile";
import { Folders } from "./components/Folders";
import { OutputView } from "./components/OutputView";
import { Login, NewPassword } from "./components/Login";
import { Today } from "./components/Today";
import { Lists } from "./components/Lists";
import { ListView } from "./components/ListView";
import { More } from "./components/More";
import { AddSheet } from "./components/AddSheet";
import type { ListSpec } from "./lib/lists";
import { Settings } from "./components/Settings";
import { Calendar } from "./components/Calendar";
import { Money } from "./components/Money";
import { useMoney } from "./lib/money";
import { useRoutines } from "./lib/routines";
import { useWins } from "./lib/wins";
import { useSortingHealth } from "./lib/health";
import { confettiAtTap, cheer } from "./lib/confetti";
import { saveDump } from "./lib/dumps";
import { Routines } from "./components/Routines";
import { Recipes } from "./components/Recipes";
import type { BookRecipe } from "./lib/recipeBook";
import type { Output } from "./lib/library";

type View = "today" | "lists" | "calendar" | "more" | "folders" | "money" | "settings" | "routines" | "recipes";
const VIEWS: View[] = ["lists", "calendar", "more", "folders", "money", "settings", "routines", "recipes"];

function initialView(): View {
  const v = new URLSearchParams(location.search).get("view");
  if (v === "all") return "lists";
  return VIEWS.includes(v as View) ? (v as View) : "today";
}

// Which bottom tab a screen belongs to.
const TAB_OF: Record<View, View> = { today: "today", lists: "lists", calendar: "calendar", more: "more", folders: "more", money: "more", settings: "more", routines: "more", recipes: "more" };

// Opened from a password reset email: the link carries type=recovery.
const openedFromReset = /type=recovery/.test(location.hash + location.search);

export function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [resetting, setResetting] = useState(openedFromReset);

  useEffect(() => {
    void registerServiceWorker();
    void supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setResetting(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (!configured) {
    return (
      <div className="page">
        <h1>Almost there</h1>
        <p>This copy of Brain Dump isn't connected to its database yet. See SETUP.md.</p>
      </div>
    );
  }
  if (session === undefined) return null;
  if (!session) return <Login />;
  if (resetting) return <NewPassword onDone={() => setResetting(false)} />;
  return <SignedIn userId={session.user.id} email={session.user.email ?? ""} />;
}

function SignedIn({ userId, email }: { userId: string; email: string }) {
  const [view, setViewRaw] = useState<View>(initialView);
  const [list, setList] = useState<{ spec: ListSpec; from: View } | null>(null);
  const [folderId, setFolderId] = useState<string | null>(null);
  // ?add=1 opens the + sheet, ?add=voice also starts listening (for the iPhone shortcut).
  const [adding, setAdding] = useState(() => !!new URLSearchParams(location.search).get("add"));
  const [listen] = useState(() => new URLSearchParams(location.search).get("add") === "voice");
  const [toast, setToast] = useState<string | null>(null);
  const [bookRecipe, setBookRecipe] = useState<BookRecipe | null>(null);
  const setView = (v: View) => {
    setList(null);
    setFolderId(null);
    setViewRaw(v);
    window.scrollTo(0, 0);
  };
  const openList = (spec: ListSpec) => {
    setList({ spec, from: view });
    window.scrollTo(0, 0);
  };
  const [highlightId] = useState(() => new URLSearchParams(location.search).get("item"));
  const brain = useBrain(userId);
  const today = usePlan(userId);
  const library = useLibrary(userId);
  const profileState = useProfile(userId);
  const money = useMoney(userId);
  const routines = useRoutines(userId);
  const wins = useWins(brain.items);
  const health = useSortingHealth(brain.unsorted, brain.refresh);

  const flash = (text: string) => {
    setToast(text);
    setTimeout(() => setToast((t) => (t === text ? null : t)), 2200);
  };
  // Every tick gets a little burst of colour and a cheer.
  const cheeringBrain = {
    ...brain,
    actions: {
      ...brain.actions,
      done: (id: string) => {
        confettiAtTap();
        flash(cheer());
        return brain.actions.done(id);
      },
    },
  };
  const toggleRoutine = (id: string) => {
    void routines.toggle(id).then((on) => {
      if (on) {
        confettiAtTap();
        flash(cheer());
      }
    });
  };

  // ?capture=… saves a thought straight away: the iPhone shortcut dictates it, then opens this link.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const text = params.get("capture")?.trim();
    if (params.has("capture") || params.has("add")) {
      params.delete("capture");
      params.delete("add");
      history.replaceState(null, "", `${location.pathname}${params.size ? `?${params}` : ""}`);
    }
    if (!text) return;
    void saveDump(text.slice(0, 5000), "voice").then((r) => flash(r === "saved" ? `Saved: "${text.slice(0, 40)}${text.length > 40 ? "…" : ""}" ✓` : "Saved on this phone, it syncs when you're online ✓"));
  }, []);
  const [outputId, setOutputId] = useState<string | null>(() => new URLSearchParams(location.search).get("output"));
  const output = library.outputs.find((o) => o.id === outputId);

  // Tapping a notification while the app is open focuses the item it was about.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type !== "open") return;
      const params = new URL(e.data.url).searchParams;
      if (params.get("output")) setOutputId(params.get("output"));
      setView(params.get("view") === "folders" ? "folders" : "today");
    };
    const workers = serviceWorkers();
    workers?.addEventListener("message", onMessage);
    return () => workers?.removeEventListener("message", onMessage);
  }, []);

  if (bookRecipe) {
    const fake: Output = {
      id: `book-${bookRecipe.slug}`, folder_id: null, type: "recipe", title: bookRecipe.title, content: bookRecipe.content,
      email_to: null, email_subject: null, email_account: null, status: "draft", created_at: "", updated_at: new Date().toISOString(),
    };
    return (
      <OutputView
        output={fake}
        folderName="Recipe book"
        onClose={() => setBookRecipe(null)}
        onDone={() => setBookRecipe(null)}
        onSave={async () => {
          await library.saveRecipe(bookRecipe.title, bookRecipe.content);
        }}
      />
    );
  }

  if (output) {
    return (
      <OutputView
        output={output}
        folderName={library.folders.find((f) => f.id === output.folder_id)?.name ?? null}
        onClose={() => setOutputId(null)}
        onDone={() => {
          void library.setOutputStatus(output.id, "done");
          // "Sent it" also clears the reminder to send it.
          for (const i of brain.items) if (i.output_id === output.id && i.status !== "done") void brain.actions.done(i.id);
          setOutputId(null);
        }}
        onCooked={() => {
          void library.markCooked(output.id, localDate(new Date(), timeZone));
          setOutputId(null);
        }}
      />
    );
  }

  return (
    <>
      <main>
        {list && <ListView spec={list.spec} brain={cheeringBrain} onBack={() => setList(null)} />}
        {!list && view === "routines" && <Routines state={routines} onBack={() => setView("more")} />}
        {!list && view === "recipes" && (
          <Recipes outputs={library.outputs} onOpenOutput={setOutputId} onOpenBook={setBookRecipe} onBack={() => setView("more")} />
        )}
        {!list && view === "today" && (
          <Today
            brain={cheeringBrain}
            today={today}
            library={library}
            profileState={profileState}
            highlightId={highlightId}
            onOpenOutput={setOutputId}
            onOpenList={openList}
            onOpenSettings={() => setView("settings")}
            onAdd={() => setAdding(true)}
            routines={routines}
            wins={wins}
            health={health}
            onOpenRoutines={() => setView("routines")}
            onToggleRoutine={toggleRoutine}
          />
        )}
        {!list && view === "lists" && (
          <Lists
            brain={brain}
            library={library}
            onOpenList={openList}
            onOpenFolder={(id) => {
              setFolderId(id);
              setViewRaw("folders");
            }}
          />
        )}
        {!list && view === "more" && <More onGo={setView} />}
        {!list && view === "calendar" && (
          <Calendar
            brain={brain}
            profileState={profileState}
            plan={today.plan}
          />
        )}
        {!list && view === "money" && <Money money={money} profileState={profileState} brain={brain} />}
        {!list && view === "folders" && (
          <Folders
            key={folderId ?? "all"}
            brain={brain}
            library={library}
            onOpenOutput={setOutputId}
            startId={folderId}
            onBack={() => setView(folderId ? "lists" : "more")}
          />
        )}
        {!list && view === "settings" && <Settings state={profileState} email={email} />}
      </main>
      {(view === "today" || view === "lists" || view === "calendar") && !adding && (
        <button className="fab" onClick={() => setAdding(true)} aria-label="Add a thought">
          +
        </button>
      )}
      {adding && <AddSheet listen={listen} onClose={() => setAdding(false)} />}
      {toast && (
        <p className="cheer-toast" role="status">
          {toast}
        </p>
      )}
      <nav className="tabs" aria-label="Sections">
        {(
          [
            ["today", "🏠", "Home"],
            ["lists", "☰", "My Lists"],
            ["calendar", "📅", "Calendar"],
            ["more", "•••", "More"],
          ] as const
        ).map(([v, icon, label]) => (
          <button
            key={v}
            className={`tab-${v} ${TAB_OF[view] === v && !list ? "is-on" : ""} ${list && TAB_OF[list.from] === v ? "is-on" : ""}`}
            onClick={() => setView(v)}
            aria-current={TAB_OF[view] === v ? "page" : undefined}
          >
            <span aria-hidden>{icon}</span>
            {label}
          </button>
        ))}
      </nav>
    </>
  );
}
