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
    const chosen = document.querySelector('[data-pain][aria-pressed="true"]');
    const params = new URLSearchParams({ industry: industry.value });
    if (chosen) params.set('pain', chosen.dataset.pain);
    document.querySelectorAll('[data-score-link]').forEach(a => { a.href = '/quiz/?' + params; });
  };
  industry?.addEventListener('change', () => {
    document.getElementById('preview-industry').textContent = industry.value === 'Business' ? 'your business' : `your ${industry.value.toLowerCase()} business`;
    updateScoreLinks();
  });
  document.querySelectorAll('[data-pain]').forEach(button => button.addEventListener('click', () => {
    const chosen = Number(button.dataset.pain);
    document.querySelectorAll('[data-pain]').forEach(b => { const active = b === button; b.classList.toggle('selected', active); b.setAttribute('aria-pressed', String(active)); });
    const names = ['Lead generation', 'Front desk & speed to lead', 'Numbers & operations'];
    document.getElementById('preview-fix').textContent = names[chosen];
    updateScoreLinks();
  }));
  document.querySelectorAll('[data-system]').forEach(button => button.addEventListener('click', () => {
    document.querySelectorAll('[data-system]').forEach(b => { b.classList.toggle('active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    document.getElementById('system-title').textContent = button.dataset.title;
    document.getElementById('system-copy').textContent = button.dataset.copy;
    document.getElementById('system-number').textContent = button.dataset.system;
    document.getElementById('system-example').textContent = button.dataset.example;
  }));
})();
