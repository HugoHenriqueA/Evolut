import { NextResponse } from "next/server";

const events = new Set(["landing_view", "signup_started", "signup_submitted", "login_success", "onboarding_completed"]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin) return new NextResponse(null, { status: 403 });
  if (Number(request.headers.get("content-length") ?? 0) > 1024) return new NextResponse(null, { status: 413 });
  const raw = await request.text();
  if (raw.length > 1024) return new NextResponse(null, { status: 413 });
  let data: { event?: unknown; anonymousId?: unknown };
  try { data = JSON.parse(raw); } catch { return new NextResponse(null, { status: 400 }); }
  if (!data || typeof data.event !== "string" || !events.has(data.event) ||
      typeof data.anonymousId !== "string" || !uuid.test(data.anonymousId)) return new NextResponse(null, { status: 400 });

  const jobs: Promise<Response>[] = [];
  const posthogKey = process.env.POSTHOG_PROJECT_KEY;
  if (posthogKey) {
    const host = process.env.POSTHOG_REGION === "eu" ? "eu" : "us";
    jobs.push(fetch(`https://${host}.i.posthog.com/capture/`, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(3500),
      body: JSON.stringify({ api_key: posthogKey, event: data.event, distinct_id: data.anonymousId,
        properties: { $process_person_profile: false, $geoip_disable: true } }),
    }));
  }
  const measurement = process.env.GA4_MEASUREMENT_ID;
  const secret = process.env.GA4_API_SECRET;
  if (measurement && /^G-[A-Z0-9]+$/.test(measurement) && secret) {
    const url = new URL("https://www.google-analytics.com/mp/collect");
    url.searchParams.set("measurement_id", measurement);
    url.searchParams.set("api_secret", secret);
    jobs.push(fetch(url, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(3500),
      body: JSON.stringify({ client_id: `${parseInt(data.anonymousId.slice(0, 8), 16)}.${parseInt(data.anonymousId.slice(9, 13), 16)}`, events: [{ name: data.event }] }),
    }));
  }
  const results = await Promise.allSettled(jobs);
  if (results.length && results.every(r => r.status === "rejected" || !r.value.ok)) return new NextResponse(null, { status: 502 });
  return new NextResponse(null, { status: 204 });
}
