"use client";
import { useEffect, useState } from "react";
import "./trainings.css";
import SiteHeader from "./SiteHeader";

type Course = {
  id: string; title: string; description: string; content_type: string; body: string;
  video_url: string; pdf_url: string; pdf_file_name: string; price: string | number; mux_video?: boolean;
  cover_image_url?: string; lesson_count?: number; duration?: string;
};
type Access = { course_id: string; status: string; admin_note?: string };
type LifetimeAccess = { status: string; admin_note?: string } | null;

function isMuxStream(url: string) { try { return new URL(url).hostname === "stream.mux.com"; } catch { return false; } }

function videoEmbed(url: string) {
  try {
    const u = new URL(url);
    if (u.hostname === "youtu.be") return "https://www.youtube.com/embed/" + u.pathname.slice(1);
    if (u.hostname.endsWith("youtube.com")) {
      const id = u.searchParams.get("v");
      return id ? "https://www.youtube.com/embed/" + id : url;
    }
    if (u.hostname === "player.vimeo.com" || u.hostname === "stream.mux.com") return url;
    if (u.hostname.endsWith("vimeo.com")) return "https://player.vimeo.com/video/" + u.pathname.split("/").filter(Boolean).pop();
    if (u.hostname.endsWith("mux.com") || u.hostname.endsWith("mux.video")) return url;
    return "";
  } catch { return ""; }
}

