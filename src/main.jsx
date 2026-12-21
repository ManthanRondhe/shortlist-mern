import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Search,
  Layers,
  ArrowUpRight,
  CalendarDays,
  X,
  Trash2,
  CheckCheck,
  MapPin,
} from "lucide-react";
import { stages, fields } from "../shared";
import "./style.css";
async function request(method = "GET", id = "", data) {
  const res = await fetch("/api/jobs" + (id ? "/" + id : ""), {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
}
function Editor({ job, close, onChange }) {
  const ref = useRef(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    ref.current.showModal();
  }, []);
  async function submit(event) {
    event.preventDefault();
    const parsed = fields.safeParse(
      Object.fromEntries(new FormData(event.target)),
    );
    if (!confirm && !parsed.success)
      return setError(
        "Check " + parsed.error.issues[0].path[0] + " and try again.",
      );
    setBusy(true);
    try {
      const result = await request(
        confirm ? "DELETE" : job._id ? "PUT" : "POST",
        job._id,
        confirm ? undefined : parsed.data,
      );
      onChange(result, confirm);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }
  return (
    <dialog ref={ref} onCancel={(e) => (busy ? e.preventDefault() : close())}>
      <form onSubmit={submit}>
        <header>
          <h2>
            {confirm
              ? "Delete application?"
              : job._id
                ? "Edit application"
                : "Add application"}
          </h2>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={close}
          >
            <X />
          </button>
        </header>
        <fieldset hidden={confirm} disabled={confirm || busy}>
          {[
            ["company", "Company", 70],
            ["role", "Role", 90],
            ["location", "Location", 80],
          ].map(([key, label, max]) => (
            <label key={key}>
              {label}
              <input
                required={key !== "location"}
                maxLength={max}
                name={key}
                defaultValue={job[key]}
              />
            </label>
          ))}
          <label>
            Stage
            <select name="stage" defaultValue={job.stage}>
              {stages.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Follow-up date
            <input type="date" name="followUp" defaultValue={job.followUp} />
          </label>
          <label>
            Notes
            <textarea name="notes" maxLength={1500} defaultValue={job.notes} />
          </label>
        </fieldset>
        {confirm && (
          <p>
            This permanently removes {job.role} at {job.company}.
          </p>
        )}
        {error && <p role="alert">{error}</p>}
        <footer>
          {job._id && !confirm && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => setConfirm(true)}
            >
              <Trash2 size={17} /> Delete
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => (confirm ? setConfirm(false) : close())}
          >
            Cancel
          </button>
          <button disabled={busy} className="primary">
            {busy
              ? "Saving…"
              : confirm
                ? "Delete permanently"
                : "Save application"}
          </button>
        </footer>
      </form>
    </dialog>
  );
}
function FollowUp({ date }) {
  if (!date) return <span>—</span>;
  const today = new Date().toLocaleDateString("sv-SE");
  return (
    <span className={date <= today ? "due" : ""}>
      <CalendarDays size={15} />
      {date === today
        ? "Today"
        : new Date(date + "T12:00").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            ...(today.slice(0, 4) !== date.slice(0, 4)
              ? { year: "numeric" }
              : {}),
          })}
    </span>
  );
}
function App() {
  const [jobs, setJobs] = useState([]);
  const [status, setStatus] = useState("Loading…");
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState(null);
  useEffect(() => {
    request()
      .then((data) => {
        setJobs(data);
        setStatus("");
      })
      .catch(() => setStatus("Unable to load applications. Refresh to retry."));
  }, []);
  const visible = jobs.filter(
    (j) =>
      (filter === "All" || filter === j.stage) &&
      [j.role, j.company, j.location]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function update(job, deleted) {
    const rest = jobs.filter((j) => j._id !== job._id);
    setJobs(deleted ? rest : [job, ...rest]);
    if (!deleted) {
      setFilter("All");
      setQuery("");
    }
    setEditor(null);
  }
  return (
    <>
      <nav>
        <header>
          <b>
            <CheckCheck /> Shortlist
          </b>
          <span>Personal workspace</span>
        </header>
      </nav>
      <main>
        <header>
          <div>
            <small>JOB SEARCH</small>
            <h1>Applications</h1>
          </div>
          <button
            disabled={!!status}
            className="primary"
            onClick={() =>
              setEditor({ stage: filter === "All" ? "Saved" : filter })
            }
          >
            <Plus size={19} /> Add application
          </button>
        </header>
        <section>
          {["All", ...stages].map((s) => (
            <button
              key={s}
              className={s}
              aria-pressed={filter === s}
              onClick={() => setFilter(s)}
            >
              <span>
                {s === "All" ? <Layers size={16} /> : <i />}
                {s}
              </span>
              <strong>
                {s === "All"
                  ? jobs.length
                  : jobs.filter((j) => j.stage === s).length}
              </strong>
            </button>
          ))}
        </section>
        <article>
          <header>
            <h2>
              {filter === "All" ? "All applications" : filter}{" "}
              <em>{visible.length}</em>
            </h2>
            <div className="search">
              <Search size={17} />
              <input
                type="search"
                aria-label="Search applications"
                placeholder="Search applications"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
          </header>
          <div className="row headings">
            <span>Company & role</span>
            <span>Location</span>
            <span>Stage</span>
            <span>Follow-up</span>
          </div>
          {visible.map((j) => (
            <button className="row" key={j._id} onClick={() => setEditor(j)}>
              <span>
                <b
                  className="logo"
                  style={{
                    background:
                      "hsl(" + j.company.charCodeAt(0) * 17 + " 42% 34%)",
                  }}
                >
                  {j.company[0].toUpperCase()}
                </b>
                <div>
                  <b>{j.company}</b>
                  {j.role}
                </div>
              </span>
              <span>
                <MapPin size={15} />
                {j.location || "—"}
              </span>
              <span className={"badge " + j.stage}>
                <i />
                {j.stage}
              </span>
              <FollowUp date={j.followUp} />
              <ArrowUpRight size={17} />
            </button>
          ))}
          {!visible.length && (
            <p>
              {status ||
                (jobs.length
                  ? "No matches. Change the search or stage."
                  : "Add your first application to get started.")}
            </p>
          )}
        </article>
      </main>
      {editor && (
        <Editor job={editor} close={() => setEditor(null)} onChange={update} />
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
