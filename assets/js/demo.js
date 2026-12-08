/* Local scripted demonstration. No AI, calls or bookings are made here. */
(() => {
  'use strict';
  const form = document.getElementById('chat-form');
  const log = document.getElementById('chat-log');
  if (!form || !log || !window.keloCreateFrontDeskDemo) return;
  const model = window.keloCreateFrontDeskDemo();
  const input = document.getElementById('chat-input');
  const chips = document.getElementById('chips');
  const failToggle = document.getElementById('fail-toggle');
  const notes = document.createElement('p');
  notes.className = 'demo-disclosure';
  notes.textContent = 'Scripted preview only. Use made-up details. No real appointment, message or owner notification is sent.';
  log.before(notes);
  input.maxLength = 600;
  const add = (text, user = false) => {
    const bubble = document.createElement('div'); bubble.className = 'chat-bubble' + (user ? ' user' : '');
    bubble.textContent = text; log.append(bubble); log.scrollTop = log.scrollHeight;
  };
  const record = (key, value) => document.querySelectorAll('[data-rec="' + key + '"]').forEach(el => { el.textContent = value; });
  const paint = ({ reply, choices, state }) => {
    add(reply);
    chips?.replaceChildren();
    for (const choice of choices) {
      const button = document.createElement('button'); button.type = 'button'; button.textContent = choice;
      button.addEventListener('click', () => { input.value = choice; form.requestSubmit(); }); chips?.append(button);
    }
    for (const field of ['area', 'job', 'size', 'timeline', 'contact']) record(field, state.fields[field] || '-');
    record('progress', Object.keys(state.fields).length + ' / 5');
    record('sum-need', state.fields.job || '-'); record('sum-out', state.outcome); record('sum-next', state.next); record('sum-esc', state.escalation);
    const status = document.getElementById('rec-status');
    if (status) {
      status.replaceChildren(); const text = document.createElement('div'); const title = document.createElement('b'); const detail = document.createElement('span');
      title.textContent = state.outcome; detail.textContent = state.next; text.append(title, detail); status.append(text);
    }
    const summary = document.getElementById('rec-summary'); if (summary) summary.hidden = !['done', 'retry'].includes(state.stage);
    const events = document.getElementById('rec-log'); if (events) events.hidden = state.events.length === 0;
    const eventBody = document.getElementById('rec-log-body');
    if (eventBody) { eventBody.replaceChildren(); state.events.forEach(event => { const line = document.createElement('p'); line.textContent = event; eventBody.append(line); }); }
    input.disabled = state.stage === 'done'; form.querySelector('button[type="submit"]').disabled = input.disabled;
  };
  const reset = () => { log.replaceChildren(); input.value = ''; if (failToggle) failToggle.checked = false; paint(model.reset()); };
  form.addEventListener('submit', event => {
    event.preventDefault(); const text = input.value.trim(); if (!text || input.disabled) return;
    input.value = ''; add(text, true); paint(model.send(text, !!failToggle?.checked));
  });
  document.getElementById('demo-reset')?.addEventListener('click', () => { reset(); input.focus(); });
  reset();
})();
