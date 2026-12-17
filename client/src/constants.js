export const TYPES = ["assignment", "lab", "project", "exam"];
export const STATUSES = ["pending", "in-progress", "done"];
export const STATUS_LABELS = { pending: "Pending", "in-progress": "In progress", done: "Done" };

export function urgencyLevel(task) {
  if (task.status === "done") return { label: "Done", style: "plain", pct: 0 };
  if (task.daysLeft < 0) return { label: "Overdue", style: "solid", pct: 100 };
  if (task.daysLeft === 0) return { label: "Due today", style: "solid", pct: 100 };
  const pct = Math.min(task.score / 3, 1) * 100; // 3 = highest normal score (exam due tomorrow)
  if (task.score >= 1) return { label: "High", style: "outline", pct };
  if (task.score >= 0.4) return { label: "Medium", style: "plain", pct };
  return { label: "Low", style: "plain", pct };
}

export function dueText(task) {
  const date = new Date(task.dueDate).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", timeZone: "UTC", // dates are stored at UTC midnight
  });
  if (task.status === "done") return `Was due ${date}`;
  if (task.daysLeft < 0) return `${date} · ${Math.abs(task.daysLeft)} day(s) overdue`;
  if (task.daysLeft === 0) return `${date} · today`;
  return `${date} · in ${task.daysLeft} day(s)`;
}