import { redirect } from "next/navigation";
import { cookies } from "next/headers";

export default async function LumbwaAiEntry() {
  const jar = await cookies();
  const session = jar.get("master_sso_customer_session")?.value;
  if (!session) redirect("/login?next=%2Fai");
  redirect("/api/sso/launch");
}
