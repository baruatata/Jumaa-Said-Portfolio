import { proxyLumbwa } from "@/lib/lumbwa-proxy";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return proxyLumbwa(request, "/api/design-requests");
}
