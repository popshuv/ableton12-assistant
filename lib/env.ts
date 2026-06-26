let loaded = false;

/**
 * Loads .env (then .env.local override) for standalone scripts run via tsx.
 * Next.js loads env automatically, so this is only needed by the CLI scripts.
 * Uses Node's built-in env-file loader (Node 20.6+); missing files are ignored.
 */
export function loadEnv() {
  if (loaded) return;
  for (const file of [".env", ".env.local"]) {
    try {
      process.loadEnvFile(file);
    } catch {
      // file missing or unreadable - ignore
    }
  }
  loaded = true;
}
