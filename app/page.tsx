"use client";
import { useEffect, useState, useRef } from "react";
import {
  LayoutDashboard,
  BriefcaseBusiness,
  ChartNoAxesCombined,
  ListChecks,
  Settings2,
  Search,
  Plus,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  CalendarDays,
  Download,
  Check,
  X,
  Trash2,
  SlidersHorizontal,
  Bell,
  ArrowRight,
} from "lucide-react";
import { motion, MotionConfig } from "motion/react";
import {
  siLinear,
  siNotion,
  siStripe,
  siDropbox,
  siFigma,
  siVercel,
} from "simple-icons";
import { Account } from "./account";
import { useWorkspace } from "./workspace";
import { Reports } from "./charts";
import {
  day,
  pretty,
  money,
  asDate,
  stages,
  csv,
  type Deal,
  type Task,
  type Stage,
} from "./data";
const icons = [siLinear, siNotion, siStripe, siDropbox, siFigma, siVercel];
const nav = {
  Overview: LayoutDashboard,
  Deals: BriefcaseBusiness,
  Tasks: ListChecks,
  Reports: ChartNoAxesCombined,
};
type Page = keyof typeof nav;
type Modal =
  | "deal"
  | "task"
  | "profile"
  | "search"
  | "reset"
  | "delete"
  | "alerts"
  | "target";

function Logo({ name }: { name: string }) {
  const icon = icons.find((i) => i.title.toLowerCase() === name.toLowerCase());
  return (
    <span className="logo">
      {icon ? (
        <svg viewBox="0 0 24 24" fill={"#" + icon.hex}>
          <path d={icon.path} />
        </svg>
      ) : (
        name[0]?.toUpperCase()
      )}
    </span>
  );
}
function download(deals: Deal[]) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([csv(deals)], { type: "text/csv" }));
  link.download = "velora-deals.csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
