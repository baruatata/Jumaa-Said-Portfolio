import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string) {
  const left = Buffer.from(a, "utf8");
  const right = Buffer.from(b, "utf8");
  return left.length === right.length && timingSafeEqual(left, right);
}

/**
 * Private diagnostic endpoint for the Systeme.io server-side connection.
 * Requires SYSTEME_API_CHECK_SECRET; the Systeme.io API key never leaves the server.
 */
export async function POST(request: Request) {
  const checkSecret = process.env.SYSTEME_API_CHECK_SECRET;
  const apiKey = process.env.SYSTEME_API_KEY;

  if (!checkSecret || !apiKey) {
    return NextResponse.json(
      { ok: false, error: "Systeme.io integration is not configured." },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  const suppliedSecret = request.headers.get("x-systeme-check-token") ?? "";
  if (!safeEqual(suppliedSecret, checkSecret)) {
    return NextResponse.json(
      { ok: false, error: "Unauthorized." },
      { status: 401, headers: { "Cache-Control": "no-store" } }
    );
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);

  try {
    const upstream = await fetch("https://api.systeme.io/api/tags?limit=1", {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        Accept: "application/json",
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (upstream.ok) {
      return NextResponse.json(
        { ok: true, service: "systeme.io", message: "API connection successful." },
        { status: 200, headers: { "Cache-Control": "no-store" } }
      );
    }

    console.error("[systeme-connection-check] Upstream request failed", {
      status: upstream.status,
    });
    return NextResponse.json(
      {
        ok: false,
        service: "systeme.io",
        error:
          upstream.status === 401 || upstream.status === 403
            ? "Systeme.io rejected the API key. Check the key in Vercel."
            : upstream.status === 429
              ? "Systeme.io rate limit reached. Try again later."
              : "Systeme.io API request failed.",
      },
      {
        status: upstream.status === 429 ? 429 : 502,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch (error) {
    console.error("[systeme-connection-check] Request error", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
    return NextResponse.json(
      { ok: false, service: "systeme.io", error: "Could not reach Systeme.io API." },
      { status: 502, headers: { "Cache-Control": "no-store" } }
    );
  } finally {
    clearTimeout(timeout);
  }
}
