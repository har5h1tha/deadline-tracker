export default function StatsRow({ tasks }) {
  const active = tasks.filter((task) => task.status !== "done").length;
  const overdue = tasks.filter(
    (task) => task.status !== "done" && task.daysLeft < 0
  ).length;
  const completed = tasks.filter((task) => task.status === "done").length;

  const stats = [
    { label: "Total tasks", value: tasks.length },
    { label: "Active", value: active },
    { label: "Overdue", value: overdue, alert: overdue > 0 },
    { label: "Completed", value: completed },
  ];

  return (
    <section className="stats" aria-label="Task summary">
      {stats.map(({ label, value, alert }) => (
        <div className={`stat${alert ? " alert" : ""}`} key={label}>
          <span className="label">{label}</span>
          <div className="stat-num">{value}</div>
        </div>
      ))}
    </section>
  );
}
