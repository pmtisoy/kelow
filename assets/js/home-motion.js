/* Native scroll reveals and pointer feedback; no animation library or scroll hijacking. */
(() => {
  'use strict';
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
  const preview = document.querySelector('.score-preview');
  const header = document.querySelector('.home-header');
  const progress = document.createElement('div');
  progress.className = 'home-scroll-progress'; progress.setAttribute('aria-hidden', 'true');
  const bar = document.createElement('i'); progress.append(bar); document.body.append(progress);
  let frame = 0;
  const updateScroll = () => {
    frame = 0;
    header?.classList.toggle('is-scrolled', window.scrollY > 24);
    if (reduced.matches) { if (preview) preview.style.transform = ''; return; }
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const amount = distance > 0 ? Math.max(0, Math.min(1, window.scrollY / distance)) : 0;
    bar.style.transform = 'scaleX(' + amount + ')';
    if (preview) preview.style.transform = fine.matches && window.innerWidth > 900
      ? 'translate3d(0,' + (-Math.min(18, Math.max(0, window.scrollY * .035))) + 'px,0) rotate(1deg)' : '';
  };
  const scheduleScroll = () => { if (!frame) frame = requestAnimationFrame(updateScroll); };
  window.addEventListener('scroll', scheduleScroll, { passive: true });
  window.addEventListener('resize', scheduleScroll, { passive: true });
  window.addEventListener('pageshow', scheduleScroll);
  updateScroll();

  const targets = [...document.querySelectorAll('.hero-grid > div:not(.score-preview), .section > .container, .cta-box')];
  let observer;
  const reveal = element => { element.classList.add('is-revealed'); observer?.unobserve(element); };
  if (!reduced.matches && 'IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) reveal(entry.target);
    }, { threshold: .08, rootMargin: '0px 0px -24px 0px' });
    for (const element of targets) { element.dataset.homeReveal = ''; observer.observe(element); }
  }
  // Keyboard focus must never land on content waiting for a scroll animation.
  document.addEventListener('focusin', event => { const target = event.target.closest('[data-home-reveal]'); if (target) reveal(target); });

  const pressable = '.button, .pain-option, .system-button, .nav-contact';
  const pressed = new Set();
  const release = () => { for (const target of pressed) target.classList.remove('is-pointer-down'); pressed.clear(); };
  document.addEventListener('pointerdown', event => {
    if (event.button !== 0 || reduced.matches) return;
    const target = event.target.closest(pressable); if (!target) return;
    target.classList.add('is-pointer-down'); pressed.add(target);
    if (!target.animate) return;
    const rect = target.getBoundingClientRect();
    const ripple = document.createElement('span'); ripple.className = 'home-press-ripple'; ripple.setAttribute('aria-hidden', 'true');
    const size = Math.max(rect.width, rect.height);
    Object.assign(ripple.style, { width: size + 'px', height: size + 'px', left: (event.clientX - rect.left) + 'px', top: (event.clientY - rect.top) + 'px' });
    target.append(ripple);
    ripple.animate([{ opacity: .16, transform: 'translate(-50%,-50%) scale(.3)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1.6)' }], { duration: 260, easing: 'ease-out' }).finished.then(() => ripple.remove(), () => ripple.remove());
  }, { passive: true });
  document.addEventListener('pointerup', release, { passive: true });
  document.addEventListener('pointercancel', release, { passive: true });
  window.addEventListener('blur', release);
  reduced.addEventListener('change', () => {
    release();
    if (reduced.matches) { observer?.disconnect(); targets.forEach(reveal); }
    scheduleScroll();
  });
})();
