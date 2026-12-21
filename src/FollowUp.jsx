import React from "react";
import { CalendarDays } from "lucide-react";
export function FollowUp({ date }) {
  if (!date) return <span>—</span>;
  const today = new Date().toLocaleDateString("sv-SE");
  return (
    <span className={date <= today ? "due" : ""}>
      <CalendarDays size={15} />
      {date === today
        ? "Today"
        : new Date(date + "T12:00").toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            ...(today.slice(0, 4) !== date.slice(0, 4)
              ? { year: "numeric" }
              : {}),
          })}
    </span>
  );
}
