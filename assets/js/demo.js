/* Local scripted demonstration. No AI, calls or bookings are made here. */
(() => {
  const form=document.getElementById('chat-form'),log=document.getElementById('chat-log'),chips=document.getElementById('chips');
  if(!form||!log)return;
  const input=document.getElementById('chat-input');
  const notes=document.createElement('p');notes.className='demo-disclosure';notes.textContent='Scripted preview only. Messages stay in this page; no booking or owner notification is sent.';log.before(notes);
  const add=(text,user=false)=>{const bubble=document.createElement('div');bubble.className='chat-bubble'+(user?' user':'');bubble.textContent=text;log.append(bubble);log.scrollTop=log.scrollHeight;};
  const record=(key,value)=>{document.querySelectorAll('[data-rec="'+key+'"]').forEach(el=>el.textContent=value);};
  let step=0;
  add('Hi, I’m James, the AI front desk in this scripted preview. What can I help you with today?');
  ['I need a fence quote','I have an urgent issue','I’d like to speak to a person'].forEach(text=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',()=>{input.value=text;form.requestSubmit();});chips?.append(b);});
  form.addEventListener('submit',event=>{
    event.preventDefault();const text=input.value.trim();if(!text)return;input.value='';add(text,true);chips?.replaceChildren();
    if(/urgent|emergency|person|human/i.test(text)){add('A live system would route this to your approved human contact. This preview cannot contact anyone. For an emergency, call your local emergency service.');record('sum-esc','Human review — demo only');return;}
    const replies=['What kind of fence are you considering, and approximately how long is it?','What is your ideal timeline?','Thanks. A live system would check your calendar here. This preview has not checked any real availability. What name should the enquiry be under?','That completes the preview. In a live deployment, your team would receive the captured details. No booking or message has been sent.'];
    if(step===0)record('job',text);if(step===1)record('size',text);if(step===2)record('timeline',text);if(step===3)record('name',text);
    add(replies[Math.min(step,replies.length-1)]);step++;
    if(step>=4){const status=document.getElementById('rec-status');if(status){status.replaceChildren();const p=document.createElement('p');p.textContent='Preview complete — no real booking made.';status.append(p);}}
  });
})();
