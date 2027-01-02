"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCw, Bot, Headset, TrendingUp, Workflow, ShieldCheck, ClipboardList, Clock3, CheckCircle2, AlertTriangle } from "lucide-react";

type Agent = { agent_key: string; display_name: string; purpose: string; enabled: boolean };
type Activity = { id: number; agent_key: string; activity_type: string; summary: string; requires_owner_action: boolean; created_at: string };
type Overview = {
  ok: boolean; error?: string; code?: string;
  agents?: Agent[];
  counts?: Record<string, number>;
  activity?: Activity[];
  approvals?: Array<{ id: string; agent_key: string; event_type: string; source: string; created_at: string }>;
};

const icons = [Headset, TrendingUp, Workflow, ShieldCheck, ClipboardList];
const labels: Record<string, string> = {
  customer_support: "Huduma kwa Wateja",
  sales: "Mauzo na Ufuatiliaji",
  operations: "Operesheni",
  monitoring: "Ufuatiliaji wa Mfumo",
  reporting: "Ripoti",
};

export default function WorkforcePage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/workforce", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || "Imeshindikana kupakia AI Workforce.");
      setData(result);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Muunganisho haujapatikana.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const counts = data?.counts || {};
  const metrics = [
    ["Zinasubiri", counts.queued || 0, Clock3],
    ["Zinaendelea", counts.processing || 0, RefreshCw],
    ["Zinasubiri idhini yako", counts.awaiting_approval || 0, AlertTriangle],
    ["Zimekamilika", counts.completed || 0, CheckCircle2],
    ["Zenye hitilafu", counts.failed || 0, AlertTriangle],
  ] as const;

  return (
    <main style={{ minHeight: "100vh", background: "#101010", color: "#f5f5f5", padding: "24px 16px 56px" }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        <Link href="/admin" style={{ display: "inline-flex", gap: 8, alignItems: "center", color: "#f87171", textDecoration: "none", marginBottom: 24 }}>
          <ArrowLeft size={17} /> Rudi Admin Dashboard
        </Link>
        <header style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
          <div>
            <div style={{ color: "#f87171", fontSize: 12, letterSpacing: 2, fontWeight: 700 }}>LUMBWA DIGITAL · ADMIN</div>
            <h1 style={{ fontSize: "clamp(28px, 5vw, 42px)", margin: "8px 0" }}>AI Workforce</h1>
            <p style={{ color: "#aaa", margin: 0 }}>Usimamizi wa Agents wote ndani ya website kuu.</p>
          </div>
          <button onClick={() => void load()} disabled={loading} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid #444", borderRadius: 10, padding: "11px 14px", background: "#1b1b1b", color: "#fff" }}>
            <RefreshCw size={16} /> {loading ? "Inapakia..." : "Sasisha"}
          </button>
        </header>

        {error && <section role="status" style={{ marginTop: 24, padding: 18, border: "1px solid #854d0e", background: "#241b10", borderRadius: 14 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "center", color: "#fbbf24", fontWeight: 700 }}><AlertTriangle size={18} /> Muunganisho unasubiri kukamilishwa</div>
          <p style={{ color: "#ddd", marginBottom: 0 }}>{error}</p>
          <p style={{ color: "#aaa", fontSize: 13, marginBottom: 0 }}>Hakuna mabadiliko yaliyofanywa kwenye data za wateja, malipo au mafunzo.</p>
        </section>}

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12, marginTop: 26 }}>
          {metrics.map(([label, value, Icon]) => <div key={label} style={{ background: "#191919", border: "1px solid #303030", borderRadius: 14, padding: 16 }}>
            <Icon size={18} color="#f87171" />
            <div style={{ fontSize: 27, fontWeight: 750, marginTop: 12 }}>{value}</div>
            <div style={{ color: "#aaa", fontSize: 13 }}>{label}</div>
          </div>)}
        </section>

        <section style={{ marginTop: 30 }}>
          <h2 style={{ fontSize: 20 }}>Timu ya Agents</h2>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
            {(data?.agents || []).map((agent, index) => {
              const Icon = icons[index] || Bot;
              return <article key={agent.agent_key} style={{ background: "#191919", border: "1px solid #303030", borderRadius: 14, padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <Icon color="#f87171" size={22} />
                  <span style={{ fontSize: 11, color: agent.enabled ? "#86efac" : "#fca5a5" }}>{agent.enabled ? "IMEWASHWA" : "IMEZIMWA"}</span>
                </div>
                <h3 style={{ margin: "14px 0 6px", fontSize: 16 }}>{labels[agent.agent_key] || agent.display_name}</h3>
                <p style={{ margin: 0, color: "#aaa", fontSize: 13, lineHeight: 1.6 }}>{agent.purpose}</p>
              </article>;
            })}
          </div>
          {!loading && !error && !data?.agents?.length && <p style={{ color: "#aaa" }}>Hakuna Agents zilizosajiliwa bado.</p>}
        </section>

        <section style={{ marginTop: 30, display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 18 }}>
          <div style={{ background: "#191919", border: "1px solid #303030", borderRadius: 14, padding: 18 }}>
            <h2 style={{ fontSize: 18, marginTop: 0 }}>Kazi zinazohitaji idhini</h2>
            {(data?.approvals || []).length ? data!.approvals!.map(item => <div key={item.id} style={{ borderTop: "1px solid #333", padding: "12px 0" }}>
              <b>{labels[item.agent_key] || item.agent_key}</b><div style={{ color: "#aaa", fontSize: 13 }}>{item.event_type} · {item.source}</div>
            </div>) : <p style={{ color: "#999", fontSize: 14 }}>Hakuna ombi la idhini lililoripotiwa.</p>}
          </div>
          <div style={{ background: "#191919", border: "1px solid #303030", borderRadius: 14, padding: 18 }}>
            <h2 style={{ fontSize: 18, marginTop: 0 }}>Shughuli za hivi karibuni</h2>
            {(data?.activity || []).length ? data!.activity!.map(item => <div key={item.id} style={{ borderTop: "1px solid #333", padding: "12px 0" }}>
              <b>{labels[item.agent_key] || item.agent_key}</b><div style={{ color: "#ddd", fontSize: 13 }}>{item.summary}</div>
              <div style={{ color: "#888", fontSize: 11 }}>{new Date(item.created_at).toLocaleString("sw-TZ")}</div>
            </div>) : <p style={{ color: "#999", fontSize: 14 }}>Shughuli zitaonekana baada ya worker kuanza kupokea kazi.</p>}
          </div>
        </section>
      </div>
    </main>
  );
}
