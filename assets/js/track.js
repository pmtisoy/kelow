/* ==========================================================================
   KELO AI — conversion tracking
   Calls · emails · CTA clicks · scroll depth · outbound links
   Pushes to dataLayer and gtag when present. Never blocks navigation.
   ========================================================================== */
/* ---------- tracking layer: Meta Pixel + optional GA4 / GTM ----------
   Fill in GA4_ID or GTM_ID when you have them; empty means not loaded.
   Respects Global Privacy Control / Do Not Track, and ?kelo_preview (dashboard previews). */
(() => {
  "use strict";
  const CONFIG = {
    META_PIXEL_ID: "2212601096318987", // same pixel as the Kelo funnel landing page and the scorecard
    GA4_ID: "",                        // e.g. "G-XXXXXXXXXX"
    GTM_ID: ""                         // e.g. "GTM-XXXXXXX"
  };
  const params = new URLSearchParams(location.search);
  const optOut = !!(navigator.globalPrivacyControl || navigator.doNotTrack === "1") || params.has("kelo_preview");

  /* first-touch attribution: kept for the visit so every event can say where the visitor came from */
  const utm = {};
  try {
    ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"].forEach((k) => { if (params.get(k)) utm[k] = params.get(k); });
    if (Object.keys(utm).length) sessionStorage.setItem("kelo_utm", JSON.stringify(utm));
    Object.assign(utm, JSON.parse(sessionStorage.getItem("kelo_utm") || "{}"));
  } catch (e) {}
  window.keloUtm = utm;

  const dl = (window.dataLayer = window.dataLayer || []);
  if (optOut) return;

  if (CONFIG.META_PIXEL_ID && !window.fbq) {
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq("init", CONFIG.META_PIXEL_ID);
    window.fbq("track", "PageView");
  }
  if (CONFIG.GTM_ID) {
    dl.push({ "gtm.start": Date.now(), event: "gtm.js" });
    const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(CONFIG.GTM_ID);
    document.head.appendChild(s);
  } else if (CONFIG.GA4_ID) {
    const s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(CONFIG.GA4_ID);
    document.head.appendChild(s);
    window.gtag = window.gtag || function () { dl.push(arguments); };
    window.gtag("js", new Date());
    window.gtag("config", CONFIG.GA4_ID);
  }

  /* forward the site's own events (track.js and quiz.js push to dataLayer) to Meta as funnel events */
  const fb = (kind, name, data, id) => { try { if (window.fbq) window.fbq(kind, name, data || {}, id ? { eventID: id } : undefined); } catch (e) {} };
  const forward = (x) => {
    if (!x || typeof x !== "object" || !x.event) return;
    const id = x.quizId ? x.event + "-" + x.quizId : undefined;
    switch (x.event) {
      case "call_click": fb("track", "Contact", { method: "phone" }); break;
      case "email_click": fb("track", "Contact", { method: "email" }); break;
      case "quiz_start": fb("trackCustom", "QuizStart", {}, id); break;
      case "quiz_contact": fb("track", "Lead", { content_name: "site quiz" }, id); break;
      case "quiz_complete": fb("trackCustom", "QuizComplete", { score: x.score, constraint: x.constraint }, id); break;
      case "cta_click": if (/book|session|contact|call/i.test((x.label || "") + " " + (x.href || ""))) fb("trackCustom", "BookClick", { label: x.label }); break;
    }
  };
  const push = dl.push.bind(dl);
  dl.push = function () { for (let i = 0; i < arguments.length; i++) forward(arguments[i]); return push.apply(null, arguments); };
})();

(() => {
  "use strict";

  const track = (event, props) => {
    const payload = Object.assign({ event, page: location.pathname, ts: Date.now() }, window.keloUtm || {}, props || {});
    (window.dataLayer = window.dataLayer || []).push(payload);
    if (typeof window.gtag === "function") window.gtag("event", event, props || {});
  };

  window.keloTrack = track;

  const label = (el) => {
    const t = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60);
    return t || el.getAttribute("aria-label") || el.dataset.magnet || "unknown";
  };

  /* phone + email */
  document.addEventListener("click", (e) => {
    const tel = e.target.closest('a[href^="tel:"]');
    if (tel) {
      track("call_click", { number: tel.getAttribute("href").replace("tel:", ""), label: label(tel) });
      return;
    }
    const mail = e.target.closest('a[href^="mailto:"]');
    if (mail) {
      track("email_click", { label: label(mail) });
      return;
    }
    const ext = e.target.closest('a[href^="http"]');
    if (ext && !ext.href.includes(location.hostname)) {
      track("outbound_click", { url: ext.href, label: label(ext) });
      return;
    }
    const btn = e.target.closest(".btn, [data-magnet], .intro-door, .door");
    if (btn) {
      track("cta_click", { label: label(btn), href: btn.getAttribute("href") || "" });
    }
  }, { passive: true });

  /* scroll depth — once per threshold */
  const marks = [25, 50, 75, 100];
  const hit = new Set();
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const pct = h > 0 ? Math.round((window.scrollY / h) * 100) : 0;
      marks.forEach((m) => {
        if (pct >= m && !hit.has(m)) {
          hit.add(m);
          track("scroll_depth", { percent: m });
        }
      });
      ticking = false;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  /* time on page */
  let seconds = 0;
  setInterval(() => { seconds += 15; }, 15000);
  window.addEventListener("pagehide", () => {
    if (seconds >= 15) track("time_on_page", { seconds });
  });
})();