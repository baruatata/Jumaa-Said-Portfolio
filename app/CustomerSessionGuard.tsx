"use client";
import { useEffect } from "react";

const IDLE_LIMIT = 30 * 60 * 1000;
const ACTIVITY_KEY = "lumbwa_customer_last_activity";

export default function CustomerSessionGuard() {
  useEffect(() => {
    let lastPing = 0;
    let signedOut = false;
    const stored = Number(window.localStorage.getItem(ACTIVITY_KEY) || 0);
    let lastActivity = stored || Date.now();
    if (!stored) window.localStorage.setItem(ACTIVITY_KEY, String(lastActivity));

    const expire = async () => {
      if (signedOut) return;
      signedOut = true;
      try { await fetch("/api/customer/auth", { method: "DELETE", cache: "no-store" }); } catch {}
      window.dispatchEvent(new Event("customer-session-expired"));
    };

    const activity = () => {
      signedOut = false;
      const now = Date.now();
      lastActivity = now;
      window.localStorage.setItem(ACTIVITY_KEY, String(now));
      if (now - lastPing >= 60 * 1000) {
        lastPing = now;
        fetch("/api/customer/auth", { cache: "no-store" }).catch(() => {});
      }
    };

    const onStorage = (event: StorageEvent) => {
      if (event.key === ACTIVITY_KEY && event.newValue) {
        const nextActivity = Number(event.newValue) || 0;
        if (nextActivity > lastActivity) signedOut = false;
        lastActivity = Math.max(lastActivity, nextActivity);
      }
    };

    const timer = window.setInterval(() => {
      const sharedActivity = Number(window.localStorage.getItem(ACTIVITY_KEY) || 0);
      lastActivity = Math.max(lastActivity, sharedActivity);
      if (Date.now() - lastActivity >= IDLE_LIMIT) void expire();
    }, 15000);

    const events = ["pointerdown", "keydown", "touchstart", "scroll", "mousemove"];
    events.forEach(name => window.addEventListener(name, activity, { passive: true }));
    window.addEventListener("storage", onStorage);
    if (Date.now() - lastActivity >= IDLE_LIMIT) void expire();

    return () => {
      window.clearInterval(timer);
      events.forEach(name => window.removeEventListener(name, activity));
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}