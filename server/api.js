import { workspace, hosted } from "./workspace.js";
import express from "express";
import mongoose from "mongoose";
import { fields } from "../shared.js";
import { Job } from "./job.js";
export { Job };
export const app = express();
if (hosted()) app.set("trust proxy", 1);
app.use("/api", workspace);
app.use(express.json({ limit: "24kb" }));
app.use("/api", (req, res, next) => {
  if (["POST", "PUT"].includes(req.method) && !req.is("application/json"))
    return res.status(415).json({ error: "Expected JSON." });
  next();
});

app.get("/api/jobs", async (req, res) =>
  res.json(await Job.find(req.scope).sort({ updatedAt: -1, _id: -1 }).lean()),
);
function validate(req, res, next) {
  const result = fields.safeParse(req.body);
  if (!result.success) {
    const issue = result.error.issues[0];
    return res.status(400).json({
      error: (issue.path.join(".") || "Application") + " — " + issue.message,
    });
  }
  req.job = result.data;
  if (req.expiry) req.job.expiresAt = req.expiry;
  next();
}
app.post("/api/jobs", validate, async (req, res) => {
  const job = await Job.create({ ...req.job, owner: req.scope.owner });
  const data = job.toObject();
  delete data.owner;
  delete data.expiresAt;
  res.status(201).json(data);
});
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
    await Job.findOneAndUpdate({ ...req.scope, _id: req.params.id }, req.job, {
      returnDocument: "after",
      runValidators: true,
    }),
  ),
);
app.delete("/api/jobs/:id", async (req, res) =>
  respond(
    res,
    await Job.findOneAndDelete({ ...req.scope, _id: req.params.id }),
  ),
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
