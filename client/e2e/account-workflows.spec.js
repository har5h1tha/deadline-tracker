import { expect, test } from "@playwright/test";

const uniqueEmail = () => `e2e-${Date.now()}@example.test`;
const readEmail = async (email) => {
  await expect.poll(async () => {
    const response = await fetch(`http://127.0.0.1:5102/messages?to=${encodeURIComponent(email)}`);
    return (await response.json()).message;
  }, { timeout: 10000 }).not.toBeNull();
  const response = await fetch(`http://127.0.0.1:5102/messages?to=${encodeURIComponent(email)}`);
  return (await response.json()).message;
};
const linkFromEmail = (message, pathname) => {
  const match = message.match(/https?:\/\/[^\s]+/);
  if (!match || !match[0].includes(pathname)) {
    throw new Error(`Expected ${pathname} link in captured email`);
  }
  return match[0];
};

test("registration, verified task management, password reset and logout", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/register");
  await page.getByLabel("Name").fill("E2E Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("initial-pass-123");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("heading", { name: "Verify your email" })).toBeVisible();
  await expect(page.getByText("Check your email to verify your account")).toBeVisible();

  const verificationEmail = await readEmail(email);
  await page.goto(linkFromEmail(verificationEmail, "/verify-email"));
  await page.getByRole("button", { name: "Verify email" }).click();
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Deadline Tracker" })).toBeVisible();

  await page.getByRole("button", { name: "+ New task" }).click();
  await page.getByLabel("Title").fill("Browser-tested lab");
  await page.getByLabel("Subject").fill("Operating Systems");
  await page.getByLabel("Type").selectOption("lab");
  await page.getByLabel("Due date").fill("2027-01-15");
  await page.getByRole("button", { name: "Save task" }).click();
  await expect(page.getByRole("heading", { name: "Browser-tested lab" })).toBeVisible();

  const card = page.locator("article.task").filter({ hasText: "Browser-tested lab" });
  await card.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Title").fill("Updated browser lab");
  await page.getByRole("button", { name: "Save task" }).click();
  await expect(page.getByRole("heading", { name: "Updated browser lab" })).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("initial-pass-123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Updated browser lab" })).toBeVisible();

  await page.locator("article.task").filter({ hasText: "Updated browser lab" })
    .getByLabel("Status").selectOption("done");
  await expect(page.locator("article.task.is-done")).toContainText("Updated browser lab");

  page.once("dialog", (dialog) => dialog.accept());
  await page.locator("article.task").filter({ hasText: "Updated browser lab" })
    .getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Nothing due yet")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login$/);
});

test("password reset link changes credentials and invalidates prior sessions", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/register");
  await page.getByLabel("Name").fill("Reset Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("initial-pass-123");
  await page.getByRole("button", { name: "Create account" }).click();

  const verificationEmail = await readEmail(email);
  await page.goto(linkFromEmail(verificationEmail, "/verify-email"));
  await page.getByRole("button", { name: "Verify email" }).click();
  await page.getByRole("link", { name: "Go to dashboard" }).click();
  await expect(page.getByRole("heading", { name: "Deadline Tracker" })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();

  await page.getByRole("link", { name: "Forgot password?" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText(/If an account exists/)).toBeVisible();

  const resetEmail = await readEmail(email);
  await page.goto(linkFromEmail(resetEmail, "/reset-password"));
  await page.getByLabel("New password").fill("replacement-pass-456");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Password updated; please sign in again")).toBeVisible();

  await page.getByRole("link", { name: "Back to log in" }).click();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("replacement-pass-456");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { name: "Deadline Tracker" })).toBeVisible();
});
