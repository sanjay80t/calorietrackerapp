import { defineConfig, devices } from "@playwright/test";

// Two servers over throwaway databases: one open, one with a password. No real AI calls.
const server = (port: number, env: Record<string, string>) => ({
  command: `node e2e/reset.mjs ${port} && npx next start -H localhost -p ${port}`,
  url: `http://localhost:${port}/privacy`,
  reuseExistingServer: false,
  env: { CALORIED_DB: `.e2e/${port}.db`, GEMINI_API_KEY: "", TURSO_DATABASE_URL: "", APP_PASSWORD: "", ...env },
});

export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL || "chrome", baseURL: "http://localhost:3200" },
  webServer: [server(3200, {}), server(3201, { APP_PASSWORD: "test-password", AI_LIMIT_PER_MINUTE: "2" })],
});
