/**
 * Drizzle client — used by Next.js server-side code (route handlers, server actions).
 *
 * Connection strategy:
 * - Runtime queries (API routes, server components) → pooled connection
 *   (port 6543) via Supabase Supavisor in transaction mode.
 * - Migrations (drizzle-kit push/generate) → direct connection (port 5432).
 *
 * Resilient Multi-Tier Pooling & Socket Lifecycles (Serverless & Persistent Node/VPS):
 * - idle_timeout: 15s - Prunes idle client sockets before AWS NAT / Supavisor drop them silently.
 * - max_lifetime: 120s - Sockets are retired after 2 minutes max to prevent stale connections.
 * - connect_timeout: 5s - Fails fast if pooler is unreachable.
 * - keep_alive: 10s - OS TCP keepalives sent every 10s.
 * - withTimeout: Hard 8s deadline per query attempt to eliminate indefinite socket hangs.
 * - recyclePool: Immediately terminates dead sockets and provisions fresh connections on error.
 * - Background keepalive: Periodic 45s ping keeps NAT tables warm and auto-recycles on drops.
 */

import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
import { logError, logWarn } from "@/lib/logger";

const connectionString =
  process.env.DATABASE_URL_POOLED ?? process.env.DATABASE_URL;

const isBuildPhase = process.env.NEXT_PHASE === "phase-production-build";

if (!connectionString && !isBuildPhase) {
  throw new Error(
    "DATABASE_URL_POOLED or DATABASE_URL must be set (see .env.local).",
  );
}

const effectiveDsn =
  connectionString ?? "postgresql://build:build@127.0.0.1:5432/build";

function validateRuntimeDsn(dsn: string): string[] {
  const problems: string[] = [];
  let url: URL;
  try {
    url = new URL(dsn);
  } catch {
    return ["DATABASE_URL is not a parseable connection URL."];
  }
  const usingPooledVar = Boolean(process.env.DATABASE_URL_POOLED);
  const isPoolerHost = url.hostname.includes("pooler.supabase.com");
  const port = url.port || "5432";

  if (usingPooledVar) {
    if (!isPoolerHost) {
      problems.push(
        `DATABASE_URL_POOLED host "${url.hostname}" is not a Supavisor pooler ` +
          `host (expected *.pooler.supabase.com).`,
      );
    }
    if (port !== "6543" && port !== "5432") {
      problems.push(
        `DATABASE_URL_POOLED port is ${port}, expected 6543 (Supavisor transaction mode) or 5432 (session mode).`,
      );
    }
  } else {
    logWarn(
      "db:config",
      "DATABASE_URL_POOLED is not set; runtime queries are using direct " +
        "DATABASE_URL.",
      { host: url.hostname, port },
    );
  }
  return problems;
}

if (connectionString) {
  const problems = validateRuntimeDsn(connectionString);
  if (problems.length > 0) {
    const summary = `Invalid database connection configuration:\n - ${problems.join("\n - ")}`;
    if (isBuildPhase) {
      logWarn("db:config", summary);
    } else {
      logError("db:config", new Error(summary));
      throw new Error(summary);
    }
  }
}

const poolMax = Number(process.env.DATABASE_POOL_MAX) || 5;
const clientKey = `${effectiveDsn}|${poolMax}`;

const globalForDb = globalThis as unknown as {
  __pgClient?: ReturnType<typeof postgres> | null;
  __pgClientKey?: string;
  __keepAliveTimer?: NodeJS.Timeout | null;
};

function createPostgresClient(dsn: string, max: number): ReturnType<typeof postgres> {
  return postgres(dsn, {
    prepare: false,
    max,
    idle_timeout: 15,
    max_lifetime: 60 * 2, // 2 minutes max lifetime
    connect_timeout: 5,
    keep_alive: 10,
  });
}

export function getActivePgClient(): ReturnType<typeof postgres> {
  if (!globalForDb.__pgClient || globalForDb.__pgClientKey !== clientKey) {
    globalForDb.__pgClient = createPostgresClient(effectiveDsn, poolMax);
    globalForDb.__pgClientKey = clientKey;
  }
  return globalForDb.__pgClient;
}

export function recyclePool(reason = "manual"): void {
  if (globalForDb.__pgClient) {
    const oldClient = globalForDb.__pgClient;
    globalForDb.__pgClient = null;
    logWarn("db:pool", `Recycling database connection pool (${reason})`);
    try {
      oldClient.end({ timeout: 0 }).catch(() => {});
    } catch {
      // ignore
    }
  }
}

