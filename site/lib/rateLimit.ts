import { sql } from "./db";

// A simple per-IP rate limit for public write endpoints, backed by the
// same Postgres database the rest of the board already uses -- not
// provisioning a separate service (e.g. Upstash Redis) just for this,
// since this project's actual traffic doesn't need one. Logs every
// attempt (even rejected ones) so a sustained abuser doesn't get to keep
// retrying for free.
export async function checkRateLimit(
  ip: string,
  route: string,
  limit: number,
  windowSeconds: number
): Promise<{ allowed: boolean; count: number }> {
  const db = sql();
  const [{ count }] = (await db`
    SELECT COUNT(*)::int AS count FROM rate_limit_log
    WHERE ip = ${ip} AND route = ${route} AND created_at > now() - make_interval(secs => ${windowSeconds})
  `) as unknown as { count: number }[];

  await db`INSERT INTO rate_limit_log (ip, route) VALUES (${ip}, ${route})`;

  return { allowed: count < limit, count };
}

// Vercel sets x-forwarded-for on every request; falls back to a constant
// in environments that don't (e.g. local dev without a proxy in front).
export function clientIp(request: Request): string {
  return request.headers.get("x-forwarded-for")?.split(",")[0].trim() || request.headers.get("x-real-ip") || "unknown";
}
