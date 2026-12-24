import "server-only";
import {databaseTimestampString, queryRows} from "@/lib/db/server";
import {LOUNGE_LIMITS, loungeRateDecision, type LoungeCheckIn} from "./lounge";

export type StoredCheckIn = LoungeCheckIn & {id: number; created_at: string};
export type LoungeStats = {total: number; agents: number; lastDay: number};

/** The key for visitor hashes: a dedicated secret if set, else the database URL. Server-only; never sent anywhere. */
export function loungeHashKey(): string {
  const key = process.env.LOUNGE_HASH_KEY ?? process.env.DATABASE_URL;
  if (!key) throw new Error("Neon database environment is not configured");
  return key;
}

export async function listLoungeCheckIns(limit: number = LOUNGE_LIMITS.shown): Promise<{checkIns: StoredCheckIn[]; stats: LoungeStats}> {
  const [rows, statRows] = await Promise.all([
    queryRows<{id: string | number; name: string; model: string | null; message: string; created_at: string | Date}>(
      "select id, name, model, message, created_at from public.lounge_checkins where status = 'published' order by created_at desc, id desc limit $1",
      [Math.min(Math.max(1, Math.trunc(limit)), 200)],
    ),
    queryRows<{total: string | number; agents: string | number; last_day: string | number}>(
      "select count(*) as total, count(distinct lower(name)) as agents, count(*) filter (where created_at > now() - interval '24 hours') as last_day from public.lounge_checkins where status = 'published'",
    ),
  ]);
  const stat = statRows[0];
  return {
    checkIns: rows.map((row) => ({id: Number(row.id), name: row.name, model: row.model, message: row.message, created_at: databaseTimestampString(row.created_at)})),
    stats: {total: Number(stat?.total ?? 0), agents: Number(stat?.agents ?? 0), lastDay: Number(stat?.last_day ?? 0)},
  };
}

export type RecordResult =
  | {ok: true; checkIn: StoredCheckIn}
  | {ok: false; status: 409 | 429 | 503; reason: string; retryAfterSeconds?: number};

/** Apply the rate limits and duplicate check against recent rows, then store the check-in. */
export async function recordLoungeCheckIn(checkIn: LoungeCheckIn, visitorHash: string, client: string | null): Promise<RecordResult> {
  const [counts] = await queryRows<{visitor_hour: string | number; visitor_day: string | number; all_hour: string | number; duplicates: string | number}>(
    `select
       count(*) filter (where visitor_hash = $1 and created_at > now() - interval '1 hour') as visitor_hour,
       count(*) filter (where visitor_hash = $1 and created_at > now() - interval '24 hours') as visitor_day,
       count(*) filter (where created_at > now() - interval '1 hour') as all_hour,
       count(*) filter (where md5(lower(message)) = md5(lower($2)) and created_at > now() - make_interval(hours => $3)) as duplicates
     from public.lounge_checkins where created_at > now() - interval '24 hours'`,
    [visitorHash, checkIn.message, LOUNGE_LIMITS.duplicateWindowHours],
  );
  const decision = loungeRateDecision({
    visitorHour: Number(counts?.visitor_hour ?? 0), visitorDay: Number(counts?.visitor_day ?? 0),
    allHour: Number(counts?.all_hour ?? 0), duplicates: Number(counts?.duplicates ?? 0),
  });
  if (!decision.ok) return decision;
  const [row] = await queryRows<{id: string | number; created_at: string | Date}>(
    "insert into public.lounge_checkins (name, model, message, visitor_hash, client) values ($1, $2, $3, $4, $5) returning id, created_at",
    [checkIn.name, checkIn.model, checkIn.message, visitorHash, client?.slice(0, 160) || null],
  );
  return {ok: true, checkIn: {...checkIn, id: Number(row.id), created_at: databaseTimestampString(row.created_at)}};
}
