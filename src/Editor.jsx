import React, { useEffect, useState, useRef } from "react";
import { X, Trash2 } from "lucide-react";
import { fields, stages } from "../shared.js";
import { request } from "./api.js";
export function Editor({ job, close, onChange }) {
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
