"use client";

export type ConversionEvent = "landing_view" | "signup_started" | "signup_submitted" | "login_success" | "onboarding_completed";
const consentKey = "evolut_analytics_consent_v1";
const idKey = "evolut_analytics_session_v1";

export function analyticsConsent(): "yes" | "no" | null {
  try {
    const value = localStorage.getItem(consentKey);
    return value === "yes" || value === "no" ? value : null;
  } catch { return null; }
}

export function setAnalyticsConsent(value: "yes" | "no") {
  try {
    localStorage.setItem(consentKey, value);
    if (value === "no") sessionStorage.removeItem(idKey);
    window.dispatchEvent(new Event("evolut-analytics-consent"));
  } catch { /* Storage may be unavailable. */ }
}

export function trackConversion(event: ConversionEvent) {
  if (analyticsConsent() !== "yes") return;
  try {
    let anonymousId = sessionStorage.getItem(idKey);
    if (!anonymousId) {
      anonymousId = crypto.randomUUID();
      sessionStorage.setItem(idKey, anonymousId);
    }
    void fetch("/api/analytics", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event, anonymousId }), keepalive: true,
    }).catch(() => {});
  } catch { /* Analytics must never block the app. */ }
}

export function trackLandingOnce() {
  if (analyticsConsent() !== "yes") return;
  try {
    if (sessionStorage.getItem("evolut_landing_tracked_v1")) return;
    sessionStorage.setItem("evolut_landing_tracked_v1", "1");
    trackConversion("landing_view");
  } catch { /* Storage may be unavailable. */ }
}

export function feedbackVisitorId() {
  const key = "evolut_feedback_session_v1";
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    sessionStorage.setItem(key, id);
  }
  return id;
}
