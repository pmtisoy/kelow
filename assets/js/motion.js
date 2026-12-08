/* ==========================================================================
   KELO AI — motion engine
   Word-mask headings · spotlight · kinetic hero · pinned journey
   ========================================================================== */
(() => {
  "use strict";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const fine = window.matchMedia("(pointer: fine)");
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Split headings into masked words ---------- */
  const splitMask = (el) => {
    if (el.dataset.masked) return;
    el.dataset.masked = "1";
    el.classList.add("mask");
    const walk = (node, out) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part.trim()) { out.push(document.createTextNode(part)); }
            else {
              const w = document.createElement("span");
              w.className = "w";
              const i = document.createElement("i");
              i.textContent = part;
              w.appendChild(i);
              out.push(w);
            }
          });
        } else if (n.nodeType === 1) {
          if (n.tagName === "BR") { out.push(n.cloneNode()); return; }
          const clone = n.cloneNode(false);
          const inner = [];
          walk(n, inner);
          inner.forEach((c) => clone.appendChild(c));
          out.push(clone);
        }
      });
    };
    const frag = document.createDocumentFragment();
    const out = [];
    walk(el, out);
    out.forEach((n) => frag.appendChild(n));
    el.textContent = "";
    el.appendChild(frag);
    $$(".w", el).forEach((w, i) => { w.style.setProperty("--i", i); });
  };

  const masks = () => {
    if (reduced.matches) return;
    const targets = $$(".mask-target");
    targets.forEach(splitMask);
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("on"); io.unobserve(en.target); }
      });
    }, { threshold: 0.25 });
    targets.forEach((el) => io.observe(el));
  };

  /* ---------- Cursor spotlight on cards ---------- */
  const spotlight = () => {
    if (!fine.matches || reduced.matches) return;
    $$(".spot").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", ((e.clientX - r.left) / r.width) * 100 + "%");
        el.style.setProperty("--my", ((e.clientY - r.top) / r.height) * 100 + "%");
        el.classList.add("lit-spot");
      });
      el.addEventListener("pointerleave", () => el.classList.remove("lit-spot"));
    });
  };

  /* ---------- Kinetic hero ---------- */
  const kinetic = () => {
    const hero = $(".hero");
    const stage = $("#hero-stage");
    const copy = $(".hero-copy");
    if (!hero || !stage || !copy || reduced.matches) return;
    let ticking = false;
    const update = () => {
      const h = hero.offsetHeight || 1;
      const p = Math.min(1, Math.max(0, window.scrollY / h));
      stage.style.transform = "translateY(" + p * -34 + "px) scale(" + (1 + p * 0.05) + ")";
      copy.style.opacity = String(1 - Math.min(1, p * 1.55));
      copy.style.transform = "translateY(" + p * -48 + "px)";
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  };

  /* ---------- Pinned journey ---------- */
  const pinned = () => {
    const pin = $("#journey");
    if (!pin) return;
    const cards = $$(".pin-card", pin);
    const steps = $$(".pin-rail button", pin);
    const bar = $(".pin-progress i", pin);
    const num = $(".step-num", pin);
    if (!cards.length) return;

    const setStep = (i) => {
      cards.forEach((c, j) => c.classList.toggle("on", j === i));
      steps.forEach((s, j) => {
        s.classList.toggle("on", j === i);
        s.setAttribute("aria-current", j === i ? "true" : "false");
      });
      if (num) num.textContent = "STEP 0" + (i + 1) + " / 0" + cards.length;
    };

    steps.forEach((s, i) => s.addEventListener("click", () => {
      const stage = pin.querySelector(".pin-stage");
      const top = pin.offsetTop + (i / cards.length) * (pin.offsetHeight - window.innerHeight);
      window.scrollTo({ top, behavior: reduced.matches ? "auto" : "smooth" });
    }));

    if (reduced.matches) { setStep(0); return; }

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const rect = pin.getBoundingClientRect();
        const total = pin.offsetHeight - window.innerHeight;
        const progress = Math.min(1, Math.max(0, -rect.top / (total || 1)));
        const idx = Math.min(cards.length - 1, Math.floor(progress * cards.length));
        setStep(idx);
        if (bar) bar.style.transform = "scaleX(" + progress + ")";
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  };

  const boot = () => { masks(); spotlight(); kinetic(); pinned(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();