export default function Home() {
  const {
    state,
    save,
    email,
    issue,
    saving,
    conflict,
    unsaved,
    retry,
    logout,
    backup,
  } = useWorkspace();
  const [today, setToday] = useState("");
  const [page, go] = useState<Page>("Overview");
  const [modal, open] = useState<Modal | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [days, period] = useState(30);
  const [id, select] = useState("");
  const [query, search] = useState("");
  const [filter, stage] = useState("All stages");
  const [offset, move] = useState(0);

  const [taskView, show] = useState("All");
  const [limit, more] = useState(15);
  useEffect(() => {
    const now = day();
    setToday(now);
    const timer = setInterval(() => setToday(day()), 60000);
    const keydown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!document.querySelector("dialog[open]")) {
          search("");
          open("search");
        }
      }
    };
    window.addEventListener("keydown", keydown);
    return () => {
      clearInterval(timer);
      window.removeEventListener("keydown", keydown);
    };
  }, []);
  useEffect(() => {
    if (modal) {
      dialog.current?.showModal();
      dialog.current?.querySelector("input")?.focus();
    } else dialog.current?.close();
  }, [modal, id]);
  if (!state)
    return (
      <main aria-label="Loading workspace" className="loading">
        Velora
      </main>
    );
  const { deals, tasks, goal, name, demo } = state;
  const current = day(offset, asDate(today));
  const selectedDeal = deals.find((d) => d.id === id);
  const selectedTask = tasks.find((t) => t.id === id);
  const alerts = tasks.filter((t) => !t.done && t.date <= today);
  const overview = page === "Overview";
  const rows = deals
    .filter((d) => overview || filter === "All stages" || d.stage === filter)
    .sort((a, b) => b.date.localeCompare(a.date));
  const queue = tasks
    .filter((t) =>
      overview
        ? t.date === current
        : taskView === "All" || (taskView === "Completed" ? t.done : !t.done),
    )
    .sort(
      (a, b) => Number(a.done) - Number(b.done) || a.date.localeCompare(b.date),
    );
  function edit(kind: Modal, item = "") {
    select(item);
    search("");
    open(kind);
  }
  function navigate(next: Page) {
    go(next);
    move(0);
    stage("All stages");
    show("All");
    more(15);
    window.scrollTo(0, 0);
  }
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const title = String(form.get("name") ?? "").trim();
    const date = String(form.get("date"));
    const record = { id: id || crypto.randomUUID(), date, name: title };
    if (modal === "deal")
      save({
        deals: [
          {
            ...record,
            stage: form.get("stage") as Stage,
            amount: Number(form.get("amount")),
          },
          ...deals.filter((d) => d.id !== id),
        ],
      });
    if (modal === "task") {
      save({
        tasks: [
          { ...record, done: selectedTask?.done ?? false },
          ...tasks.filter((t) => t.id !== id),
        ],
      });
      move(Math.round((+asDate(date) - +asDate(today)) / 86400000));
      show("All");
    }
    if (modal === "profile") save({ name: title });
    if (modal === "target")
      save({ goal: (Number(form.get("goal")) * 30) / days });
    if (modal === "delete")
      save({
        tasks: tasks.filter((t) => t.id !== id),
        deals: deals.filter((d) => d.id !== id),
      });
    if (modal === "reset") {
      save({ tasks: [], deals: [], demo: false });
      navigate("Overview");
    }
    open(null);
  }
  const titles = {
    deal: id ? "Edit deal" : "New deal",
    task: id ? "Edit task" : "New task",
    profile: "Workspace settings",
    target: "Sales target",
    delete: "Delete record?",
    reset: "Clear all records?",
    search: "Search workspace",
    alerts: "Due and overdue",
  };
  const matches = [...tasks, ...deals].filter((x) =>
    x.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const taskRow = (t: Task) => (
    <div className={"task " + (t.done ? "done" : "")} key={t.id}>
      <button
        type="button"
        role="checkbox"
        aria-label={"Complete " + t.name}
        aria-checked={t.done}
        onClick={() =>
          save({
            tasks: tasks.map((a) =>
              a.id === t.id ? { ...a, done: !a.done } : a,
            ),
          })
        }
      >
        {t.done && <Check />}
      </button>
      <button type="button" onClick={() => edit("task", t.id)}>
        {t.name}
        {(!overview || modal === "alerts") && <small>{t.date}</small>}
      </button>
      <ChevronRight />
    </div>
  );
  return (
    <MotionConfig reducedMotion="user">
      <div className="shell">
        <aside>
          <div className="symbol" aria-hidden="true">
            <i />
            <i />
          </div>
          <nav>
            {(Object.keys(nav) as Page[]).map((n) => {
              const Icon = nav[n];
              return (
                <button
                  key={n}
                  title={n}
                  aria-label={n}
                  aria-current={page === n ? "page" : undefined}
                  onClick={() => navigate(n)}
                >
                  {page === n && (
                    <motion.span
                      layoutId="highlight"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                    />
                  )}
                  <Icon />
                </button>
              );
            })}
          </nav>
          <button
            aria-label="Settings"
            title="Settings"
            onClick={() => edit("profile")}
          >
            <Settings2 />
          </button>
        </aside>
        <main>
          <header className="row">
            <button className="brand" onClick={() => navigate("Overview")}>
              Velora
            </button>
            <div className="tools">
              <Account
                email={email}
                saving={saving}
                unsaved={unsaved}
                logout={logout}
              />
              <button
                className="search"
                aria-label="Search"
                onClick={() => edit("search")}
              >
                <Search />
                <span>Search workspace</span>
                <kbd>Ctrl K</kbd>
              </button>
              <button
                className="round"
                aria-label="Notifications"
                onClick={() => edit("alerts")}
              >
                <Bell />
                {!!alerts.length && <i />}
              </button>
              <button
                aria-label="Profile"
                className="avatar"
                onClick={() => edit("profile")}
              >
                {name
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()}
              </button>
            </div>
          </header>
          {issue && (
            <div role="alert" className="sync-alert">
              {issue}
              {unsaved && (
                <>
                  {!conflict && (
                    <button disabled={saving} onClick={retry}>
                      Retry save
                    </button>
                  )}
                  <button onClick={backup}>Download draft</button>
                </>
              )}
              <button onClick={() => location.reload()}>Reload</button>
            </div>
          )}
          <motion.div
            key={page}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32 }}
          >
            <div className="toolbar row">
              <h1>{overview ? "Sales overview" : page}</h1>
              <div className="tools">
                {(overview || page === "Reports") && (
                  <label className="select">
                    <CalendarDays />
                    <select
                      aria-label="Period"
                      value={days}
                      onChange={(e) => period(+e.target.value)}
                    >
                      {[7, 30, 90].map((n) => (
                        <option key={n} value={n}>
                          Last {n} days
                        </option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                )}
                {page === "Deals" && (
                  <label className="select">
                    <SlidersHorizontal />
                    <select
                      aria-label="Stage filter"
                      value={filter}
                      onChange={(e) => {
                        stage(e.target.value);
                        more(15);
                      }}
                    >
                      {["All stages", ...stages].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                )}
                {page === "Tasks" && (
                  <label className="select">
                    <ListChecks />
                    <select
                      aria-label="Task filter"
                      value={taskView}
                      onChange={(e) => show(e.target.value)}
                    >
                      {["All", "Pending", "Completed"].map((s) => (
                        <option key={s}>{s}</option>
                      ))}
                    </select>
                    <ChevronDown />
                  </label>
                )}
                {page === "Reports" ? (
                  <button
                    className="primary"
                    onClick={() =>
                      download(
                        deals.filter(
                          (d) =>
                            d.date >= day(1 - days, asDate(today)) &&
                            d.date <= today,
                        ),
                      )
                    }
                  >
                    <Download />
                    Export CSV
                  </button>
                ) : (
                  <button
                    className="primary"
                    onClick={() => edit(page === "Tasks" ? "task" : "deal")}
                  >
                    <Plus />
                    Add {page === "Tasks" ? "task" : "deal"}
                  </button>
                )}
              </div>
            </div>
            <div
              className={
                "gridbox " + (!overview && page !== "Reports" ? "single" : "")
              }
            >
              {(overview || page === "Reports") && (
                <Reports
                  days={days}
                  today={today}
                  deals={deals}
                  goal={Math.round(((goal * days) / 30) * 100) / 100}
                  edit={() => edit("target")}
                />
              )}
              {page === "Reports" && (
                <section className="glass wide">
                  <h2>Deal breakdown</h2>
                  {stages.map((s) => {
                    const group = deals.filter(
                      (d) =>
                        d.stage === s &&
                        d.date >= day(1 - days, asDate(today)) &&
                        d.date <= today,
                    );
                    return (
                      <div key={s} className="row line">
                        <span>
                          {s} ({group.length})
                        </span>
                        <b>
                          {money(group.reduce((sum, d) => sum + d.amount, 0))}
                        </b>
                      </div>
                    );
                  })}
                </section>
              )}
              {(overview || page === "Deals") && (
                <section className="glass deals">
                  <div className="row">
                    <h2>
                      <BriefcaseBusiness />
                      {overview ? "Recent deals" : "All deals"}
                    </h2>
                    {overview ? (
                      <button
                        className="link"
                        onClick={() => navigate("Deals")}
                      >
                        View all <ArrowUpRight />
                      </button>
                    ) : (
                      <button className="link" onClick={() => download(rows)}>
                        <Download />
                        Export CSV
                      </button>
                    )}
                  </div>
                  <div className="deal labels">
                    <span>Company</span>
                    <span>Value</span>
                    <span>Status</span>
                    <span>Date</span>
                  </div>
                  {rows.slice(0, overview ? 5 : limit).map((d) => (
                    <button
                      key={d.id}
                      className="deal"
                      onClick={() => edit("deal", d.id)}
                    >
                      <span>
                        <Logo name={d.name} />
                        <b>{d.name}</b>
                      </span>
                      <strong>{money(d.amount)}</strong>
                      <span className={"badge " + d.stage}>{d.stage}</span>
                      <time title={d.date}>{pretty(d.date)}</time>
                      <ChevronRight />
                    </button>
                  ))}
                  {!rows.length && <p className="empty">No deals here yet.</p>}
                  {!overview && limit < rows.length && (
                    <button className="link" onClick={() => more(limit + 20)}>
                      Show more <ChevronDown />
                    </button>
                  )}
                </section>
              )}
              {(overview || page === "Tasks") && (
                <section className="glass tasks">
                  <div className="row">
                    <h2>
                      <ListChecks />
                      Tasks
                    </h2>
                    {overview ? (
                      <button
                        aria-label="Add task"
                        className="round"
                        onClick={() => edit("task")}
                      >
                        <Plus />
                      </button>
                    ) : (
                      <span>{queue.length} tasks</span>
                    )}
                  </div>
                  {overview && (
                    <>
                      <div className="row month">
                        <button onClick={() => move(0)}>
                          {current === today ? "Today, " : ""}
                          {asDate(current).toLocaleDateString("en-US", {
                            month: "long",
                            day: "numeric",
                          })}
                        </button>
                        <div className="tools">
                          <button
                            aria-label="Previous week"
                            onClick={() => move(offset - 7)}
                          >
                            <ChevronLeft />
                          </button>
                          <button
                            aria-label="Next week"
                            onClick={() => move(offset + 7)}
                          >
                            <ChevronRight />
                          </button>
                        </div>
                      </div>
                      <div className="week">
                        {Array.from({ length: 7 }, (_, i) => {
                          const shift =
                            offset + i - ((asDate(current).getDay() + 6) % 7);
                          const date = day(shift, asDate(today));
                          return (
                            <button
                              key={date}
                              aria-label={date}
                              aria-pressed={current === date}
                              onClick={() => move(shift)}
                            >
                              <span>{"MTWTFSS"[i]}</span>
                              {asDate(date).getDate()}
                              {tasks.some(
                                (t) => !t.done && t.date === date,
                              ) && <i />}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                  {queue.map(taskRow)}
                  {!queue.length && (
                    <p className="empty">No tasks scheduled.</p>
                  )}
                </section>
              )}
            </div>
          </motion.div>
          <footer className="row">
            <button onClick={() => edit("profile")}>
              {email
                ? saving
                  ? "Syncing…"
                  : unsaved
                    ? "Unsaved changes"
                    : issue
                      ? "Sync paused"
                      : "Cloud workspace"
                : (demo ? "Sample workspace" : "Local workspace") +
                  (issue ? "" : " · Saved locally")}
            </button>
            {overview && (
              <button className="link" onClick={() => navigate("Tasks")}>
                All tasks <ArrowRight />
              </button>
            )}
          </footer>
        </main>
        <dialog
          ref={dialog}
          onCancel={() => open(null)}
          aria-labelledby="modalHeading"
          onClick={(e) => {
            if (e.target === dialog.current) open(null);
          }}
        >
          {modal && (
            <form key={modal + id} onSubmit={submit}>
              <div className="row">
                <h2 id="modalHeading">{titles[modal]}</h2>
                <button
                  className="round"
                  type="button"
                  aria-label="Close"
                  onClick={() => open(null)}
                >
                  <X />
                </button>
              </div>
              {modal === "search" ? (
                <>
                  <input
                    aria-label="Search records"
                    type="search"
                    placeholder="Find deals and tasks"
                    value={query}
                    onChange={(e) => search(e.target.value)}
                  />
                  <div className="results">
                    {matches.map((item) => (
                      <button
                        className="row line"
                        type="button"
                        key={item.id}
                        onClick={() =>
                          edit("stage" in item ? "deal" : "task", item.id)
                        }
                      >
                        <b>{item.name}</b>
                        <small>
                          {"stage" in item ? money(item.amount) : "Task"} ·{" "}
                          {item.date}
                        </small>
                      </button>
                    ))}
                    {!matches.length && "No matching records"}
                  </div>
                </>
              ) : modal === "alerts" ? (
                <div>
                  {alerts.map(taskRow)}
                  {!alerts.length && "You’re all caught up."}
                </div>
              ) : (
                <>
                  {["deal", "task", "profile"].includes(modal) && (
                    <label>
                      {modal === "deal"
                        ? "Company"
                        : modal === "task"
                          ? "Task"
                          : "Display name"}
                      <input
                        required
                        maxLength={70}
                        pattern=".*\S.*"
                        name="name"
                        defaultValue={
                          modal === "profile"
                            ? name
                            : selectedTask?.name || selectedDeal?.name
                        }
                      />
                    </label>
                  )}
                  {modal === "deal" && (
                    <>
                      <label>
                        Amount (USD)
                        <input
                          name="amount"
                          type="number"
                          step=".01"
                          min=".01"
                          max="999999999"
                          required
                          defaultValue={selectedDeal?.amount}
                        />
                      </label>
                      <label>
                        Stage
                        <select
                          name="stage"
                          defaultValue={selectedDeal?.stage || "Proposal"}
                        >
                          {stages.map((s) => (
                            <option key={s}>{s}</option>
                          ))}
                        </select>
                      </label>
                    </>
                  )}
                  {(modal === "deal" || modal === "task") && (
                    <label>
                      {modal === "task" ? "Due date" : "Deal date"}
                      <input
                        type="date"
                        name="date"
                        required
                        min="1900-01-01"
                        max={modal === "deal" ? today : "9999-12-31"}
                        defaultValue={
                          selectedDeal?.date ||
                          selectedTask?.date ||
                          (modal === "task" ? current : today)
                        }
                      />
                    </label>
                  )}
                  {modal === "target" && (
                    <>
                      <label>
                        {days}-day target (USD)
                        <input
                          type="number"
                          min="1"
                          step=".01"
                          max="999999999"
                          required
                          name="goal"
                          defaultValue={Number(((goal * days) / 30).toFixed(2))}
                        />
                      </label>
                      <p>Other periods scale proportionally.</p>
                    </>
                  )}
                  {modal === "profile" && (
                    <>
                      <p>
                        {email
                          ? "Your changes sync across signed-in devices."
                          : "Records stay in this browser on this device."}{" "}
                        Export deals before clearing your workspace.
                      </p>
                      <button
                        className="link"
                        type="button"
                        onClick={() => download(deals)}
                      >
                        Export all deals <Download />
                      </button>
                      <button
                        className="danger"
                        type="button"
                        onClick={() => open("reset")}
                      >
                        Clear all deals and tasks
                      </button>
                    </>
                  )}
                  {modal === "reset" && (
                    <p>
                      All deals and tasks{" "}
                      {email
                        ? "in this cloud workspace on all devices"
                        : "in this browser"}{" "}
                      will be permanently removed.
                    </p>
                  )}
                  {modal === "delete" && (
                    <p>
                      This permanently removes{" "}
                      {selectedDeal?.name || selectedTask?.name}.
                    </p>
                  )}
                  <div className="row">
                    {id && modal !== "delete" ? (
                      <button
                        className="danger"
                        type="button"
                        onClick={() => open("delete")}
                      >
                        <Trash2 />
                        Delete
                      </button>
                    ) : (
                      <button type="button" onClick={() => open(null)}>
                        Cancel
                      </button>
                    )}
                    <button className="primary">
                      {modal === "reset"
                        ? "Clear all"
                        : modal === "delete"
                          ? "Delete record"
                          : "Save"}
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </dialog>
      </div>
    </MotionConfig>
  );
}
