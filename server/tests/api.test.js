import "dotenv/config"; 
import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import { createHash, randomBytes } from "node:crypto";
import request from "supertest";
import mongoose from "mongoose";
import { SMTPServer } from "smtp-server";
import app from "../src/app.js";
import { getTransportOptions } from "../src/utils/email.js";

const future = new Date(Date.now() + 3 * 86400000).toISOString();
let cookieA, cookieB, taskId, smtpServer;
let isolatedTestDbName;
const messages = new Map();

const cookiesFrom = (response) =>
  response.headers["set-cookie"].map((cookie) => cookie.split(";")[0]).join("; ");

const verificationCredentials = (email) => {
  const body = messages.get(email);
  const match = body?.match(/token=([A-Za-z0-9_-]{40,})/);
  if (!match) throw new Error(`No verification email captured for ${email}`);
  return { token: match[1], email };
};
const resetCredentials = (email) => {
  const body = messages.get(email);
  const match = body?.match(/token=([A-Za-z0-9_-]{40,})/);
  if (!match) throw new Error(`No reset email captured for ${email}`);
  return { token: match[1], email };
};

const databaseFromUri = (uri) => {
  const parsed = new URL(uri);
  return {
    host: `${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ""}`,
    name: decodeURIComponent(parsed.pathname.replace(/^\/+|\/+$/g, "")) || "test",
  };
};

beforeAll(async () => {
  const testUri = process.env.MONGO_URI_TEST;
  if (!testUri) throw new Error("Set MONGO_URI_TEST to a MongoDB test connection string");

  const testDatabase = databaseFromUri(testUri);
  if (process.env.MONGO_URI) {
    const applicationDatabase = databaseFromUri(process.env.MONGO_URI);
    if (testDatabase.host === applicationDatabase.host && testDatabase.name === applicationDatabase.name) {
      throw new Error("MONGO_URI_TEST must not point to the application database");
    }
  }

  const uriPrefix = createHash("sha256").update(testUri).digest("hex").slice(0, 6);
  isolatedTestDbName = `dt_${uriPrefix}_${randomBytes(8).toString("hex")}`;
  await mongoose.connect(testUri, { dbName: isolatedTestDbName });

  smtpServer = new SMTPServer({
    authOptional: true,
    disabledCommands: ["AUTH", "STARTTLS"],
    logger: false,
    onData(stream, session, callback) {
      const chunks = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => {
        const rawMessage = Buffer.concat(chunks).toString("utf8");
        const decodedMessage = rawMessage
          .replace(/=\r?\n/g, "")
          .replace(/=([0-9A-F]{2})/gi, (_, byte) => String.fromCharCode(parseInt(byte, 16)));
        messages.set(session.envelope.rcptTo[0].address, decodedMessage);
        callback(null, "Message accepted");
      });
    },
  });
  await new Promise((resolve, reject) => {
    smtpServer.once("error", reject);
    smtpServer.listen(0, "127.0.0.1", resolve);
  });
  process.env.SMTP_HOST = "127.0.0.1";
  process.env.SMTP_PORT = String(smtpServer.server.address().port);
  process.env.SMTP_SECURE = "false";
  process.env.SMTP_ALLOW_INSECURE_TEST_TRANSPORT = "true";
  process.env.SMTP_FROM = "Deadline Tracker <test@example.com>";
  process.env.CLIENT_URL = "http://localhost:5173";
});

afterAll(async () => {
  try {
    if (mongoose.connection.readyState === 1 && isolatedTestDbName) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    try {
      if (mongoose.connection.readyState !== 0) await mongoose.connection.close();
    } finally {
      if (smtpServer?.server.listening) {
        await new Promise((resolve) => smtpServer.close(resolve));
      }
    }
  }
});

