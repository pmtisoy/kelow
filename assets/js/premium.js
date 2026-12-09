/* Kelo AI — sitewide page transitions + branded veil. */
(() => {
  "use strict";
  if (window.__keloPageFx) return;
  window.__keloPageFx = true;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const body = document.body;
  const veil = document.createElement("div");
  veil.className = "px-veil";
  veil.setAttribute("aria-hidden", "true");
  veil.innerHTML = '<img class="kelo-logo" src="/assets/img/kelo-logo.jpg" alt="">';
  body.appendChild(veil);
  // A page restored from the back/forward cache must not retain its exit cover.
  window.addEventListener('pageshow', () => veil.classList.remove('on'));

  if (!reduced.matches) {
    veil.classList.add("on");
    requestAnimationFrame(() => requestAnimationFrame(() => veil.classList.remove("on")));
  }

  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest("a[href]");
    if (!a) return;
    if (a.target === "_blank" || a.hasAttribute("download") || a.dataset.door !== undefined || a.dataset.noTransition !== undefined) return;
    const href = a.getAttribute("href");
    if (!href || href.startsWith("#") || /^(mailto:|tel:|javascript:)/i.test(href)) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    if (reduced.matches || e.detail === 0) { location.href = a.href; return; }
    veil.classList.add("on");
    setTimeout(() => { location.href = a.href; }, 280);
  });
})();
