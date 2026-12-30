const { defineConfig } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:5173", channel: "chrome", viewport: { width: 1366, height: 900 } },
  webServer: {
    command: "npm run dev",
    url: "http://127.0.0.1:5173/session.json",
    reuseExistingServer: false,
    timeout: 60000,
  },
});
