import { useState } from "react";
import { TYPES } from "../constants";
import { errorMessage } from "../api";

export default function TaskForm({ initial, onSave, onCancel }) {
  const [form, setForm] = useState({
    title: initial?.title || "",
    subject: initial?.subject || "",
    type: initial?.type || "assignment",
    dueDate: initial?.dueDate ? initial.dueDate.slice(0, 10) : "",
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
    <form className="sheet-form" onSubmit={submit}>
      <div className="field">
        <label className="label" htmlFor="title">Title</label>
        <input id="title" name="title" className="input" placeholder="e.g. OS lab record"
          value={form.title} onChange={onChange} />
      </div>
      <div className="field">
        <label className="label" htmlFor="subject">Subject</label>
        <input id="subject" name="subject" className="input" placeholder="e.g. Operating Systems"
          value={form.subject} onChange={onChange} />
      </div>
      <div className="field">
        <label className="label" htmlFor="type">Type</label>
        <select id="type" name="type" className="input" value={form.type} onChange={onChange}>
          {TYPES.map((t) => <option key={t} value={t}>{t[0].toUpperCase() + t.slice(1)}</option>)}
        </select>
      </div>
      <div className="field">
        <label className="label" htmlFor="dueDate">Due date</label>
        <input id="dueDate" name="dueDate" type="date" className="input"
          value={form.dueDate} onChange={onChange} />
      </div>

      {error && <p className="form-error" role="alert">{error}</p>}

      <div className="sheet-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save task"}</button>
      </div>
    </form>
  );
}