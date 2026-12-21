import { NextResponse } from "next/server";
import { readMasterSession } from "../../../../lib/master-session";

export async function GET(request: Request) {
  const customer = readMasterSession(request);
  return NextResponse.json(
    customer ? { authenticated: true, customer } : { authenticated: false },
    { headers: { "Cache-Control": "no-store, max-age=0" } },
  );
}
