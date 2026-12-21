import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readMasterSessionToken } from "@/lib/master-session";
import LumbwaChat from "./lumbwa-chat";

export const dynamic = "force-dynamic";

export default async function LumbwaAiPage() {
  const jar = await cookies();
  const customer = readMasterSessionToken(jar.get("master_sso_customer_session")?.value);
  if (!customer) redirect("/login?next=%2Fai");
  return <LumbwaChat customerName={customer.name} />;
}
