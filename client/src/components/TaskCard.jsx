import { STATUSES, STATUS_LABELS, urgencyLevel, dueText } from "../constants";

export default function TaskCard({ task, onEdit, onDelete, onStatus }) {
  const level = urgencyLevel(task);
  return (
    <article className={`task ${task.status === "done" ? "is-done" : ""}`}>
      <div className="task-top">
        <div>
          <h3 className="task-title">{task.title}</h3>
          <p className="task-meta">{task.subject} · {task.type}</p>
          <p className="task-due">{dueText(task)}</p>
        </div>
        <span className={`badge ${level.style}`}>
          {level.label}{task.status !== "done" && ` · ${task.score}`}
        </span>
      </div>

      <div className="bar" aria-hidden="true">
        <div className="bar-fill" style={{ width: `${level.pct}%` }} />
      </div>

      <div className="task-actions">
        <select className="input" aria-label="Status" value={task.status}
          onChange={(e) => onStatus(task._id, e.target.value)}>
          {STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <button className="btn btn-text" onClick={() => onEdit(task)}>Edit</button>
        <button className="btn btn-text" onClick={() => onDelete(task._id)}>Delete</button>
      </div>
    </article>
  );
}