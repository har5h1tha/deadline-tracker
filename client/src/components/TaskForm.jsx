import { useState } from "react";
import { TYPES } from "../constants";
import { errorMessage } from "../api";

export default function TaskForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title || "",
    subject: initial?.subject || "",
    type: initial?.type || "assignment",
    dueDate: initial?.dueDate ? initial.dueDate.slice(0, 10) : "", // "YYYY-MM-DD" for the date input
  });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await onSave(form);
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  };

  return (
    <form className="card task-form" onSubmit={submit}>
      <h2>{initial ? "Edit task" : "Add task"}</h2>
      <input name="title" placeholder="Title (e.g. OS lab record)" value={form.title} onChange={onChange} />
      <input name="subject" placeholder="Subject (e.g. OS)" value={form.subject} onChange={onChange} />
      <select name="type" value={form.type} onChange={onChange}>
        {TYPES.map((t) => <option key={t}>{t}</option>)}
      </select>
      <input name="dueDate" type="date" value={form.dueDate} onChange={onChange} />
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button disabled={saving}>{saving ? "Saving..." : "Save"}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}