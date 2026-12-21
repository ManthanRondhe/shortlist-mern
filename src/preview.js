import { examplesForToday } from "../examples.js";
const key = "shortlist.preview.v1";
export function previewRequest(method, id, data) {
  const stored = sessionStorage.getItem(key);
  const jobs = stored
    ? JSON.parse(stored)
    : examplesForToday().map((job) => ({ ...job, _id: crypto.randomUUID() }));
  if (method === "GET") {
    if (!stored) sessionStorage.setItem(key, JSON.stringify(jobs));
    return jobs;
  }
  const current = jobs.find((job) => job._id === id);
  if (id && !current) throw Error("Record missing. Refresh to retry.");
  const next = jobs.filter((job) => job._id !== id);
  const result =
    method === "DELETE" ? current : { ...data, _id: id || crypto.randomUUID() };
  if (method !== "DELETE") next.unshift(result);
  sessionStorage.setItem(key, JSON.stringify(next));
  return result;
}
