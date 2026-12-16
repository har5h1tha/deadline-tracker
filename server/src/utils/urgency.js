const WEIGHTS = { 
    assignment: 1, 
    lab: 2, 
    project: 2, 
    exam: 3 
};
const DAY = 24 * 60 * 60 * 1000;

// `now` is a parameter so tests can fix the time
export function calcUrgency(task, now = new Date()) {
  if (task.status === "done") return { daysLeft: null, score: 0 };

  const daysLeft = Math.ceil((new Date(task.dueDate) - now) / DAY);
  const denominator = daysLeft > 0 ? daysLeft : 0.5; // overdue counts double
  const score = WEIGHTS[task.type] / denominator;

  return { daysLeft, score: Number(score.toFixed(2)) };
}

export const TASK_TYPES = Object.keys(WEIGHTS);