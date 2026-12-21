import { examplesForToday } from "../examples.js";
import mongoose from "mongoose";
import { Job, app } from "./api.js";
let db;
let uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/shortlist";
if (process.argv.includes("--demo")) {
  const { MongoMemoryServer } = await import("mongodb-memory-server-core");
  db = await MongoMemoryServer.create({ instance: { launchTimeout: 60000 } });
  uri = db.getUri();
}
try {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
} catch {
  console.error("MongoDB unavailable. Check MONGODB_URI or use npm run demo.");
  process.exit(1);
}
await Job.init();
if (db) await Job.insertMany(examplesForToday().reverse());
const port = Number(process.env.PORT || 3000);
app.listen(port, process.env.HOST || "127.0.0.1", () =>
  console.log("http://127.0.0.1:" + port),
);
