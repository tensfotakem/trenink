(function () {
  const $ = s => document.querySelector(s);
  const ui = $('#ui'), sheet = $('#sheet'), KEY = 'trenink-v1';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = n => String(Math.round(n * 100) / 100).replace('.', ',');
  // Plán se řídí počtem dní, které sis vybral/a: 1 až 7 tréninků týdně má každý vlastní rozložení.
  const LISTS = {}; for (const d in PLAN) (LISTS[PLAN[d].n] = LISTS[PLAN[d].n] || []).push(d);
  const listOf = s => LISTS[s.days.length];
  // Přechod na jiný počet dní: zůstává stejný týden i zhruba stejné místo v něm.
  const moveTo = (d, s) => {
    if (PLAN[d].n === s.days.length) return d;
    const wk = l => l.filter(x => PLAN[x].week === PLAN[d].week), a = wk(LISTS[PLAN[d].n]), b = wk(listOf(s));
    return b[Math.min(b.length - 1, Math.round(a.indexOf(d) / a.length * b.length))];
  };
  const after = d => { const l = LISTS[PLAN[d].n], i = l.indexOf(d) + 1; return i < l.length ? moveTo(l[i], S) : listOf(S)[0]; };
  const label = d => `${PLAN[d].week}. týden, trénink ${PLAN[d].letter}`;
  const plural = (n, a, b, c) => n === 1 ? a : n > 1 && n < 5 ? b : c;

  // ---------- kalendář ----------
  // Dny jsou texty RRRR-MM-DD v místním čase; počítá se v poledne, aby nevadil přechod na letní čas.
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const toDate = x => { const [y, m, d] = x.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const plus = (x, n) => { const d = toDate(x); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());
  const say = (x, o) => toDate(x).toLocaleDateString('cs-CZ', o || { weekday: 'long', day: 'numeric', month: 'numeric' });
  const near = x => x === today() ? 'dnes' : x === plus(today(), 1) ? 'zítra' : say(x);
  const when = x => x === today() ? 'dnes' : x === plus(today(), 1) ? 'zítra' : ['v neděli', 'v pondělí', 'v úterý', 've středu', 've čtvrtek', 'v pátek', 'v sobotu'][toDate(x).getDay()] + ' ' + say(x, { day: 'numeric', month: 'numeric' });
  const wd = x => toDate(x).getDay();
  const apart = (a, b) => Math.round((toDate(b) - toDate(a)) / 864e5);
  // Regenerace podle svalů: stejný sval potřebuje S.heal dní (po náročném tréninku o den víc), jiný stačí další den.
  // Po dvou tréninkových dnech za sebou je den volna, pokud sis sám/sama nevybral/a delší řadu dní.
  const tired = d => new Set(PLAN[d].items.flatMap(i => i.warm ? [] : EX[i.id].load || []));
  function earliest(day, past) {
    const need = tired(day);
    let x = '';
    for (const h of past) {
      const y = plus(h.date, [...tired(h.day)].some(m => need.has(m)) ? S.heal + (h.hard ? 1 : 0) : 1);
      if (y > x) x = y;
    }
    const on = y => past.some(h => h.date === y);
    let run = 0; while (x && run < 9 && on(plus(x, -run - 1))) run++;
    if (run >= chain()) x = plus(x, 1);
    return x;
  }
  // nejdelší řada vybraných dní za sebou (přes konec týdne), nejméně 2
  const chain = () => {
    if (S.days.length === 7) return 99;
    let best = 2; for (const d of S.days) { let n = 1; while (S.days.includes((d + n) % 7)) n++; best = Math.max(best, n); }
    return best;
  };
  const past = () => S.log.slice(-8).map(l => ({ date: iso(new Date(l.t)), day: l.day, hard: l.hard }));
  const lastLog = () => S.log[S.log.length - 1];
  const ready = (d = S.next) => { const x = earliest(d, past()), t = today(); return x > t ? x : t; };
  const slotFrom = x => { while (!S.days.includes(wd(x))) x = plus(x, 1); return x; };
  const replan = () => { S.slot = S.due = slotFrom(ready()); };
  // slot = obvyklý den, který trénink zastupuje; po zpoždění se tak plán sám vrátí do rytmu.
  // Starší skluz než 3 dny se nedohání, jen se plán posune.
  function advance(slot, day, hist) {
    const last = hist[hist.length - 1].date;
    if (apart(slot, last) > 3) slot = last;
    slot = slotFrom(plus(slot, 1));
    const x = earliest(day, hist);
    return { slot, due: slot > x ? slot : x };
  }
  // Nesplněný termín se přesune na dnešek; pořadí tréninků zůstává.
  function roll() {
    const t = today();
    if (!S.due) replan();
    if (S.due < t && !S.cur) { S.missed = [...S.missed.slice(-60), S.due]; S.moved = S.due; S.due = ready(); save(); }
  }
  function upcoming(n) {
    const out = [], hist = past();
    let p = { due: S.due, slot: S.slot || S.due }, k = S.next;
    for (let i = 0; i < n; i++) {
      out.push({ date: p.due, day: k }); hist.push({ date: p.due, day: k }); if (hist.length > 8) hist.shift();
      k = after(k); p = advance(p.slot, k, hist);
    }
    return out;
  }

  // ---------- data ----------
  // Uložená i importovaná data projdou stejnou kontrolou, aby poškozená záloha aplikaci nerozbila.
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d;
  function clean(o) {
    o = o && typeof o === 'object' ? o : {};
    if (o.heal === undefined && (Array.isArray(o.days) || Array.isArray(o.log))) { // data z první verze (tréninky A–C, 3 dny)
      const conv = l => l && 'ABC'.includes(l.day) ? { ...l, day: '1' + l.day } : l;
      o = { ...o, days: undefined, next: undefined, due: '', moved: '', cur: null, log: Array.isArray(o.log) ? o.log.map(conv) : [] };
    }
    if (!(o.v >= 3)) { // ve verzi 3 si čtvrtek (C) a pátek (D) vyměnily obsah
      const swap = l => l && typeof l.day === 'string' ? { ...l, day: l.day.replace(/[CD]$/, x => x === 'C' ? 'D' : 'C') } : l;
      o = { ...o, log: Array.isArray(o.log) ? o.log.map(swap) : [], cur: swap(o.cur), next: typeof o.next === 'string' ? o.next.replace(/D$/, 'C') : o.next };
    }
    const s = { v: 6, swap: {}, step: num(o.step, 0.5, 5, 2), sound: o.sound !== false, next: '', ex: {}, log: [], cur: null };
    for (const d in PLAN) { // přehozené cviky: jen v rámci stejné skupiny
      const w = o.swap && o.swap[d];
      if (w && typeof w === 'object') PLAN[d].items.forEach((it, n) => { if (w[n] !== it.id && EX[it.id].alts.includes(w[n])) (s.swap[d] = s.swap[d] || {})[n] = w[n]; });
    }
    const isDay = x => typeof x === 'string' && /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x);
    s.days = Array.isArray(o.days) ? [...new Set(o.days)].filter(x => Number.isInteger(x) && x >= 0 && x < 7) : [];
    if (!s.days.length) s.days = [1, 2, 4, 5];
    s.from = PLAN[o.from] ? o.from : ''; // místo v plánu před změnou počtu dní, ať se překlikáváním neztratí
    s.next = PLAN[o.next] ? moveTo(o.next, s) : listOf(s)[0];
    s.heal = o.heal === 3 ? 3 : 2;
    s.slot = isDay(o.slot) ? o.slot : '';
    s.due = isDay(o.due) ? o.due : '';
    s.moved = isDay(o.moved) ? o.moved : '';
    s.missed = Array.isArray(o.missed) ? o.missed.filter(isDay) : [];
    for (const id in EX) {
      const e = o.ex && o.ex[id];
      if (!e || typeof e !== 'object') continue;
      if (!(o.v >= 5)) (s.redo = s.redo || {})[id] = { kg: num(e.kg, 2, 24, undefined), lvl: Math.floor(num(e.lvl, 0, 20, 0)) };
      else s.ex[id] = { rm: EX[id].kin ? num(e.rm, 1, 60, undefined) : undefined, w: num(e.w, 2, 24, undefined), r: num(e.r, 1, 300, undefined), band: num(e.band, 0, 2, undefined) };
    }
    const sets = src => {
      const r = {};
      for (const id in EX) if (src && Array.isArray(src[id])) r[id] = src[id].map(x => ({ w: num(x && x.w, 0, 24, 0), r: num(x && x.r, 0, 300, 0) }));
      return r;
    };
    if (Array.isArray(o.log)) for (const l of o.log) if (l && PLAN[l.day] && num(l.t, 0, 1e14, 0)) s.log.push({ t: l.t, day: l.day, min: num(l.min, 0, 600, 0), hard: !!l.hard, sets: sets(l.sets) });
    const c = o.cur;
    if (c && PLAN[c.day]) {
      const items = PLAN[c.day].items, i = Math.floor(num(c.i, 0, items.length - 1, 0));
      s.cur = {
        day: c.day, t: num(c.t, 0, 1e14, Date.now()), i, s: Math.floor(num(c.s, 0, 9, 0)), done: sets(c.done), pain: {}, skip: {},
        rest: num(c.rest, 0, 1e14, 0), restLen: num(c.restLen, 0, 900, 0), load: c.load === null ? null : num(c.load, 0, 24, null), reps: num(c.reps, 1, 300, 10)
      };
      for (const id in EX) { if (c.pain && c.pain[id]) s.cur.pain[id] = 1; if (c.skip && c.skip[id]) s.cur.skip[id] = 1; }
    }
    if (s.cur && !(o.v >= 6)) { s.cur.s = 0; s.cur.rest = 0; s.stale = 1; } // plán se změnil, rozdělaný cvik začne znovu
    return s;
  }
  let S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { S = clean({}); }
  let saveFailed = false;
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); saveFailed = false; } catch (e) { saveFailed = true; } };

  // Tréninkový den i s cviky, které sis přehodil za jiné na stejnou partii. Platí do dokončení tréninku.
  const itemsOf = d => PLAN[d].items.map((it, n) => S.swap[d] && S.swap[d][n] ? swapItem(d, n, S.swap[d][n]) : it);
  const altsOf = (d, n) => { const used = itemsOf(d).filter((_, k) => k !== n).map(i => i.id); return EX[PLAN[d].items[n].id].alts.filter(id => !used.includes(id)); };
  const logItems = l => Object.keys(l.sets).filter(id => l.sets[id].length).map(id => itemOf(id));
  const isKg = it => it.kg !== undefined, isBand = it => it.band !== undefined;
  // ---------- síla a progres ----------
  // U činek se z odcvičených sérií odhaduje síla (Epleyho vzorec: váha × (1 + opakování / 30)).
  // Z ní se pro každý trénink počítá váha i opakování podle rozsahu daného týdne. Výdrž: 3 sekundy = 1 opakování.
  const per = it => it.sec ? 3 : 1, inc = it => it.sec ? 5 : 1;
  const force = (w, r) => w * (1 + Math.min(25, r) / 30);
  const honest = rs => Math.max(Math.min(...rs), Math.round(rs.reduce((a, b) => a + b, 0) / rs.length) - 2); // nejslabší série, ale jeden výpadek nerozhoduje
  function measure(it, sets) {
    const by = new Map(), last = sets[sets.length - 1].w;
    for (const x of sets) by.set(x.w, [...(by.get(x.w) || []), x.r]);
    let best = null;
    for (const [w, rs] of by) {
      if (rs.length < 2 && w !== last) continue; // jedna série, po které sis ubral/a, se nepočítá
      const r = honest(rs), rm = force(w, r / per(it));
      if (!best || rm > best.rm) best = { w, r, rm };
    }
    return best;
  }
  const preset = id => { const it = itemOf(id); return force(it.kg, it.lo / per(it)); };
  // kolikrát silnější jsi proti výchozím vahám v dané skupině cviků
  function factor(g, skip) {
    const k = [];
    for (const id of KIN[g] || []) {
      if (id === skip) continue;
      const live = S.cur && S.cur.done[id], m = live && live.length ? measure(itemOf(id), live).rm : (S.ex[id] || {}).rm;
      if (m) k.push(m / preset(id));
    }
    return k.length ? k.reduce((a, b) => a + b, 0) / k.length : 0;
  }
  function strength(id) {
    const e = S.ex[id], g = EX[id].kin;
    if (e && e.rm) return e.rm;
    const own = factor(g, id), far = own ? 0 : factor(NEAR[g]);
    const k = own ? (own > 1 ? 1 + (own - 1) * 0.85 : own) : far ? 1 + (far - 1) * 0.5 : 1; // odhad je radši opatrnější
    return preset(id) * Math.min(3, Math.max(0.3, k));
  }
  const known = id => !!(S.ex[id] && (S.ex[id].rm || S.ex[id].r));
  function offer(it) {
    const e = S.ex[it.id] || {}, q = per(it), n = inc(it);
    if (!isKg(it)) {
      const w = isBand(it) ? (e.band === undefined ? it.band : e.band) : null;
      if (it.warm || !e.r) return { w, r: it.lo };
      if (it.easy && w > 0) return { w: w - 1, r: it.lo }; // lehký týden: slabší guma
      const r = it.easy ? Math.max(n, Math.round(e.r * 0.7 / n) * n) : Math.min(it.sec ? 90 : 30, e.r + n);
      return { w, r };
    }
    const rm = strength(it.id), can = w => q * 30 * (rm / w - 1) + 0.01; // kolik opakování by to mělo jít
    const list = []; for (let w = 2; w <= 24.001; w += S.step) list.push(w);
    if (e.w && !list.includes(e.w)) { list.push(e.w); list.sort((a, b) => a - b); }
    const most = (lo, f = 1) => list.filter(w => q * 30 * (rm * f / w - 1) + 0.01 >= lo).pop() || list[0];
    if (it.easy) return { w: most(it.lo, 0.85), r: it.lo };
    if (!e.rm) return { w: most(it.lo), r: it.lo };
    const aim = w => Math.floor(can(w) / n) * n + n, tol = it.sec ? 5 : 2;
    let w = e.w && aim(e.w) >= it.lo - tol && aim(e.w) <= it.hi ? e.w : most(it.lo), r = aim(w);
    if (r > it.hi) { // rozsah je splněný: těžší činka, jakmile s ní zvládneš rozumný počet
      const up = list[list.indexOf(w) + 1];
      if (up && (aim(up) >= it.lo - tol || r > it.hi + (it.sec ? 20 : 6))) { w = up; r = aim(up); }
    }
    return { w, r: Math.min(it.sec ? 90 : 25, Math.max(it.sec ? 10 : 4, r)) };
  }
  const loadOf = it => offer(it).w, repsOf = it => offer(it).r;
  const lastSets = id => { for (let i = S.log.length - 1; i >= 0; i--) if ((S.log[i].sets[id] || []).length) return S.log[i].sets[id]; };
  // Jedna věta: co bylo minule a co s tím dnes.
  function advice(it) {
    const o = offer(it), sets = lastSets(it.id);
    if (it.warm) return EX[it.id].target;
    if (!sets) return !isKg(it) ? EX[it.id].target : Math.abs(strength(it.id) / preset(it.id) - 1) > 0.02 ? 'Odhad podle podobných cviků, uprav si ho.' : 'Nastav váhu, kterou zvládneš.';
    const m = isKg(it) ? measure(it, sets) : { w: sets[sets.length - 1].w, r: honest(sets.map(x => x.r)) };
    const was = `Minule ${isKg(it) ? fmt(m.w) + ' kg ' : ''}× ${m.r}${it.sec ? ' s' : ''}, dnes `.replace(/Minule × /, 'Minule ');
    if (it.easy) return was + 'schválně lehčeji.';
    if (o.w > m.w) return was + 'přidej váhu.';
    if (o.w < m.w) return was + (o.r > m.r ? 'lehčeji a víc opakování.' : 'uber váhu.');
    return was + (o.r > m.r ? it.sec ? 'vydrž déle.' : 'zkus víc opakování.' : 'zopakuj to.');
  }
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
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (view === 'work') keepAwake(true); else if (view === 'home' || view === 'calendar') render(); });

  // ---------- obrazovky ----------
  const stage = new Stage($('#stage'));
  // Během cviku se střídají krátké připomínky: nastavení těla, provedení a kde to má být cítit.
  const hints = ex => {
    const b = ex.brief, c = ex.cues;
    if (!b) return c;
    const t = Object.entries(b.body).map(([k, v]) => `<b>${k}:</b> ${v}`);
    return [t[0], t[1], c[0], t[2], t[3], c[1], `<b>Pomůcka:</b> ${b.tip}`, c[2], `<b>Cítíš to:</b> ${b.feel}`, t[4]].filter(Boolean);
  };
  let hint = { ex: null, n: 0, t: 0 };
  setInterval(() => {
    const el = $('#cue');
    if (!el || !stage.ex || !sheet.hidden) return;
    if (Date.now() - hint.t < 5500) return;
    const list = hints(stage.ex);
    hint.n = (hint.n + 1) % list.length; hint.t = Date.now(); el.classList.add('swap');
    setTimeout(() => { if (el.isConnected) { el.innerHTML = hints(stage.ex)[hint.n]; el.classList.remove('swap'); } }, 220);
  }, 300);
  let view = 'home', day = S.cur ? S.cur.day : S.next, picked = null, hold = 0, timer = null;
  const ICON = {"home": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 9.5v5M6 7v10M18 7v10M21 9.5v5M6 12h12\"/></svg>", "calendar": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"4\" y=\"5.5\" width=\"16\" height=\"14.5\" rx=\"3.5\"/><path d=\"M4 10.5h16M8.5 3.5v4M15.5 3.5v4\"/></svg>", "history": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 19v-6M12 19V5M19 19v-9\"/></svg>", "settings": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M4 8h9M19 8h1M4 16h1M11 16h9\"/><circle cx=\"16\" cy=\"8\" r=\"2.6\"/><circle cx=\"8\" cy=\"16\" r=\"2.6\"/></svg>"};
  const tabs = on => `<nav class="tabs glass">${[['home', 'Trénink'], ['calendar', 'Kalendář'], ['history', 'Historie'], ['settings', 'Nastavení']]
    .map(([k, t]) => `<button data-a="tab" data-v="${k}" class="${k === on ? 'on' : ''}" ${k === on ? 'aria-current="page"' : ''}>${ICON[k]}<span>${t}</span></button>`).join('')}</nav>`;

  function weekCount() {
    const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7);
    return S.log.filter(l => l.t >= d.getTime()).length;
  }

  // Volné místo pro postavu. iOS aplikaci po spuštění ještě zvětší, proto se měří znovu při každé změně výšky.
  function fit() {
    const hole = $('.hole'), panel = $('.panel'), head = $('header');
    // panel i nadpis rostou podle textu, popisek a postava se jim přizpůsobí
    if (panel) ui.style.setProperty('--panel', panel.offsetHeight + 'px');
    if (head && view === 'home') ui.style.setProperty('--head', Math.round(head.getBoundingClientRect().bottom) + 'px');
    if (hole) { const b = hole.getBoundingClientRect(); stage.region = { top: b.top, height: b.height }; }
  }
  addEventListener('resize', fit);
  function render() {
    clearInterval(timer);
    document.body.dataset.view = view === 'home' ? 'home' : view === 'work' ? 'work' : 'plain';
    roll();
    ({ home, work, calendar, history, settings })[view]();
    fit();
    if (saveFailed) ui.insertAdjacentHTML('beforeend', '<p class="soft" role="alert" style="position:absolute;top:var(--top);left:20px">Data se nedaří uložit.</p>');
  }

  function home() {
    keepAwake(false);
    const p = PLAN[day], items = itemsOf(day), n = weekCount(), t = today();
    if (!picked || !items.some(i => i.id === picked)) picked = items.find(i => !i.warm).id;
    const it = items.find(i => i.id === picked);
    stage.show(EX[picked], isKg(it) ? loadOf(it) : 8);
    const sub = S.cur ? 'Rozdělaný trénink' : `${p.week}. týden: ${WEEKS[p.week - 1].name}${day !== S.next ? '' : S.due > t ? ', na řadě ' + when(S.due) : S.moved ? `, přesunuto z ${say(S.moved, { day: 'numeric', month: 'numeric' })}` : ', dnes na řadě'}`;
    ui.innerHTML = `
      <header class="head"><div><h1>${p.title}</h1><p class="soft">${sub}</p></div>
        <div class="week" role="img" aria-label="Tento týden ${n} ze ${S.days.length} tréninků">${S.days.map((_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</div></header><div class="hole"></div>
      <section class="homebody"><div class="list glass">${items.map((i, n) => `
        <button class="item ${i.id === picked ? 'on' : ''}" data-a="pick" data-v="${i.id}" data-n="${n}"><b>${EX[i.id].name}</b><span>${i.warm ? 'rozcvička' : `${i.sets} × ${repsOf(i)}${i.sec ? ' s' : ''}${isKg(i) ? ', ' + fmt(loadOf(i)) + ' kg' : ''}`}</span>${i.id === picked && altsOf(day, n).length > 1 ? `<i class="alt" role="button" aria-label="Vybrat jiný cvik" data-a="alts" data-v="${n}">⇄</i>` : ''}</button>`).join('')}</div>
        <div class="duo"><button class="mini glass" data-a="month4">Plán</button>
        <button class="big glass" data-a="start">${S.cur && S.cur.day === day ? 'Pokračovat' : 'Začít trénink'}</button></div></section>${tabs('home')}`;
    if (keepScroll) { $('.list').scrollTop = keepScroll; keepScroll = 0; }
  }
  let keepScroll = 0;

  const item = () => itemsOf(S.cur.day)[S.cur.i];
  const refit = () => { if (S.stale) { delete S.stale; delete S.cur.done[item().id]; loadSet(); } };
  const isPrep = () => !!item().prep && S.cur.s === 0;
  function loadSet() {
    const c = S.cur, it = item(), l = loadOf(it);
    if (isPrep()) { c.load = isKg(it) ? snap(l * 0.5) : l; c.reps = 10; } else { c.load = l; c.reps = repsOf(it); }
  }
  function start() {
    wakeAudio();
    if (S.cur && S.cur.day !== day) {
      if (!confirm(`Máš rozdělaný jiný trénink (${label(S.cur.day)}). Zahodit ho a začít tenhle?`)) return;
      S.cur = null;
    }
    if (!S.cur && ready(day) > today() && !confirm(`Tyhle svaly se ještě zotavují, lepší je cvičit až ${when(ready(day))}\nPřesto začít?`)) return;
    if (!S.cur) { S.cur = { day, t: Date.now(), i: 0, s: 0, done: {}, pain: {}, skip: {}, rest: 0, restLen: 0, load: null, reps: 0 }; loadSet(); }
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
    save(); view = 'work'; render();
  }

  function work() {
    keepAwake(true);
    const c = S.cur, it = item(), ex = EX[it.id], items = itemsOf(c.day), alts = altsOf(c.day, c.i);
    stage.show(ex, isKg(it) ? c.load : 8);
    if (hint.ex !== ex) hint = { ex, n: 0, t: Date.now() };
    const bar = `<div class="bar"><button class="glass" data-a="quit" aria-label="Zavřít trénink">×</button><div class="prog" role="img" aria-label="Cvik ${c.i + 1} z ${items.length}">${items.map((x, k) =>
      `<i style="--p:${k < c.i ? 100 : k === c.i ? Math.round(c.s / total(x) * 100) : 0}%"></i>`).join('')}</div><button class="glass" data-a="info" aria-label="Brief ke cviku">?</button></div>`;
    const cue = `<div class="hole"></div><button class="cue glass" data-a="info" id="cue">${hints(ex)[hint.n]}</button>`;
    const resting = c.rest > Date.now();
    if (resting) {
      ui.innerHTML = bar + cue + `<section class="panel glass"><p style="font-weight:650">Pauza</p><div class="count" id="cnt" role="timer"></div>
        <div class="next"><p class="soft">${c.s === 0 ? 'Další cvik' : 'Další série'}</p><h2>${ex.name}</h2><p>${it.warm ? '' : (isPrep() ? 'Rozcvičovací série, ' : `Série ${c.s + 1 - (it.prep ? 1 : 0)} z ${it.sets}, `)}${loadText(it, c.load)}, ${c.reps} ${unit(it)}</p>${c.s === 0 && ex.setup ? `<p class="soft">${ex.setup}</p>` : ''}</div>
        <div class="duo"><button class="mini glass" data-a="more">+15 s</button><button class="big glass" data-a="go">Jdu na to</button></div></section>`;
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
    ui.innerHTML = bar + cue + `<section class="panel glass"><div class="title"><h1>${ex.name}</h1>${alts.length > 1 ? `<button class="alt" data-a="alts" data-v="${c.i}" aria-label="Vybrat jiný cvik">⇄ ${alts.indexOf(it.id) + 1}/${alts.length}</button>` : ''}</div><p class="soft">${advice(it)}</p>
      <div class="setline">${dots}<span>${label}</span></div>
      <div class="nums ${loadBox ? '' : 'solo'}">${loadBox}<div class="num"><strong id="reps">${c.reps}<small>${unit(it)}</small></strong><p>${it.sec ? 'sekund výdrž' : it.side ? 'na každou stranu' : plural(c.reps, 'opakování', 'opakování', 'opakování')}</p>${pm('reps')}</div></div>
      <button class="big glass" data-a="${it.sec ? 'hold' : 'done'}">${it.sec ? 'Spustit čas' : 'Hotovo'}</button></section>`;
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
    if (!wasPrep) { c.load = kept.load; c.reps = kept.reps; } // ručně změněná zátěž i opakování platí i pro další série
    rest(wasPrep ? 45 : it.rest);
  }
  function nextEx(r) {
    const c = S.cur;
    if (c.i + 1 >= itemsOf(c.day).length) { finish(); return; }
    c.i++; c.s = 0; loadSet(); rest(r);
  }
  function rest(sec) { S.cur.restLen = sec; S.cur.rest = sec ? Date.now() + sec * 1000 : 0; save(); render(); }

  // Zapíše, co ses při cviku naučil/a o své síle. Vrací true, když se další nabídka mění.
  function progress(it, sets, pain) {
    const old = S.ex[it.id] || {}, kg = isKg(it);
    if (pain) {
      S.ex[it.id] = kg ? { rm: strength(it.id) * 0.85 } : { r: Math.max(inc(it), Math.round((old.r || it.lo) * 0.7 / inc(it)) * inc(it)), ...(isBand(it) ? { band: Math.max(0, loadOf(it) - 1) } : {}) };
      return true;
    }
    if (!sets || !sets.length) return false;
    if (kg) {
      const m = measure(it, sets), shown = loadOf(it);
      let rm = m.rm;
      if (it.easy) { if (rm <= strength(it.id)) return known(it.id); } // odlehčený týden sílu nesnižuje
      else if (old.rm && rm < old.rm && m.w >= shown) rm = (rm + old.rm) / 2; // jeden slabší den nic neznamená
      if (old.rm && rm > old.rm) { // zesílil/a jsi: část zlepšení dostanou i příbuzné cviky
        const g = 1 + Math.min(0.05, (rm / old.rm - 1) / 2);
        for (const id of KIN[EX[it.id].kin]) if (id !== it.id && S.ex[id] && S.ex[id].rm) S.ex[id] = { ...S.ex[id], rm: S.ex[id].rm * g };
      }
      S.ex[it.id] = { rm, w: m.w };
      return true;
    }
    const w = sets[sets.length - 1].w, same = !isBand(it) || w === loadOf(it);
    let r = honest(sets.filter(x => x.w === w).map(x => x.r));
    if (it.easy) r = Math.max(r, old.r || 0);
    else if (same && old.r > r) r = Math.round((r + old.r) / 2 / inc(it)) * inc(it);
    S.ex[it.id] = isBand(it) ? (r >= it.hi && w < 1 ? { band: w + 1, r: it.lo - 1 } : { band: w, r }) : { r };
    return true;
  }
  // Nejbližší trénink v plánu, kde se cvik zase objeví.
  function nextTime(id) {
    for (let d = S.next, k = 0; k < listOf(S).length; k++, d = after(d)) { const it = PLAN[d].items.find(i => i.id === id); if (it) return it; }
    return itemOf(id);
  }
  // Data ze starší verze: síla se dopočítá z historie.
  function relearn() {
    if (!S.redo) return;
    const e = S.redo; delete S.redo; const cur = S.cur; S.cur = null;
    for (const id in e) if (e[id].kg && EX[id].kin) S.ex[id] = { rm: force(e[id].kg, (itemOf(id).lo + e[id].lvl) / per(itemOf(id))) };
    for (const l of S.log) for (const it of logItems(l)) progress(itemOf(it.id, PLAN[l.day].week - 1), l.sets[it.id]);
    S.cur = cur; save();
  }
  relearn();

  function finish() {
    const c = S.cur, rows = [];
    const list = itemsOf(c.day).filter(it => !it.warm);
    // náročný = něco bolelo, nebo aspoň dva cviky vyšly výrazně hůř, než na co máš
    const weak = list.filter(it => {
      const d = c.done[it.id], e = S.ex[it.id];
      if (!d || !e || it.easy) return false;
      return e.rm ? measure(it, d).rm < e.rm * 0.9 : e.r && honest(d.map(x => x.r)) < e.r * 0.75;
    }).length;
    const moved = list.filter(it => progress(it, c.done[it.id], c.pain[it.id]));
    const count = Object.values(c.done).reduce((s, x) => s + x.length, 0);
    const min = Math.min(600, Math.round((Date.now() - c.t) / 60000));
    if (count) {
      const entry = { t: Date.now(), day: c.day, min, hard: weak > 1 || Object.keys(c.pain).length > 0, sets: c.done };
      S.log.push(entry);
      S.next = after(c.day); S.from = '';
      Object.assign(S, advance(S.slot || today(), S.next, past())); S.moved = '';
    }
    delete S.swap[c.day]; S.cur = null;
    for (const it of moved) { const x = nextTime(it.id), o = offer(x); rows.push([EX[it.id].name, `${isKg(x) ? fmt(o.w) + ' kg ' : isBand(x) ? BANDS[o.w].toLowerCase() + ' guma ' : ''}× ${o.r}${x.sec ? ' s' : ''}`.replace(/^× /, x.sec ? '' : '× ')]); }
    day = S.next; picked = null; view = 'home'; save(); render();
    if (count) openSheet(`<h1>Hotovo, dobrá práce</h1><p class="soft" style="margin-top:6px">${count} ${plural(count, 'série', 'série', 'sérií')} za ${min} min. Další je ${PLAN[S.next].title.toLowerCase()}, ${when(S.due)}${lastLog().hard ? '<br>Dnešek byl náročný, stejné svaly proto dostanou o den volna víc.' : ''}</p>${rows.length ? '<h2 style="margin-top:18px">Příště</h2>' : ''}
      <div style="margin:8px 0 18px">${rows.map(r => `<div class="grow"><b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div><button class="big glass" data-a="close">Zavřít</button>`);
  }

  function info() {
    const it = item();
    openSheet(`${briefHtml(it.id)}<div class="btns"><button class="big glass" data-a="close">Rozumím</button>
      <button class="mini glass" data-a="skip">Přeskočit cvik</button>${it.warm ? '' : '<button class="mini glass" data-a="pain">Bolí mě to, ukončit cvik</button>'}</div>`);
  }
  function briefHtml(id) {
    const ex = EX[id], b = ex.brief;
    return `<h1>${ex.name}</h1><p class="soft" style="margin-top:4px">${ex.target}</p>
      ${ex.setup ? `<p style="margin-top:12px">${ex.setup}</p>` : ''}
      ${b ? `<h2>Nastav tělo</h2><dl>${Object.entries(b.body).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` : ''}
      <h2>Proveď</h2><ol>${ex.cues.map(x => `<li>${x}</li>`).join('')}</ol>
      ${b ? `<h2>Pomůcka</h2><p>${b.tip}</p><h2>Kde to máš cítit</h2><p>${b.feel}</p><p class="soft" style="margin-top:4px">${b.not}</p>` : ''}
      <p class="watch"><b>Pozor:</b> ${ex.watch}</p>`;
  }

  // ---------- náhled tréninku z kalendáře ----------
  const dose = i => i.warm ? 'rozcvička' : `${i.sets} × ${repsOf(i)}${i.sec ? ' s' : ''}${isKg(i) ? ', ' + fmt(loadOf(i)) + ' kg' : isBand(i) ? ', ' + BANDS[loadOf(i)].toLowerCase() + ' guma' : ''}`;
  const logOn = x => S.log.filter(l => iso(new Date(l.t)) === x).pop();
  let open = null; // { date, day } právě otevřeného tréninku
  function peek(x) {
    const l = logOn(x), p = l || upcoming(110).find(q => q.date === x);
    if (!p) return;
    open = { date: x, day: p.day };
    const w = PLAN[p.day], items = l ? logItems(l) : itemsOf(p.day);
    const min = Math.round(items.reduce((s, i) => s + i.sets * ((i.side ? 2 : 1) * (i.sec ? i.lo : i.lo * 4) + i.rest), 0) / 60);
    const text = i => l ? `${isKg(i) ? fmt(Math.max(...l.sets[i.id].map(s => s.w))) + ' kg, ' : ''}${l.sets[i.id].map(s => s.r).join(', ')}${i.sec ? ' s' : ''}` : dose(i);
    const d = near(x);
    openSheet(`<h1>${w.title}</h1><p class="soft" style="margin:4px 0 12px">${d[0].toUpperCase() + d.slice(1)}, ${w.week}. týden: ${WEEKS[w.week - 1].name}<br>${l ? `Hotovo za ${l.min} min` : `Asi ${min} minut`}</p>
      ${items.map(i => `<button class="item row" data-a="brief" data-v="${i.id}"><b>${EX[i.id].name}</b><span>${text(i)}</span></button>`).join('')}
      <p class="soft" style="margin:12px 0 16px">${l ? '' : 'Váhy a opakování jsou podle toho, jak cvičíš teď, do té doby se můžou zvýšit. '}Klepni na cvik a uvidíš brief.</p>
      <div class="btns">${!l && p.day === S.next && !S.cur ? '<button class="big glass" data-a="startnext">Začít tenhle trénink</button>' : ''}<button class="mini glass" data-a="close">Zavřít</button></div>`);
  }

  let month = null;
  function calendar() {
    keepAwake(false);
    const t = today(), m = month || t.slice(0, 7), first = m + '-01', lead = (wd(first) + 6) % 7;
    const n = new Date(+m.slice(0, 4), +m.slice(5), 0, 12).getDate();
    const plan = upcoming(110), done = {}, planned = {};
    for (const l of S.log) done[iso(new Date(l.t))] = l.day;
    for (const p of plan) planned[p.date] = p.day;
    const cells = Array.from({ length: n }, (_, i) => {
      const x = m + '-' + String(i + 1).padStart(2, '0'), d = done[x], p = !d && planned[x], miss = !d && !p && S.missed.includes(x);
      const what = d ? `hotovo: ${PLAN[d].title}` : p ? `v plánu: ${PLAN[p].title}` : miss ? 'vynecháno' : 'volno';
      const tag = d || p ? 'button' : 'div';
      return `<${tag} class="day ${x === t ? 'today' : ''}" ${i ? '' : `style="grid-column:${lead + 1}"`} ${d || p ? `data-a="peek" data-v="${x}"` : 'role="img"'} aria-label="${say(x)}, ${what}"><span>${i + 1}</span><b class="${d ? 'done' : p ? 'plan' : miss ? 'miss' : ''}">${d || p ? PLAN[d || p].letter : miss ? '×' : ''}</b></${tag}>`;
    }).join('');
    const name = toDate(first).toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' });
    ui.innerHTML = `<div class="page"><h1>Kalendář</h1>
      <div class="cal glass"><div class="calhead"><button data-a="month" data-v="-1" aria-label="Předchozí měsíc">‹</button><b>${name}</b><button data-a="month" data-v="1" aria-label="Další měsíc">›</button></div>
      <div class="grid">${['po', 'út', 'st', 'čt', 'pá', 'so', 'ne'].map(d => `<i>${d}</i>`).join('')}${cells}</div>
      <p class="key"><b class="done"></b>hotovo <b class="plan"></b>v plánu <b class="miss">×</b>vynecháno</p></div>
      <p class="soft" style="margin-top:12px">Klepni na trénink a uvidíš, které cviky tě čekají.</p>
      <h2>Co tě čeká</h2>${plan.slice(0, 6).map(p => `<button class="grow tap" data-a="peek" data-v="${p.date}"><b>${near(p.date)[0].toUpperCase() + near(p.date).slice(1)}</b><span>${PLAN[p.day].letter}, ${PLAN[p.day].week}. týden</span><span class="soft">${PLAN[p.day].title}</span></button>`).join('')}
      <div class="btns"><button class="mini glass" data-a="shift">Posunout nejbližší trénink o den</button>${S.due > t ? '<button class="mini glass" data-a="now">Přesunout ho na dnešek</button>' : ''}<button class="mini glass" data-a="jump">Vynechat nejbližší trénink</button></div>
      <p class="soft" style="margin-top:14px">Když trénink nestihneš, přesune se sám. Další se posunou, jen když by stejné svaly neměly dost času na regeneraci. Obvyklé dny změníš v nastavení.</p></div>${tabs('calendar')}`;
  }

  function history() { keepAwake(false);
    const grow = [], seen = new Set();
    for (const it of S.log.flatMap(logItems)) {
      if (seen.has(it.id)) continue;
      seen.add(it.id);
      const had = S.log.filter(l => l.sets[it.id] && l.sets[it.id].length), full = had.filter(l => !WEEKS[PLAN[l.day].week - 1].easy);
      const h = (full.length ? full : had).map(l => l.sets[it.id]); // lehký týden by vypadal jako zhoršení
      if (!h.length) continue;
      const top = x => isKg(it) ? fmt(Math.max(...x.map(s => s.w))) + ' kg' : Math.max(...x.map(s => s.r)) + ' ' + unit(it);
      const a = top(h[0]), b = top(h[h.length - 1]);
      grow.push(`<div class="grow"><b>${EX[it.id].name}</b><span>${a === b ? a : a + ' → ' + b}</span></div>`);
    }
    ui.innerHTML = `<div class="page"><h1>Historie</h1>${S.log.length ? '' : '<p>Zatím tu nic není. Po prvním tréninku tu uvidíš váhy, opakování a jak se zlepšuješ.</p>'}
      ${grow.length ? '<h2>Od začátku do teď</h2>' + grow.join('') + '<h2>Tréninky</h2>' : ''}
      ${S.log.slice(-60).reverse().map(l => `<div class="log"><b>${PLAN[l.day].title}, ${esc(new Date(l.t).toLocaleDateString('cs-CZ', { weekday: 'long', day: 'numeric', month: 'numeric' }))}</b><p>${label(l.day)}, ${l.min} min</p>
        ${logItems(l).map(i => `<p>${EX[i.id].name}: ${isKg(i) ? fmt(Math.max(...l.sets[i.id].map(s => s.w))) + ' kg, ' : ''}${l.sets[i.id].map(s => s.r).join(', ')} ${i.sec ? 's' : 'opak.'}</p>`).join('')}</div>`).join('')}</div>${tabs('history')}`;
  }

  // Upozornění, když vybrané dny nesedí k regeneraci.
  function tight() {
    const n = S.days.length, close = S.days.some(d => S.days.includes((d + 1) % 7));
    if (n === 2 || n === 3) return close ? 'Celé tělo potřebuje mezi tréninky den volna. Vyber dny ob den, jinak se ti budou posouvat.' : S.heal === 3 && n === 3 ? 'S odpočinkem 72 hodin se tři tréninky do týdne nevejdou, budou se posouvat.' : '';
    return n >= 5 && S.heal === 3 ? 'S odpočinkem 72 hodin se některé tréninky posunou.' : '';
  }
  function settings() { keepAwake(false);
    ui.innerHTML = `<div class="page"><h1>Nastavení</h1>
      <label class="set">Krok váhy činek<select id="step">${[0.5, 1, 1.25, 2, 2.5, 4].map(v => `<option value="${v}" ${v === S.step ? 'selected' : ''}>${fmt(v)} kg</option>`).join('')}</select></label>
      <label class="set">Pípnutí na konci pauzy<select id="sound"><option value="1">Zapnuté</option><option value="0" ${S.sound ? '' : 'selected'}>Vypnuté</option></select></label>
      <h2>Kdy cvičíš</h2><div class="week7">${[[1, 'po'], [2, 'út'], [3, 'st'], [4, 'čt'], [5, 'pá'], [6, 'so'], [0, 'ne']].map(([k, n]) => `<button data-a="wd" data-v="${k}" aria-pressed="${S.days.includes(k)}">${n}</button>`).join('')}</div>
      <div class="split glass"><b>${S.days.length}× týdně: ${SPLIT[S.days.length].name}</b><p>${SPLIT[S.days.length].why}</p>${tight() ? `<p class="hot">${tight()}</p>` : ''}</div>
      <label class="set" style="border:0">Odpočinek stejného svalu<select id="heal"><option value="2">48 hodin</option><option value="3" ${S.heal === 3 ? 'selected' : ''}>72 hodin</option></select></label>
      <h2>Záloha</h2><p class="soft">Data jsou jen v tomhle telefonu. Občas si je ulož.</p>
      <div class="btns"><button class="mini glass" data-a="export">Uložit zálohu</button><button class="mini glass" data-a="import">Obnovit ze zálohy</button><button class="mini glass" data-a="reset">Smazat všechna data</button></div>
      <input type="file" id="file" accept=".json,application/json" hidden>
      <h2>Když něco bolí</h2><p>Únava svalů je v pořádku, ostrá bolest v kloubu nebo v zádech ne. V tréninku klepni na otazník a cvik ukonči, příště bude lehčí. Pokud bolest trvá, zajdi za fyzioterapeutem.</p></div>${tabs('settings')}`;
    $('#step').onchange = e => { S.step = +e.target.value; save(); };
    $('#heal').onchange = e => { S.heal = +e.target.value; replan(); save(); };
    $('#sound').onchange = e => { S.sound = e.target.value === '1'; save(); if (S.sound) { wakeAudio(); beep(2); } };
    $('#file').onchange = async e => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        const o = JSON.parse(await f.text());
        if (!o || !Array.isArray(o.log)) throw 0;
        if (!confirm('Nahradit současná data zálohou?')) return;
        S = clean(o); relearn(); refit(); day = S.cur ? S.cur.day : S.next; save(); view = 'history'; render();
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

  function openSheet(html) { sheet.innerHTML = `<div class="glass" role="dialog" aria-modal="true">${html}</div>`; sheet.hidden = false; }
  const closeSheet = () => { sheet.hidden = true; sheet.innerHTML = ''; };

  // ---------- přehození cviku za jiný na stejnou partii ----------
  function swapTo(d, n, id) {
    const old = itemsOf(d)[n].id;
    if (id === old) return;
    const w = S.swap[d] = S.swap[d] || {};
    if (id === PLAN[d].items[n].id) delete w[n]; else w[n] = id;
    const c = S.cur;
    if (c && c.day === d && c.i === n) { // hotové série se počítají i po přehození
      const it = item(), n0 = altsOf(d, n).reduce((s, k) => s + (c.done[k] || []).length, 0);
      c.s = n0 ? Math.min(total(it) - 1, n0 + (it.prep ? 1 : 0)) : 0; loadSet();
    }
    if (view === 'home') picked = id;
    save();
  }
  function step(d, n, dir) { const a = altsOf(d, n), i = a.indexOf(itemsOf(d)[n].id); swapTo(d, n, a[(i + dir + a.length) % a.length]); }
  // Přejetí prstem doleva nebo doprava po kartě cviku (při cvičení) nebo po řádku v seznamu.
  let drag = null, mute = 0;
  document.addEventListener('pointerdown', e => {
    const el = e.target.closest('.panel, .list .item');
    if (!el || hold || !e.isPrimary) return;
    const d = view === 'work' ? S.cur.day : day, n = view === 'work' ? S.cur.i : +el.dataset.n;
    if (altsOf(d, n).length > 1) drag = { el, d, n, x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
  });
  document.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 12) return;
      if (!drag.el.isConnected) { drag = null; return; }
      drag.on = true; drag.el.style.transition = 'none';
    }
    drag.dx = dx; drag.el.style.transform = `translateX(${dx}px)`; drag.el.style.opacity = Math.max(0.25, 1 - Math.abs(dx) / 260);
  });
  const drop = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const g = drag; drag = null;
    if (!g.on) return;
    mute = Date.now() + 350;
    const go = e.type === 'pointerup' && Math.abs(g.dx) > 56 && g.el.isConnected, dir = g.dx < 0 ? 1 : -1;
    if (!go) { g.el.style.transition = 'transform .25s, opacity .25s'; g.el.style.transform = ''; g.el.style.opacity = ''; return; }
    const top = $('.list') ? $('.list').scrollTop : 0;
    step(g.d, g.n, dir); keepScroll = top; render();
    const el = view === 'work' ? $('.panel') : ui.querySelector(`.item[data-n="${g.n}"]`);
    if (el) el.animate([{ transform: `translateX(${dir * 90}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  };
  document.addEventListener('pointerup', drop);
  document.addEventListener('pointercancel', drop);
  function alts(v) {
    const d = view === 'work' ? S.cur.day : day, n = +v, now = itemsOf(d)[n].id, own = PLAN[d].items[n].id;
    openSheet(`<h1>${EX[own].fam}</h1><p class="soft" style="margin:4px 0 12px">Vyber jiný cvik na stejnou partii. Platí jen pro tenhle trénink.</p>
      ${altsOf(d, n).map(id => { const i = id === own ? PLAN[d].items[n] : swapItem(d, n, id); return `<button class="item row ${id === now ? 'on' : ''}" data-a="swap" data-v="${n} ${id}"><b>${EX[id].name}<small>${EX[id].needs}${id === own ? ', podle plánu' : ''}</small></b><span>${dose(i)}</span></button>`; }).join('')}
      <div class="btns" style="margin-top:16px"><button class="mini glass" data-a="close">Zavřít</button></div>`);
  }

  const actions = {
    alts, swap: v => { const [n, id] = v.split(' '); closeSheet(); if ($('.list')) keepScroll = $('.list').scrollTop; swapTo(view === 'work' ? S.cur.day : day, +n, id); render(); },
    tab: v => { view = v; month = null; if (v === 'home' && !S.cur) day = S.next; render(); },
    month: v => { const d = toDate((month || today().slice(0, 7)) + '-01'); d.setMonth(d.getMonth() + +v); month = iso(d).slice(0, 7); render(); },
    shift: () => { S.due = plus(S.due, 1); S.moved = ''; save(); render(); },
    now: () => {
      if (ready() > today() && !confirm(`Svaly se ještě zotavují, lepší je cvičit až ${when(ready())}\nPřesto přesunout na dnešek?`)) return;
      S.due = today(); S.moved = ''; save(); render();
    },
    jump: () => { S.next = after(S.next); S.from = ''; day = S.next; picked = null; const x = ready(); if (S.due < x) S.due = x; save(); render(); },
    wd: v => {
      const k = +v, has = S.days.includes(k);
      if (has && S.days.length === 1) return;
      S.days = has ? S.days.filter(x => x !== k) : [...S.days, k];
      S.from = S.from || S.next; S.next = moveTo(S.from, S); if (!S.cur) day = S.next; picked = null;
      const y = $('.page').scrollTop; replan(); save(); render(); $('.page').scrollTop = y;
    },
    pick: v => { keepScroll = $('.list').scrollTop; picked = v; render(); },
    month4: () => openSheet(`<h1>Plán na 4 týdny</h1><p class="soft" style="margin-top:6px"><b>${S.days.length}× týdně: ${SPLIT[S.days.length].name}.</b> ${SPLIT[S.days.length].why} Počet dní změníš v nastavení.</p>${WEEKS.map((w, i) => `<h2 style="margin-top:20px">${i + 1}. ${w.name}</h2><p class="soft" style="margin-bottom:6px">${w.note}</p>${listOf(S).filter(d => PLAN[d].week === i + 1).map(d =>
      `<button class="item ${d === day ? 'on' : ''}" data-a="choose" data-v="${d}"><b>${PLAN[d].title}</b><span>${d === S.next ? 'na řadě' : ''}</span></button>`).join('')}`).join('')}<p class="soft" style="margin:16px 0">Po čtvrtém týdnu začneš znovu od prvního, ale už s vyššími váhami.</p><button class="mini glass" data-a="close">Zavřít</button>`),
    choose: v => { closeSheet(); day = v; picked = null; render(); },
    peek, brief: id => openSheet(`${briefHtml(id)}<div class="btns"><button class="big glass" data-a="back">Zpět na trénink</button><button class="mini glass" data-a="see" data-v="${id}">Ukázat na postavě</button></div>`),
    back: () => peek(open.date),
    see: id => { closeSheet(); day = open.day; picked = id; view = 'home'; render(); const el = $('.item.on'); if (el) el.scrollIntoView({ block: 'nearest' }); },
    startnext: () => { closeSheet(); day = S.next; picked = null; start(); },
    start, info, done, close: closeSheet, export: exportData,
    hold: (v, b) => startHold(b),
    go: () => { wakeAudio(); S.cur.rest = 0; save(); render(); },
    more: () => { S.cur.rest += 15000; save(); },
    load: v => { const c = S.cur; c.load = isKg(item()) ? Math.min(24, Math.max(2, c.load + v * S.step)) : Math.min(2, Math.max(0, c.load + +v)); save(); render(); },
    reps: v => { const c = S.cur, k = item().sec ? 5 : 1; c.reps = Math.min(300, Math.max(k, c.reps + v * k)); save(); render(); },
    skip: () => { closeSheet(); S.cur.skip[item().id] = 1; nextEx(0); },
    pain: () => { closeSheet(); S.cur.pain[item().id] = 1; nextEx(30); },
    quit: () => openSheet(`<h1>Skončit trénink?</h1><p style="margin:10px 0 18px">Můžeš se k němu vrátit, nebo ho uložit tak, jak je.</p><div class="btns"><button class="big glass" data-a="close">Cvičit dál</button><button class="mini glass" data-a="leave">Odejít a dokončit později</button><button class="mini glass" data-a="end">Ukončit a uložit</button></div>`),
    leave: () => { closeSheet(); view = 'home'; day = S.cur.day; render(); },
    end: () => { closeSheet(); finish(); },
    import: () => $('#file').click(),
    reset: () => { if (confirm('Opravdu smazat historii i nastavené váhy? Nejde to vrátit.')) { S = clean({}); day = S.next; save(); view = 'home'; render(); } }
  };
  document.addEventListener('click', e => {
    if (e.target === sheet) { closeSheet(); return; }
    if (Date.now() < mute) return; // konec přejetí není klepnutí
    const b = e.target.closest('[data-a]');
    if (b && !b.disabled) actions[b.dataset.a](b.dataset.v, b);
  });

  refit(); save();
  render();
  if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
