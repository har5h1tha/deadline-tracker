import nodemailer from "nodemailer";

export function getTransportOptions() {
  if (!process.env.SMTP_HOST) {
    throw new Error("SMTP_HOST is required to send account emails");
  }

  const port = Number(process.env.SMTP_PORT || 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("SMTP_PORT must be a valid TCP port");
  }
  const secure = process.env.SMTP_SECURE === "true" || port === 465;
  const testOnlyInsecure = process.env.NODE_ENV === "test" &&
    process.env.SMTP_ALLOW_INSECURE_TEST_TRANSPORT === "true";

  return {
    host: process.env.SMTP_HOST,
    port,
    secure,
    ...(secure || testOnlyInsecure ? {} : { requireTLS: true }),
    tls: { rejectUnauthorized: true },
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
      : undefined,
  };
}

export async function sendAccountEmail({ to, subject, text }) {
  const from = process.env.SMTP_FROM;
  if (!from) throw new Error("SMTP_FROM is required to send account emails");
  await nodemailer.createTransport(getTransportOptions()).sendMail({ from, to, subject, text });
}
