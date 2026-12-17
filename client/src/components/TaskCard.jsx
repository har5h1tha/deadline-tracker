    import { STATUSES, urgencyLevel } from "../constants";

export default function TaskCard({ task, onEdit, onDelete, onStatus }) {
  const level = urgencyLevel(task);
  const daysText =
    task.status === "done" ? "" :
    task.daysLeft <= 0 ? `${Math.abs(task.daysLeft)} day(s) overdue` :
    `${task.daysLeft} day(s) left`;

  return (
    <div className={`task ${level.cls}`}>
      <div className="task-main">
        <h3>{task.title}</h3>
        <p>
          {task.subject} · {task.type} · due {new Date(task.dueDate).toLocaleDateString()}
          {daysText && ` · ${daysText}`}
        </p>
      </div>
      <span className={`badge ${level.cls}`}>
        {level.label}{task.status !== "done" && ` (${task.score})`}
      </span>
      <select value={task.status} onChange={(e) => onStatus(task._id, e.target.value)}>
        {STATUSES.map((s) => <option key={s}>{s}</option>)}
      </select>
      <button onClick={() => onEdit(task)}>Edit</button>
      <button className="danger" onClick={() => onDelete(task._id)}>Delete</button>
    </div>
  );
}