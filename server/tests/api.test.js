import "dotenv/config"; 
import { describe, test, expect, beforeAll, afterAll } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";

const bearer = (t) => ({ Authorization: `Bearer ${t}` });
const future = new Date(Date.now() + 3 * 86400000).toISOString();
let tokenA, tokenB, taskId;

beforeAll(async () => {

  if (!process.env.MONGO_URI_TEST || process.env.MONGO_URI_TEST === process.env.MONGO_URI) {
    throw new Error("Set MONGO_URI_TEST to a separate database");
  }
  await mongoose.connect(process.env.MONGO_URI_TEST);
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
});

describe("auth", () => {
  test("register returns a token", async () => {
    const a = await request(app).post("/api/auth/register")
      .send({ name: "A", email: "a@test.com", password: "secret123" });
    expect(a.status).toBe(201);
    tokenA = a.body.token;

    const b = await request(app).post("/api/auth/register")
      .send({ name: "B", email: "b@test.com", password: "secret123" });
    tokenB = b.body.token;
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

  test("blocks NoSQL injection in login (400)", async () => {
    const res = await request(app).post("/api/auth/login")
      .send({ email: { $ne: null }, password: "x" });
    expect(res.status).toBe(400);
  });
});

describe("tasks", () => {
  test("no token gives 401", async () => {
    expect((await request(app).get("/api/tasks")).status).toBe(401);
  });

  test("creates a task and returns it with an urgency score", async () => {
    const create = await request(app).post("/api/tasks").set(bearer(tokenA))
      .send({ title: "OS exam", subject: "OS", type: "exam", dueDate: future });
    expect(create.status).toBe(201);
    taskId = create.body._id;

    const list = await request(app).get("/api/tasks").set(bearer(tokenA));
    expect(list.body).toHaveLength(1);
    expect(list.body[0].score).toBeGreaterThan(0);
  });

  test("rejects an invalid task type (400)", async () => {
    const res = await request(app).post("/api/tasks").set(bearer(tokenA))
      .send({ title: "x", subject: "OS", type: "quiz", dueDate: future });
    expect(res.status).toBe(400);
  });

  test("user B cannot see, edit or delete user A's task", async () => {
    const list = await request(app).get("/api/tasks").set(bearer(tokenB));
    expect(list.body).toHaveLength(0);

    const put = await request(app).put(`/api/tasks/${taskId}`).set(bearer(tokenB))
      .send({ status: "done" });
    expect(put.status).toBe(404);

    const del = await request(app).delete(`/api/tasks/${taskId}`).set(bearer(tokenB));
    expect(del.status).toBe(404);
  });

  test("owner can delete their task", async () => {
    const del = await request(app).delete(`/api/tasks/${taskId}`).set(bearer(tokenA));
    expect(del.status).toBe(200);
  });
});