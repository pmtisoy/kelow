/* Kelo X Talk — phone tabs, savings calculator, rail state. */
(() => {
  "use strict";

  /* ---------- phone tabs ---------- */
  const tabs = [...document.querySelectorAll("[data-xt-tab]")];
  const views = [...document.querySelectorAll("[data-xt-view]")];
  const show = (name, focus) => {
    tabs.forEach((t) => {
      const on = t.dataset.xtTab === name;
      t.classList.toggle("on", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    views.forEach((v) => {
      const on = v.dataset.xtView === name;
      v.classList.toggle("on", on);
      v.setAttribute("aria-hidden", on ? "false" : "true");
    });
    if (window.keloTrack) window.keloTrack("xtalk_view", { view: name });
  };
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t.dataset.xtTab));
    t.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const next = (i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      show(tabs[next].dataset.xtTab, true);
    });
  });
  if (tabs.length) show((tabs.find((t) => t.classList.contains("on")) || tabs[0]).dataset.xtTab);

  /* ---------- savings calculator ---------- */
  const seats = document.getElementById("xt-seats");
  const phone = document.getElementById("xt-phone");
  const chat = document.getElementById("xt-chat");
  const video = document.getElementById("xt-video");
  const outMonthly = document.getElementById("xt-monthly");
  const outAnnual = document.getElementById("xt-annual");
  const outLicences = document.getElementById("xt-licences");
  const outSeats = document.getElementById("xt-seats-out");

  const money = (n) => "$" + Math.round(n).toLocaleString("en-CA");
  const clamp = (el, min, max) => {
    const n = Number(el.value) || 0;
    el.value = Math.max(min, Math.min(max, n));
    return Number(el.value);
  };

  const calc = () => {
    if (!seats) return;
    const s = clamp(seats, 1, 500);
    const p = clamp(phone, 0, 500);
    const c = clamp(chat, 0, 500);
    const v = clamp(video, 0, 500);
    const perSeat = p + c + v;
    const monthly = s * perSeat;
    const annual = monthly * 12;
    outMonthly.textContent = money(monthly);
    outAnnual.textContent = money(annual);
    outLicences.textContent = String(s * 3);
    outSeats.textContent = String(s);
  };
  [seats, phone, chat, video].forEach((el) => {
    if (!el) return;
    el.addEventListener("input", calc);
    el.addEventListener("change", calc);
  });
  calc();

  /* ---------- rail active state ---------- */
  const railLinks = [...document.querySelectorAll(".xt-rail a")];
  const sections = railLinks
    .map((a) => document.querySelector(a.getAttribute("href")))
    .filter(Boolean);
  if (railLinks.length && "IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        railLinks.forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + entry.target.id));
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });
    sections.forEach((s) => io.observe(s));
  }

  /* ---------- smooth anchor scroll with sticky nav offset ---------- */
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id === "#") return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    const y = el.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top: y, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  });
})();
