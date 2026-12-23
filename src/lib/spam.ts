import type { TaggedSql } from "./sql-tag.ts";

/** A filled honeypot means the submitter is not a person using the form. */
export function honeypotTripped(input: unknown): boolean {
  if (!input || typeof input !== "object") return false;
  const website = (input as Record<string, unknown>).website;
  return typeof website === "string" && website.trim().length > 0;
}

/**
 * Count recent hits for a bucket and record this attempt.
 * Returns false when the caller is over the limit and should be refused.
 */
export async function allowSubmission(
  sql: TaggedSql,
  bucket: string,
  limit = 8,
  windowMinutes = 60,
): Promise<boolean> {
  const safeBucket = bucket.slice(0, 120);
  await sql`
    delete from submission_hits
    where bucket = ${safeBucket}
      and created_at < now() - interval '2 days'
  `;
  const rows = await sql<{ n: unknown }>`
    select count(*)::int as n
    from submission_hits
    where bucket = ${safeBucket}
      and created_at > now() - (${windowMinutes} * interval '1 minute')
  `;
  const count = Number(rows[0]?.n ?? 0);
  if (count >= limit) return false;
  await sql`insert into submission_hits (bucket) values (${safeBucket})`;
  return true;
}