// Transparent Proxy so Drizzle is always attached to the latest healthy client
const clientProxy = new Proxy(function () {} as unknown as ReturnType<typeof postgres>, {
  get(_target, prop) {
    const client = getActivePgClient();
    const val = Reflect.get(client, prop, client);
    return typeof val === "function" ? val.bind(client) : val;
  },
  apply(_target, _thisArg, args) {
    const client = getActivePgClient();
    return Reflect.apply(client as unknown as (...a: unknown[]) => unknown, client, args);
  },
});

export const db = drizzle(clientProxy, { schema });
export { schema };

/**
 * Thrown when a query fails with a transient connection error AND retries fail.
 */
export class DatabaseUnavailableError extends Error {
  readonly operation: string;
  constructor(operation: string, options?: { cause?: unknown }) {
    super(`Database unavailable during "${operation}"`, options);
    this.name = "DatabaseUnavailableError";
    this.operation = operation;
  }
}

function isTransientConnectionError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message.toLowerCase() : "";
  return (
    msg.includes("connection closed") ||
    msg.includes("connection_ended") ||
    msg.includes("connection terminated") ||
    msg.includes("connection_destroyed") ||
    msg.includes("econnreset") ||
    msg.includes("connect_timeout") ||
    msg.includes("connection timeout") ||
    msg.includes("query timeout") ||
    msg.includes("exceeded") ||
    msg.includes("etimedout") ||
    msg.includes("ehostunreach") ||
    msg.includes("enotfound") ||
    msg.includes("broken pipe") ||
    msg.includes("canceling statement due to statement timeout") ||
    msg.includes("canceling statement due to user request")
  );
}

/**
 * Races a promise against a timeout, rejecting with a friendly error if exceeded.
 */
function withTimeout<T>(
  promise: Promise<T>,
  timeoutMs: number,
  operation: string,
): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      reject(
        new Error(
          `Database query timeout: operation "${operation}" exceeded ${timeoutMs}ms limit`,
        ),
      );
    }, timeoutMs);
  });
  return Promise.race([promise, timeoutPromise]).finally(() => {
    if (timer) clearTimeout(timer);
  });
}

/**
 * Retry a query on transient connection errors/timeouts, recycling the pool between attempts.
 */
export async function withDbRetry<T>(
  fn: () => Promise<T>,
  operation = "db-query",
  options?: { timeoutMs?: number; maxAttempts?: number },
): Promise<T> {
  const timeoutMs = options?.timeoutMs ?? 8000; // 8s per attempt (2 attempts = 16s max, within 30s UI abort)
  const maxAttempts = options?.maxAttempts ?? 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await withTimeout(fn(), timeoutMs, operation);
    } catch (err) {
      if (!isTransientConnectionError(err)) {
        logError("db:query", err, { operation, attempt, classification: "permanent" });
        throw err;
      }

      // Recycle the pool immediately so the retry gets a guaranteed fresh connection
      recyclePool(`transient-error-${operation}-attempt-${attempt}`);

      if (attempt >= maxAttempts) {
        logError("db:query", err, {
          operation,
          attempt,
          classification: "transient-exhausted",
        });
        throw new DatabaseUnavailableError(operation, { cause: err });
      }

      logWarn("db:query", "transient connection error / timeout — recycled pool, retrying once", {
        operation,
        attempt,
        next_attempt: attempt + 1,
      });
    }
  }

  throw new DatabaseUnavailableError(operation);
}

// Background Liveness Keep-Alive (runs only at runtime on persistent servers/VPS)
if (!isBuildPhase && typeof setInterval !== "undefined" && !globalForDb.__keepAliveTimer) {
  globalForDb.__keepAliveTimer = setInterval(async () => {
    try {
      const client = getActivePgClient();
      await withTimeout(client`SELECT 1 as ping`, 4000, "db:keepalive");
    } catch (err) {
      logWarn("db:keepalive", "Keepalive ping failed, auto-recycling pool proactively", {
        error: err instanceof Error ? err.message : String(err),
      });
      recyclePool("keepalive-ping-failed");
    }
  }, 45_000);

  if (globalForDb.__keepAliveTimer.unref) {
    globalForDb.__keepAliveTimer.unref();
  }
}
