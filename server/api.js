import express from "express";
import mongoose from "mongoose";
import { fields, stages } from "../shared.js";
export const Job = mongoose.model(
  "Job",
  new mongoose.Schema(
    {
      company: { type: String, required: true },
      role: { type: String, required: true },
      stage: { type: String, enum: stages, required: true },
      location: String,
      followUp: String,
      notes: String,
    },
    { timestamps: true, versionKey: false },
  ),
);
export const app = express();
app.use(express.json({ limit: "24kb" }));
app.use("/api", (req, res, next) => {
  if (!["GET", "HEAD"].includes(req.method) && !req.is("application/json"))
    return res.status(415).json({ error: "Expected JSON." });
  next();
});

app.get("/api/jobs", async (req, res) =>
  res.json(await Job.find().sort({ updatedAt: -1 })),
);
function validate(req, res, next) {
  const result = fields.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    return res
      .status(400)
      .json({
        error: (issue.path.join(".") || "Application") + " — " + issue.message,
      });
  }
  req.job = result.data;
  next();
}
app.post("/api/jobs", validate, async (req, res) =>
  res.status(201).json(await Job.create(req.job)),
);
app.param("id", (req, res, next, id) =>
  mongoose.isObjectIdOrHexString(id)
    ? next()
    : res.status(400).json({ error: "Invalid ID." }),
);
function respond(res, job) {
  if (!job)
    return res
      .status(404)
      .json({ error: "Application no longer exists. Refresh the page." });
  res.json(job);
}
app.put("/api/jobs/:id", validate, async (req, res) =>
  respond(
    res,
    await Job.findByIdAndUpdate(req.params.id, req.job, {
      returnDocument: "after",
      runValidators: true,
    }),
  ),
);
app.delete("/api/jobs/:id", async (req, res) =>
  respond(res, await Job.findByIdAndDelete(req.params.id)),
);
app.use("/api", (req, res) =>
  res.status(404).json({ error: "Unknown endpoint." }),
);
app.use(express.static("dist"));
app.use((err, req, res, next) => {
  if (err.status === 413)
    return res.status(413).json({ error: "Request too large." });
  if (err.status === 400)
    return res.status(400).json({ error: "Invalid JSON." });
  console.error(err.message);
  res
    .status(500)
    .json({ error: "Could not access applications. Please retry." });
});
