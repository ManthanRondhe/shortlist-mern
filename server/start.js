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
if (db) {
  const examples = [
    ["Linear", "Product Designer", "Interview", "Remote", 1],
    ["Figma", "Design Engineer", "Applied", "San Francisco", 0],
    ["Stripe", "Frontend Engineer", "Applied", "New York", 3],
    ["Notion", "UX Designer", "Saved", "Remote", null],
    ["Vercel", "Web Engineer", "Offer", "Remote", 2],
    ["Arcade", "Product Designer", "Saved", "London", null],
    ["Dropbox", "UI Engineer", "Closed", "Seattle", null],
    ["Orbit", "Design Engineer", "Applied", "Boston", 5],
  ];
  for (const [company, role, stage, location, days] of examples.reverse()) {
    const date = new Date();
    date.setDate(date.getDate() + days);
    await Job.create({
      company,
      role,
      stage,
      location,
      notes: "",
      followUp: days === null ? "" : date.toLocaleDateString("sv-SE"),
    });
  }
}
const port = Number(process.env.PORT || 3000);
app.listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port));
