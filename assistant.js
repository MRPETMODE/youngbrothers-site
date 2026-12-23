/* The Young Brothers AI helper: chat + voice panel that fills the booking form.
   Talks only to the Worker (API_URL). No key is ever on this page. */
(() => {
  const API_URL = 'https://youngbrothers-assistant.jerzydunin.workers.dev/chat';
  const $ = (id) => document.getElementById(id);
  if (!$('svcChips') || !$('f')) return;

  /* ---------- drive the existing booking form ---------- */
  const chips = (id) => [...$(id).querySelectorAll('.chip')];
  const setVal = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', { bubbles: true })); };
  const pressOnly = (id, wanted) => chips(id).forEach((c) => { if (wanted.includes(c.dataset.v) !== (c.getAttribute('aria-pressed') === 'true')) c.click(); });
  const dayKey = (iso) => { const [y, m, d] = iso.split('-').map(Number); return `${y}-${m}-${d}`; };
  const dayBtns = () => [...$('days').querySelectorAll('.day')];

  function fillBooking(a) {
    const done = [], problems = [];
    if (Array.isArray(a.services) && a.services.length) {
      const known = chips('svcChips').map((c) => c.dataset.v);
      const ok = a.services.filter((s) => known.includes(s));
      if (ok.length) { pressOnly('svcChips', ok); done.push('services'); }
      if (ok.length !== a.services.length) problems.push('unknown service name');
    }
    if (a.job) { setVal('job', String(a.job).slice(0, 400)); done.push('job'); }
    if (a.size) {
      if (chips('sizeChips').some((c) => c.dataset.v === a.size)) { pressOnly('sizeChips', [a.size]); done.push('size'); }
      else problems.push('size must be Small, Medium, Large or Not sure');
    }
    if (a.date) {
      const b = dayBtns().find((x) => x.dataset.k === dayKey(a.date));
      if (b) { if (b.getAttribute('aria-pressed') !== 'true') b.click(); done.push('date'); }
      else problems.push('that date is not bookable');
    }
    if (a.slot) {
      const s = chips('slots').find((c) => c.dataset.v === a.slot);
      if (s) { if (s.getAttribute('aria-pressed') !== 'true') s.click(); done.push('slot'); }
      else problems.push('that time is not available on the chosen day (choose the date first, and use an exact time string)');
    }
    if (a.name) { setVal('name', String(a.name).slice(0, 80)); done.push('name'); }
    if (a.postcode) { setVal('postcode', String(a.postcode).toUpperCase().slice(0, 10)); done.push('postcode'); }
    if (a.address) { setVal('addr', String(a.address).slice(0, 120)); done.push('address'); }
    return { filled: done, problems };
  }

  function readyForWhatsApp() {
    $('f').requestSubmit();
    const err = $('err').textContent;
    if (err) return { ok: false, text: err };
    const link = $('waLink');
    if (!link || link.style.display === 'none' || !link.href) return { ok: false, text: 'WhatsApp is not available. Ask the customer to use the form button.' };
    addWhatsApp(link.href);
    return { ok: true, text: 'Shown the Open WhatsApp button to the customer. Tell them to tap it and send, and to add a photo.' };
  }

  /* ---------- panel ---------- */
  const css = `
  .yb-ai-btn{position:fixed;right:16px;bottom:16px;z-index:9999;display:flex;align-items:center;gap:8px;border:0;border-radius:999px;background:#0f1f3a;color:#fff;font:700 15px/1 Inter,system-ui,sans-serif;padding:14px 18px;box-shadow:0 6px 20px rgba(0,0,0,.28);cursor:pointer}
  .yb-ai-btn i{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#f2c94c,#5cc24f 60%,#2e8b3a);box-shadow:0 0 10px #5cc24f}
  .yb-ai-panel{position:fixed;right:16px;bottom:16px;z-index:10000;width:min(380px,calc(100vw - 24px));max-height:min(620px,calc(100vh - 32px));display:none;flex-direction:column;background:#fff;color:#0f1f3a;border:1px solid #cfd8c9;border-radius:18px;box-shadow:0 12px 40px rgba(0,0,0,.3);font:16px/1.4 Inter,system-ui,sans-serif;overflow:hidden}
  .yb-ai-panel.open{display:flex}
  .yb-ai-hd{display:flex;align-items:center;justify-content:space-between;gap:8px;background:#0f1f3a;color:#fff;padding:12px 14px}
  .yb-ai-hd b{font-size:16px}.yb-ai-hd small{display:block;font-weight:400;opacity:.8;font-size:12px}
  .yb-ai-hd button{background:transparent;border:1px solid rgba(255,255,255,.4);color:#fff;border-radius:8px;padding:6px 10px;font:600 13px Inter,system-ui,sans-serif;cursor:pointer}
  .yb-ai-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f6faf3;min-height:180px}
  .yb-ai-m{max-width:88%;padding:10px 13px;border-radius:14px;white-space:pre-wrap;word-wrap:break-word}
  .yb-ai-m.bot{background:#fff;border:1px solid #cfd8c9;align-self:flex-start}
  .yb-ai-m.me{background:#5cc24f;color:#0f1f3a;font-weight:600;align-self:flex-end}
  .yb-ai-m.sys{align-self:center;background:#eaf6e6;font-size:13px;text-align:center}
  .yb-ai-wa{align-self:flex-start;display:inline-block;background:#25d366;color:#06361b;font-weight:800;padding:12px 16px;border-radius:12px;text-decoration:none}
  .yb-ai-form{display:flex;gap:6px;padding:10px;border-top:1px solid #cfd8c9;background:#fff}
  .yb-ai-form input{flex:1;min-width:0;border:1px solid #cfd8c9;border-radius:10px;padding:11px;font:16px Inter,system-ui,sans-serif;color:#0f1f3a}
  .yb-ai-form button{border:0;border-radius:10px;padding:0 13px;font:700 15px Inter,system-ui,sans-serif;cursor:pointer;background:#0f1f3a;color:#fff}
  .yb-ai-form button.mic{background:#eaf6e6;color:#0f1f3a;border:1px solid #cfd8c9}
  .yb-ai-form button.mic.on{background:#f2c94c}
  .yb-ai-note{font-size:11.5px;color:#4a5a70;padding:0 12px 10px;background:#fff}
  .yb-ai-dots{align-self:flex-start;color:#4a5a70;font-size:14px}
  @media (prefers-reduced-motion:no-preference){.yb-ai-dots{animation:ybp 1.2s infinite}@keyframes ybp{50%{opacity:.35}}}`;
  const style = document.createElement('style'); style.textContent = css; document.head.append(style);

  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
  const btn = el('button', 'yb-ai-btn'); btn.type = 'button'; btn.append(el('i'), document.createTextNode('Chat to book')); btn.setAttribute('aria-label', 'Open the booking helper chat');
  const panel = el('div', 'yb-ai-panel'); panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Young Brothers booking helper');
  const hd = el('div', 'yb-ai-hd'); const ttl = el('div'); ttl.innerHTML = '<b>Young Brothers helper</b><small>AI helper. The brothers confirm every price.</small>';
  const speakBtn = el('button', '', 'Voice: off'); speakBtn.type = 'button'; speakBtn.setAttribute('aria-pressed', 'false');
  const closeBtn = el('button', '', 'Close'); closeBtn.type = 'button';
  const hdr = el('div'); hdr.style.cssText = 'display:flex;gap:6px'; hdr.append(speakBtn, closeBtn); hd.append(ttl, hdr);
  const log = el('div', 'yb-ai-log'); log.setAttribute('aria-live', 'polite');
  const form = el('form', 'yb-ai-form');
  const input = el('input'); input.type = 'text'; input.placeholder = 'Type here, or tap the mic'; input.maxLength = 500; input.setAttribute('aria-label', 'Your message'); input.autocomplete = 'off';
  const mic = el('button', 'mic', 'Mic'); mic.type = 'button'; mic.setAttribute('aria-label', 'Speak your message');
  const send = el('button', '', 'Send'); send.type = 'submit';
  form.append(input, mic, send);
  const note = el('div', 'yb-ai-note', 'Chats are not saved by us. Please do not share anything private beyond the booking details.');
  panel.append(hd, log, form, note);
  document.body.append(btn, panel);

  const say = (cls, text) => { const m = el('div', 'yb-ai-m ' + cls, text); log.append(m); log.scrollTop = log.scrollHeight; return m; };
  let pendingWA = '';
  function addWhatsApp(href) { pendingWA = href; }
  function flushWA() {
    if (!pendingWA) return; const href = pendingWA; pendingWA = '';
    const a = el('a', 'yb-ai-wa', 'Open WhatsApp to send your request'); a.href = href; a.target = '_blank'; a.rel = 'noopener';
    log.append(a); log.scrollTop = log.scrollHeight;
  }

  /* ---------- voice ---------- */
  const synth = window.speechSynthesis;
  let speaking = false;
  const speakable = (t) => t.replace(/https?:\/\/\S+/g, '').replace(/[*_#`>]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
  const SPEAK_URL = API_URL.replace(/\/chat$/, '/speak');
  let cloneOk = true, audio = null, speakId = 0;
  let audioDone = null;
  /* Phones (iPhone especially) only allow audio that is started during a tap. We start one shared
     audio element silently on the tap, then reuse it when the voice arrives from the Worker. */
  const voiceEl = new Audio();
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
  function unlockAudio() {
    try { voiceEl.src = SILENT; const p = voiceEl.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {}
    try { if (synth) { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; synth.speak(u); } } catch (e) {}
  }
  function browserSpeak(text) {
    if (!synth) return Promise.resolve();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text); u.lang = 'en-GB'; u.rate = 1.02;
    const v = synth.getVoices().find((x) => /en-GB/i.test(x.lang)); if (v) u.voice = v;
    return new Promise((res) => { u.onend = u.onerror = () => res(); synth.speak(u); });
  }
  function stopSpeech() { speakId++; if (synth) synth.cancel(); if (audio) { audio.pause(); audio = null; } if (audioDone) { audioDone(); audioDone = null; } }
  /* force = speak even when the Voice toggle is off (used only for the opening greeting) */
  async function speak(text, force) {
    const on = () => speaking || force;
    if (!on()) return;
    stopSpeech(); const id = speakId; const clean = speakable(text);
    if (!cloneOk) return browserSpeak(clean);
    try {
      const r = await fetch(SPEAK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: clean }) });
      if (!r.ok) { if (r.status === 503) cloneOk = false; throw new Error('voice ' + r.status); }
      const url = URL.createObjectURL(await r.blob());
      if (id !== speakId || !on()) return;
      audio = voiceEl; audio.src = url;
      const ended = new Promise((res) => { audioDone = res; audio.onended = () => { URL.revokeObjectURL(url); res(); }; });
      await audio.play();
      await ended;
    } catch (e) { if (id === speakId && on()) return browserSpeak(clean); }
  }
  speakBtn.addEventListener('click', () => {
    if (!synth) { say('sys', 'Your browser cannot read replies aloud.'); return; }
    speaking = !speaking; speakBtn.textContent = speaking ? 'Voice: on' : 'Voice: off'; speakBtn.setAttribute('aria-pressed', String(speaking));
    if (!speaking) stopSpeech();
  });
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null;
  if (!Rec) mic.style.display = 'none';
  mic.addEventListener('click', async () => {
    if (rec || micWaiting) { if (rec) rec.stop(); return; }
    unlockAudio();
    if (!greeted) { micWaiting = true; try { await playGreeting(); } finally { micWaiting = false; } }
    rec = new Rec(); rec.lang = 'en-GB'; rec.interimResults = false; rec.maxAlternatives = 1;
    mic.classList.add('on'); mic.textContent = 'Listening';
    stopSpeech();
    rec.onresult = (e) => { const t = e.results[0][0].transcript; speaking = true; speakBtn.textContent = 'Voice: on'; speakBtn.setAttribute('aria-pressed', 'true'); submit(t); };
    rec.onerror = () => { say('sys', 'I could not hear that. You can type instead.'); };
    rec.onend = () => { rec = null; mic.classList.remove('on'); mic.textContent = 'Mic'; };
    try { rec.start(); } catch { rec = null; mic.classList.remove('on'); mic.textContent = 'Mic'; }
  });

  /* ---------- conversation ---------- */
  let messages = [];
  let busy = false;
  const OPENING = "Hi, I'm the Young Brothers' AI helper. Tell me what job you need doing, and I'll sort the booking form for you.";
  let greeted = false, micWaiting = false;
  function playGreeting() { if (greeted) return Promise.resolve(); greeted = true; return speak(OPENING, true); }

  async function callApi() {
    const r = await fetch(API_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ messages }) });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }

  async function turn() {
    for (let loop = 0; loop < 5; loop++) {
      const res = await callApi();
      messages.push({ role: 'assistant', content: res.content });
      const texts = res.content.filter((b) => b.type === 'text' && b.text.trim()).map((b) => b.text.trim());
      if (texts.length) { const t = texts.join('\n'); say('bot', t); speak(t); }
      const uses = res.content.filter((b) => b.type === 'tool_use');
      if (!uses.length) { flushWA(); return; }
      const results = uses.map((u) => {
        let out;
        try {
          if (u.name === 'fill_booking') out = JSON.stringify(fillBooking(u.input || {}));
          else if (u.name === 'ready_for_whatsapp') { const r = readyForWhatsApp(); out = r.text; }
          else out = 'unknown tool';
        } catch (e) { out = 'error: ' + e.message; }
        return { type: 'tool_result', tool_use_id: u.id, content: out };
      });
      messages.push({ role: 'user', content: results });
    }
    flushWA();
  }

  async function submit(text) {
    text = String(text || '').trim().slice(0, 500);
    if (!text || busy) return;
    busy = true; send.disabled = true;
    say('me', text); input.value = '';
    messages.push({ role: 'user', content: [{ type: 'text', text }] });
    const dots = el('div', 'yb-ai-dots', 'Thinking…'); log.append(dots); log.scrollTop = log.scrollHeight;
    try { await turn(); }
    catch (e) {
      messages.pop();
      say('sys', String(e.message) === '429' ? "I'm getting a lot of questions right now. Please try again in a minute, or use the booking form or WhatsApp." : "Sorry, I can't answer right now. You can still use the booking form below or message us on WhatsApp.");
    }
    dots.remove(); busy = false; send.disabled = false; input.focus();
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); submit(input.value); });
  const open = () => { panel.classList.add('open'); btn.style.display = 'none'; if (!log.children.length) { say('bot', OPENING); } unlockAudio(); playGreeting(); input.focus(); };
  const close = () => { panel.classList.remove('open'); btn.style.display = ''; stopSpeech(); };
  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
})();
