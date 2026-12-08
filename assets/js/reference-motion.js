(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const progress = document.createElement('div');
  progress.className = 'reference-scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.appendChild(progress);
  let queued = false;
  const paint = () => {
    queued = false;
    const range = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${range > 0 ? Math.min(1, Math.max(0, scrollY / range)) : 0})`;
  };
  addEventListener('scroll', () => { if (!queued && !reduced.matches) { queued = true; requestAnimationFrame(paint); } }, { passive:true });
  addEventListener('resize', paint, { passive:true });
  paint();
  // A keyboard user reaching a section should never wait for a reveal.
  document.addEventListener('focusin', event => {
    event.target.closest('.io')?.classList.add('on');
  });
  let pressed;
  const release = () => { pressed?.classList.remove('is-pressed'); pressed = null; };
  document.addEventListener('pointerdown', event => {
    if (reduced.matches || event.button !== 0) return;
    const target = event.target.closest('.btn,.q-option,.show-tab');
    if (!target || target.disabled) return;
    release(); pressed = target; target.classList.add('is-pressed');
    const box = target.getBoundingClientRect();
    const diameter = Math.max(box.width,box.height)*2;
    const ripple = document.createElement('span');
    ripple.className = 'reference-ripple'; ripple.setAttribute('aria-hidden','true');
    Object.assign(ripple.style,{ width:diameter+'px', height:diameter+'px', left:(event.clientX-box.left-diameter/2)+'px', top:(event.clientY-box.top-diameter/2)+'px' });
    target.appendChild(ripple);
    const animation = ripple.animate([{transform:'scale(.1)',opacity:.15},{transform:'scale(1)',opacity:0}],{duration:260,easing:'cubic-bezier(.23,1,.32,1)'});
    animation.finished.then(()=>ripple.remove(),()=>ripple.remove());
  });
  addEventListener('pointerup',release); addEventListener('pointercancel',release); addEventListener('blur',release);
  reduced.addEventListener('change',()=>{ release(); if(reduced.matches) document.querySelectorAll('.io').forEach(el=>el.classList.add('on')); });
})();
