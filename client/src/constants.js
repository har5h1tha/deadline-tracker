export const TYPES = ["assignment", "lab", "project", "exam"];
export const STATUSES = ["pending", "in-progress", "done"];

export function urgencyLevel(task) {
  if (task.status === "done") return { label: "Done", cls: "done" };
  if (task.daysLeft <= 0) return { label: "Overdue", cls: "high" };
  if (task.score >= 1) return { label: "High", cls: "high" };
  if (task.score >= 0.4) return { label: "Medium", cls: "medium" };
  return { label: "Low", cls: "low" };
}