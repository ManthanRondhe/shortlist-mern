import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Plus,
  Search,
  Layers,
  ArrowUpRight,
  CheckCheck,
  MapPin,
} from "lucide-react";
import { stages } from "../shared";
import "./style.css";
import { request } from "./api.js";
import { Editor } from "./Editor.jsx";
import { FollowUp } from "./FollowUp.jsx";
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
          <span>
            {import.meta.env.MODE === "preview"
              ? "Demo · Saved in this tab"
              : import.meta.env.VITE_HOSTED_DEMO === "1"
                ? "Demo · Sample data only · 24h expiry"
                : "Personal workspace"}
          </span>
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
