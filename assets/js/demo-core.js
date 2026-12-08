/* Deterministic product demonstration. It never contacts a calendar or a person. */
(() => {
  'use strict';
  window.keloCreateFrontDeskDemo = () => {
    const slots = ['Demo Tuesday at 10:00', 'Demo Wednesday at 14:00'];
    let state;
    const snapshot = () => JSON.parse(JSON.stringify(state));
    const reset = () => {
      state = { stage: 'job', fields: {}, outcome: 'Booking not started', next: 'Waiting on qualification', escalation: 'None', events: [], slot: '' };
      return { reply: "Hi, I'm James in this scripted preview. What can I help you with? Please use made-up details.", choices: ['I need a fence quote', 'I have an urgent issue', "I'd like to speak to a person"], state: snapshot() };
    };
    const finish = fail => {
      if (fail) {
        state.stage = 'retry'; state.outcome = 'Demo calendar failure'; state.next = 'Retry or request human review';
        state.events.push('Demo calendar rejected the booking; no confirmation was issued.');
        return { reply: 'The demo calendar rejected that booking. No booking is confirmed. Clear the failure checkbox and retry, or choose human review.', choices: ['Retry demo booking', 'Ask a person (demo)'] };
      }
      state.stage = 'done'; state.outcome = 'Demo booking confirmed'; state.next = state.slot;
      state.events.push('Demo booking confirmed for ' + state.slot + '. No real calendar was changed.');
      return { reply: 'The simulated booking succeeded for ' + state.slot + '. This is a demonstration: no real appointment, text, or owner notification was sent.', choices: [] };
    };
    const send = (input, fail = false) => {
      const text = String(input || '').trim().slice(0, 600);
      if (!text) return { reply: 'Please enter a message.', choices: [], state: snapshot() };
      let response;
      if (/\b(urgent|emergency|human|ask a person|speak to a person)\b/i.test(text)) {
        state.stage = 'done'; state.outcome = 'Demo human review requested'; state.next = 'Contact the team directly'; state.escalation = 'Human review - demo only';
        state.events.push('Demo escalation recorded. No person was contacted.');
        response = { reply: 'A live system would route this to an approved human contact. This preview cannot contact anyone. For a real emergency, use your local emergency service.', choices: [] };
      } else if (state.stage === 'slot') {
        if (!slots.includes(text)) response = { reply: 'Choose one of the labelled demo slots below. No live availability has been checked.', choices: slots };
        else { state.slot = text; response = finish(fail); }
      } else if (state.stage === 'retry') {
        response = text === 'Retry demo booking' ? finish(fail) : { reply: 'Use Retry demo booking or Ask a person (demo).', choices: ['Retry demo booking', 'Ask a person (demo)'] };
      } else if (state.stage === 'done') {
        response = { reply: 'The preview is complete. Use Start over to run another scenario.', choices: [] };
      } else {
        const stages = ['job', 'area', 'size', 'timeline', 'contact'];
        const prompts = ['Which city or service area is the job in?', 'What kind of fence, and approximately how long?', 'What is your preferred timeline?', 'What made-up name and contact number should we use?', 'Qualification complete. Choose a demo appointment slot; these are sample times only.'];
        const index = stages.indexOf(state.stage);
        state.fields[state.stage] = text;
        state.events.push('Captured demo ' + state.stage + '.');
        state.stage = stages[index + 1] || 'slot';
        state.next = state.stage === 'slot' ? 'Choose a sample slot' : 'Continue qualification';
        response = { reply: prompts[index], choices: state.stage === 'slot' ? slots : [] };
      }
      state.events = state.events.slice(-15);
      return { ...response, state: snapshot() };
    };
    reset();
    return { reset, send, snapshot };
  };
})();
