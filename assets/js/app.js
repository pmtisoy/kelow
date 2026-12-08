/* ==========================================================================
   KELO AI — interaction layer
   Preloader · smooth scroll · cursor · header · clocks · counters · reveals
   Window charts · hero parallax · SOC feed · ROI model · magnets · form
   ========================================================================== */
(() => {
  "use strict";

  const doc = document.documentElement;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const finePointer = window.matchMedia("(pointer: fine)");
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];

  /* ---------- Smooth scroll ---------- */
  const initScroll = () => {
    if (reduced.matches || !window.Lenis) return null;
    const lenis = new window.Lenis({ duration: 1.05, wheelMultiplier: 0.95, touchMultiplier: 1.4, anchors: true });
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    return lenis;
  };

  /* ---------- Preloader ---------- */
  const preloader = () => {
    const el = $("#preloader");
    if (!el) return;
    if (reduced.matches || sessionStorage.getItem("kelo-booted")) {
      el.remove();
      document.body.classList.add("booted");
      return;
    }
    sessionStorage.setItem("kelo-booted", "1");
    const lines = $$(".preloader-lines div", el);
    const bar = $(".preloader-bar i", el);
    const pct = $(".preloader-pct", el);
    let p = 0, li = 0;
    lines[li] && lines[li].classList.add("on");
    const tick = setInterval(() => {
      p = Math.min(100, p + Math.random() * 24 + 10);
      if (pct) pct.textContent = Math.round(p).toString().padStart(3, "0") + "%";
      if (bar) bar.style.transform = "scaleX(" + (p / 100) + ")";
      const target = Math.floor((p / 100) * lines.length);
      while (li < target && lines[li]) { li++; lines[li] && lines[li].classList.add("on"); }
      if (p === 100) {
        clearInterval(tick);
        const exit = $(".preloader-exit");
        el.style.transition = "opacity .45s cubic-bezier(.22,1,.36,1)";
        el.style.opacity = "0";
        setTimeout(() => {
          el.remove();
          if (exit) {
            exit.style.transition = "transform .7s cubic-bezier(.65,0,.35,1)";
            exit.style.transform = "scaleY(0)";
          }
          document.body.classList.add("booted");
          setTimeout(() => exit && exit.remove(), 760);
        }, 420);
      }
    }, 120);
  };

  /* ---------- Header ---------- */
  const header = () => {
    const el = $("#site-header");
    if (!el) return;
    let last = 0, ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const y = window.scrollY;
        const hero = document.querySelector(".hero");
        const heroH = hero ? hero.offsetHeight : 0;
        el.classList.toggle("scrolled", y > 30);
        el.classList.toggle("on-dark", !!hero && y < heroH - 140);
        el.classList.toggle("hidden", y > 340 && y > last && !$("#menu-drawer")?.classList.contains("open"));
        last = y;
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  };

  /* ---------- Cursor ---------- */
  const cursor = () => {
    if (!finePointer.matches || reduced.matches) return;
    doc.classList.add("cursor-on");
    const dot = document.createElement("div");
    const ring = document.createElement("div");
    dot.className = "cursor-dot";
    ring.className = "cursor-ring";
    document.body.append(dot, ring);
    let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y, shown = false;
    addEventListener("pointermove", (e) => {
      if (!shown) { dot.style.opacity = 1; ring.style.opacity = 1; shown = true; }
      x = e.clientX; y = e.clientY;
      dot.style.transform = "translate(" + x + "px," + y + "px)";
    }, { passive: true });
    addEventListener("pointerleave", () => { dot.style.opacity = 0; ring.style.opacity = 0; shown = false; });
    const loop = () => {
      rx += (x - rx) * 0.16;
      ry += (y - ry) * 0.16;
      ring.style.transform = "translate(" + rx + "px," + ry + "px)";
      requestAnimationFrame(loop);
    };
    loop();
    const hot = "a, button, [role='button'], summary, input, textarea, .win-btn, .win-navitem, .os-tab";
    document.addEventListener("pointerover", (e) => { if (e.target.closest(hot)) ring.classList.add("hot"); });
    document.addEventListener("pointerout", (e) => { if (e.target.closest(hot)) ring.classList.remove("hot"); });
  };

  /* ---------- Clocks ---------- */
  const clocks = () => {
    const els = $$("[data-clock]");
    if (!els.length) return;
    const fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/Vancouver", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false
    });
    const tick = () => els.forEach((el) => { el.textContent = fmt.format(new Date()); });
    tick();
    setInterval(tick, 1000);
  };

  /* ---------- Counters ---------- */
  const counters = () => {
    const els = $$("[data-count-to]");
    if (!els.length) return;
    const paint = (el, val) => { el.textContent = Math.round(val).toLocaleString("en-CA"); };
    if (reduced.matches) {
      els.forEach((el) => paint(el, parseFloat(el.dataset.countTo)));
      return;
    }
    const run = (el) => {
      const to = parseFloat(el.dataset.countTo);
      const t0 = performance.now();
      const step = (t) => {
        const k = Math.min(1, (t - t0) / 1100);
        paint(el, to * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { run(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    els.forEach((el) => io.observe(el));
  };

  /* ---------- Reveals + chart lighting ---------- */
  const reveals = () => {
    if (reduced.matches) {
      $$(".io").forEach((el) => el.classList.add("on"));
      $$(".win").forEach((el) => el.classList.add("lit"));
      return;
    }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("on"); io.unobserve(en.target); }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -5% 0px" });
    $$(".io").forEach((el) => io.observe(el));

    const winIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("lit"); winIO.unobserve(en.target); }
      });
    }, { threshold: 0.28 });
    $$(".win").forEach((el) => winIO.observe(el));

    const barIO = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("on"); barIO.unobserve(en.target); }
      });
    }, { threshold: 0.5 });
    $$(".bars, .bar-row").forEach((el) => barIO.observe(el));
  };

  /* ---------- Hero intro + parallax ---------- */
  const hero = () => {
    const stage = $("#hero-stage");
    if (!stage) return;
    const win = $(".hero-win", stage);
    if (!win) return;

    const light = () => setTimeout(() => stage.classList.add("lit"), 300);
    if (!$("#preloader") || document.body.classList.contains("booted")) light();
    else {
      const obs = new MutationObserver((m) => {
        if ([...m].some((r) => r.attributeName === "class") && document.body.classList.contains("booted")) {
          light(); obs.disconnect();
        }
      });
      obs.observe(document.body, { attributes: true, attributeFilter: ["class"] });
    }

    if (!finePointer.matches || reduced.matches) return;
    const wrap = stage.parentElement;
    wrap.addEventListener("pointermove", (e) => {
      const r = wrap.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;
      const ny = (e.clientY - r.top) / r.height - 0.5;
      win.style.transform =
        "rotateY(" + (-5 + nx * -7) + "deg) rotateX(" + (2 + ny * -5) + "deg) translateZ(0)";
    });
    wrap.addEventListener("pointerleave", () => {
      win.style.transform = "rotateY(-11deg) rotateX(5deg)";
    });
  };

  /* ---------- SOC feed ---------- */
  const socFeed = () => {
    const boxes = $$(".soc-log.feed");
    if (!boxes.length) return;
    const events = [
      ["ok", "perimeter scan complete · 0 anomalies", "SCAN"],
      ["ok", "mfa challenge verified · operator 04", "AUTH"],
      ["b", "auth attempt blocked · 91.245.x.x", "BLOCK"],
      ["ok", "patch applied · fleet 6/6 nodes", "PATCH"],
      ["w", "new device on vlan-12 · quarantined", "ALERT"],
      ["ok", "air-gap integrity verified · vault-01", "VAULT"],
      ["ok", "backup snapshot sealed · offsite", "BACKUP"],
      ["b", "exfil pattern blocked · sensor-07", "BLOCK"]
    ];
    const stamp = () => {
      const d = new Date();
      return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
    };
    let i = 0;
    const push = () => {
      const [kind, text, tag] = events[i % events.length];
      boxes.forEach((box) => {
        const row = document.createElement("div");
        row.className = "f";
        row.innerHTML =
          '<span class="t">' + stamp() + '</span>' +
          '<span class="s ' + kind + '">' + text + '</span>' +
          '<span class="tag2">' + tag + '</span>';
        box.prepend(row);
        while (box.children.length > 4) box.lastElementChild.remove();
      });
      i++;
    };
    if (reduced.matches) { for (let k = 0; k < 4; k++) push(); return; }
    push();
    setInterval(() => { if (document.visibilityState === "visible") push(); }, 2500);
  };

  /* ---------- ROI model ---------- */
  const roi = () => {
    const form = $("#calc");
    if (!form) return;
    const inputs = $$("input[data-calc]", form);
    if (!inputs.length) return;
    const el = (id) => document.getElementById(id);
    const money = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 });

    const paintPct = (input) => {
      const min = +input.min, max = +input.max;
      const pct = ((+input.value - min) / (max - min)) * 100;
      input.style.setProperty("--pct", pct + "%");
    };

    const update = () => {
      const v = {};
      inputs.forEach((i) => { v[i.dataset.calc] = +i.value; paintPct(i); });

      el("o-missed").textContent = v.missed;
      el("o-value").textContent = money.format(v.value);
      el("o-close").textContent = v.close + "%";
      el("o-recover").textContent = v.recover + "%";

      const calls = v.missed * 4.33;
      const recovered = calls * (v.recover / 100);
      const jobs = recovered * (v.close / 100);
      const month = jobs * v.value;
      const year = month * 12;

      el("r-calls").textContent = Math.round(calls).toLocaleString("en-CA");
      el("r-recov").textContent = Math.round(recovered).toLocaleString("en-CA");
      el("r-jobs").textContent = Math.round(jobs).toLocaleString("en-CA");
      el("r-month").textContent = money.format(month);
      el("r-month2").textContent = money.format(month);
      el("r-year").textContent = money.format(year);

      const max = Math.max(month, 1);
      $$("#r-bars i").forEach((bar, idx) => {
        const share = (idx + 1) / 12;
        bar.style.height = Math.max(4, (share * 100)) + "%";
        bar.style.opacity = String(0.35 + share * 0.65);
      });
    };

    inputs.forEach((i) => i.addEventListener("input", update));
    update();
  };

  /* ---------- Magnets ---------- */
  const magnets = () => {
    if (!finePointer.matches || reduced.matches) return;
    $$("[data-magnet]").forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = "translate(" + dx / 14 + "px," + dy / 14 + "px)";
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  };

  /* ---------- Mobile menu ---------- */
  const menu = () => {
    const btn = $("#nav-toggle"), drawer = $("#menu-drawer");
    if (!btn || !drawer) return;
    const close = $("#menu-close");
    drawer.inert = true;
    const set = (open) => {
      drawer.inert = !open;
      drawer.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      document.body.style.overflow = open ? "hidden" : "";
      btn.setAttribute("aria-expanded", String(open));
      if (open) close?.focus();
    };
    drawer.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const items = [...drawer.querySelectorAll('a[href], button:not([disabled])')];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    btn.addEventListener("click", () => set(!drawer.classList.contains("open")));
    close && close.addEventListener("click", () => { set(false); btn.focus(); });
    $$("a", drawer).forEach((a) => a.addEventListener("click", () => set(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape") { set(false); btn.focus(); } });
  };

  /* ---------- Contact form ---------- */
  const form = () => {
    const f = $("#lead-form");
    if (!f) return;
    const ENDPOINT = f.dataset.endpoint || "";
    const required = $$("[data-required]", f);
    let pendingEnquiry = null;
    let pendingSignature = "";
    const interest = new URLSearchParams(location.search).get("interest");
    const interests = { crm: "I'd like to discuss a CRM for my business.", automation: "I'd like to discuss connecting and automating my business tools.", software: "I'd like to discuss custom software for my business.", "front-desk": "I'd like to discuss an AI front desk for my business.", "x-talk": "I'd like to discuss X Talk for my team.", defence: "I'd like to request a defence capability brief." };
    const messageInput = f.querySelector('[name="slowing"]');
    if (messageInput && !messageInput.value && Object.hasOwn(interests, interest)) messageInput.value = interests[interest];
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (f.querySelector(".hp input")?.value) return;
      let ok = true;
      required.forEach((inp) => {
        const field = inp.closest(".field");
        const bad = !inp.value.trim() || (inp.type === "email" && !inp.validity.valid);
        field.classList.toggle("invalid", bad);
        inp.setAttribute("aria-invalid", String(bad));
        if (bad) ok = false;
      });
      if (!ok) { f.querySelector(".field.invalid input, .field.invalid textarea")?.focus(); return; }
      const btn = $("button[type='submit']", f);
      if (btn.disabled) return;
      f.querySelector(".enquiry-status")?.remove();
      btn.disabled = true;
      btn.textContent = "Sending…";
      const data = Object.fromEntries(new FormData(f).entries());
      try {
        if (ENDPOINT) {
          const signature = JSON.stringify(data);
          if (!pendingEnquiry || signature !== pendingSignature) {
            pendingSignature = signature;
            pendingEnquiry = {
              source: "kelo-business-systems-scorecard", event: "complete",
              lead_uid: "c_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
              submitted_at: new Date().toISOString(),
              industry: { slug: "site-contact", picked: "Business (kelo-ai.com contact form)" },
              utm: window.keloUtm || {}, page: location.href,
              lead: { first_name: data.name || "", email: data.email || "", phone: data.phone || "", company: data.business || "", message: data.slowing ? "Slowing down: " + data.slowing : "" },
              problem: data.slowing || "", overall: null, band: "Contact form", fix_first: "", scores: {}, answers: [],
              summary: `NEW | ${data.name || ""} ${data.phone || ""} | ${data.business || ""} | site contact form | ${(data.slowing || "").slice(0, 90)}`
            };
            pendingEnquiry.website = data.website || "";
          }
          const receipt = await window.keloSubmitEnquiry(pendingEnquiry);
          const success = $("#form-success");
          let receiptNote = success.querySelector('[data-receipt]');
          if (!receiptNote) { receiptNote = document.createElement('p'); receiptNote.dataset.receipt = ''; receiptNote.className = 'small muted'; success.append(receiptNote); }
          receiptNote.textContent = 'Enquiry reference: ' + receipt.id;
          pendingEnquiry = null;
        } else {
          throw new Error("Online enquiries are not connected yet.");
        }
        f.style.display = "none";
        $("#form-success").classList.add("on");
        $("#form-success").tabIndex = -1;
        $("#form-success").focus();
      } catch (err) {
        btn.disabled = false;
        btn.textContent = "Send it — we reply personally";
        const note = document.createElement("p");
        note.className = "enquiry-status";
        note.setAttribute("role", "alert");
        note.tabIndex = -1;
        note.textContent = err.name === "TimeoutError"
          ? "Delivery timed out. We could not confirm receipt. Please contact us directly before sending again."
          : err.message;
        f.append(note);
        note.focus();
      }
    });
    required.forEach((inp) => inp.addEventListener("input", () => { inp.closest(".field").classList.remove("invalid"); inp.removeAttribute("aria-invalid"); }));
  };

  /* ---------- 3D logo extrusion ---------- */
  const logo3d = () => {
    if (reduced.matches) return;
    document.querySelectorAll(".logo3d[data-side]").forEach((el) => {
      const face = el.querySelector(".logo-face");
      const side = el.dataset.side;
      const step = parseFloat(el.dataset.depth || "1");
      const layers = 20;
      for (let i = layers; i >= 1; i--) {
        const img = document.createElement("img");
        img.src = side;
        img.className = "logo-side";
        img.alt = "";
        img.setAttribute("aria-hidden", "true");
        img.style.transform = "translateZ(" + (-i * step).toFixed(2) + "px)";
        img.style.opacity = String(0.55 + (1 - i / layers) * 0.45);
        el.insertBefore(img, face);
      }
    });
  };

  /* ---------- Lock the tagline to the wordmark width ---------- */
  const fitBrandTag = () => {
    document.querySelectorAll(".brand-lockup").forEach((lock) => {
      const face = lock.querySelector(".logo-face");
      const tag = lock.querySelector(".brand-tag");
      if (!face || !tag) return;

      const target = face.offsetWidth;
      if (!target) return;

      const base = 7.4;
      tag.style.width = "auto";
      tag.style.letterSpacing = "0px";
      tag.style.fontSize = base + "px";

      let natural = tag.scrollWidth;
      if (natural > target) {
        const scaled = Math.max(4, base * (target / natural));
        tag.style.fontSize = scaled + "px";
        natural = tag.scrollWidth;
      }

      const chars = Math.max(1, tag.textContent.trim().length);
      const extra = (target - natural) / chars;

      tag.style.width = target + "px";
      tag.style.letterSpacing = Math.max(0, extra).toFixed(3) + "px";
    });
  };

  /* ---------- Path memory (business / defence) ---------- */
  const pathMemory = () => {
    const get = () => {
      const m = document.cookie.match(/(?:^|; )kelo_path=([^;]+)/);
      return m ? decodeURIComponent(m[1]) : "";
    };
    const set = (v) => {
      document.cookie = "kelo_path=" + encodeURIComponent(v) + ";path=/;max-age=" + (60 * 60 * 24 * 90) + ";SameSite=Lax";
    };

    const paint = () => {
      const v = get();
      document.querySelectorAll("[data-door]").forEach((d) => {
        d.classList.toggle("on", d.dataset.door === v);
      });
      document.querySelectorAll("[data-switch]").forEach((a) => {
        a.classList.toggle("on", a.dataset.switch === v);
      });
      document.body.dataset.path = v;
    };

    document.querySelectorAll("[data-door]").forEach((d) => {
      d.addEventListener("click", () => set(d.dataset.door));
    });

    paint();
  };

  /* ---------- Ten systems wheel + detail ---------- */
  const systemsWheel = () => {
    const segs = $$(".sys-seg");
    const picks = $$(".sys-pick");
    const panel = $("[data-sys-detail]");
    if (!segs.length || !panel) return;

    const SYSTEMS = [
      {
        title: "Lead Generation",
        short: "lead gen",
        tag: "Growth",
        sub: "The system that makes the phone ring — your site, local search, ads and the tracking that shows what actually worked.",
        symptoms: [
          "Some weeks are full, others are silent.",
          "You can't tell which channel produced the last job.",
          "The website looks fine but doesn't sell."
        ],
        build: [
          "Conversion-first site and landing pages",
          "Local SEO, AEO and Google Business Profile",
          "Call tracking and lead-source routing"
        ],
        cost: "You're paying to look busy online, not to predict where the next job comes from.",
        href: "/services#seo-aeo-geo-kelowna",
        label: "See the growth build"
      },
      {
        title: "Front Desk & Speed To Lead",
        short: "front desk",
        tag: "Revenue leak",
        sub: "Every call, text and form answered in seconds — qualified and booked before it cools.",
        symptoms: [
          "Calls roll to voicemail at lunch, after hours or mid-job.",
          "The phone rings out while your team is on site.",
          "New leads wait until someone checks the inbox."
        ],
        build: [
          "24/7 AI front desk with AI disclosure and human escalation",
          "Missed-call text-back and instant booking",
          "Call summaries and lead routing into the CRM"
        ],
        cost: "A missed call isn't a missed call. It's a job someone else books while you're working.",
        href: "/front-desk",
        label: "Open the live front desk"
      },
      {
        title: "Follow-Up & CRM",
        short: "crm",
        tag: "Revenue leak",
        sub: "Every lead captured with its source, then followed until it books or opts out.",
        symptoms: [
          "Quotes go quiet and nobody follows up.",
          "Leads live in texts, inboxes and notebooks.",
          "You can't answer where last month's work came from."
        ],
        build: [
          "Kelo CRM with pipeline and lead source",
          "Automated follow-up and reminders",
          "Call, text and quote history in one record"
        ],
        cost: "You already paid to generate the lead. Letting it cool is paying twice.",
        href: "/services#crm-for-contractors",
        label: "See the CRM build"
      },
      {
        title: "Estimates & Quotes",
        short: "estimating",
        tag: "Revenue leak",
        sub: "Measurements in, a priced quote out — checked for margin and ready for review.",
        symptoms: [
          "Quotes take days because they wait on you.",
          "Two people price the same job differently.",
          "You don't know which quotes you win or why you lose."
        ],
        build: [
          "AI estimating from measurements and photos",
          "Margin guardrails and approval flow",
          "Quote templates matched to your services"
        ],
        cost: "Slow quotes lose to the company that answered first — even when your work is better.",
        href: "/services#ai-estimating-software",
        label: "See AI estimating"
      },
      {
        title: "Scheduling & Dispatch",
        short: "dispatch",
        tag: "Time leak",
        sub: "Real capacity, booked online, dispatched to the right crew — with the customer told.",
        symptoms: [
          "Double bookings and phone tag every morning.",
          "The schedule lives on paper or in one person's head.",
          "No-shows because nobody confirmed."
        ],
        build: [
          "Online booking tied to real capacity",
          "Dispatch board with crew and job status",
          "Automatic confirmations and reminders"
        ],
        cost: "Chaos shows up as overtime, idle crews and customers who don't come back.",
        href: "/services#business-automation-kelowna",
        label: "See operations builds"
      },
      {
        title: "Invoicing & Payments",
        short: "invoicing",
        tag: "Cash flow",
        sub: "Job complete, invoice out, payment link sent, reminders handled — without chasing.",
        symptoms: [
          "Invoices go out late because the office is behind.",
          "You're chasing payment on work you finished weeks ago.",
          "Extras and change orders never get billed."
        ],
        build: [
          "Invoice and deposit automation",
          "Pay links, reminders and reconciliation",
          "Change-order capture on site"
        ],
        cost: "Work you've done but haven't billed is a loan you gave for free.",
        href: "/services#business-automation-kelowna",
        label: "See invoicing builds"
      },
      {
        title: "Numbers & Operations",
        short: "numbers",
        tag: "Visibility",
        sub: "One owner view of revenue, margin, pipeline, jobs and the exceptions that need you.",
        symptoms: [
          "You can't see margin by job type.",
          "Month-end is a scramble of spreadsheets.",
          "The numbers in two systems don't agree."
        ],
        build: [
          "Kelo OS owner dashboard",
          "Custom apps and integrations",
          "Alerts when a job, quote or invoice goes off track"
        ],
        cost: "You're flying on feel. Problems show up after they've already cost you.",
        href: "/#solutions",
        label: "See Kelo OS"
      },
      {
        title: "Reviews & Repeat Business",
        short: "reviews",
        tag: "Growth",
        sub: "Ask at the right moment, route happy customers to public reviews, bring past customers back.",
        symptoms: [
          "Great work, but very few public reviews.",
          "Past customers only come back when they remember you.",
          "Referrals happen, but nobody tracks them."
        ],
        build: [
          "Review requests timed to job completion",
          "Referral tracking and thank-you flow",
          "Reactivation campaigns for past customers"
        ],
        cost: "Your happiest customers are your best salespeople — and right now they're silent.",
        href: "/services#seo-aeo-geo-kelowna",
        label: "See the reputation build"
      },
      {
        title: "Cybersecurity & Data",
        short: "security",
        tag: "Risk",
        sub: "Access control, monitoring, tested backups and a named human when something happens.",
        symptoms: [
          "Passwords are shared or saved in browsers.",
          "Nobody has tested a restore from backup.",
          "Staff paste client data into public AI tools."
        ],
        build: [
          "MFA, access control and endpoint monitoring",
          "Tested backups and recovery plan",
          "Private AI and data-handling policy"
        ],
        cost: "One incident can undo years — and the ransom is usually the cheap part.",
        href: "/services#secure-ai-regulated-industries",
        label: "See managed security"
      },
      {
        title: "Hiring & AI Recruiting",
        short: "hiring",
        tag: "Capacity",
        sub: "Job posts, screening, scheduling and onboarding — so hiring doesn't stop the business.",
        symptoms: [
          "A role sits open for months.",
          "You interview everyone because nobody screens first.",
          "New hires take too long to become productive."
        ],
        build: [
          "AI recruiter for screening and scheduling",
          "Scorecards and structured interviews",
          "Onboarding checklists and training paths"
        ],
        cost: "A vacancy is lost capacity. A bad hire makes you pay for it twice.",
        href: "/services#business-automation-kelowna",
        label: "See hiring builds"
      }
    ];

    const coreN = $("[data-sys-core-n]");
    const coreL = $("[data-sys-core-l]");
    const fields = {
      k: $("[data-sys-k]"),
      tag: $("[data-sys-tag]"),
      title: $("[data-sys-title]"),
      sub: $("[data-sys-sub]"),
      symptoms: $("[data-sys-symptoms]"),
      build: $("[data-sys-build]"),
      cost: $("[data-sys-cost]"),
      link: $("[data-sys-link]"),
      label: $("[data-sys-link-label]"),
      live: $("[data-sys-live]")
    };

    const fillList = (node, items) => {
      if (!node) return;
      node.replaceChildren(...items.map((text) => {
        const li = document.createElement("li");
        li.textContent = text;
        return li;
      }));
    };

    let current = -1;
    const set = (i, announce = true) => {
      if (i < 0 || i >= SYSTEMS.length || i === current) return;
      current = i;
      const s = SYSTEMS[i];
      segs.forEach((seg, j) => {
        seg.classList.toggle("on", j === i);
        seg.setAttribute("aria-pressed", j === i ? "true" : "false");
      });
      picks.forEach((pick, j) => {
        pick.classList.toggle("on", j === i);
        pick.setAttribute("aria-pressed", j === i ? "true" : "false");
      });
      if (coreN) coreN.textContent = String(i + 1).padStart(2, "0");
      if (coreL) coreL.textContent = s.short;
      if (fields.k) fields.k.textContent = `System ${String(i + 1).padStart(2, "0")} / 10`;
      if (fields.tag) fields.tag.textContent = s.tag;
      if (fields.title) fields.title.textContent = s.title;
      if (fields.sub) fields.sub.textContent = s.sub;
      if (fields.cost) fields.cost.textContent = s.cost;
      if (fields.link) fields.link.setAttribute("href", s.href);
      if (fields.label) fields.label.textContent = s.label;
      if (announce && fields.live) fields.live.textContent = `Showing system ${i + 1} of 10: ${s.title}`;
      fillList(fields.symptoms, s.symptoms);
      fillList(fields.build, s.build);
      panel.classList.remove("is-in");
      void panel.offsetWidth;
      panel.classList.add("is-in");
    };

    const move = (i, dir) => {
      const next = (i + dir + SYSTEMS.length) % SYSTEMS.length;
      set(next);
      segs[next]?.focus({ preventScroll: true });
    };

    segs.forEach((seg, i) => {
      seg.setAttribute("aria-pressed", i === current ? "true" : "false");
      seg.addEventListener("click", () => set(i));
      seg.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          set(i);
        } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
          e.preventDefault();
          move(i, 1);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
          e.preventDefault();
          move(i, -1);
        } else if (e.key === "Home") {
          e.preventDefault();
          set(0);
        } else if (e.key === "End") {
          e.preventDefault();
          set(SYSTEMS.length - 1);
        }
      });
    });

    picks.forEach((pick, i) => {
      pick.addEventListener("click", () => set(i));
    });

    set(1, false);
  };

  /* ---------- Defensive AI feed ---------- */
  const defenseFeed = () => {
    const box = $("[data-defense-feed]");
    if (!box) return;
    const script = [
      ["det", "impossible travel · new country", "DETECT"],
      ["act", "session revoked · user notified", "ACTION"],
      ["det", "41 failed logins · single IP", "DETECT"],
      ["act", "route blocked · rate limit applied", "ACTION"],
      ["det", "new device on vlan-12", "DETECT"],
      ["act", "host isolated · owner asked", "ACTION"],
      ["det", "mass file access · 2,341 files", "DETECT"],
      ["act", "process killed · host quarantined", "ACTION"],
      ["det", "phishing link click", "DETECT"],
      ["act", "credential reset forced · MFA re-enrolled", "ACTION"],
      ["det", "backup tamper attempt", "DETECT"],
      ["act", "snapshot locked · restore verified", "ACTION"],
    ];
    let i = 0;
    const stamp = (offset) => {
      const d = new Date(Date.now() - offset * 1000);
      return [d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => String(n).padStart(2, "0")).join(":");
    };
    const push = () => {
      const [kind, text, tag] = script[i % script.length];
      const row = document.createElement("div");
      row.className = "drow " + kind;
      row.innerHTML = '<span class="t">' + stamp((script.length - i) * 7) + '</span>' +
        '<span class="m">' + text + '</span>' +
        '<span class="tag">' + tag + '</span>';
      box.appendChild(row);
      while (box.children.length > 5) box.firstElementChild.remove();
      i++;
    };
    for (let k = 0; k < 5; k++) push();
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) setInterval(() => { if (document.visibilityState === "visible") push(); }, 2600);
  };

  /* ---------- Solutions showcase ---------- */
  const solutionsShowcase = () => {
    const root = $("[data-showcase]");
    if (!root) return;
    const tabs = $$(".show-tab", root);
    const imgs = $$(".show-frame img", root);
    const panel = $("#show-panel", root);
    const count = $("[data-show-count]", root);
    const cap = $("[data-show-cap]", root);
    if (!tabs.length || tabs.length !== imgs.length) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

    /* Solutions stay blurred until the business scorecard is complete. */
    const lock = $("[data-show-lock]", root);
    const quizDone = () => {
      try {
        const saved = JSON.parse(localStorage.getItem("kelo_quiz_v2_business") || "null");
        return !!(saved && saved.completed);
      } catch (e) { return false; }
    };
    const unlock = () => {
      if (!root.classList.contains("is-locked")) return;
      root.classList.remove("is-locked");
      root.classList.add("is-unlocked");
      if (lock) {
        lock.setAttribute("aria-hidden", "true");
        lock.querySelectorAll("a,button").forEach((el) => el.setAttribute("tabindex", "-1"));
      }
    };
    if (quizDone()) unlock();
    window.addEventListener("kelo:quiz-complete", (e) => {
      if (!e.detail || e.detail.mode !== "defence") unlock();
    });
    window.addEventListener("storage", (e) => {
      if (e.key === "kelo_quiz_v2_business" && quizDone()) unlock();
    });

    let i = 0;
    let timer = null;
    let paused = false;

    const paint = (n, announce) => {
      i = (n + tabs.length) % tabs.length;
      tabs.forEach((t, j) => {
        t.classList.remove("on");
        t.setAttribute("aria-selected", j === i ? "true" : "false");
        t.tabIndex = j === i ? 0 : -1;
      });
      imgs.forEach((im, j) => {
        im.classList.toggle("on", j === i);
        if (j === i) im.removeAttribute("aria-hidden");
        else im.setAttribute("aria-hidden", "true");
      });
      const active = tabs[i];
      // force the progress animation to restart
      void active.offsetWidth;
      active.classList.add("on");
      if (panel) panel.setAttribute("aria-labelledby", active.id);
      if (count) count.textContent = String(i + 1).padStart(2, "0") + " / " + String(tabs.length).padStart(2, "0");
      if (cap) cap.textContent = active.dataset.cap || "";
      if (announce && window.keloTrack) window.keloTrack("solution_view", { product: active.dataset.title || "" });
      schedule();
    };

    const schedule = () => {
      clearTimeout(timer);
      if (reduced.matches || paused) return;
      timer = setTimeout(() => {
        if (document.visibilityState === "visible") paint(i + 1, false);
        else schedule();
      }, 6000);
    };

    const go = (n, announce = true) => paint(n, announce);

    tabs.forEach((tab, j) => {
      tab.addEventListener("click", () => go(j));
      tab.addEventListener("keydown", (e) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };
        if (e.key in keys) {
          e.preventDefault();
          const next = (j + keys[e.key] + tabs.length) % tabs.length;
          go(next);
          tabs[next].focus();
        } else if (e.key === "Home" || e.key === "End") {
          e.preventDefault();
          const next = e.key === "Home" ? 0 : tabs.length - 1;
          go(next);
          tabs[next].focus();
        }
      });
    });

    const prev = $("[data-show-prev]", root);
    const next = $("[data-show-next]", root);
    if (prev) prev.addEventListener("click", () => go(i - 1));
    if (next) next.addEventListener("click", () => go(i + 1));

    root.addEventListener("pointerenter", () => { paused = true; clearTimeout(timer); });
    root.addEventListener("pointerleave", () => { paused = false; schedule(); });
    root.addEventListener("focusin", () => { paused = true; clearTimeout(timer); });
    root.addEventListener("focusout", (e) => {
      if (!root.contains(e.relatedTarget)) { paused = false; schedule(); }
    });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") schedule(); else clearTimeout(timer);
    });
    if (reduced.addEventListener) reduced.addEventListener("change", schedule);

    paint(0, false);
  };

  /* ---------- Boot ---------- */
  const boot = () => {
    initScroll();
    preloader();
    header();
    cursor();
    clocks();
    counters();
    reveals();
    hero();
    socFeed();
    roi();
    magnets();
    logo3d();
    fitBrandTag();
    pathMemory();
    systemsWheel();
    defenseFeed();
    solutionsShowcase();
    menu();
    form();
    window.addEventListener("resize", fitBrandTag, { passive: true });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBrandTag);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
