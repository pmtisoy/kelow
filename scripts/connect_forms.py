from pathlib import Path
import re
ROOT=Path(__file__).resolve().parents[1]
p=ROOT/'assets/js/app.js';s=p.read_text(encoding='utf-8')
start=s.index('          const resp = await fetch(ENDPOINT, {');end=s.index('        f.style.display = "none";',start)
s=s[:start]+'''          payload.website = data.website || "";
          await window.keloSubmitEnquiry(payload);
        } else {
          throw new Error("Online enquiries are not connected yet.");
        }
'''+s[end:]
s=s.replace('alert("That didn\'t send - please call us at 778-760-9650 and we\'ll take the details directly.");','''let note = f.querySelector(".enquiry-status");
        if (!note) { note = document.createElement("p"); note.className = "enquiry-status"; note.setAttribute("role", "alert"); f.append(note); }
        note.textContent = err.name === "TimeoutError" ? "Delivery timed out. Your message has not been confirmed. Please try again." : err.message;
        note.focus();''')
s=s.replace('      btn.disabled = true;\n      btn.textContent = "Sending.";', '      f.querySelector(".enquiry-status")?.remove();\n      btn.disabled = true;\n      btn.textContent = "Sending…";')
s=s.replace('(inp.type === "email" && !inp.value.includes("@"))','(inp.type === "email" && !inp.validity.valid)')
# Keep the closed mobile drawer out of the keyboard tab order, trap focus while open.
s=s.replace('    const close = $("#menu-close");','    const close = $("#menu-close");\n    drawer.inert = true;')
s=s.replace('      drawer.classList.toggle("open", open);','      drawer.inert = !open;\n      drawer.classList.toggle("open", open);')
s=s.replace('      btn.setAttribute("aria-expanded", String(open));','      btn.setAttribute("aria-expanded", String(open));\n      if (open) close?.focus();')
s=s.replace('    btn.addEventListener("click", () => set(!drawer.classList.contains("open")));','''    drawer.addEventListener("keydown", (e) => {
      if (e.key !== "Tab") return;
      const items = [...drawer.querySelectorAll('a[href], button:not([disabled])')];
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    btn.addEventListener("click", () => set(!drawer.classList.contains("open")));''')
p.write_text(s,encoding='utf-8')

p=ROOT/'assets/js/quiz.js';s=p.read_text(encoding='utf-8')
start=s.index('  const LEAD_URL = "/score/api/lead";');end=s.index('  const leadBase = ',start)
s=s[:start]+'''  const leadPost = (body) => window.keloSubmitEnquiry(body).then(() => true).catch(() => false);
'''+s[end:]
s=s.replace('    leadPost(Object.assign(leadBase("partial"), {','    return leadPost(Object.assign(leadBase("partial"), {')
s=s.replace('    leadPost(body).then((ok) => { if (ok) { S.leadSent = true; persist(); } });','''    const notify = (ok) => {
      const note = document.querySelector("[data-delivery-status]");
      if (!note) return;
      note.replaceChildren();
      const message = document.createElement("span");
      message.textContent = ok ? "Your enquiry was received. Your results are also saved in this browser." : "Your score is ready, but your enquiry has not been sent. Online delivery is not connected yet or is temporarily unavailable.";
      note.append(message);
      if (!ok) { const retry = document.createElement("button"); retry.type = "button"; retry.textContent = "Retry sending enquiry"; retry.addEventListener("click", () => { retry.disabled = true; leadPost(body).then(sent => { if (sent) { S.leadSent = true; persist(); } notify(sent); }); }); note.append(document.createElement("br"), retry); }
    };
    leadPost(body).then((ok) => { if (ok) { S.leadSent = true; persist(); } notify(ok); });''')
s=s.replace('        <span class="q-label">${IS_DEF ? "Readiness index" : "Your business score"}</span>','        <span class="q-label">${IS_DEF ? "Readiness index" : "Your business score"}</span><p class="enquiry-status" data-delivery-status role="status">${S.leadSent ? "Your enquiry was received." : "Your results are saved in this browser. Checking enquiry delivery…"}</p>')
# Results restored after a failed send can be explicitly retried.
s=s.replace('    if (!resumed && !reduced.matches) {','    if (resumed && !S.leadSent) sendLead(score, top, areas, declaredLabel);\n    if (!resumed && !reduced.matches) {')
start=s.index('    modal.querySelector("[data-exit-save]")?.addEventListener');end=s.index('    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeExit(); });',start)
s=s[:start]+'''    modal.querySelector("[data-exit-save]")?.addEventListener("click", () => {
      const input = modal.querySelector("#exit-mail");
      const val = input.value.trim();
      if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(val)) { input.focus(); return; }
      S.email = val; persist(true);
      const actions = modal.querySelector(".q-modal-actions");
      let note = modal.querySelector(".enquiry-status");
      if (!note) { note = document.createElement("p"); note.className = "enquiry-status"; note.setAttribute("role", "status"); actions.after(note); }
      const save = modal.querySelector("[data-exit-save]"); save.disabled = true;
      note.textContent = "Your progress is saved in this browser. Sending your enquiry…";
      sendPartialLead().then(ok => { note.textContent = ok ? "Your enquiry was received. Return in this browser to finish your scorecard." : "Saved in this browser only. Your enquiry was not sent. Please try again or contact us directly."; save.disabled = false; });
    });
'''+s[end:]
# Carry the chosen industry into the original quiz without changing its scoring.
marker='  const industryPreset = () =>'
s=s.replace(marker,'''  const incoming = new URLSearchParams(location.search);
  if (incoming.get("industry") && S.stage === "intro") {
    S.person.industry = incoming.get("industry").slice(0, 160);
    S.person.industryKey = matchIndustry(S.person.industry).key;
  }

'''+marker)
# The preview can preselect the first, declared-constraint answer.
marker='  /* ---------------- boot ---------------- */'
s=s.replace(marker,marker+'''
  if (!IS_DEF && S.stage === "intro" && /^[0-2]$/.test(incoming.get("pain") || "")) {
    const selected = Number(incoming.get("pain"));
    const requested = ["leads", "frontdesk", "operations"][selected];
    const index = Q[0].a.findIndex(a => String(a[1]).toLowerCase().includes(requested));
    if (index >= 0) { S.answers[0] = index; S.stage = "who"; persist(); }
  }
''')
p.write_text(s,encoding='utf-8')
for p in ROOT.rglob('*.html'):
    s=p.read_text(encoding='utf-8')
    s=s.replace('/#build','/#solutions').replace('/#products','/#solutions').replace('/#pilot','/#how-it-works').replace('/#contact','/contact/').replace('/#scorecard','/quiz/')
    s=s.replace("Your answers are saved. Finish the last few questions for your score - or we'll email it to you.","Your progress is saved in this browser. You can also send us an enquiry with the details you have completed.")
    s=s.replace("Email my score", "Send my enquiry")
    p.write_text(s,encoding='utf-8')
print('Forms use confirmed delivery; quiz scoring retained; preview analytics disabled.')
