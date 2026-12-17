import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:5174",
    trace: "retain-on-failure",
    ...devices["Desktop Chrome"],
  },
  webServer: [
    {
      command: "node ../server/tests/e2eServer.js",
      url: "http://127.0.0.1:5101/health",
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: "npm run dev -- --host 127.0.0.1 --port 5174 --strictPort --bypass-lock",
      url: "http://127.0.0.1:5174",
      reuseExistingServer: false,
      timeout: 120000,
      env: { VITE_API_URL: "http://127.0.0.1:5101/api" },
    },
  ],
});
