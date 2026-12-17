import jwt from "jsonwebtoken";
import Session from "../models/Session.js";
import User from "../models/User.js";

export default async function auth(req, res, next) {
  const token = req.cookies?.access_token;
  if (!token) {
    return res.status(401).json({ message: "Not authorized, session missing" });
  }

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      return res.status(401).json({ message: "Invalid or expired session" });
    }
    return next(error);
  }

  if (typeof decoded.id !== "string" || typeof decoded.sid !== "string") {
    return res.status(401).json({ message: "Invalid or expired session" });
  }

  const session = await Session.findOne({
    _id: decoded.sid,
    user: decoded.id,
    expiresAt: { $gt: new Date() },
  });
  if (!session) {
    return res.status(401).json({ message: "Session is no longer valid" });
  }

  const user = await User.findById(decoded.id);
  if (!user || !user.isEmailVerified) {
    return res.status(401).json({ message: "Session is no longer valid" });
  }

  req.user = user;
  next();
}