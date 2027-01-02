import { NextResponse } from "next/server";

export const runtime = "nodejs";

const routes: Record<string, { path: string; methods: string[] }> = {
  "auth/otp/send": { path: "/api/auth/otp/send", methods: ["POST"] },
  "auth/otp/verify": { path: "/api/auth/otp/verify", methods: ["POST"] },
  "sso/issue": { path: "/api/sso/issue", methods: ["POST"] },
  "auth/logout": { path: "/api/auth/logout", methods: ["POST"] },
  "session": { path: "/api/session", methods: ["GET"] },
  "ai/chat": { path: "/api/ai/chat", methods: ["POST"] },
  "conversations": { path: "/api/conversations", methods: ["GET", "DELETE"] },
};

async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const params = await context.params;
  const key = (params.path || []).join("/");
  const route = routes[key];
  if (!route || !route.methods.includes(request.method)) {
    return NextResponse.json({ error: "Njia hii ya AI hairuhusiwi." }, { status: 404 });
  }
  const base = process.env.LUMBWA_AI_BASE_URL;
  if (!base) return NextResponse.json({ error: "Lumbwa Digital AI haijaunganishwa kwenye Production." }, { status: 503 });

  try {
    const headers = new Headers();
    const cookie = request.headers.get("cookie");
    const contentType = request.headers.get("content-type");
    if (cookie) headers.set("cookie", cookie);
    if (contentType) headers.set("content-type", contentType);
    headers.set("accept", "application/json");
    const bypass = process.env.LUMBWA_AI_PREVIEW_BYPASS;
    if (bypass) headers.set("x-vercel-protection-bypass", bypass);

    const body = request.method === "GET" || request.method === "HEAD"
      ? undefined
      : await request.text();
    const upstream = await fetch(base.replace(/\/+$/, "") + route.path, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(25000),
    });
    const responseHeaders = new Headers();
    for (const name of ["content-type", "cache-control", "set-cookie"]) {
      const value = upstream.headers.get(name);
      if (value) responseHeaders.set(name, value);
    }
    responseHeaders.set("Cache-Control", "no-store, max-age=0");
    return new Response(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return NextResponse.json({ error: "Lumbwa AI haipatikani kwa sasa. Jaribu tena." }, { status: 502 });
  }
}

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxy(request, context);
}
export async function POST(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxy(request, context);
}
export async function DELETE(request: Request, context: { params: Promise<{ path: string[] }> }) {
  return proxy(request, context);
}