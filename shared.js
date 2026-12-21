import { z } from "zod";
export const stages = ["Saved", "Applied", "Interview", "Offer", "Closed"];
export const fields = z.strictObject({
  company: z.string().trim().min(1).max(70),
  role: z.string().trim().min(1).max(90),
  stage: z.enum(stages),
  location: z.string().trim().max(80).default(""),
  followUp: z.union([z.iso.date(), z.literal("")]).default(""),
  notes: z.string().trim().max(1500).default(""),
});
