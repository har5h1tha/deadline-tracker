import Task from "../models/Task.js";
import { calcUrgency } from "../utils/urgency.js";


const pick = (body) => {
  const { title, subject, type, dueDate, status } = body;
  return Object.fromEntries(
    Object.entries({ title, subject, type, dueDate, status }).filter(([, v]) => v !== undefined)
  );
};

export const createTask = async (req, res) => {
  const task = await Task.create({ ...pick(req.body), user: req.user._id });
  res.status(201).json(task);
};

export const getTasks = async (req, res) => {
  const filter = { user: req.user._id };           // ownership: always scoped to the logged-in user
  if (req.query.subject) filter.subject = String(req.query.subject); // String() blocks query-object injection
  if (req.query.status) filter.status = String(req.query.status);

  const tasks = await Task.find(filter).lean();
  const now = new Date();
  const withScore = tasks
    .map((t) => ({ ...t, ...calcUrgency(t, now) }))
    .sort((a, b) => b.score - a.score);

  res.json(withScore);
};

export const updateTask = async (req, res) => {
  const task = await Task.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },    // must belong to this user
    pick(req.body),
    { new: true, runValidators: true }
  );
  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json(task);
};

export const deleteTask = async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) return res.status(404).json({ message: "Task not found" });
  res.json({ message: "Task deleted" });
};