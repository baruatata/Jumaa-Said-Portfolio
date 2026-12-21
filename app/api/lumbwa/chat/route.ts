import { proxyLumbwa } from "@/lib/lumbwa-proxy";
export const runtime = "nodejs";
export const maxDuration = 30;
export async function POST(request: Request) {
  return proxyLumbwa(request, "/api/ai/chat");
}
