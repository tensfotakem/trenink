(function () {
  const $ = s => document.querySelector(s);
  const ui = $('#ui'), sheet = $('#sheet'), KEY = 'trenink-v1';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
  const days = ['A', 'B', 'C'];
  const plural = (n, a, b, c) => n === 1 ? a : n > 1 && n < 5 ? b : c;

  // ---------- data ----------
  // Uložená i importovaná data projdou stejnou kontrolou, aby poškozená záloha aplikaci nerozbila.
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  function clean(o) {
    o = o && typeof o === 'object' ? o : {};
    const s = { step: num(o.step, 0.5, 5, 2), sound: o.sound !== false, next: days.includes(o.next) ? o.next : 'A', ex: {}, log: [], cur: null };
    for (const id in EX) {
      const e = o.ex && o.ex[id];
      if (e && typeof e === 'object') s.ex[id] = { kg: num(e.kg, 2, 24, undefined), band: num(e.band, 0, 2, undefined), reps: num(e.reps, 1, 300, undefined) };
    }
    const sets = src => {
      const r = {};
      for (const id in EX) if (src && Array.isArray(src[id])) r[id] = src[id].map(x => ({ w: num(x && x.w, 0, 24, 0), r: num(x && x.r, 0, 300, 0) }));
      return r;
    };
    if (Array.isArray(o.log)) for (const l of o.log) if (l && days.includes(l.day) && num(l.t, 0, 1e14, 0)) s.log.push({ t: l.t, day: l.day, min: num(l.min, 0, 600, 0), sets: sets(l.sets) });
    const c = o.cur;
    if (c && days.includes(c.day)) {
      const items = PLAN[c.day].items, i = Math.floor(num(c.i, 0, items.length - 1, 0));
      s.cur = {
        day: c.day, t: num(c.t, 0, 1e14, Date.now()), i, s: Math.floor(num(c.s, 0, 9, 0)), done: sets(c.done), pain: {}, skip: {},
        rest: num(c.rest, 0, 1e14, 0), restLen: num(c.restLen, 0, 900, 0), load: c.load === null ? null : num(c.load, 0, 24, null), reps: num(c.reps, 1, 300, 10)
      };
      for (const id in EX) { if (c.pain && c.pain[id]) s.cur.pain[id] = 1; if (c.skip && c.skip[id]) s.cur.skip[id] = 1; }
    }
    return s;
  }
  let S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = clean({}); }
  let saveFailed = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch (e) { saveFailed = true; } };

  const isKg = it => it.kg !== undefined, isBand = it => it.band !== undefined;
  const loadOf = it => {
    const e = S.ex[it.id] || {};
    return isKg(it) ? (e.kg === undefined ? it.kg : e.kg) : isBand(it) ? (e.band === undefined ? it.band : e.band) : null;
  };
  const repsOf = it => Math.min(it.hi, Math.max(it.lo, (S.ex[it.id] || {}).reps || it.lo));
  const loadText = (it, l) => isKg(it) ? (EX[it.id].one ? '' : '2× ') + fmt(l) + ' kg' : isBand(it) ? BANDS[l] + ' guma' : 'Vlastní váha';
  const unit = it => it.sec ? 's' : '×';
  const total = it => it.sets + (it.prep ? 1 : 0);
  const snap = kg => Math.min(24, Math.max(2, 2 + Math.round((kg - 2) / S.step) * S.step));

  // ---------- zvuk, displej ----------
  let ac = null, lock = null;
  function wakeAudio() {
    try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume(); } catch (e) {}
  }
  function beep(n) {
    if (!S.sound || !ac) return;
    for (let k = 0; k < n; k++) {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + k * 0.22;
      o.frequency.value = k === n - 1 ? 1046 : 784;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + 0.2);
    }
  }
  async function keepAwake(on) {
    try {
      if (on && !lock && 'wakeLock' in navigator && !document.hidden) {
        lock = await navigator.wakeLock.request('screen');
        lock.addEventListener('release', () => { lock = null; });
      } else if (!on && lock) { await lock.release(); }
    } catch (e) {}
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'work') keepAwake(true); });

  // ---------- obrazovky ----------
  const stage = new Stage($('#stage'));
  let view = 'home', day = S.cur ? S.cur.day : S.next, picked = null, hold = 0, timer = null;
  const setDay = d => {
    document.body.dataset.day = d;
    $('meta[name=theme-color]').content = { A: '#f0a58e', B: '#8fcbb8', C: '#ecc566' }[d];
  };
  const tabs = on => `<nav class="tabs">${[['home', 'Trénink'], ['history', 'Historie'], ['settings', 'Nastavení']]
    .map(([k, t]) => `<button data-a="tab" data-v="${k}" class="${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''}>${t}</button>`).join('')}</nav>`;

  function weekCount() {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return S.log.filter(l => l.t >= d.getTime()).length;
  }

  function render() {
    clearInterval(timer);
    document.body.dataset.view = view === 'home' ? 'home' : view === 'work' ? 'work' : 'plain';
    ({ home, work, history, settings })[view]();
    if (saveFailed) ui.insertAdjacentHTML('beforeend', '<p class="soft" role="alert" style="position:absolute;top:var(--top);left:20px">Data se nedaří uložit.</p>');
  }

  function home() {
    keepAwake(false);
    setDay(day);
    const p = PLAN[day], items = p.items, n = weekCount(), last = S.log[S.log.length - 1];
    if (!picked || !items.some(i => i.id === picked)) picked = items.find(i => !i.warm).id;
    const it = items.find(i => i.id === picked);
    stage.show(EX[picked], isKg(it) ? loadOf(it) : 8);
    const recent = last && new Date(last.t).toDateString() === new Date().toDateString();
    ui.innerHTML = `
      <header class="head"><div><h1>Trénink ${day}</h1><p class="soft">${recent && !S.cur ? 'Dnes máš hotovo, další až zítra.' : p.title + ', asi 45 minut'}</p></div>
        <div class="week" role="img" aria-label="Tento týden ${n} ze 3 tréninků">${[0, 1, 2].map(i => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></header>
      <section class="homebody"><div class="list">${items.map(i => `
        <button class="item ${i.id === picked ? 'on' : ''}" data-a="pick" data-v="${i.id}"><b>${EX[i.id].name}</b><span>${i.warm ? 'rozcvička' : `${i.sets} × ${repsOf(i)}${i.sec ? ' s' : ''}${isKg(i) ? ', ' + fmt(loadOf(i)) + ' kg' : ''}`}</span></button>`).join('')}</div>
        <div class="duo"><button class="mini" data-a="cycle" aria-label="Vybrat jiný trénink">${days.map(d => d === day ? `<b>${d}</b>` : `<span class="soft">${d}</span>`).join(' ')}</button>
        <button class="big" data-a="start">${S.cur && S.cur.day === day ? 'Pokračovat' : 'Začít trénink'}</button></div></section>${tabs('home')}`;
    if (keepScroll) { $('.list').scrollTop = keepScroll; keepScroll = 0; }
  }
  let keepScroll = 0;

  const item = () => PLAN[S.cur.day].items[S.cur.i];
  const isPrep = () => !!item().prep && S.cur.s === 0;
  function loadSet() {
    const c = S.cur, it = item(), l = loadOf(it);
    if (isPrep()) { c.load = isKg(it) ? snap(l * 0.5) : l; c.reps = 10; } else { c.load = l; c.reps = repsOf(it); }
  }
  function start() {
    wakeAudio();
    if (S.cur && S.cur.day !== day) {
      if (!confirm(`Máš rozdělaný trénink ${S.cur.day}. Zahodit ho a začít trénink ${day}?`)) return;
      S.cur = null;
    }
    if (!S.cur) { S.cur = { day, t: Date.now(), i: 0, s: 0, done: {}, pain: {}, skip: {}, rest: 0, restLen: 0, load: null, reps: 0 }; loadSet(); }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    save(); view = 'work'; render();
  }

  function work() {
    keepAwake(true);
    const c = S.cur, it = item(), ex = EX[it.id], items = PLAN[c.day].items;
    setDay(c.day);
    stage.show(ex, isKg(it) ? c.load : 8);
    const bar = `<div class="bar"><button data-a="quit" aria-label="Zavřít trénink">×</button><div class="prog" role="img" aria-label="Cvik ${c.i + 1} z ${items.length}">${items.map((x, k) =>
      `<i style="--p:${k < c.i ? 100 : k === c.i ? Math.round(c.s / total(x) * 100) : 0}%"></i>`).join('')}</div><button data-a="info" aria-label="Technika cviku">?</button></div>`;
    const resting = c.rest > Date.now();
    if (resting) {
      ui.innerHTML = bar + `<section class="panel"><p style="font-weight:650">Pauza</p><div class="count" id="cnt" role="timer"></div>
        <div class="next"><p class="soft">${c.s === 0 ? 'Další cvik' : 'Další série'}</p><h2>${ex.name}</h2><p>${it.warm ? '' : (isPrep() ? 'Rozcvičovací série, ' : `Série ${c.s + 1 - (it.prep ? 1 : 0)} z ${it.sets}, `)}${loadText(it, c.load)}, ${c.reps} ${unit(it)}</p>${c.s === 0 && ex.setup ? `<p class="soft">${ex.setup}</p>` : ''}</div>
        <div class="duo"><button class="mini" data-a="more">+15 s</button><button class="big" data-a="go">Jdu na to</button></div></section>`;
      const tick = () => {
        const left = Math.ceil((c.rest - Date.now()) / 1000);
        if (left <= 0) { c.rest = 0; save(); beep(3); render(); return; }
        $('#cnt').textContent = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
      };
      timer = setInterval(tick, 200); tick();
      return;
    }
    const dots = Array.from({ length: total(it) }, (_, k) => `<i class="${k < c.s ? 'on' : k === c.s ? 'now' : ''}"></i>`).join('');
    const label = it.warm ? 'Rozcvička' : isPrep() ? 'Rozcvičovací série' : `Série ${c.s + 1 - (it.prep ? 1 : 0)} z ${it.sets}`;
    const pm = k => `<div class="pm"><button data-a="${k}" data-v="-1" aria-label="Ubrat">−</button><button data-a="${k}" data-v="1" aria-label="Přidat">+</button></div>`;
    const loadBox = isKg(it) ? `<div class="num"><strong>${fmt(c.load)}<small>kg</small></strong><p>${ex.one ? 'jedna činka' : 'každá činka'}</p>${pm('load')}</div>`
      : isBand(it) ? `<div class="num"><strong class="word">${BANDS[c.load]}</strong><p>guma</p>${pm('load')}</div>` : '';
    ui.innerHTML = bar + `<section class="panel"><div class="title"><div><h1>${ex.name}</h1><p class="soft">${ex.target}</p></div></div>
      <div class="setline">${dots}<span>${label}</span></div>
      <div class="nums ${loadBox ? '' : 'solo'}">${loadBox}<div class="num"><strong id="reps">${c.reps}<small>${unit(it)}</small></strong><p>${it.sec ? 'sekund výdrž' : it.side ? 'na každou stranu' : plural(c.reps, 'opakování', 'opakování', 'opakování')}</p>${pm('reps')}</div></div>
      <button class="big" data-a="${it.sec ? 'hold' : 'done'}">${it.sec ? 'Spustit čas' : 'Hotovo'}</button></section>`;
    hold = 0;
  }

  function startHold(btn) {
    const c = S.cur;
    wakeAudio();
    if (hold) { // předčasné ukončení zapíše skutečně odcvičený čas
      c.reps = Math.max(1, Math.round((Date.now() - hold) / 1000)); hold = 0; done(); return;
    }
    hold = Date.now(); const goal = c.reps;
    btn.textContent = 'Ukončit dřív';
    ui.querySelectorAll('.pm button').forEach(b => { b.disabled = true; b.style.opacity = 0.3; });
    timer = setInterval(() => {
      const left = goal - Math.floor((Date.now() - hold) / 1000);
      if (left <= 0) { clearInterval(timer); hold = 0; beep(3); done(); return; }
      $('#reps').firstChild.nodeValue = left;
    }, 200);
  }

  function done() {
    const c = S.cur, it = item();
    wakeAudio();
    if (!it.warm && !isPrep()) {
      (c.done[it.id] = c.done[it.id] || []).push({ w: c.load === null ? 0 : c.load, r: c.reps });
    }
    const wasPrep = isPrep(), kept = { load: c.load, reps: c.reps };
    c.s++;
    if (c.s >= total(it)) { nextEx(it.rest); return; }
    loadSet();
    if (!wasPrep) c.load = kept.load; // ručně změněná zátěž platí i pro další série
    rest(wasPrep ? 45 : it.rest);
  }
  function nextEx(r) {
    const c = S.cur;
    if (c.i + 1 >= PLAN[c.day].items.length) { finish(); return; }
    c.i++; c.s = 0; loadSet(); rest(r);
  }
  function rest(sec) { S.cur.restLen = sec; S.cur.rest = sec ? Date.now() + sec * 1000 : 0; save(); render(); }

  // Dvojitá progrese: nejdřív přibývají opakování, na horní hranici se zvedne zátěž.
  function progress(it, sets, pain) {
    const l = loadOf(it), e = { reps: repsOf(it) };
    if (isKg(it)) e.kg = l;
    if (isBand(it)) e.band = l;
    let msg = '';
    if (pain) {
      e.reps = it.lo;
      if (isKg(it)) e.kg = Math.max(2, l - 2 * S.step);
      if (isBand(it)) e.band = Math.max(0, l - 1);
      msg = isKg(it) && e.kg < l ? `příště ${fmt(e.kg)} kg` : isBand(it) && e.band < l ? `příště ${BANDS[e.band].toLowerCase()} guma` : 'příště opatrně, nebo vynech';
    } else if (sets && sets.length) {
      const min = Math.min(...sets.map(s => s.r)), w = Math.min(...sets.map(s => s.w)), full = sets.length >= it.sets;
      if (isKg(it)) e.kg = w;
      if (isBand(it)) e.band = w;
      if (full && min >= it.hi) {
        if (isKg(it) && w + S.step <= 24) { e.kg = w + S.step; e.reps = it.lo; msg = `příště ${fmt(e.kg)} kg`; }
        else if (isBand(it) && w < 2) { e.band = w + 1; e.reps = it.lo; msg = `příště ${BANDS[e.band].toLowerCase()} guma`; }
        else e.reps = it.hi;
      } else if (full && min >= it.lo) {
        e.reps = Math.min(it.hi, min + (it.sec ? 5 : 1)); msg = `příště ${e.reps} ${unit(it)}`;
      } else if (min < it.lo) {
        e.reps = it.lo;
        if (Math.max(...sets.map(s => s.r)) < it.lo && isKg(it)) { e.kg = Math.max(2, w - S.step); msg = `příště ${fmt(e.kg)} kg`; }
      }
    } else return '';
    S.ex[it.id] = e;
    return msg;
  }

  function finish() {
    const c = S.cur, rows = [];
    for (const it of PLAN[c.day].items) {
      if (it.warm) continue;
      const msg = progress(it, c.done[it.id], c.pain[it.id]);
      if (msg) rows.push([EX[it.id].name, msg]);
    }
    const count = Object.values(c.done).reduce((s, x) => s + x.length, 0);
    const min = Math.min(600, Math.round((Date.now() - c.t) / 60000));
    if (count) {
      S.log.push({ t: Date.now(), day: c.day, min, sets: c.done });
      S.next = days[(days.indexOf(c.day) + 1) % 3];
    }
    S.cur = null; day = S.next; picked = null; view = 'home'; save(); render();
    if (count) openSheet(`<h1>Hotovo, dobrá práce</h1><p class="soft" style="margin-top:6px">${count} ${plural(count, 'série', 'série', 'sérií')} za ${min} min. Příště tě čeká trénink ${S.next}, dej si mezi tím aspoň den volna.</p>
      <div style="margin:18px 0">${rows.map(r => `<div class="grow"><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div><button class="big" data-a="close">Zavřít</button>`);
  }

  function info() {
    const it = item(), ex = EX[it.id];
    openSheet(`<h1>${ex.name}</h1>${ex.setup ? `<p style="margin-top:10px">${ex.setup}</p>` : ''}<ol>${ex.cues.map(x => `<li>${x}</li>`).join('')}</ol>
      <p class="watch"><b>Pozor:</b> ${ex.watch}</p><div class="btns"><button class="big" data-a="close">Rozumím</button>
      <button class="mini" data-a="skip">Přeskočit cvik</button>${it.warm ? '' : '<button class="mini" data-a="pain">Bolí mě to, ukončit cvik</button>'}</div>`);
  }

  function history() {
    setDay(day); keepAwake(false);
    const grow = [], seen = new Set();
    for (const d of days) for (const it of PLAN[d].items) {
      if (it.warm || seen.has(it.id)) continue;
      seen.add(it.id);
      const h = S.log.filter(l => l.sets[it.id] && l.sets[it.id].length).map(l => l.sets[it.id]);
      if (!h.length) continue;
      const top = x => isKg(it) ? fmt(Math.max(...x.map(s => s.w))) + ' kg' : Math.max(...x.map(s => s.r)) + ' ' + unit(it);
      const a = top(h[0]), b = top(h[h.length - 1]);
      grow.push(`<div class="grow"><b>${EX[it.id].name}</b><span>${a === b ? a : a + ' → ' + b}</span></div>`);
    }
    ui.innerHTML = `<div class="page"><h1>Historie</h1>${S.log.length ? '' : '<p>Zatím tu nic není. Po prvním tréninku tu uvidíš váhy, opakování a jak se zlepšuješ.</p>'}
      ${grow.length ? '<h2>Od začátku do teď</h2>' + grow.join('') + '<h2>Tréninky</h2>' : ''}
      ${S.log.slice(-60).reverse().map(l => `<div class="log"><b>Trénink ${l.day}, ${esc(new Date(l.t).toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' }))}</b><p>${l.min} min</p>
        ${PLAN[l.day].items.filter(i => l.sets[i.id] && l.sets[i.id].length).map(i => `<p>${EX[i.id].name}: ${isKg(i) ? fmt(Math.max(...l.sets[i.id].map(s => s.w))) + ' kg, ' : ''}${l.sets[i.id].map(s => s.r).join(', ')} ${i.sec ? 's' : 'opak.'}</p>`).join('')}</div>`).join('')}</div>${tabs('history')}`;
  }

  function settings() {
    setDay(day); keepAwake(false);
    ui.innerHTML = `<div class="page"><h1>Nastavení</h1>
      <label class="set">Krok váhy činek<select id="step">${[0.5, 1, 1.25, 2, 2.5, 4].map(v => `<option value="${v}" ${v === S.step ? 'selected' : ''}>${fmt(v)} kg</option>`).join('')}</select></label>
      <label class="set">Pípnutí na konci pauzy<select id="sound"><option value="1">Zapnuté</option><option value="0" ${S.sound ? '' : 'selected'}>Vypnuté</option></select></label>
      <h2>Záloha</h2><p class="soft">Data jsou jen v tomhle telefonu. Občas si je ulož.</p>
      <div class="btns"><button class="mini" data-a="export">Uložit zálohu</button><button class="mini" data-a="import">Obnovit ze zálohy</button><button class="mini" data-a="reset">Smazat všechna data</button></div>
      <input type="file" id="file" accept=".json,application/json" hidden>
      <h2>Když něco bolí</h2><p>Únava svalů je v pořádku, ostrá bolest v kloubu nebo v zádech ne. V tréninku klepni na otazník a cvik ukonči, příště bude lehčí. Pokud bolest trvá, zajdi za fyzioterapeutem.</p></div>${tabs('settings')}`;
    $('#step').onchange = e => { S.step = +e.target.value; save(); };
    $('#sound').onchange = e => { S.sound = e.target.value === '1'; save(); if (S.sound) { wakeAudio(); beep(2); } };
    $('#file').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const o = JSON.parse(await f.text());
        if (!o || !Array.isArray(o.log)) throw 0;
        if (!confirm('Nahradit současná data zálohou?')) return;
        S = clean(o); day = S.cur ? S.cur.day : S.next; save(); view = 'history'; render();
      } catch (err) { alert('Tenhle soubor není záloha z této aplikace.'); }
    };
  }
  async function exportData() {
    const f = new File([JSON.stringify(S)], `trenink-zaloha-${new Date().toISOString().slice(0, 10)}.json`, { type: 'application/json' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f] }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  function openSheet(html) { sheet.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; sheet.hidden = false; }
  const closeSheet = () => { sheet.hidden = true; sheet.innerHTML = ''; };

  const actions = {
    tab: v => { view = v; render(); },
    pick: v => { keepScroll = $('.list').scrollTop; picked = v; render(); },
    cycle: () => { day = days[(days.indexOf(day) + 1) % 3]; picked = null; render(); },
    start, info, done, close: closeSheet, export: exportData,
    hold: (v, b) => startHold(b),
    go: () => { wakeAudio(); S.cur.rest = 0; save(); render(); },
    more: () => { S.cur.rest += 15000; save(); },
    load: v => { const c = S.cur; c.load = isKg(item()) ? Math.min(24, Math.max(2, c.load + v * S.step)) : Math.min(2, Math.max(0, c.load + +v)); save(); render(); },
    reps: v => { const c = S.cur, k = item().sec ? 5 : 1; c.reps = Math.min(300, Math.max(k, c.reps + v * k)); save(); render(); },
    skip: () => { closeSheet(); S.cur.skip[item().id] = 1; nextEx(0); },
    pain: () => { closeSheet(); S.cur.pain[item().id] = 1; nextEx(30); },
    quit: () => openSheet(`<h1>Skončit trénink?</h1><p style="margin:10px 0 18px">Můžeš se k němu vrátit, nebo ho uložit tak, jak je.</p><div class="btns"><button class="big" data-a="close">Cvičit dál</button><button class="mini" data-a="leave">Odejít a dokončit později</button><button class="mini" data-a="end">Ukončit a uložit</button></div>`),
    leave: () => { closeSheet(); view = 'home'; day = S.cur.day; render(); },
    end: () => { closeSheet(); finish(); },
    import: () => $('#file').click(),
    reset: () => { if (confirm('Opravdu smazat historii i nastavené váhy? Nejde to vrátit.')) { S = clean({}); day = 'A'; save(); view = 'home'; render(); } }
  };
  document.addEventListener('click', e => {
    if (e.target === sheet) { closeSheet(); return; }
    const b = e.target.closest('[data-a]');
    if (b && !b.disabled) actions[b.dataset.a](b.dataset.v, b);
  });

  render();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
