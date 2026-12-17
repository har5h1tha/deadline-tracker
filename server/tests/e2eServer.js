import "dotenv/config";
import { createHash, randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";
import mongoose from "mongoose";
import { SMTPServer } from "smtp-server";
import { createServer } from "node:http";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)) });
process.env.NODE_ENV = "test";
process.env.PORT = "5101";
process.env.CLIENT_ORIGIN = "http://127.0.0.1:5174";
process.env.CLIENT_URL = "http://127.0.0.1:5174";
process.env.COOKIE_SECURE = "false";
process.env.SMTP_SECURE = "false";
process.env.SMTP_ALLOW_INSECURE_TEST_TRANSPORT = "true";
process.env.SMTP_FROM = "Deadline Tracker <e2e@example.test>";

const mail = new Map();
let smtpServer;
let mailApi;
let appServer;
let databaseName;
let stopping = false;

const databaseFromUri = (uri) => {
  const parsed = new URL(uri);
  return {
    host: `${parsed.hostname.toLowerCase()}${parsed.port ? `:${parsed.port}` : ""}`,
    name: decodeURIComponent(parsed.pathname.replace(/^\/+|\/+$/g, "")) || "test",
  };
};

async function closeServer(server) {
  if (!server?.listening) return;
  await new Promise((resolve) => server.close(resolve));
}

async function shutdown() {
  if (stopping) return;
  stopping = true;
  await closeServer(appServer);
  await closeServer(mailApi);
  if (smtpServer?.server.listening) {
    await new Promise((resolve) => smtpServer.close(resolve));
  }
  try {
    if (mongoose.connection.readyState === 1 && databaseName) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.connection.close();
  }
}

async function main() {
  if (!process.env.MONGO_URI_TEST) {
    throw new Error("Set server/.env MONGO_URI_TEST to a local or dedicated test MongoDB URI");
  }
  if (!process.env.JWT_SECRET) throw new Error("Set server/.env JWT_SECRET for E2E tests");

  if (process.env.MONGO_URI) {
    const appDb = databaseFromUri(process.env.MONGO_URI);
    const testDb = databaseFromUri(process.env.MONGO_URI_TEST);
    if (appDb.host === testDb.host && appDb.name === testDb.name) {
      throw new Error("MONGO_URI_TEST must not point at the app database");
    }
  }

  const uriHash = createHash("sha256").update(process.env.MONGO_URI_TEST).digest("hex").slice(0, 6);
  databaseName = `e2e_${uriHash}_${randomUUID().replaceAll("-", "").slice(0, 20)}`;
  await mongoose.connect(process.env.MONGO_URI_TEST, { dbName: databaseName });

  smtpServer = new SMTPServer({
    authOptional: true,
    disabledCommands: ["AUTH", "STARTTLS"],
    logger: false,
    onData(stream, session, callback) {
      const chunks = [];
      stream.on("data", (chunk) => chunks.push(chunk));
      stream.on("end", () => {
        const raw = Buffer.concat(chunks).toString("utf8");
        const decoded = raw
          .replace(/=\r?\n/g, "")
          .replace(/=([0-9A-F]{2})/gi, (_, byte) => String.fromCharCode(parseInt(byte, 16)));
        for (const recipient of session.envelope.rcptTo) {
          mail.set(recipient.address.toLowerCase(), decoded);
        }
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

  const { default: app } = await import("../src/app.js");
  appServer = app.listen(5101, "127.0.0.1");

  mailApi = createServer((req, res) => {
    const origin = req.headers.origin;
    if (origin && origin !== "http://127.0.0.1:5174") {
      res.writeHead(403).end();
      return;
    }
    const url = new URL(req.url, "http://127.0.0.1");
    const email = url.searchParams.get("to")?.toLowerCase();
    if (req.method === "GET" && url.pathname === "/messages" && email) {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({ message: mail.get(email) || null }));
      return;
    }
    res.writeHead(404).end();
  }).listen(5102, "127.0.0.1");

  console.log(`E2E services ready; isolated database ${databaseName}`);
}

process.on("SIGINT", () => shutdown().finally(() => process.exit(0)));
process.on("SIGTERM", () => shutdown().finally(() => process.exit(0)));

main().catch(async (error) => {
  console.error(error);
  await shutdown();
  process.exitCode = 1;
});
