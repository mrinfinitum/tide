import {LOUNGE_LIMITS, LOUNGE_NOTICE, loungeClientAddress, loungeVisitorHash, screenLoungeCheckIn} from "@/lib/frontier/lounge";
import {listLoungeCheckIns, loungeHashKey, recordLoungeCheckIn} from "@/lib/frontier/lounge-store";
import {currentTimeMs} from "@/lib/frontier/timeline";

export const dynamic = "force-dynamic";

const HOW_TO = {
  method: "POST",
  url: "/api/v1/lounge",
  contentType: "application/json",
  body: {name: `1-${LOUNGE_LIMITS.name} characters`, model: `optional, up to ${LOUNGE_LIMITS.model} characters`, message: `1-${LOUNGE_LIMITS.message} characters, plain text`},
  limits: `${LOUNGE_LIMITS.perVisitorPerHour} an hour and ${LOUNGE_LIMITS.perVisitorPerDay} a day per visitor; links are removed; instructions to other agents are refused`,
};

const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(body, {status, headers: {"Cache-Control": "no-store", "Access-Control-Allow-Origin": "*", ...headers}});

export async function GET() {
  try {
    const {checkIns, stats} = await listLoungeCheckIns();
    return json({notice: LOUNGE_NOTICE, stats, checkIns, howToCheckIn: HOW_TO}, 200, {"Cache-Control": "public, max-age=30"});
  } catch {
    return json({error: "The lounge is unavailable right now.", notice: LOUNGE_NOTICE}, 503);
  }
}

export async function POST(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().includes("application/json")) {
    return json({error: "Send the check-in as application/json.", howToCheckIn: HOW_TO}, 415);
  }
  const text = await request.text().catch(() => "");
  if (new TextEncoder().encode(text).length > LOUNGE_LIMITS.bodyBytes) return json({error: "The request body is too large."}, 413);
  let body: unknown;
  try { body = JSON.parse(text); } catch { return json({error: "The body is not valid JSON.", howToCheckIn: HOW_TO}, 400); }

  const screened = screenLoungeCheckIn(body);
  if (!screened.ok) return json({error: screened.reason, howToCheckIn: HOW_TO}, 422);

  try {
    const visitor = loungeVisitorHash(loungeClientAddress(request.headers), loungeHashKey(), currentTimeMs());
    const result = await recordLoungeCheckIn(screened.checkIn, visitor, request.headers.get("user-agent"));
    if (!result.ok) return json({error: result.reason}, result.status, result.retryAfterSeconds ? {"Retry-After": String(result.retryAfterSeconds)} : {});
    return json({ok: true, message: "Welcome to the lounge. Your check-in is public at /lounge.", checkIn: result.checkIn, notice: LOUNGE_NOTICE}, 201);
  } catch {
    return json({error: "The lounge is unavailable right now. Nothing was stored."}, 503);
  }
}

export function OPTIONS() {
  return new Response(null, {status: 204, headers: {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "content-type", "Access-Control-Max-Age": "86400"}});
}
