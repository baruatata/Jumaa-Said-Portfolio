import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const revalidate = 0;

const PRODUCTION_ORIGIN = "https://jumaasaidi.vercel.app";

async function readPublic(path: string) {
  const response = await fetch(PRODUCTION_ORIGIN + path, {
    cache: "no-store",
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
  });
  if (!response.ok) throw new Error(`Production API ${path} returned ${response.status}`);
  const payload = await response.json();
  return Array.isArray(payload?.items) ? payload.items : [];
}

function withProductionImages(items: any[]) {
  return items.map((item) => ({
    ...item,
    image_url: typeof item.image_url === "string" && item.image_url.startsWith("/")
      ? PRODUCTION_ORIGIN + item.image_url
      : item.image_url,
  }));
}

export async function GET() {
  try {
    const [projects, announcements, content] = await Promise.all([
      readPublic("/api/public/projects"),
      readPublic("/api/public/announcements"),
      readPublic("/api/public/content"),
    ]);
    return NextResponse.json({
      projects: withProductionImages(projects),
      announcements: withProductionImages(announcements),
      content: withProductionImages(content),
      source: "production-read-only",
    }, {
      headers: { "Cache-Control": "no-store, no-cache, must-revalidate" },
    });
  } catch (error) {
    console.error("[preview-data] Could not read production public data:", error);
    return NextResponse.json(
      { error: "Imeshindikana kusoma taarifa za production kwa sasa." },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
