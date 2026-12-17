import { useCallback, useEffect, useMemo, useState } from "react";
import api, { errorMessage } from "../api";
import { useAuth } from "../authContext";
import StatsRow from "../components/StatsRow";
import Toolbar from "../components/ToolBar";
import TaskCard from "../components/TaskCard";
import TaskForm from "../components/TaskForm";
import Modal from "../components/Modal";

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  // fetch everything; `ignore` drops a stale response if a newer request started
  useEffect(() => {
    let ignore = false;
    api.get("/tasks")
      .then((res) => { if (!ignore) { setTasks(res.data); setError(""); } })
      .catch((err) => { if (!ignore) setError(errorMessage(err)); })
      .finally(() => { if (!ignore) setLoading(false); });
    return () => { ignore = true; };
  }, [refresh]);

  const reload = () => setRefresh((n) => n + 1);

  // filters run on the client; the server already sorted by urgency
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tasks.filter(
      (t) =>
        (!status || t.status === status) &&
        (!q || t.title.toLowerCase().includes(q) || t.subject.toLowerCase().includes(q))
    );
  }, [tasks, status, query]);

  const openForm = (task = null) => { setEditing(task); setFormOpen(true); };
  const closeForm = useCallback(() => { setFormOpen(false); setEditing(null); }, []);

  const handleSave = async (form) => {
    if (editing) await api.put(`/tasks/${editing._id}`, form);
    else await api.post("/tasks", form);
    closeForm();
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

  return (
    <main className="app">
      <header className="topbar">
        <div className="brand">
          <span className="avatar" aria-hidden="true">{user.name[0].toUpperCase()}</span>
          <h1 className="h1">Deadline Tracker</h1>
        </div>
        <button className="btn btn-ghost" onClick={logout}>Log out</button>
      </header>

      <StatsRow tasks={tasks} />

      <Toolbar status={status} onStatus={setStatus} query={query} onQuery={setQuery}
        onAdd={() => openForm()} />

      {error && <p className="banner" role="alert">{error}</p>}

      <div className="list-head">
        <h2 className="h2">Most urgent first</h2>
        <span className="small muted">{visible.length} shown</span>
      </div>

      {loading ? (
        <div className="task-list">
          <div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
        </div>
      ) : visible.length === 0 ? (
        <div className="empty">
          <h3 className="h2">{tasks.length === 0 ? "Nothing due yet" : "No matching tasks"}</h3>
          <p>{tasks.length === 0 ? "Add your first deadline to get started." : "Try a different filter or search."}</p>
        </div>
      ) : (
        <div className="task-list">
          {visible.map((t) => (
            <TaskCard key={t._id} task={t} onEdit={openForm} onDelete={handleDelete} onStatus={handleStatus} />
          ))}
        </div>
      )}

      {formOpen && (
        <Modal title={editing ? "Edit task" : "New task"} onClose={closeForm}>
          <TaskForm initial={editing} onSave={handleSave} onCancel={closeForm} />
        </Modal>
      )}
    </main>
  );
}