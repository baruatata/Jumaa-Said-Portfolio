"use client";
import { useEffect, useState } from "react";
import { upload } from "@vercel/blob/client";
import "./trainings.css";

type Draft = {
  title: string; description: string; content_type: string; body: string;
  video_url: string; pdf_url: string; pdf_file_name: string; price: number | string;
  is_published: boolean; cover_image_url: string; lesson_count: number | string; duration: string;
};
const emptyDraft: Draft = {
  title: "", description: "", content_type: "article", body: "", video_url: "",
  pdf_url: "", pdf_file_name: "", price: 10000, is_published: false,
  cover_image_url: "", lesson_count: 1, duration: "",
};

export default function AdminTrainings() {
  const [data, setData] = useState<any>({ courses: [], requests: [], settings: {} });
  const [draft, setDraft] = useState<Draft>({ ...emptyDraft });
  const [edit, setEdit] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState<"courses" | "payments">("courses");

  async function load() {
    const response = await fetch("/api/admin/trainings", { cache: "no-store" });
    if (response.status === 401) { location.href = "/admin"; return; }
    const result = await response.json();
    setData(result);
  }
  useEffect(() => { load(); }, []);

  async function save(e: any) {
    e.preventDefault(); setBusy(true); setMsg("");
    try {
      let payload: any = { ...draft };
      if (coverFile) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(coverFile.type) || coverFile.size > 8 * 1024 * 1024) {
          throw new Error("Chagua picha ya JPG, PNG au WEBP isiyozidi 8MB.");
        }
        setMsg("Inapakia picha ya kozi...");
        const blob = await upload(coverFile.name, coverFile, { access: "public", handleUploadUrl: "/api/admin/trainings/cover-upload" });
        payload.cover_image_url = blob.url;
      }
      if (draft.content_type === "pdf") {
        if (pdfFile) {
          if (pdfFile.type !== "application/pdf" || pdfFile.size > 25 * 1024 * 1024) throw new Error("Chagua PDF isiyozidi 25MB.");
          if (await pdfFile.slice(0, 5).text() !== "%PDF-") throw new Error("Faili hili si PDF halisi.");
          setMsg("Inapakia PDF ya somo...");
          const blob = await upload(pdfFile.name, pdfFile, { access: "public", handleUploadUrl: "/api/admin/trainings/pdf-upload" });
          payload.pdf_url = blob.url; payload.pdf_file_name = pdfFile.name;
        } else if (!draft.pdf_url) throw new Error("Chagua PDF ya somo kwanza.");
      }
      const response = await fetch("/api/admin/trainings", {
        method: edit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(edit ? { id: edit, data: payload } : payload),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Imeshindikana kuhifadhi.");
      setDraft({ ...emptyDraft }); setEdit(""); setPdfFile(null); setCoverFile(null);
      await load(); setMsg("Mafunzo yamehifadhiwa.");
    } catch (error: any) { setMsg(error.message || "Hitilafu imetokea."); }
    finally { setBusy(false); }
  }

  async function saveSettings(e: any) {
    e.preventDefault();
    const response = await fetch("/api/admin/trainings", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "settings", ...data.settings }),
    });
    setMsg(response.ok ? "Maelekezo ya malipo yamehifadhiwa." : "Imeshindikana kuhifadhi maelekezo.");
    await load();
  }

  async function review(id: string, status: string) {
    const note = status === "rejected" ? (prompt("Andika sababu ya kukataa ombi:") || "").trim() : "";
    if (status === "rejected" && !note) { setMsg("Lazima uandike sababu ya kukataa."); return; }
    const response = await fetch("/api/admin/trainings", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "review", id, status, admin_note: note, purchase_type: data.requests?.find((item: any) => item.id === id)?.purchase_type }),
    });
    const result = await response.json().catch(() => ({}));
    if (response.ok) {
      setMsg(status === "approved" ? "Malipo yamekubaliwa. Mfumo umejaribu kusawazisha mwanafunzi na Systeme.io." : "Ombi limekataliwa.");
      await load();
    } else setMsg(result.error || "Imeshindikana kubadilisha hali.");
  }

  return <main className="training-admin">
    <div className="training-admin-inner">
      <a href="/admin">← Dashboard kuu</a>
      <h1>Usimamizi wa Mafunzo</h1>
      {msg && <p className="training-admin-message" role="status">{msg}</p>}

      <div className="training-admin-tabs" role="tablist" aria-label="Sehemu za usimamizi wa mafunzo">
        <button type="button" role="tab" aria-selected={activeTab === "courses"} className={activeTab === "courses" ? "active" : ""} onClick={() => setActiveTab("courses")}>Mafunzo</button>
        <button type="button" role="tab" aria-selected={activeTab === "payments"} className={activeTab === "payments" ? "active" : ""} onClick={() => setActiveTab("payments")}>Malipo <span>{data.requests?.filter((item: any) => item.status === "pending").length || 0}</span></button>
      </div>

      <div className="training-admin-grid" data-tab={activeTab}>
        {activeTab === "courses" && <form onSubmit={save} className="training-admin-panel">
          <h2>{edit ? "Hariri mafunzo" : "Ongeza mafunzo"}</h2>
          <label>Jina la mafunzo
            <input required value={draft.title} onChange={e => setDraft({ ...draft, title: e.target.value })} placeholder="Mfano: AI Website Development" />
          </label>
          <label>Maelezo mafupi
            <textarea rows={3} value={draft.description} onChange={e => setDraft({ ...draft, description: e.target.value })} placeholder="Eleza mwanafunzi atajifunza nini..." />
          </label>
          <label>Picha ya jalada la kozi
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => setCoverFile(e.target.files?.[0] || null)} />
          </label>
          {coverFile && <p className="training-admin-hint">Picha mpya: {coverFile.name}</p>}
          {!coverFile && draft.cover_image_url && <img className="training-admin-cover-preview" src={draft.cover_image_url} alt="Picha ya jalada la kozi" />}
          <div className="training-admin-two">
            <label>Idadi ya masomo
              <input type="number" min="1" max="500" value={draft.lesson_count} onChange={e => setDraft({ ...draft, lesson_count: e.target.value })} />
            </label>
            <label>Muda wa kozi
              <input value={draft.duration} onChange={e => setDraft({ ...draft, duration: e.target.value })} placeholder="Mfano: Saa 2 dakika 30" />
            </label>
          </div>
          <label>Aina ya mafunzo
            <select value={draft.content_type} onChange={e => setDraft({ ...draft, content_type: e.target.value })}>
              <option value="article">Mafunzo ya kawaida</option><option value="video">Mafunzo ya video</option><option value="pdf">PDF / Kitabu</option>
            </select>
          </label>
          {draft.content_type === "video" ? <label>Video URL (YouTube, Vimeo au Mux)
            <input value={draft.video_url} onChange={e => setDraft({ ...draft, video_url: e.target.value })} placeholder="Bandika video URL" />
          </label> : draft.content_type === "pdf" ? <label>PDF kutoka kwenye simu/kifaa chako
            <input type="file" accept="application/pdf,.pdf" onChange={e => setPdfFile(e.target.files?.[0] || null)} />
            <span className="training-admin-hint">{pdfFile ? "Imechaguliwa: " + pdfFile.name : draft.pdf_file_name ? "PDF iliyopo: " + draft.pdf_file_name : "PDF isiyozidi 25MB."}</span>
          </label> : <label>Maudhui ya somo
            <textarea rows={7} value={draft.body} onChange={e => setDraft({ ...draft, body: e.target.value })} placeholder="Andika maudhui ya somo..." />
          </label>}
          <label className="training-admin-check"><input type="checkbox" checked={Number(draft.price) === 0} onChange={e => setDraft({ ...draft, price: e.target.checked ? 0 : 10000 })} /> Mafunzo ya bure (bila tiki yanahitaji kifurushi cha Lifetime)</label>
          <label className="training-admin-check"><input type="checkbox" checked={!!draft.is_published} onChange={e => setDraft({ ...draft, is_published: e.target.checked })} /> Chapisha kwa wateja</label>
          <button disabled={busy}>{busy ? "Inahifadhi..." : edit ? "Hifadhi mabadiliko" : "Hifadhi mafunzo"}</button>
          {edit && <button type="button" className="training-admin-secondary" onClick={() => { setEdit(""); setDraft({ ...emptyDraft }); setPdfFile(null); setCoverFile(null); }}>Ghairi kuhariri</button>}
        </form>}

        {activeTab === "payments" && <div className="training-admin-side">
          <form onSubmit={saveSettings} className="training-admin-panel">
            <h2>Maelekezo ya malipo</h2>
            <label>Maelekezo kwa mteja
              <textarea rows={3} value={data.settings?.instructions || ""} onChange={e => setData({ ...data, settings: { ...data.settings, instructions: e.target.value } })} />
            </label>
            <label>Namba za simu, benki na majina ya akaunti
              <textarea rows={3} value={data.settings?.payment_details || ""} onChange={e => setData({ ...data, settings: { ...data.settings, payment_details: e.target.value } })} />
            </label>
            <button>Hifadhi maelekezo</button>
          </form>
          <section className="training-admin-panel">
            <h2>Maombi ya malipo</h2>
            {data.requests?.map((item: any) => <article className="training-admin-request" key={item.id}>
              <strong>{item.customer_name} · {item.course_title}</strong>
              <p>Transaction: {item.transaction_id}</p>
              <p>{item.payer_name} · {item.payer_phone} · {item.purchase_type === "lifetime" ? "TSh 10,000" : Number(item.price) === 0 ? "BURE" : "Lifetime"}</p>
              <p>Hali: {item.status}</p>
              {item.status === "pending" && <div className="training-admin-actions">
                <button type="button" onClick={() => review(item.id, "approved")}>Kubali malipo</button>
                <button type="button" className="training-admin-danger" onClick={() => review(item.id, "rejected")}>Kataa ombi</button>
              </div>}
            </article>)}
            {!data.requests?.length && <p className="training-admin-hint">Hakuna maombi bado.</p>}
          </section>
        </div>}
      </div>

      {activeTab === "courses" && <section className="training-admin-panel training-admin-course-list">
        <h2>Mafunzo yaliyopo</h2>
        {data.courses?.map((course: any) => <article className="training-admin-course" key={course.id}>
          {course.cover_image_url ? <img src={course.cover_image_url} alt="" /> : <div className="training-admin-no-cover">Picha haijawekwa</div>}
          <div className="training-admin-course-info">
            <strong>{course.title}</strong>
            <p>{course.lesson_count || 1} masomo · {course.duration || "Muda haujawekwa"} · {Number(course.price) === 0 ? "BURE" : "Lifetime · TSh 10,000"}</p>
            <p>{course.content_type === "pdf" ? "PDF" : course.content_type === "video" ? "Video" : "Kawaida"} · {course.is_published ? "Yamechapishwa" : "Yamefichwa"}</p>
          </div>
          <div className="training-admin-actions">
            <button type="button" className="training-admin-secondary" onClick={() => { setEdit(course.id); setDraft({ ...emptyDraft, ...course }); setPdfFile(null); setCoverFile(null); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Hariri</button>
            <button type="button" className="training-admin-danger" onClick={async () => { if (confirm("Futa mafunzo haya?")) { await fetch("/api/admin/trainings", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: course.id }) }); await load(); } }}>Futa</button>
          </div>
        </article>)}
        {!data.courses?.length && <p className="training-admin-hint">Hakuna mafunzo yaliyowekwa.</p>}
      </section>}
    </div>
  </main>;
}
