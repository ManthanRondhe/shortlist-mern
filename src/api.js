import { previewRequest } from "./preview.js";
export async function request(method = "GET", id = "", data) {
  if (import.meta.env.MODE === "preview")
    return previewRequest(method, id, data);
  const res = await fetch("/api/jobs" + (id ? "/" + id : ""), {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await res.json().catch(() => {
    throw Error("Unexpected server response. Try again.");
  });
  if (!res.ok) throw Error(result.error);
  return result;
}
