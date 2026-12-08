(() => {
  'use strict';
  const menu = document.querySelector('[data-menu]');
  const navigation = document.getElementById('home-nav');
  const close = () => { menu?.setAttribute('aria-expanded', 'false'); navigation?.classList.remove('is-open'); };
  menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open)); navigation.classList.toggle('is-open', open);
  });
  navigation?.addEventListener('click', e => { if (e.target.closest('a')) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { close(); menu?.focus(); } });
  const industry = document.getElementById('industry');
  const updateScoreLinks = () => {
    if (!industry) return;
    const chosen = document.querySelector('[data-pain][aria-pressed="true"]');
    const params = new URLSearchParams({ industry: industry.value });
    const pain = window.keloBusinessPain(chosen?.dataset.pain);
    if (pain) params.set('pain', pain.key);
    document.querySelectorAll('[data-score-link]').forEach(a => { a.href = '/quiz/?' + params; });
    const status = document.getElementById('pain-selection');
    if (status) status.textContent = pain ? 'Selected: ' + pain.label : 'Choose the one that fits best.';
    document.querySelector('.mini-progress')?.classList.toggle('has-answer', !!pain);
  };
  industry?.addEventListener('change', () => {
    document.getElementById('preview-industry').textContent = industry.value === 'Business' ? 'your business' : `your ${industry.value.toLowerCase()} business`;
    updateScoreLinks();
  });
  document.querySelectorAll('[data-pain]').forEach(button => button.addEventListener('click', () => {
    const chosen = window.keloBusinessPain(button.dataset.pain);
    if (!chosen) return;
    document.querySelectorAll('[data-pain]').forEach(b => { const active = b === button; b.classList.toggle('selected', active); b.setAttribute('aria-pressed', String(active)); });
    const fix = document.getElementById('preview-fix');
    if (fix) fix.textContent = chosen.title;
    updateScoreLinks();
  }));
  updateScoreLinks();
  document.querySelectorAll('[data-system]').forEach(button => button.addEventListener('click', event => {
    document.querySelectorAll('[data-system]').forEach(b => { b.classList.toggle('active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    document.getElementById('system-title').textContent = button.dataset.title;
    document.getElementById('system-copy').textContent = button.dataset.copy;
    document.getElementById('system-number').textContent = button.dataset.system;
    document.getElementById('system-example').textContent = button.dataset.example;
    const copy = document.querySelector('.system-detail-copy');
    if (event.detail && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && copy?.animate) {
      copy.getAnimations().forEach(animation => animation.cancel());
      copy.animate([{ opacity: .5, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.23,1,.32,1)' });
    }
  }));
})();