describe("auth", () => {
  test("register requires email verification before returning a session", async () => {
    const a = await request(app).post("/api/auth/register")
      .send({ name: "A", email: "a@test.com", password: "secret123" });
    expect(a.status).toBe(201);
    expect(a.body.token).toBeUndefined();
    expect(a.body.message).toMatch(/verify/i);

    const unverifiedLogin = await request(app).post("/api/auth/login")
      .send({ email: "a@test.com", password: "secret123" });
    expect(unverifiedLogin.status).toBe(403);

    const verifiedA = await request(app).post("/api/auth/verify-email")
      .send(verificationCredentials("a@test.com"));
    expect(verifiedA.status).toBe(200);
    cookieA = cookiesFrom(verifiedA);
    const verificationReplay = await request(app).post("/api/auth/verify-email")
      .send(verificationCredentials("a@test.com"));
    expect(verificationReplay.status).toBe(400);

    const b = await request(app).post("/api/auth/register")
      .send({ name: "B", email: "b@test.com", password: "secret123" });
    expect(b.status).toBe(201);
    const verifiedB = await request(app).post("/api/auth/verify-email")
      .send(verificationCredentials("b@test.com"));
    expect(verifiedB.status).toBe(200);
    cookieB = cookiesFrom(verifiedB);
  });

  test("rejects a short password (400)", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ name: "C", email: "c@test.com", password: "123" });
    expect(res.status).toBe(400);
  });

  test("rejects a duplicate email (409)", async () => {
    const res = await request(app).post("/api/auth/register")
      .send({ name: "A", email: "a@test.com", password: "secret123" });
    expect(res.status).toBe(409);
  });

  test("wrong password gives 401", async () => {
    const res = await request(app).post("/api/auth/login")
      .send({ email: "a@test.com", password: "wrongpass" });
    expect(res.status).toBe(401);
  });

  test("login sets HttpOnly cookies and refresh rotates the session token", async () => {
    const login = await request(app).post("/api/auth/login")
      .send({ email: "a@test.com", password: "secret123" });
    expect(login.status).toBe(200);
    expect(login.headers["set-cookie"].every((cookie) => /HttpOnly/i.test(cookie))).toBe(true);

    const rotated = await request(app).post("/api/auth/refresh").set("Cookie", cookiesFrom(login));
    expect(rotated.status).toBe(200);
    expect(rotated.body.user.email).toBe("a@test.com");
    cookieA = cookiesFrom(rotated);
  });

  test("blocks NoSQL injection in login (400)", async () => {
    const res = await request(app).post("/api/auth/login")
      .send({ email: { $ne: null }, password: "x" });
    expect(res.status).toBe(400);
  });

  test("reset link is single-use and immediately revokes the existing session", async () => {
    const email = "reset@test.com";
    await request(app).post("/api/auth/register")
      .send({ name: "Reset", email, password: "secret123" });
    const verified = await request(app).post("/api/auth/verify-email")
      .send(verificationCredentials(email));
    const oldCookie = cookiesFrom(verified);

    await request(app).post("/api/auth/forgot-password").send({ email });
    const credentials = resetCredentials(email);
    const reset = await request(app).post("/api/auth/reset-password")
      .send({ ...credentials, password: "newsecret123" });
    expect(reset.status).toBe(200);
    expect((await request(app).get("/api/auth/me").set("Cookie", oldCookie)).status).toBe(401);

    const replay = await request(app).post("/api/auth/reset-password")
      .send({ ...credentials, password: "anothersecret123" });
    expect(replay.status).toBe(400);

    const login = await request(app).post("/api/auth/login")
      .send({ email, password: "newsecret123" });
    expect(login.status).toBe(200);
  });

  test("SMTP requires TLS unless explicitly using the test-only local mail capture", () => {
    process.env.NODE_ENV = "production";
    process.env.SMTP_PORT = "587";
    process.env.SMTP_SECURE = "false";
    expect(getTransportOptions()).toMatchObject({
      secure: false,
      requireTLS: true,
      tls: { rejectUnauthorized: true },
    });

    process.env.SMTP_PORT = "465";
    expect(getTransportOptions()).toMatchObject({
      secure: true,
      tls: { rejectUnauthorized: true },
    });

    process.env.NODE_ENV = "test";
    process.env.SMTP_PORT = String(smtpServer.server.address().port);
  });
});

describe("tasks", () => {
  test("no token gives 401", async () => {
    expect((await request(app).get("/api/tasks")).status).toBe(401);
  });

  test("creates a task and returns it with an urgency score", async () => {
    const create = await request(app).post("/api/tasks").set("Cookie", cookieA)
      .send({ title: "OS exam", subject: "OS", type: "exam", dueDate: future });
    expect(create.status).toBe(201);
    taskId = create.body._id;

    const list = await request(app).get("/api/tasks").set("Cookie", cookieA);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].score).toBeGreaterThan(0);
  });

  test("rejects an invalid task type (400)", async () => {
    const res = await request(app).post("/api/tasks").set("Cookie", cookieA)
      .send({ title: "x", subject: "OS", type: "quiz", dueDate: future });
    expect(res.status).toBe(400);
  });

  test("owner can update their task", async () => {
    const res = await request(app).put(`/api/tasks/${taskId}`).set("Cookie", cookieA)
      .send({ status: "done" });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("done");
  });

  test("rejects malformed task IDs with a JSON 400 response", async () => {
    const res = await request(app).put("/api/tasks/not-an-object-id").set("Cookie", cookieA)
      .send({ status: "done" });
    expect(res.status).toBe(400);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body.message).toBe("Invalid id");
  });

  test("unknown API routes return a JSON 404 response", async () => {
    const res = await request(app).get("/api/not-a-route");
    expect(res.status).toBe(404);
    expect(res.headers["content-type"]).toMatch(/application\/json/);
    expect(res.body.message).toBe("API route not found");
  });

  test("user B cannot see, edit or delete user A's task", async () => {
    const list = await request(app).get("/api/tasks").set("Cookie", cookieB);
    expect(list.body).toHaveLength(0);

    const put = await request(app).put(`/api/tasks/${taskId}`).set("Cookie", cookieB)
      .send({ status: "done" });
    expect(put.status).toBe(404);

    const del = await request(app).delete(`/api/tasks/${taskId}`).set("Cookie", cookieB);
    expect(del.status).toBe(404);
  });

  test("owner can delete their task", async () => {
    const del = await request(app).delete(`/api/tasks/${taskId}`).set("Cookie", cookieA);
    expect(del.status).toBe(200);
  });

  test("logout revokes the access session immediately", async () => {
    const logout = await request(app).post("/api/auth/logout").set("Cookie", cookieA);
    expect(logout.status).toBe(200);
    expect((await request(app).get("/api/auth/me").set("Cookie", cookieA)).status).toBe(401);
  });
});