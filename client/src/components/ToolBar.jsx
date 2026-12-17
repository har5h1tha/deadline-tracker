import { STATUSES, STATUS_LABELS } from "../constants";

const FILTERS = [{ value: "", label: "All" }, ...STATUSES.map((s) => ({ value: s, label: STATUS_LABELS[s] }))];

export default function Toolbar({ status, onStatus, query, onQuery, onAdd }) {
  return (
    <div className="toolbar">
      <div className="chips" role="group" aria-label="Filter by status">
        {FILTERS.map((f) => (
          <button key={f.value} className={`chip ${status === f.value ? "active" : ""}`}
            onClick={() => onStatus(f.value)}>
            {f.label}
          </button>
        ))}
      </div>
      <div className="toolbar-row">
        <input className="input" type="search" placeholder="Search title or subject"
          value={query} onChange={(e) => onQuery(e.target.value)} />
        <button className="btn btn-primary fab" onClick={onAdd}>+ New task</button>
      </div>
    </div>
  );
}