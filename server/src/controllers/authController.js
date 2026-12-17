import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Session from "../models/Session.js";
import User from "../models/User.js";
import { sendAccountEmail } from "../utils/email.js";

const ACCESS_COOKIE = "access_token";
const REFRESH_COOKIE = "refresh_token";
const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const RESET_TTL_MS = 60 * 60 * 1000;
const hash = (value) => createHash("sha256").update(value).digest("hex");
const newOpaqueToken = () => randomBytes(32).toString("base64url");
const clientUrl = () => (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");

const cookieOptions = (path, maxAge) => ({
  httpOnly: true,
  secure: process.env.COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
  sameSite: process.env.COOKIE_SAME_SITE || "strict",
  path,
  ...(maxAge ? { maxAge } : {}),
});

const setAuthCookies = (res, accessToken, refreshToken) => {
  res.cookie(ACCESS_COOKIE, accessToken, cookieOptions("/api", ACCESS_TTL_MS));
  res.cookie(REFRESH_COOKIE, refreshToken, cookieOptions("/api/auth", REFRESH_TTL_MS));
};

const clearAuthCookies = (res) => {
  res.clearCookie(ACCESS_COOKIE, cookieOptions("/api"));
  res.clearCookie(REFRESH_COOKIE, cookieOptions("/api/auth"));
};

const issueAccessToken = (userId, sessionId) =>
  jwt.sign({ id: String(userId), sid: String(sessionId) }, process.env.JWT_SECRET, { expiresIn: "15m" });

const createSession = async (user, res) => {
  const refreshToken = newOpaqueToken();
  const session = await Session.create({
    user: user._id,
    refreshTokenHash: hash(refreshToken),
    expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
  });
  setAuthCookies(res, issueAccessToken(user._id, session._id), refreshToken);
};

const sendVerificationEmail = async (user) => {
  const token = newOpaqueToken();
  user.emailVerificationTokenHash = hash(token);
  user.emailVerificationExpiresAt = new Date(Date.now() + VERIFY_TTL_MS);
  await user.save();
  const link = `${clientUrl()}/verify-email?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
  await sendAccountEmail({
    to: user.email,
    subject: "Verify your Deadline Tracker email",
    text: `Verify your email within 24 hours: ${link}`,
  });
};

export const register = async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.trim().toLowerCase();
  if (await User.findOne({ email: normalizedEmail })) {
    return res.status(409).json({ message: "Email already registered" });
  }

  const user = await User.create({ name, email: normalizedEmail, password });
  await sendVerificationEmail(user);
  res.status(201).json({ message: "Check your email to verify your account" });
};

export const verifyEmail = async (req, res) => {
  const { token, email } = req.body;
  const user = await User.findOneAndUpdate({
    email: email.trim().toLowerCase(),
    emailVerificationTokenHash: hash(token),
    emailVerificationExpiresAt: { $gt: new Date() },
    isEmailVerified: false,
  }, {
    $set: { isEmailVerified: true },
    $unset: { emailVerificationTokenHash: 1, emailVerificationExpiresAt: 1 },
  }, { returnDocument: "after" });

  if (!user) return res.status(400).json({ message: "Verification link is invalid or expired" });

  await createSession(user, res);
  res.json({ user: { id: user._id, name: user.name, email: user.email } });
};

export const resendVerification = async (req, res) => {
  const user = await User.findOne({ email: req.body.email.trim().toLowerCase() });
  if (user && !user.isEmailVerified) await sendVerificationEmail(user);
  res.json({ message: "If the account needs verification, an email has been sent" });
};

export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  if (!user.isEmailVerified) {
    return res.status(403).json({ message: "Verify your email before signing in" });
  }

  await createSession(user, res);
  res.json({ user: { id: user._id, name: user.name, email: user.email } });
};

export const refresh = async (req, res) => {
  const currentToken = req.cookies?.[REFRESH_COOKIE];
  if (!currentToken) {
    clearAuthCookies(res);
    return res.status(401).json({ message: "Session expired; please sign in again" });
  }

  const currentHash = hash(currentToken);
  const session = await Session.findOne({
    refreshTokenHash: currentHash,
    expiresAt: { $gt: new Date() },
  });
  if (!session) {
    clearAuthCookies(res);
    return res.status(401).json({ message: "Session expired; please sign in again" });
  }

  const user = await User.findById(session.user);
  if (!user || !user.isEmailVerified) {
    await Session.deleteOne({ _id: session._id });
    clearAuthCookies(res);
    return res.status(401).json({ message: "Session is no longer valid" });
  }

  const nextToken = newOpaqueToken();
  const rotated = await Session.updateOne(
    { _id: session._id, refreshTokenHash: currentHash, expiresAt: { $gt: new Date() } },
    { $set: { refreshTokenHash: hash(nextToken), expiresAt: new Date(Date.now() + REFRESH_TTL_MS) } }
  );
  if (rotated.modifiedCount !== 1) {
    clearAuthCookies(res);
    return res.status(401).json({ message: "Session has already been refreshed" });
  }

  setAuthCookies(res, issueAccessToken(user._id, session._id), nextToken);
  res.json({ user: { id: user._id, name: user.name, email: user.email } });
};

export const logout = async (req, res) => {
  const refreshToken = req.cookies?.[REFRESH_COOKIE];
  if (refreshToken) await Session.deleteOne({ refreshTokenHash: hash(refreshToken) });
  clearAuthCookies(res);
  res.json({ message: "Signed out" });
};

export const forgotPassword = async (req, res) => {
  const user = await User.findOne({ email: req.body.email.trim().toLowerCase() });
  if (user) {
    const token = newOpaqueToken();
    user.passwordResetTokenHash = hash(token);
    user.passwordResetExpiresAt = new Date(Date.now() + RESET_TTL_MS);
    await user.save();
    const link = `${clientUrl()}/reset-password?token=${encodeURIComponent(token)}&email=${encodeURIComponent(user.email)}`;
    await sendAccountEmail({
      to: user.email,
      subject: "Reset your Deadline Tracker password",
      text: `Reset your password within one hour: ${link}`,
    });
  }
  res.json({ message: "If an account exists for that email, a reset link has been sent" });
};

export const resetPassword = async (req, res) => {
  const { email, token, password } = req.body;
  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.findOneAndUpdate({
    email: email.trim().toLowerCase(),
    passwordResetTokenHash: hash(token),
    passwordResetExpiresAt: { $gt: new Date() },
  }, {
    $set: { password: passwordHash },
    $unset: { passwordResetTokenHash: 1, passwordResetExpiresAt: 1 },
  }, { returnDocument: "after" });

  if (!user) return res.status(400).json({ message: "Reset link is invalid or expired" });

  await Session.deleteMany({ user: user._id });
  clearAuthCookies(res);
  res.json({ message: "Password updated; please sign in again" });
};

export const me = (req, res) => {
  res.json({ id: req.user._id, name: req.user.name, email: req.user.email });
};