export default function Trainings() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [access, setAccess] = useState<Access[]>([]);
  const [lifetimeAccess, setLifetimeAccess] = useState<LifetimeAccess>(null);
  const [lifetimePrice, setLifetimePrice] = useState(10000);
  const [settings, setSettings] = useState<any>({});
  const [selected, setSelected] = useState<Course | null>(null);
  const [videoSelected, setVideoSelected] = useState<Course | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState("");
  const [videoBusy, setVideoBusy] = useState(false);
  const [videoError, setVideoError] = useState("");
  const [expanded, setExpanded] = useState("");
  const [form, setForm] = useState({ transaction_id: "", payer_name: "", payer_phone: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [logged, setLogged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [emailCourse, setEmailCourse] = useState<Course | null>(null);
  const [deliveryEmail, setDeliveryEmail] = useState("");
  const [emailMessage, setEmailMessage] = useState("");
  const [emailBusy, setEmailBusy] = useState(false);

  async function load() {
    setLoading(true); setLoadError("");
    try {
      const response = await fetch("/api/trainings", { cache: "no-store" });
      if (!response.ok) throw new Error("Imeshindikana kupakia mafunzo.");
      const result = await response.json();
      setCourses(Array.isArray(result.courses) ? result.courses : []);
      setAccess(Array.isArray(result.access) ? result.access : []);
      setLifetimeAccess(result.lifetime_access || null);
      setLifetimePrice(Number(result.lifetime_price) || 10000);
      setSettings(result.settings || {});
    } catch (error: any) { setLoadError(error.message || "Hitilafu ya mtandao."); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    load();
    fetch("/api/customer/auth").then(r => r.json()).then(d => setLogged(!!d.authenticated)).catch(() => setLogged(false));
    const expired = () => { setLogged(false); closeVideo(); setSelected(null); };
    window.addEventListener("customer-session-expired", expired);
    return () => window.removeEventListener("customer-session-expired", expired);
  }, []);

  function closeVideo() {
    setVideoSelected(null);
    setPlaybackUrl("");
    setVideoError("");
    setVideoBusy(false);
  }

  async function openVideo(course: Course) {
    setVideoSelected(course);
    setPlaybackUrl("");
    setVideoError("");
    const needsMuxToken = !!course.mux_video || isMuxStream(course.video_url);
    setVideoBusy(true);
    try {
      const response = await fetch("/api/trainings/" + encodeURIComponent(course.id) + "/playback", { cache: "no-store" });
      const result = await response.json();
      if (!response.ok || (needsMuxToken && !result.url) || (!needsMuxToken && !result.authorized)) throw new Error(result.error || "Imeshindikana kufungua video.");
      setPlaybackUrl(needsMuxToken ? result.url : "authorized");
    } catch (error: any) {
      setVideoError(error.message || "Imeshindikana kufungua video salama.");
    } finally {
      setVideoBusy(false);
    }
  }

  async function submit(e: any) {
    e.preventDefault(); if (!selected) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/trainings/enroll", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Imeshindikana kutuma ombi.");
      setMessage(result.message + (result.notification === "sent" ? " SMS imetumwa kwa Admin." : result.notification === "failed" ? " SMS haijathibitishwa kutumwa; Admin ataona ombi kwenye dashboard." : ""));
      setLifetimeAccess({ status: "pending" });
      setSelected(null); setForm({ transaction_id: "", payer_name: "", payer_phone: "" });
    } catch (error: any) { setMessage(error.message || "Hitilafu imetokea."); }
    finally { setBusy(false); }
  }

  return <main className="training-page">
    <SiteHeader />
    <div className="training-wrap">
      <section className="training-intro">
        <span className="training-kicker">JIFUNZE · JENGA · ENDELEA</span>
        <h1 className="training-title">Mafunzo ya Lumbwa Digital</h1>
        <p className="training-description">Chagua kozi, jifunze kwa hatua na ongeza ujuzi wako kupitia mafunzo ya kawaida, video na PDF.</p>
      </section>

      <section className="training-lifetime-offer"><span className="training-type">KIFURUSHI KIMOJA · MALIPO MARA MOJA</span><h2>Lifetime Access</h2><p>Lipa mara moja, upate mafunzo yote ya kulipia pamoja na yatakayoongezwa baadaye.</p><strong>TSh 10,000</strong>{lifetimeAccess?.status === "approved" ? <p className="training-status">Lifetime imefunguliwa kwenye akaunti yako.</p> : lifetimeAccess?.status === "pending" ? <p className="training-status pending">Ombi linasubiri uthibitisho wa Admin.</p> : <button className="training-action" onClick={() => { if (!logged) { location.href = "/?account=login"; return; } setSelected(courses[0] || ({ id: "lifetime", title: "Kifurushi cha Lifetime" } as Course)); }}>Nunua Lifetime</button>}</section>
      {message && <div className="training-message" role="status">{message}</div>}
      {loading ? <p className="training-loading">Inapakia mafunzo...</p> : loadError ? <div className="training-empty">{loadError} <button className="training-action" onClick={load}>Jaribu tena</button></div> :
        <section className="training-grid" aria-label="Orodha ya mafunzo">
          {courses.map(course => {
            const enrollment = access.find(item => item.course_id === course.id);
            const free = Number(course.price) === 0;
            const unlocked = course.content_type === "video" ? logged && (free || lifetimeAccess?.status === "approved") : free || (lifetimeAccess?.status === "approved" || enrollment?.status === "approved");
            const isExpanded = expanded === course.id;
            return <article key={course.id} className="training-card">
              <div className="training-cover">
                {course.cover_image_url ? <img src={course.cover_image_url} alt={"Picha ya kozi " + course.title} loading="lazy" /> :
                  <div className="training-cover-placeholder" aria-label="Lumbwa Digital course cover"><span>LUMBWA DIGITAL</span><div className="training-cover-mark" aria-hidden="true">LD.</div></div>}
              </div>
              <div className="training-card-content">
                <span className="training-type">{course.content_type === "video" ? "MAFUNZO YA VIDEO" : course.content_type === "pdf" ? "PDF / KITABU" : "MAFUNZO YA KAWAIDA"}</span>
                <h2>{course.title}</h2>
                {course.description && <p className="training-course-description">{course.description}</p>}
                <div className="training-meta">
                  <span>{Number(course.lesson_count || 1)} masomo</span>
                  {course.duration && <><i>·</i><span>{course.duration}</span></>}
                </div>
                <div className="training-price-row">
                  <strong>{free ? "BURE" : "Inajumuishwa kwenye Lifetime"}</strong>
                  {!free && <span>Ufikiaji wa kozi</span>}
                </div>

                {enrollment?.status === "pending" && <p className="training-status pending">Ombi limetumwa · linasubiri uthibitisho wa Admin.</p>}
                {enrollment?.status === "rejected" && <p className="training-status rejected">Ombi limekataliwa. {enrollment.admin_note || ""}</p>}
                <div className="training-card-actions">
                  {unlocked ? <button className="training-action" onClick={() => course.content_type === "video" ? openVideo(course) : setExpanded(isExpanded ? "" : course.id)}>{course.content_type === "video" ? "Tazama video" : isExpanded ? "Funga somo" : free ? "Anza kujifunza" : "Fungua mafunzo"}</button> :
                    <button className="training-action" onClick={() => { if (!logged) { location.href = "/?account=login"; return; } setSelected(course); }}>{course.content_type === "video" && !logged ? "Ingia kutazama video" : enrollment?.status === "pending" ? "Maelekezo ya malipo" : enrollment?.status === "rejected" ? "Lipa / Tuma tena" : "Lipa na ufungue kozi"}</button>}
                </div>
                {isExpanded && unlocked && <div className="training-open-content">
                  {course.content_type === "video" ? (isMuxStream(course.video_url) ? <video className="training-video" src={course.video_url} controls playsInline preload="metadata" /> : <iframe className="training-video" src={videoEmbed(course.video_url)} title={course.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen />) :
                    course.content_type === "pdf" ? <div className="training-pdf-reader"><div className="training-article-content"><strong>{course.pdf_file_name || course.title}</strong><p>PDF itatumwa moja kwa moja kwenye barua pepe yako. Haitafunguka ndani ya tovuti.</p><button type="button" className="training-action" onClick={() => { setEmailCourse(course); setDeliveryEmail(""); setEmailMessage(""); }}>Tuma PDF kwa barua pepe</button></div></div> :
                    <div className="training-article-content">{course.body}</div>}
                </div>}
              </div>
            </article>;
          })}
          {!courses.length && <div className="training-empty"><strong>Hakuna mafunzo yaliyowekwa kwa sasa.</strong><br />Mafunzo yataonekana hapa baada ya Admin kuyaongeza na kuyachapisha.</div>}
        </section>}
    </div>

    {selected && <div className="training-modal" onClick={e => { if (e.target === e.currentTarget) setSelected(null); }}>
      <form onSubmit={submit} className="training-form">
        <button type="button" className="training-close" aria-label="Funga" onClick={() => setSelected(null)}>×</button>
        <span className="training-type">LUMBWA DIGITAL · MALIPO YA MAFUNZO</span>
        <h2>Lipia kifurushi cha Lifetime</h2><p>Ufikiaji wa mafunzo yote · TSh 10,000</p>
        <div className="training-payment-details">{[settings.instructions, settings.payment_details].filter(Boolean).join("\n\n") || "Maelekezo ya malipo bado hayajawekwa. Tafadhali wasiliana na Admin."}</div>
        <p className="training-payment-note">Baada ya kulipa, jaza taarifa hizi. Kozi itafunguliwa baada ya Admin kuthibitisha malipo.</p>
        {(["transaction_id", "payer_name", "payer_phone"] as const).map(key => <label key={key} className="training-field">{key === "transaction_id" ? "Transaction ID" : key === "payer_name" ? "Jina la aliyelipa" : "Namba aliyotumia kulipa"}<input required value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>)}
        <button disabled={busy} className="training-submit">{busy ? "Inatuma..." : "Nimelipa · Tuma uthibitisho"}</button>
      </form>
    </div>}
    {emailCourse && <div className="training-modal" role="dialog" aria-modal="true" aria-labelledby="trainingEmailTitle" onClick={e => { if (e.target === e.currentTarget && !emailBusy) setEmailCourse(null); }}>
      <form className="training-form" onSubmit={async e => {
        e.preventDefault(); if (!emailCourse || emailBusy) return;
        setEmailBusy(true); setEmailMessage("");
        try {
          const response = await fetch("/api/trainings/email", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ course_id: emailCourse.id, email: deliveryEmail }) });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || "Imeshindikana kutuma PDF.");
          setEmailMessage("PDF imetumwa kwenye " + deliveryEmail + ". Tafadhali angalia Inbox na Spam/Junk.");
        } catch (error: any) { setEmailMessage(error.message || "Imeshindikana kutuma PDF. Jaribu tena."); }
        finally { setEmailBusy(false); }
      }}>
        <button type="button" className="training-close" aria-label="Funga" disabled={emailBusy} onClick={() => setEmailCourse(null)}>×</button>
        <span className="training-type">LUMBWA DIGITAL · UTUMAJI WA PDF</span>
        <h2 id="trainingEmailTitle">Pokea PDF kwa barua pepe</h2>
        <p>{emailCourse.title}</p>
        <label className="training-field">Barua pepe yako<input type="email" required maxLength={254} autoComplete="email" placeholder="mfano@gmail.com" value={deliveryEmail} onChange={e => setDeliveryEmail(e.target.value)} /></label>
        {emailMessage && <p className="training-status" role="status">{emailMessage}</p>}
        <button disabled={emailBusy} className="training-submit">{emailBusy ? "Inatuma PDF..." : "Tuma PDF kwenye email"}</button>
      </form>
    </div>}
    {videoSelected && <div className="training-video-modal" role="dialog" aria-modal="true" aria-label={"Somo la video: " + videoSelected.title} onClick={e => { if (e.target === e.currentTarget) closeVideo(); }}>
      <section className="training-video-dialog">
        <header className="training-video-modal-head">
          <div><span className="training-type">MAFUNZO YA VIDEO · LUMBWA DIGITAL</span><h2>{videoSelected.title}</h2></div>
          <button type="button" className="training-close" aria-label="Funga video" onClick={closeVideo}>×</button>
        </header>
        {videoSelected.description && <p className="training-video-summary">{videoSelected.description}</p>}
        <div className="training-video-stage">
          {(!!videoSelected.mux_video || isMuxStream(videoSelected.video_url)) ? (playbackUrl && playbackUrl !== "authorized"
            ? <video className="training-video" src={playbackUrl} controls playsInline autoPlay preload="metadata" />
            : <p className="training-status" role="status">{videoBusy ? "Inafungua video salama..." : videoError || "Video haipatikani kwa sasa."}</p>) :
            playbackUrl === "authorized" ? <iframe className="training-video" src={videoEmbed(videoSelected.video_url) + (videoEmbed(videoSelected.video_url).includes("?") ? "&" : "?") + "autoplay=1"} title={videoSelected.title} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen /> : <p className="training-status" role="status">{videoBusy ? "Inathibitisha akaunti..." : videoError || "Video haipatikani kwa sasa."}</p> }
        </div>
        <div className="training-video-lessons">
          <h3>Masomo mengine ya video</h3>
          {courses.filter(item => item.content_type === "video").map(item => {
            const itemFree = Number(item.price) === 0;
            const itemUnlocked = logged && (itemFree || lifetimeAccess?.status === "approved");
            return <button type="button" key={item.id} className={"training-video-lesson" + (item.id === videoSelected.id ? " active" : "")} onClick={() => {
              if (itemUnlocked) openVideo(item);
              else { closeVideo(); if (!logged) location.href = "/?account=login"; else setSelected(item); }
            }}>
              <span className="training-video-play" aria-hidden="true">▶</span>
              <span><strong>{item.title}</strong><small>{itemFree ? (logged ? "Somo la bure" : "Ingia kutazama") : "TSh " + Number(item.price).toLocaleString("en-US") + (itemUnlocked ? " · Limefunguliwa" : " · Lipa kwanza")}</small></span>
              {!itemUnlocked && <span className="training-video-lock">LIPA</span>}
            </button>;
          })}
        </div>
      </section>
    </div>}
  </main>;
}
