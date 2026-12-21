import mongoose from "mongoose";
import { stages } from "../shared.js";

const schema = new mongoose.Schema(
  {
    company: { type: String, required: true },
    role: { type: String, required: true },
    stage: { type: String, enum: stages, required: true },
    location: String,
    followUp: String,
    notes: String,
  },
  { timestamps: true, versionKey: false },
);
schema.index({ updatedAt: -1, _id: -1 });
export const Job = mongoose.model("Job", schema);
