import { useEffect, useState } from "react";
import api, { errorMessage } from "../api";
import { useAuth } from "../authContext";
import { STATUSES } from "../constants";
import TaskCard from "../components/TaskCard";
import TaskForm from "../components/TaskForm";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [subject, setSubject] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);

  useEffect(() => {
    let ignore = false;
    api
      .get("/tasks", { params: { status, subject } })
      .then((res) => { if (!ignore) { setTasks(res.data); setError(""); } })
      .catch((err) => { if (!ignore) setError(errorMessage(err)); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [status, subject, refresh]);

  const reload = () => setRefresh((n) => n + 1);

  const handleSave = async (form) => {
    if (editing) await api.put(`/tasks/${editing._id}`, form);
    else await api.post("/tasks", form);
    setShowForm(false);
    setEditing(null);
    reload();
  };

  const handleStatus = async (id, newStatus) => {
    try { await api.put(`/tasks/${id}`, { status: newStatus }); reload(); }
    catch (err) { setError(errorMessage(err)); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Delete this task?")) return;
    try { await api.delete(`/tasks/${id}`); reload(); }
    catch (err) { setError(errorMessage(err)); }
  };

  const openForm = (task = null) => { setEditing(task); setShowForm(true); };

  return (
    <div className="container">
      <header>
        <h1>Deadline Tracker</h1>
        <div className="row">
          <span>Hi, {user.name}</span>
          <button className="secondary" onClick={logout}>Log out</button>
        </div>
      </header>

      {showForm ? (
        <TaskForm
          key={editing?._id || "new"}
          initial={editing}
          onSave={handleSave}
          onCancel={() => { setShowForm(false); setEditing(null); }}
        />
      ) : (
        <button onClick={() => openForm()}>+ Add task</button>
      )}

      <div className="filters">
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <input placeholder="Filter by subject (exact)" value={subject} onChange={(e) => setSubject(e.target.value)} />
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? (
        <p>Loading...</p>
      ) : tasks.length === 0 ? (
        <p className="empty">No tasks yet. Add your first deadline.</p>
      ) : (
        tasks.map((t) => (
          <TaskCard key={t._id} task={t} onEdit={openForm} onDelete={handleDelete} onStatus={handleStatus} />
        ))
      )}
    </div>
  );
}