import mongoose from "mongoose";
import { stages } from "../shared.js";

const schema = new mongoose.Schema(
  {
    owner: { type: String, select: false },
    expiresAt: { type: Date, select: false },
    company: { type: String, required: true },
    role: { type: String, required: true },
    stage: { type: String, enum: stages, required: true },
    location: String,
    followUp: String,
    notes: String,
  },
  { timestamps: true, versionKey: false },
);
schema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
schema.index({ owner: 1, updatedAt: -1, _id: -1 });
export const Job = mongoose.model("Job", schema);
