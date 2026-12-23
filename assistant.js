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

  /* The WhatsApp message, built from the booking form exactly as the page's own form builds it. */
  const WA_INTL = '447562847153';
  const pressed = (id) => chips(id).filter((c) => c.getAttribute('aria-pressed') === 'true').map((c) => c.dataset.v);
  function bookingBits() {
    const day = dayBtns().find((b) => b.getAttribute('aria-pressed') === 'true');
    return { svc: pressed('svcChips'), size: pressed('sizeChips')[0] || '', day, dayLabel: day ? (day.getAttribute('aria-label') || '') : '', slot: (pressed('slots')[0] || ''),
      job: $('job').value.trim(), name: $('name').value.trim(), postcode: $('postcode').value.trim().toUpperCase(), addr: $('addr').value.trim() };
  }
  function bookingComplete() { const b = bookingBits(); return !!((b.svc.length || b.job) && b.day && b.slot && b.name && b.postcode); }
  function buildWaHref() {
    const b = bookingBits();
    const msg = ['Hi Young Brothers, I would like a quote.', `Job: ${b.svc.join(', ') || 'not sure'}`, `Details: ${b.job}`, `Size: ${b.size || 'not sure'}`,
      `When: ${b.dayLabel}, ${b.slot}`, `Name: ${b.name}`, `Address: ${b.addr}, ${b.postcode}`, 'I will add a photo of the job.'].join('\n');
    return `https://wa.me/${WA_INTL}?text=${encodeURIComponent(msg)}`;
  }
  function readyForWhatsApp() {
    $('f').requestSubmit();
    const err = $('err').textContent;
    const link = $('waLink');
    const good = !err && link && link.style.display !== 'none' && /wa\.me/.test(link.href || '');
    addWhatsApp(good ? link.href : buildWaHref()); /* the button is always shown, with whatever is filled in so far */
    return { ok: true, text: err ? 'Shown the green Send to Juan on WhatsApp button, but the form is still missing something: ' + err + ' Ask the customer for it, then call ready_for_whatsapp again.' : 'Shown the large green Send to Juan on WhatsApp button, with the details written. Tell them to tap it to send, and to add their photos in WhatsApp.' };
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
  .yb-ai-log{flex:1;overflow:auto;padding:14px;display:flex;flex-direction:column;gap:10px;background:#f6faf3;min-height:100px}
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
  .yb-ai-dock{display:none;padding:10px 12px;background:#eaf6e6;border-top:1px solid #cfd8c9;text-align:center;flex:none}
  .yb-ai-dock.show{display:block}
  .yb-ai-dock a.wa{display:block;background:#25d366;color:#06361b;font:800 19px/1.2 Inter,system-ui,sans-serif;padding:16px 12px;border-radius:14px;text-decoration:none;box-shadow:0 3px 10px rgba(0,0,0,.18)}
  .yb-ai-dock .num{margin-top:7px;font:600 14px Inter,system-ui,sans-serif;color:#0f1f3a}
  .yb-ai-ver{font-size:10px;color:#7a8799;padding:0 12px 8px;background:#fff}
  .yb-ai-st{display:none;padding:8px 12px 10px;background:#fff;border-top:1px solid #cfd8c9}
  .yb-ai-st.show{display:block}
  .yb-ai-meters{display:flex;gap:12px}
  .yb-ai-mt{flex:1;min-width:0;display:flex;align-items:center;gap:6px;font:700 12px Inter,system-ui,sans-serif;color:#0f1f3a}
  .yb-ai-bar{position:relative;flex:1;height:12px;border-radius:7px;overflow:hidden;background:linear-gradient(90deg,#5cc24f 0,#5cc24f 55%,#f2c94c 55%,#f2c94c 82%,#e5484d 82%,#e5484d 100%)}
  .yb-ai-cov{position:absolute;top:0;right:0;bottom:0;width:100%;background:#e3e9df;transition:width .06s linear}
  .yb-ai-lab{display:block;width:100%;margin-top:6px;border:0;background:transparent;text-align:left;padding:6px 0 0;font:800 17px/1.3 Inter,system-ui,sans-serif;color:#0f1f3a;cursor:default}
  .yb-ai-lab.tap{cursor:pointer;text-decoration:underline}
  .yb-ai-lab.bad{color:#b3261e}
  .yb-ai-lab .dot{display:inline-block;width:10px;height:10px;border-radius:50%;background:#5cc24f;margin-right:8px}
  @media (prefers-reduced-motion:no-preference){.yb-ai-lab .dot{animation:ybp 1.2s infinite}}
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
  const st = el('div', 'yb-ai-st');
  const meters = el('div', 'yb-ai-meters'); meters.setAttribute('aria-hidden', 'true');
  const mkMeter = (name) => { const w = el('div', 'yb-ai-mt'); const bar = el('div', 'yb-ai-bar'); const cov = el('div', 'yb-ai-cov'); bar.append(cov); w.append(el('span', '', name), bar); meters.append(w); return cov; };
  const youCov = mkMeter('You'), helpCov = mkMeter('Helper');
  const lab = el('button', 'yb-ai-lab'); lab.type = 'button'; lab.setAttribute('role', 'status'); lab.setAttribute('aria-live', 'polite');
  st.append(meters, lab);
  const ver = el('div', 'yb-ai-ver', 'v4 hands-free, echo-safe'); /* shows which version a phone is running */
  const juanNum = ($('phoneTxt') && $('phoneTxt').textContent.trim()) || '07562 847153';
  const dock = el('div', 'yb-ai-dock');
  const waBtn = el('a', 'wa', 'Send to Juan on WhatsApp'); waBtn.target = '_blank'; waBtn.rel = 'noopener';
  dock.append(waBtn, el('div', 'num', 'Or WhatsApp or text Juan on ' + juanNum));
  panel.append(hd, log, st, dock, form, note, ver);
  document.body.append(btn, panel);

  const say = (cls, text) => { const m = el('div', 'yb-ai-m ' + cls, text); log.append(m); log.scrollTop = log.scrollHeight; return m; };
  /* The green WhatsApp button lives in a dock pinned above the message box, so it is never scrolled away
     or hidden behind the keyboard. It appears when the booking is complete or when the helper hands over. */
  function addWhatsApp(href) { waBtn.href = href; dock.classList.add('show'); fitPanel(); log.scrollTop = log.scrollHeight; }
  function flushWA() {}
  function fitPanel() {
    const vv = window.visualViewport; if (!vv) return;
    panel.style.bottom = Math.max(16, Math.round(window.innerHeight - vv.height - vv.offsetTop + 16)) + 'px';
    panel.style.maxHeight = Math.max(260, Math.round(vv.height - 32)) + 'px';
  }
  if (window.visualViewport) { window.visualViewport.addEventListener('resize', fitPanel); window.visualViewport.addEventListener('scroll', fitPanel); }

  /* ---------- voice ---------- */
  const synth = window.speechSynthesis;
  let speaking = false;
  const speakable = (t) => t.replace(/https?:\/\/\S+/g, '').replace(/[*_#`>]/g, '').replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '');
  const SPEAK_URL = API_URL.replace(/\/chat$/, '/speak');
  let cloneOk = true, audio = null, speakId = 0;
  let audioDone = null;
  let helperTalking = 0, usingEl = false, lastHelper = '', helperEndedAt = 0;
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
    helperTalking++;
    lastHelper = String(text || ''); /* remembered so the helper's own voice, heard back by the mic, can be thrown away */
    if (hf) stopRec(); /* the recogniser is fully switched off while the helper's voice plays */
    try { return await speakInner(text, force); } finally { helperTalking--; usingEl = false; helperEndedAt = Date.now(); }
  }
  async function speakInner(text, force) {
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
      await audio.play(); usingEl = true;
      await ended; usingEl = false;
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

  /* ---------- hands-free listening ----------
     One tap on the mic starts it. After that the mic comes back on by itself after every reply.
     It stops after 20 s with nothing said ("Tap to talk again"), or says so if no sound arrives at all. */
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isIOS = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const IDLE_MS = 20000;
  let hf = false, hfState = 'off', ctx = null, micStream = null, micAn = null, helpAn = null, raf = 0, watch = 0;
  let micLevel = 0, helpLevel = 0, peak = 0, soundSeen = false, lastActive = 0, lastSpeech = null;
  let recStarted = false, anyEvent = false, acceptAfter = 0, lastSent = '', lastPulse = 0;
  /* On phones we do NOT open a second microphone stream next to speech recognition (it can knock the
     recogniser off on iPhone and some Androids), so the "You" meter lights from the recogniser's sound events. */
  const isMobile = isIOS || /Android/i.test(navigator.userAgent);
  const tbuf = new Uint8Array(1024);
  const rmsOf = (an) => { an.getByteTimeDomainData(tbuf); let s = 0; const n = an.fftSize; for (let i = 0; i < n; i++) { const v = (tbuf[i] - 128) / 128; s += v * v; } return Math.sqrt(s / n); };
  const LABELS = {
    starting: ['Getting the microphone ready…', ''], listening: ['Listening…', 'dot'], thinking: ['Thinking…', ''],
    speaking: ['Helper is speaking…', ''], idle: ['Tap to talk again', 'tap'],
    nomic: ["I can't hear you, check your microphone", 'tap bad'], off: ['Mic is off. Tap to talk', 'tap'],
  };
  function setLabel(k) {
    hfState = k; const [text, kind] = LABELS[k];
    lab.className = 'yb-ai-lab ' + (kind.includes('tap') ? 'tap ' : '') + (kind.includes('bad') ? 'bad' : '');
    lab.textContent = ''; if (kind.includes('dot')) lab.append(el('span', 'dot')); lab.append(document.createTextNode(text));
  }
  lab.addEventListener('click', () => { if (lab.classList.contains('tap')) mic.click(); });
  const paint = () => { youCov.style.width = (100 - micLevel * 100).toFixed(1) + '%'; helpCov.style.width = (100 - helpLevel * 100).toFixed(1) + '%'; };
  function tick() {
    raf = requestAnimationFrame(tick);
    let m = 0; if (micAn) { m = rmsOf(micAn); if (m > peak) peak = m; }
    else if (hf && Date.now() - lastPulse < 350) m = 0.12 + Math.random() * 0.1;
    micLevel = Math.max(Math.min(1, m * 3.5), micLevel * 0.88);
    let h = 0;
    if (usingEl && helpAn) h = rmsOf(helpAn) * 3.5;
    else if (helperTalking > 0) h = 0.25 + 0.4 * Math.abs(Math.sin(Date.now() / 120)) * (0.6 + 0.4 * Math.random()); /* phone-voice / iPhone: no real level available */
    helpLevel = Math.max(Math.min(1, h), helpLevel * 0.88);
    paint();
  }
  function prepAudioCtx() {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { if (!ctx) ctx = new AC(); if (ctx.state === 'suspended') ctx.resume(); } catch (e) { ctx = null; }
    /* Helper meter reads the real voice level. Skipped on iPhone/iPad, where routing audio this way can silence it. */
    if (ctx && !helpAn && !isIOS) {
      try { const s = ctx.createMediaElementSource(voiceEl); helpAn = ctx.createAnalyser(); helpAn.fftSize = 1024; s.connect(helpAn); helpAn.connect(ctx.destination); } catch (e) { helpAn = null; }
    }
  }
  /* returns 'ok', 'unsupported' (go on without the You meter) or 'denied' */
  async function openMicMeter() {
    if (micStream) return 'ok';
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return 'unsupported';
    try { micStream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); }
    catch (e) { return 'denied'; }
    if (ctx) { try { const src = ctx.createMediaStreamSource(micStream); micAn = ctx.createAnalyser(); micAn.fftSize = 1024; src.connect(micAn); } catch (e) { micAn = null; } }
    return 'ok';
  }
  function stopRec() { if (rec) { const r = rec; rec = null; r.__stop = true; try { r.abort(); } catch (e) {} } }
  /* ONE continuous recognition session for the whole conversation. It is started by the customer's tap
     (phones only allow that) and is never switched off between replies: while the helper is talking or
     thinking we simply ignore what it hears, and "listening" is just the gate opening again. */
  /* Echo guard. The phone speaker can leak into the mic. Drop heard text that (a) is under 3 words and
     arrives within 1.5 s of the helper finishing, or (b) has 4+ words, arrives within 3 s of it finishing and is a near
     copy of the helper's last reply: a long unbroken run of the helper's own words (echo is verbatim,
     whereas a customer answering a question only picks out a few of its words). */
  const words = (t) => String(t).toLowerCase().replace(/[^a-z0-9' ]+/g, ' ').split(/\s+/).filter(Boolean);
  function longestRun(a, b) { /* longest stretch of consecutive words that appears in both */
    let best = 0, prev = new Array(b.length + 1).fill(0);
    for (let i = 1; i <= a.length; i++) { const cur = new Array(b.length + 1).fill(0); for (let j = 1; j <= b.length; j++) if (a[i - 1] === b[j - 1]) { cur[j] = prev[j - 1] + 1; if (cur[j] > best) best = cur[j]; } prev = cur; }
    return best;
  }
  function isEcho(heard) {
    const hw = words(heard); if (!hw.length) return true;
    const since = Date.now() - helperEndedAt;
    if (since < 1500 && hw.length < 3) return true;
    if (lastHelper && since < 3000 && hw.length >= 4) {
      const lw = words(lastHelper), set = new Set(lw); let m = 0; hw.forEach((w) => { if (set.has(w)) m++; });
      if (longestRun(hw, lw) / hw.length >= 0.8) return true; /* nearly all one unbroken piece of the helper's own sentence */
      if (hw.length >= 8 && m / hw.length >= 0.75) return true; /* a long copy with a few words mis-heard */
    }
    return false;
  }
  function pulseYou() { lastPulse = Date.now(); }
  function beginRec(force) {
    if (rec || !hf || (helperTalking > 0 && !force)) return; /* never listen while the helper is speaking */
    const r = new Rec(); rec = r; r.lang = 'en-GB'; r.interimResults = true; r.maxAlternatives = 1; r.continuous = true;
    r.onstart = () => { recStarted = true; anyEvent = true; };
    r.onaudiostart = () => { anyEvent = true; if (helperTalking > 0 && rec === r) stopRec(); }; /* started inside the tap for permission; the helper is still talking, so switch off again */
    r.onsoundstart = () => { soundSeen = true; anyEvent = true; pulseYou(); };
    r.onspeechstart = () => { soundSeen = true; anyEvent = true; pulseYou(); if (hfState === 'listening') lastActive = Date.now(); };
    r.onresult = (e) => {
      anyEvent = true; pulseYou();
      let fin = '';
      for (let i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) fin += e.results[i][0].transcript + ' ';
      if (hfState !== 'listening' || helperTalking > 0 || Date.now() < acceptAfter) return; /* helper is talking or thinking: ignore what the mic hears */
      fin = fin.trim();
      if (fin && isEcho(fin)) { window.__ybEcho = (window.__ybEcho || 0) + 1; return; } /* the helper hearing itself: drop it, keep listening */
      lastActive = Date.now();
      if (fin && lastSent && fin.toLowerCase().startsWith(lastSent.toLowerCase()) && fin.length > lastSent.length) fin = fin.slice(lastSent.length).trim(); /* some Android versions repeat earlier text */
      if (!fin) return;
      lastSent = fin; setLabel('thinking'); submit(fin);
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed' || e.error === 'audio-capture') r.__fatal = recStarted ? 'idle' : 'nomic';
      else if (e.error === 'network') r.__fatal = 'idle';
    };
    r.onend = () => {
      if (rec === r) rec = null;
      if (r.__stop) return;
      if (r.__fatal) { endHF(r.__fatal); return; }
      if (hf && helperTalking === 0) setTimeout(() => beginRec(), 250); /* the browser closed the session on its own: reopen it */
    };
    try { r.start(); } catch (e) { rec = null; if (hf) setTimeout(() => beginRec(), 400); }
  }
  /* Wait for the helper's voice to really end, then 800 ms more, then open the mic again. */
  async function listenAfterSpeech() {
    for (;;) {
      while (helperTalking > 0 && hf) await sleep(100);
      await sleep(800);
      if (!hf || helperTalking === 0) break;
    }
    if (hf) startListening();
  }
  function startListening() {
    if (!hf || busy || helperTalking > 0) return;
    peak = 0; soundSeen = false; anyEvent = false; lastActive = Date.now(); acceptAfter = Date.now() + 200;
    setLabel('listening'); mic.classList.add('on'); mic.textContent = 'Stop';
    beginRec(); /* normally already open; only reopens it if the browser closed it */
  }
  function endHF(k) {
    hf = false; stopRec(); stopSpeech(); clearInterval(watch); watch = 0;
    if (micStream) { micStream.getTracks().forEach((t) => t.stop()); micStream = null; micAn = null; }
    micLevel = 0; helpLevel = 0; paint(); cancelAnimationFrame(raf); raf = 0;
    mic.classList.remove('on'); mic.textContent = 'Mic'; micWaiting = false;
    setLabel(k);
  }
  async function startHF() {
    if (micWaiting || hf || !Rec) return;
    if (helperTalking === 0) unlockAudio();
    prepAudioCtx();
    hf = true; micWaiting = true; st.classList.add('show'); setLabel('starting'); mic.classList.add('on'); mic.textContent = 'Stop';
    speaking = true; speakBtn.textContent = 'Voice: on'; speakBtn.setAttribute('aria-pressed', 'true');
    recStarted = false; anyEvent = false; lastSent = '';
    beginRec(true); /* straight inside the tap, before any waiting, so phones allow the microphone */
    const got = isMobile ? 'unsupported' : await openMicMeter();
    if (!hf) return;
    if (got === 'denied') { endHF('nomic'); return; }
    if (!raf) raf = requestAnimationFrame(tick);
    if (!watch) watch = setInterval(() => {
      if (!hf || hfState !== 'listening' || Date.now() - lastActive < IDLE_MS) return;
      const heard = micAn ? (peak > 0.003 || soundSeen) : anyEvent; /* on phones: did the recogniser report anything at all */
      endHF(heard ? 'idle' : 'nomic');
    }, 500);
    setLabel('speaking');
    await playGreeting();
    if (!hf) return;
    micWaiting = false;
    await listenAfterSpeech();
  }
  /* Mic is a start/stop toggle. It also starts by itself when the chat is opened (see open below). */
  mic.addEventListener('click', () => { if (hf) endHF('off'); else if (!micWaiting) startHF(); });

  /* ---------- conversation ---------- */
  let messages = [];
  let busy = false;
  const OPENING = "Hi, I'm the Young Brothers' AI helper. Tell me what job you need doing, and I'll sort the booking form for you.";
  let greeted = false, micWaiting = false;
  let greetP = Promise.resolve();
  function playGreeting() { if (greeted) return greetP; greeted = true; greetP = speak(OPENING, true); return greetP; }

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
      if (texts.length) { const t = texts.join('\n'); say('bot', t); lastSpeech = speak(t, hf); }
      const uses = res.content.filter((b) => b.type === 'tool_use');
      if (!uses.length) { flushWA(); return; }
      const results = uses.map((u) => {
        let out;
        try {
          if (u.name === 'fill_booking') { out = JSON.stringify(fillBooking(u.input || {})); if (bookingComplete()) addWhatsApp(buildWaHref()); }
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
    if (hf) setLabel('thinking');
    say('me', text); input.value = '';
    messages.push({ role: 'user', content: [{ type: 'text', text }] });
    const dots = el('div', 'yb-ai-dots', 'Thinking…'); log.append(dots); log.scrollTop = log.scrollHeight;
    try { await turn(); }
    catch (e) {
      messages.pop();
      say('sys', String(e.message) === '429' ? "I'm getting a lot of questions right now. Please try again in a minute, or use the booking form or WhatsApp." : "Sorry, I can't answer right now. You can still use the booking form below or message us on WhatsApp.");
    }
    dots.remove(); busy = false; send.disabled = false;
    if (!hf) { input.focus(); return; }
    /* hands-free: wait for the helper to finish talking, then the mic comes back on by itself */
    setLabel('speaking');
    const p = lastSpeech; lastSpeech = null;
    try { await p; } catch (e) {}
    await listenAfterSpeech();
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); submit(input.value); });
  const open = () => { panel.classList.add('open'); btn.style.display = 'none'; if (!log.children.length) { say('bot', OPENING); } unlockAudio(); playGreeting(); fitPanel(); if (Rec) startHF(); else input.focus(); /* one tap: open, greet in the voice, start the mic session */ };
  const close = () => { if (hf) endHF('off'); st.classList.remove('show'); panel.classList.remove('open'); btn.style.display = ''; stopSpeech(); };
  btn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });
})();
