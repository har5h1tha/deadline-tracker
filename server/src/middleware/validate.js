import { TASK_TYPES } from "../utils/urgency.js";

const isEmail = (v) => typeof v === "string" && /^\S+@\S+\.\S+$/.test(v);
const isText = (v) => typeof v === "string" && v.trim().length > 0;

const check = (errors, res, next) =>
  errors.length ? res.status(400).json({ message: errors.join(", ") }) : next();

export const validateRegister = (req, res, next) => {
  const { name, email, password } = req.body;
  const errors = [];
  if (!isText(name)) errors.push("Name is required");
  if (!isEmail(email)) errors.push("Valid email is required");
  if (typeof password !== "string" || password.length < 8)
    errors.push("Password must be at least 8 characters");
  check(errors, res, next);
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  const errors = [];
  if (!isEmail(email)) errors.push("Valid email is required");
  if (typeof password !== "string" || !password) errors.push("Password is required");
  check(errors, res, next);
};

export const validateEmail = (req, res, next) => {
  const errors = [];
  if (!isEmail(req.body.email)) errors.push("Valid email is required");
  check(errors, res, next);
};

export const validateEmailToken = (req, res, next) => {
  const errors = [];
  if (!isEmail(req.body.email)) errors.push("Valid email is required");
  if (!isText(req.body.token)) errors.push("Token is required");
  check(errors, res, next);
};

export const validateResetPassword = (req, res, next) => {
  const errors = [];
  if (!isEmail(req.body.email)) errors.push("Valid email is required");
  if (!isText(req.body.token)) errors.push("Token is required");
  if (typeof req.body.password !== "string" || req.body.password.length < 8)
    errors.push("Password must be at least 8 characters");
  check(errors, res, next);
};

export const validateTask = (isUpdate = false) => (req, res, next) => {
  const { title, subject, type, dueDate, status } = req.body;
  const errors = [];
  const sent = (v) => !isUpdate || v !== undefined;

  if (sent(title) && !isText(title)) errors.push("Title is required");
  if (sent(subject) && !isText(subject)) errors.push("Subject is required");
  if (sent(type) && !TASK_TYPES.includes(type))
    errors.push(`Type must be one of: ${TASK_TYPES.join(", ")}`);
  if (sent(dueDate) && Number.isNaN(Date.parse(dueDate))) errors.push("Valid due date is required");
  if (status !== undefined && !["pending", "in-progress", "done"].includes(status))
    errors.push("Invalid status");

  check(errors, res, next);
};