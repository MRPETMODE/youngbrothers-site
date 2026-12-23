/* Guide orb. Shared by the Young Brothers site and the GadgetMode drone page.
   Start it with GuideOrb({name, theme, hello, steps, faq, finish}). It only fills in the page's own form. */
(() => {
const css = `
.go-btn{position:fixed;right:16px;bottom:16px;z-index:50;width:76px;height:76px;border:0;border-radius:50%;padding:0;cursor:pointer;
background:radial-gradient(circle at 30% 26%,#fff 0 5%,rgba(255,255,255,.55) 9%,transparent 24%),radial-gradient(circle at 68% 74%,var(--go-b),transparent 58%),radial-gradient(circle at 30% 62%,var(--go-a),transparent 62%),var(--go-base);
box-shadow:inset 0 0 14px rgba(255,255,255,.75),0 0 0 2px rgba(255,255,255,.65),0 8px 22px rgba(0,0,0,.35);animation:go-float 4s ease-in-out infinite}
.go-btn.talk{animation:go-pulse .7s ease-in-out infinite}
.go-tip{position:fixed;right:102px;bottom:38px;z-index:50;background:var(--go-panel);color:var(--go-ink);border:1px solid var(--go-line);border-radius:14px;padding:8px 14px;font:600 15px/1.3 Inter,system-ui,sans-serif}
.go-panel{position:fixed;right:16px;bottom:104px;z-index:50;width:min(380px,calc(100vw - 32px));max-height:min(560px,calc(100dvh - 130px));display:flex;flex-direction:column;background:var(--go-panel);color:var(--go-ink);border:1px solid var(--go-line);border-radius:20px;box-shadow:0 18px 50px rgba(0,0,0,.4);font:16px/1.45 Inter,system-ui,sans-serif;overflow:hidden}
.go-panel[hidden],.go-tip[hidden]{display:none}
.go-hd{display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid var(--go-line);font-weight:700}
.go-hd span{flex:1}
.go-hd button{min-width:44px;min-height:44px;padding:0 10px;border:0;border-radius:10px;background:none;color:inherit;font:600 14px Inter,system-ui,sans-serif;cursor:pointer}
.go-log{flex:1;min-height:0;overflow-y:auto;padding:14px;display:grid;gap:10px;align-content:start}
.go-log p{margin:0;padding:10px 14px;border-radius:14px;max-width:88%;white-space:pre-line;overflow-wrap:anywhere}
.go-log .o{background:var(--go-soft);justify-self:start}
.go-log .u{background:var(--go-accent);color:var(--go-on);justify-self:end}
.go-opts{flex:none;display:flex;flex-wrap:wrap;gap:8px;padding:0 14px 12px;max-height:168px;overflow-y:auto}
.go-opts:empty{display:none}
.go-opts button{min-height:44px;padding:8px 14px;border-radius:999px;border:1px solid var(--go-accent);background:none;color:inherit;font:600 15px Inter,system-ui,sans-serif;cursor:pointer}
.go-in{display:flex;gap:8px;padding:12px;border-top:1px solid var(--go-line)}
.go-in input{flex:1;min-width:0;min-height:44px;padding:8px 12px;border-radius:12px;border:1px solid var(--go-line);background:var(--go-field);color:var(--go-ink);font:16px Inter,system-ui,sans-serif}
.go-in button{min-width:44px;min-height:44px;padding:0 14px;border:0;border-radius:12px;background:var(--go-accent);color:var(--go-on);font:700 15px Inter,system-ui,sans-serif;cursor:pointer}
.go-in button.live{outline:3px solid var(--go-b)}
.go-hi{outline:3px solid var(--go-accent)!important;outline-offset:4px;border-radius:12px}
.go-btn:focus-visible,.go-panel :focus-visible{outline:3px solid #f2c94c;outline-offset:2px}
@keyframes go-float{50%{transform:translateY(-6px)}}
@keyframes go-pulse{50%{transform:scale(1.08)}}
@media (prefers-reduced-motion:reduce){.go-btn,.go-btn.talk{animation:none}}`;

const MONTHS = ['january','february','march','april','may','june','july','august','september','october','november','december'];
const DAYS = ['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];

// Finds the first allowed date that fits words such as "Saturday", "9 January" or "the 14th".
function matchDate(text, dates) {
  const t = text.toLowerCase();
  const num = (t.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/) || [])[1];
  const mon = MONTHS.findIndex(m => new RegExp('\\b' + m.slice(0, 3)).test(t));
  const wd = DAYS.findIndex(d => new RegExp('\\b' + d.slice(0, 3)).test(t));
  if (!num && wd < 0) return null;
  return dates.find(d => (!num || d.getDate() === +num) && (mon < 0 || d.getMonth() === mon) && (num || wd < 0 || d.getDay() === wd)) || null;
}

function GuideOrb(cfg) {
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; if (tag === 'button') e.type = 'button'; return e; };
  document.head.append(Object.assign(make('style'), {textContent: css}));
  const root = make('div');
  for (const [k, v] of Object.entries(cfg.theme)) root.style.setProperty('--go-' + k, v);

  const tip = make('div', 'go-tip', cfg.tip);
  const btn = make('button', 'go-btn'); btn.setAttribute('aria-label', 'Open ' + cfg.name); btn.setAttribute('aria-expanded', 'false');
  const panel = make('section', 'go-panel'); panel.hidden = true; panel.setAttribute('aria-label', cfg.name);
  const hd = make('div', 'go-hd');
  const sound = make('button', '', 'Sound on'), close = make('button', '', 'Close');
  hd.append(make('span', '', cfg.name), sound, close);
  const log = make('div', 'go-log'); log.setAttribute('aria-live', 'polite');
  const opts = make('div', 'go-opts');
  const form = make('form', 'go-in');
  const input = make('input'); input.setAttribute('aria-label', 'Your answer'); input.placeholder = 'Type your answer';
  const mic = make('button', '', 'Talk'), send = make('button', '', 'Send'); send.type = 'submit';
  form.append(input, mic, send); panel.append(hd, log, opts, form); root.append(tip, panel, btn); document.body.append(root);

  let i = -1, muted = false, busy = false, hi = null;
  const synth = window.speechSynthesis;
  const hush = () => { synth?.cancel(); btn.classList.remove('talk'); };
  const speak = text => {
    if (muted || !synth || panel.hidden) return;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    const v = synth.getVoices().find(x => /en[-_]GB/i.test(x.lang)); if (v) u.voice = v;
    u.onstart = () => btn.classList.add('talk');
    u.onend = u.onerror = () => btn.classList.remove('talk');
    synth.speak(u);
  };
  const line = (who, text) => { log.append(make('p', who, text)); log.scrollTop = log.scrollHeight; };
  const say = text => { line('o', text); speak(text); };
  const light = el => { hi?.classList.remove('go-hi'); hi = el || null; if (hi) { hi.classList.add('go-hi'); hi.scrollIntoView({block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'}); } };
  const buttons = (list, fn) => { opts.replaceChildren(...list.map(o => { const b = make('button', '', o.label || o); b.onclick = () => fn(o); return b; })); log.scrollTop = log.scrollHeight; };

  function ask(prefix) {
    const s = cfg.steps[i];
    if (!s) return review(prefix);
    say((prefix ? prefix + ' ' : '') + s.ask);
    light(s.el?.());
    const list = s.options?.() || [];
    buttons([...list, ...(s.optional ? [{label: 'Skip', skip: true}] : [])], o => {
      line('u', o.label || o);
      if (o.skip) return next();
      s.set(o); next();
    });
  }
  const next = () => { i++; ask(); };

  function review(prefix) {
    light(null);
    say((prefix ? prefix + ' ' : '') + 'Here is what I have:\n' + cfg.summary() + '\nShall I go ahead?');
    buttons(['Yes, go ahead', 'Start again'], o => { line('u', o); done(o === 'Yes, go ahead'); });
  }
  function done(yes) {
    if (!yes) { i = 0; return ask('No problem.'); }
    buttons([], () => {}); say(cfg.finish()); buttons(['Book something else'], () => { i = 0; ask(); });
  }

  function answer(text) {
    line('u', text);
    const s = cfg.steps[i];
    const asking = /\?|^(how|what|when|where|who|why|can|could|do|does|is|are|which|will)\b/i.test(text);
    // On free-text steps only a clear question goes to the FAQ, so a job description is never mistaken for one.
    if (asking) {
      const f = cfg.faq.find(q => q.when.test(text));
      if (f || s) return ask((f ? f.say : cfg.unsure) + (s ? '\n' : ''));
    }
    if (!s) return done(/\b(yes|yeah|yep|ok|okay|sure|go)\b/i.test(text));
    if (s.optional && /^(skip|no|none|nothing)\b/i.test(text)) return next();
    if (s.dates) {
      const d = matchDate(text, s.dates());
      return d ? (s.set({date: d}), next()) : ask("I can't offer that day. Please pick another.");
    }
    if (s.options) {
      const t = text.toLowerCase();
      const o = s.options().find(x => { const l = (x.label || x).toLowerCase(); return t.includes(l) || l.includes(t) || (x.words && x.words.test(t)); });
      return o ? (s.set(o), next()) : ask("I didn't catch that. Please tap one.");
    }
    const bad = s.check?.(text); if (bad) return ask(bad);
    s.set(text); next();
  }
  form.onsubmit = e => { e.preventDefault(); const t = input.value.trim(); if (!t) return; input.value = ''; hush(); answer(t); };

  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  // Previews inside a frame can't use the microphone, so Talk shows only on a real web address.
  if (!Rec || window.self !== window.top) mic.style.display = 'none';
  mic.onclick = () => {
    if (busy) return; hush();
    const r = new Rec(); r.lang = 'en-GB'; r.interimResults = false;
    busy = true; mic.classList.add('live'); mic.textContent = 'Listening';
    const stop = () => { busy = false; mic.classList.remove('live'); mic.textContent = 'Talk'; };
    r.onresult = e => { stop(); answer(e.results[0][0].transcript.replace(/[.]$/, '')); };
    r.onerror = e => { stop(); line('o', e.error === 'no-speech' ? "I didn't hear anything. Try again, or type." : "I can't use the microphone here. Please type or tap instead."); };
    r.onend = stop;
    try { r.start(); } catch { stop(); }
  };

  const toggle = open => {
    panel.hidden = !open; tip.hidden = true; btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', (open ? 'Close ' : 'Open ') + cfg.name);
    if (!open) { hush(); light(null); return; }
    if (i < 0) { i = 0; ask(cfg.hello); }
  };
  btn.onclick = () => toggle(panel.hidden);
  close.onclick = () => { toggle(false); btn.focus(); };
  sound.onclick = () => { muted = !muted; sound.textContent = muted ? 'Sound off' : 'Sound on'; if (muted) hush(); };
  panel.addEventListener('keydown', e => { if (e.key === 'Escape') close.click(); });
}
window.GuideOrb = GuideOrb;

const $ = id => document.getElementById(id);
const fill = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input', {bubbles: true})); };
const ukPostcode = t => /^[a-z]{1,2}\d[a-z\d]?(\s*\d[a-z]{2})?$/i.test(t.trim()) ? '' : "That doesn't look like a postcode.";
const nice = d => d.toLocaleDateString('en-GB', {weekday: 'short', day: 'numeric', month: 'short'});

/* ---------- The Young Brothers ---------- */
if ($('svcChips')) {
  const chips = id => [...$(id).querySelectorAll('.chip')];
  const press = b => { if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); };
  const only = (id, v) => chips(id).forEach(c => { if ((c.dataset.v === v) !== (c.getAttribute('aria-pressed') === 'true')) c.click(); });
  const dayBtns = () => [...$('days').querySelectorAll('.day')];
  const toDate = b => { const [y, m, d] = b.dataset.k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const words = {Gardening: /garden|grass|lawn|hedge|weed/, 'Bin washing': /\bbins?\b/, 'Gutter washing': /gutter/, 'Patio cleaning': /patio/, 'Car washing': /\bcar\b/, 'Furniture building': /furniture|flat.?pack|shel(f|ves)|wardrobe|table/, Cleaning: /clean|garage|driveway/};
  const on = id => chips(id).filter(c => c.getAttribute('aria-pressed') === 'true').map(c => c.dataset.v).join(', ');
  GuideOrb({
    name: 'Young Brothers helper', tip: 'Need a hand?',
    theme: {a: '#5cc24f', b: '#f2c94c', base: '#9fc3ef', panel: '#ffffff', ink: '#0f1f3a', line: '#cfd8c9', soft: '#eaf6e6', accent: '#0f1f3a', on: '#ffffff', field: '#ffffff'},
    hello: "Hi! I'll help you book. It only takes a minute.",
    unsure: "I'm not sure about that one. The brothers can answer it when you send your request.",
    faq: [
      {when: /price|cost|much|charge|quote/i, say: 'Prices start from £8 a bin, £10 a car and £20 an hour for gardening. You get a fixed price before any work starts.'},
      {when: /area|where|cover|come to/i, say: 'They cover Waterloo, Crosby, Seaforth and nearby.'},
      {when: /pay/i, say: 'You pay once the job is done and you are happy.'},
      {when: /ladder|gutter/i, say: 'Gutters are cleared from the ground with a gutter vacuum. No ladders.'},
      {when: /who|old|brothers/i, say: 'Three brothers from Waterloo, earning their own money by helping neighbours.'},
      {when: /when|time|hours|weekend/i, say: 'They work after school, at weekends and in the holidays, between 7am and 7pm.'}
    ],
    steps: [
      {ask: 'What do you need done?', el: () => $('svcChips'), options: () => chips('svcChips').map(c => ({label: c.dataset.v, words: words[c.dataset.v]})), set: o => only('svcChips', o.label)},
      {ask: 'Tell me about it in your own words.', el: () => $('job'), set: t => fill('job', t)},
      {ask: 'Roughly how big is it?', el: () => $('sizeChips'), options: () => chips('sizeChips').map(c => ({label: c.dataset.v})), set: o => only('sizeChips', o.label)},
      {ask: 'Which day suits you?', el: () => $('days'), dates: () => dayBtns().map(toDate), options: () => dayBtns().map(b => ({label: nice(toDate(b)), date: toDate(b)})),
        set: o => press(dayBtns().find(b => +toDate(b) === +o.date))},
      {ask: 'And what time?', el: () => $('slots'), options: () => chips('slots').map(c => ({label: c.dataset.v})), set: o => press(chips('slots').find(c => c.dataset.v === o.label))},
      {ask: "What's your name?", el: () => $('name'), set: t => fill('name', t)},
      {ask: "What's your postcode?", el: () => $('postcode'), check: ukPostcode, set: t => fill('postcode', t.toUpperCase())},
      {ask: 'Your house number and street?', el: () => $('addr'), set: t => fill('addr', t)}
    ],
    summary: () => { const d = dayBtns().find(b => b.getAttribute('aria-pressed') === 'true'); return `${on('svcChips')}: ${$('job').value}\n${d ? nice(toDate(d)) : ''}, ${on('slots')}\n${$('name').value}, ${$('addr').value}, ${$('postcode').value}`; },
    finish: () => {
      $('f').requestSubmit();
      if ($('err').textContent) return $('err').textContent;
      return $('waLink').style.display === 'none' ? "Your message is written, but the brothers' WhatsApp number isn't on the site yet. You can copy it from the form."
        : 'Your message is ready. Tap Open WhatsApp on the form, add a photo of the job and send it.';
    }
  });
}

/* ---------- GadgetMode drone page ---------- */
if ($('gm-form')) {
  const live = /myshopify|gadgetmode/.test(location.hostname);
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const all = () => { const out = [], d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + 7); for (let n = 0; n < 173; n++) { out.push(new Date(d)); d.setDate(d.getDate() + 1); } return out; };
  const goTo = d => {
    for (let n = 0; n < 8 && !$('gm-prev').disabled; n++) $('gm-prev').click();
    for (let n = 0; n < 8; n++) { const b = $('gm-days').querySelector(`[data-k="${iso(d)}"]`); if (b) { if (!b.disabled) b.click(); return; } if ($('gm-next').disabled) return; $('gm-next').click(); }
  };
  const sel = id => [...$(id).options].map(o => ({label: o.text}));
  const choose = (id, o) => { $(id).value = [...$(id).options].find(x => x.text === o.label).value; };
  const packWords = [/^photos?$|aerial photos/, /video|film/, /premium|showcase|everything/, /roof|gutter|chimney/, /build|progress|site/, /reel|social|tiktok|instagram/, /lesson|beginner|learn/, /else|other/];
  GuideOrb({
    name: 'Drone guide', tip: 'Ask me about filming',
    theme: {a: '#22e4ff', b: '#ff3db8', base: '#3a3f86', panel: '#141a33', ink: '#f4f6ff', line: '#343c66', soft: '#222a4d', accent: '#22e4ff', on: '#0b0f1f', field: '#0b0f1f'},
    hello: "Hello. I'll help you plan your flight. Ask me anything, or answer a few quick questions.",
    unsure: "I'll check that with Jerzy. Add it to your notes and he'll answer when he replies.",
    faq: [
      {when: /insur|licen[cs]|qualif|certif|legal/i, say: 'Paid filming opens once all registrations and insurance are confirmed. You can send a request now and Jerzy will reply with the details.'},
      {when: /richmond|royal park|\bpark|airport|allowed|permission|permit/i, say: "Some places, such as royal parks and areas near airports, need special permission or can't be flown. Send the postcode and Jerzy will check the airspace first."},
      {when: /golden|sunset|best time|light/i, say: 'Golden hour, just before sunset, gives long shadows and warm brick. For a clear roof check, soft midday cloud is better because it cuts the glare.'},
      {when: /which drone|buy|recommend/i, say: "Start with what you want to film. For most beginners a light camera drone with steady hover is easiest. Buying advice is free, so tell Jerzy your budget in the notes."},
      {when: /roof|gutter|chimney/i, say: 'A roof check gives you close-up photos of tiles, chimney and gutters without ladders, from £99. It is a visual check, not a survey.'},
      {when: /price|cost|much|charge/i, say: 'Photos are £149, photos and video £249, and the Premium Showcase £349. Travel in London and the South East is included.'},
      {when: /rain|weather|wind|cancel/i, say: "If it isn't safe to fly on the day, we move the date at no cost."},
      {when: /long|deliver|ready|receive/i, say: 'You get edited photos and video within 5 working days of the flight.'},
      {when: /area|where|poland|travel/i, say: 'London and the South East are included. Poland and further afield are on request.'},
      {when: /notice|soon|when/i, say: 'Please give one to two weeks. That leaves time to check airspace, permissions and weather.'}
    ],
    steps: [
      {ask: 'What would you like filmed?', el: () => $('gm-notes'), set: t => fill('gm-notes', t)},
      {ask: 'Which package fits best?', el: () => $('gm-pack'), options: () => sel('gm-pack').map((o, n) => ({...o, words: packWords[n]})), set: o => choose('gm-pack', o)},
      {ask: 'Which day? Tap one, or type a date such as 9 January.', el: () => $('gm-days'),
        dates: () => all(), options: () => all().filter(d => d.getDay() % 6 === 0).slice(0, 6).map(d => ({label: nice(d), date: d})), set: o => goTo(o.date)},
      {ask: 'What time of day?', el: () => $('gm-time'), options: () => sel('gm-time').map(o => ({...o, words: /golden/i.test(o.label) ? /golden|sunset|evening/ : undefined})), set: o => choose('gm-time', o)},
      {ask: "What's the postcode of the location?", el: () => $('gm-post'), check: ukPostcode, set: t => fill('gm-post', t.toUpperCase())},
      {ask: "What's your name?", el: () => $('gm-name'), set: t => fill('gm-name', t)},
      {ask: 'Your email address?', el: () => $('gm-email'), check: t => /^\S+@\S+\.\S+$/.test(t) ? '' : "That email doesn't look right. Typing it works best.", set: t => fill('gm-email', t)},
      {ask: 'A phone number, if you like.', optional: true, el: () => $('gm-phone'), set: t => fill('gm-phone', t)}
    ],
    summary: () => `${$('gm-pack').value}\n${$('gm-picked').textContent}, ${$('gm-time').value}\n${$('gm-notes').value}\n${$('gm-name').value}, ${$('gm-post').value}, ${$('gm-email').value}`,
    finish: () => {
      if (!$('gm-date').value) return "That date isn't free any more. Please pick another on the calendar.";
      if (!live) return 'This is the preview page, so nothing has been sent. On the live site your request goes to Jerzy, who replies within 48 hours.';
      $('gm-form').requestSubmit();
      return 'Sending your request now. Jerzy will reply within 48 hours.';
    }
  });
}
})();
