// Sestaví tréninkový plán podle odpovědí uživatele: vybavení, cíl, zkušenosti, počet dní, délka a preferované partie.
(function () {
  const { LOAD, START, TYPE, FAMILY, SAME, WORK, SIDE, SEC, KIN } = LAB;
  const words = o => { for (const k in o) o[k] = o[k].split(' '); return o; };
  words(FAMILY); words(TYPE); words(WORK); words(KIN);
  const same = SAME.map(l => l.split(' '));

  // ---------- zařazení cviků ----------
  // „Podobný stroj“ u starších cviků se pozná z pózy: druh činek, lavičky nebo gumy.
  const LVL = { 1: 'inclinepush kneepush floorpress squat deadbug birddog bridge plank heeltap', 2: 'pushup lunge widepush closepush closeincpush highplank revcrunch bicycle onebridge bear standpress altbench altfly holdcurl', 3: 'declinepush' };
  const EASY = new Set('wallpush inclinepush kneepush sitstand bwsquat splitsquat calfbw negpull scappull dipsup heeltap thrustbw goodmorning towelcurl towelrow deadhang trxsquat'.split(' ')); // pokročilým je nahradí těžší, když je z čeho vybrat
  for (const id in EX) {
    const e = EX[id];
    if (!e.lvl) e.lvl = +(Object.keys(LVL).find(k => LVL[k].split(' ').includes(id)) || 1);
    if (!e.gear) {
      e.gear = [];
      if (e.db) e.gear.push(e.db === 'pair' ? 'db2' : 'db');
      if (e.anchor || e.pullband) e.gear.push('band');
      if (e.bench === 'cross' || id === 'squat' || id === 'wristcurl' || id === 'revwrist' || id === 'conccurl') e.gear.push('bench|chair');
      else if (e.bench) e.gear.push((e.bench === 'back' && !e.flatback) || e.bench === 'prone' ? 'incl' : 'bench');
    }
    if (e.db && !e.tool) e.tool = 'db';
    e.load = e.load || []; e.work = {}; e.role = '';
  }
  for (const w in WORK) for (const id of WORK[w]) {
    for (const x of w.split(', ')) { const i = x.lastIndexOf(' '); EX[id].work[x.slice(0, i)] = +x.slice(i + 1); }
  }
  const TOOL = { db: 'činky', db2: 'dvě činky', bench: 'lavička', incl: 'polohovací lavička', chair: 'židle', 'bench|chair': 'lavička nebo židle', band: 'guma', loop: 'smyčka', kb: 'kettlebell', bb: 'velká činka', bar: 'hrazda', trx: 'závěsný systém', dip: 'bradla', ball: 'míč', wheel: 'kolečko', table: 'pevný stůl' };
  for (const f in FAMILY) for (const id of FAMILY[f]) if (!EX[id].fam) { EX[id].fam = f; EX[id].alts = FAMILY[f]; EX[id].needs = EX[id].gear.map(g => TOOL[g]).join(', ') || 'bez náčiní'; }
  for (const f of ['Tahy shora', 'Přítahy na záda']) for (const id of FAMILY[f]) EX[id].alts = [...FAMILY['Přítahy na záda'], ...FAMILY['Tahy shora']]; // shyby a přítahy se můžou zastoupit
  for (const f of ['Triceps', 'Kliky na bradlech']) for (const id of FAMILY[f]) EX[id].alts = [...FAMILY.Triceps, ...FAMILY['Kliky na bradlech']];
  for (const g in KIN) for (const id of KIN[g]) EX[id].kin = g;
  window.KIN = KIN;
  window.NEAR = { fly: 'press', kick: 'press', over: 'press', side: 'over', rear: 'row', press: 'over', row: 'curl', curl: 'row', fore: 'curl', hip: 'hinge', hinge: 'legs', legs: 'hinge', calf: 'legs', hold: 'row', kbhip: 'kbleg', kbleg: 'kbhip', kbpull: 'kbhip', kbpush: 'kbpull', bbhip: 'bbpull', bbpull: 'bbhip', bbpush: 'bbpull', bbcurl: 'bbpull' };
  window.sameMove = (a, b) => a === b || same.some(l => l.includes(a) && l.includes(b));
  window.BANDS = ['Lehká', 'Střední', 'Silná'];

  // Má uživatel na cvik vybavení? „a|b“ = stačí jedno z toho.
  const owns = (gear, g) => g.split('|').some(x => x === 'db' ? gear.db : x === 'db2' ? gear.db && gear.db.n > 1 : x === 'bench' ? gear.bench : x === 'incl' ? gear.bench === 2 : x === 'bb' || x === 'kb' || x === 'band' ? gear[x] && (x !== 'kb' && x !== 'band' || gear[x].length) : gear[x]);
  window.can = (id, p) => EX[id].gear.every(g => owns(p.gear, g)) && (EX[id].lvl <= p.level + 1);
  // Váhy, které jdou nastavit.
  window.weights = (id, p) => {
    const t = EX[id].tool, g = p.gear[t], out = [];
    if (t === 'kb') return g && g.length ? [...g].sort((a, b) => a - b) : [12];
    const s = g || (t === 'bb' ? { min: 20, max: 60, step: 2.5 } : { min: 2, max: 24, step: 2 });
    for (let w = s.min; w <= s.max + 0.001 && out.length < 400; w += s.step) out.push(Math.round(w * 100) / 100);
    if (!out.length || out[out.length - 1] < s.max - 0.001) out.push(s.max);
    return out;
  };

  // ---------- cíle ----------
  // [série, od, do, pauza] pro hlavní (M), izolované (I), nožní (L) cviky, vlastní váhu (P), střed těla (C), malé partie (X), kondici (K) a protažení (S).
  const W4 = (names, rows) => names.map(([name, note, easy], i) => ({ name, note, ...Object.fromEntries(Object.entries(rows).map(([k, v]) => [k, v[i]])), ...(easy ? { easy: 1 } : {}) }));
  const easyS = { S: [[1, 30, 40], [1, 35, 45], [1, 40, 50], [1, 30, 40]] };
  const GOAL = {
    muscle: { name: 'Růst svalů', rest: { X: 50, M: 100, I: 60, L: 90, P: 75, C: 45, K: 45, S: 10 }, weeks: W4([['Základ', 'Technika a klidné tempo'], ['Objem', 'Víc sérií a opakování'], ['Síla', 'Těžší váhy, méně opakování'], ['Odlehčení', 'Lehčí týden, svaly doženou růst', 1]], {
      M: [[3, 10, 12], [4, 12, 14], [4, 6, 8], [2, 10, 10]], I: [[3, 12, 14], [3, 15, 17], [3, 10, 12], [2, 12, 12]], L: [[3, 10, 12], [3, 12, 14], [4, 8, 10], [2, 10, 10]], X: [[2, 12, 14], [3, 15, 17], [3, 10, 12], [2, 12, 12]], P: [[3, 8, 10], [3, 10, 12], [4, 8, 12], [2, 8, 8]], C: [[2, 10, 12], [3, 12, 14], [3, 10, 12], [2, 10, 10]], K: [[2, 10, 12], [2, 12, 14], [3, 10, 12], [1, 10, 10]], ...easyS, s: [25, 30, 35, 25] }) },
    strength: { name: 'Síla', rest: { X: 60, M: 150, I: 75, L: 150, P: 120, C: 60, K: 60, S: 10 }, weeks: W4([['Základ', 'Technika se střední váhou'], ['Těžší', 'Přidáváš váhu, ubíráš opakování'], ['Nejtěžší', 'Nízká opakování a dlouhé pauzy'], ['Odlehčení', 'Lehčí týden na zotavení', 1]], {
      M: [[4, 6, 8], [4, 5, 7], [5, 4, 6], [2, 6, 6]], I: [[3, 8, 10], [3, 8, 10], [3, 6, 8], [2, 8, 8]], L: [[4, 6, 8], [4, 5, 7], [5, 4, 6], [2, 6, 6]], X: [[2, 10, 12], [3, 8, 10], [3, 8, 10], [2, 10, 10]], P: [[4, 6, 8], [4, 6, 10], [5, 5, 8], [2, 6, 6]], C: [[3, 8, 10], [3, 10, 12], [3, 10, 12], [2, 8, 8]], K: [[2, 8, 10], [2, 8, 10], [2, 10, 12], [1, 8, 8]], ...easyS, s: [30, 35, 40, 25] }) },
    tone: { name: 'Zpevnění a hubnutí', rest: { X: 30, M: 60, I: 40, L: 60, P: 45, C: 30, K: 30, S: 10 }, weeks: W4([['Rozjezd', 'Plynulé tempo, kratší pauzy'], ['Přidáváme', 'Víc opakování'], ['Naplno', 'Nejvíc práce z celého měsíce'], ['Odlehčení', 'Lehčí týden na zotavení', 1]], {
      M: [[3, 12, 14], [3, 14, 16], [4, 12, 15], [2, 12, 12]], I: [[2, 14, 16], [3, 14, 16], [3, 15, 18], [2, 12, 12]], L: [[3, 12, 15], [3, 15, 18], [4, 12, 15], [2, 12, 12]], X: [[2, 15, 17], [2, 15, 18], [3, 15, 18], [2, 12, 12]], P: [[3, 8, 12], [3, 10, 14], [4, 10, 14], [2, 8, 8]], C: [[2, 12, 14], [3, 12, 15], [3, 15, 18], [2, 10, 10]], K: [[3, 10, 12], [3, 12, 15], [4, 12, 15], [2, 10, 10]], ...easyS, s: [30, 35, 40, 25] }) },
    health: { name: 'Zdraví a pohyblivost', rest: { X: 45, M: 75, I: 50, L: 75, P: 60, C: 40, K: 45, S: 10 }, weeks: W4([['Základ', 'Klid, technika a plný pohyb'], ['Jistota', 'O trochu víc opakování'], ['Kondice', 'Nejvíc práce z celého měsíce'], ['Odlehčení', 'Lehčí týden', 1]], {
      M: [[2, 10, 12], [2, 12, 14], [3, 10, 12], [2, 10, 10]], I: [[2, 12, 14], [2, 12, 14], [2, 14, 16], [1, 12, 12]], L: [[2, 10, 12], [2, 12, 14], [3, 10, 12], [2, 10, 10]], X: [[2, 12, 14], [2, 12, 14], [2, 14, 16], [1, 12, 12]], P: [[2, 6, 10], [2, 8, 12], [3, 8, 12], [2, 6, 6]], C: [[2, 8, 10], [2, 10, 12], [3, 10, 12], [1, 8, 8]], K: [[1, 10, 12], [2, 10, 12], [2, 10, 12], [1, 10, 10]], ...easyS, s: [25, 30, 35, 25] }) }
  };
  window.GOAL = GOAL;
  window.LEVEL = { 1: 'Začátečník', 2: 'Mírně pokročilý', 3: 'Pokročilý' };

  // ---------- partie ----------
  const UP = ['prsa', 'záda', 'ramena', 'biceps', 'triceps', 'předloktí', 'trapézy'], LOW = ['stehna', 'hýždě', 'zadní stehna', 'lýtka'], CORE = ['břicho', 'šikmé břicho'];
  window.PARTS = [['prsa', 'Prsa'], ['záda', 'Záda'], ['ramena', 'Ramena'], ['biceps', 'Biceps'], ['triceps', 'Triceps'], ['břicho', 'Břicho'], ['hýždě', 'Hýždě'], ['stehna', 'Stehna'], ['zadní stehna', 'Zadní stehna'], ['lýtka', 'Lýtka']];
  // Kolik sérií týdně má partie dostat v poměru k ostatním. Preferované dostanou víc, zbytek jen udržovací dávku.
  const BASE = { prsa: 10, záda: 11, stehna: 9, hýždě: 8, 'zadní stehna': 6, ramena: 8, biceps: 6, triceps: 6, lýtka: 4, břicho: 5, 'šikmé břicho': 2, předloktí: 1.5, trapézy: 1.5 };
  const PAIR = { hýždě: ['zadní stehna'], břicho: ['šikmé břicho'], biceps: ['předloktí'] };
  function targets(p) {
    const t = {}, f = new Set(p.focus);
    for (const m in BASE) {
      let k = 1;
      if (f.size) k = f.has(m) ? 2.1 : p.focus.some(x => (PAIR[x] || []).includes(m)) ? 1.2 : 0.75;
      t[m] = BASE[m] * k * (p.goal === 'health' && CORE.includes(m) ? 1.4 : 1);
    }
    return t;
  }
  // ---------- rozložení týdne ----------
  const PUSH = ['prsa', 'ramena', 'triceps'], PULL = ['záda', 'biceps', 'předloktí', 'trapézy'], ALL = [...UP, ...LOW];
  const D = { full: ['Celé tělo', ALL], up: ['Horní tělo', UP], low: ['Nohy a hýždě', LOW], push: ['Prsa, ramena a triceps', PUSH], pull: ['Záda a biceps', PULL], light: ['Lehký den', []] };
  const SPLITS = {
    1: { even: 'full', why: 'Velké cviky, které zapojí víc svalů najednou. Udrží tě ve formě, pro viditelný růst přidej aspoň druhý den.' },
    2: { even: 'full full', why: 'Každý sval dostane práci dvakrát týdně a mezi tréninky má čas na zotavení.' },
    3: { even: 'full full full', why: 'Každý trénink procvičí celé tělo, pokaždé jinými cviky. Mezi tréninky měj den volna.' },
    4: { even: 'up low up low', upper: 'push pull low up', lower: 'low up low up', why: 'Každá partie přijde na řadu zhruba dvakrát týdně a zbývá místo i na menší svaly.' },
    5: { even: 'up low push pull low', upper: 'push pull low push pull', lower: 'low up low up low', why: 'Tréninky jsou zaměřené na méně partií, a tak mají svaly mezi nimi dost volna.' },
    6: { even: 'push pull low push pull low', upper: 'push pull low push pull low', lower: 'low up low up low up', why: 'Nejvíc prostoru na jednotlivé partie. Jeden den v týdnu je volno.' },
    7: { even: 'push pull low push pull low light', upper: 'push pull low push pull low light', lower: 'low up low up low up light', why: 'Svaly rostou při odpočinku, proto je sedmý den jen lehké protažení a střed těla.' }
  };
  const NAMES = { full: 'Celé tělo', up: 'horní tělo', low: 'nohy', push: 'tlaky', pull: 'tahy', light: 'lehký den' };
  function shape(p) {
    const s = SPLITS[p.days], u = p.focus.filter(m => UP.includes(m)).length, l = p.focus.filter(m => LOW.includes(m)).length;
    const days = ((u > l && s.upper) || (l > u && s.lower) || s.even).split(' ');
    return { days, name: p.days < 4 ? 'Celé tělo' : 'Dělený trénink', why: s.why };
  }

  // ---------- váhy podle člověka ----------
  // Výchozí váhy v datech platí pro mírně pokročilého muže kolem 80 kg.
  function power(id, p) {
    const low = LOW.some(m => EX[id].work[m] === 1);
    let k = (p.sex === 'f' ? (low ? 0.68 : 0.52) : 1) * [0, 0.65, 1, 1.35][p.level];
    if (p.kg) k *= Math.min(1.25, Math.max(0.75, Math.pow(p.kg / (p.sex === 'f' ? 65 : 80), 0.5)));
    if (p.age) k *= p.age < 16 ? 0.6 : p.age < 18 ? 0.8 : p.age < 45 ? 1 : p.age < 60 ? 0.9 : p.age < 70 ? 0.75 : 0.6;
    return k;
  }
  const typeOf = id => Object.keys(TYPE).find(k => TYPE[k].includes(id)) || 'I';
  let P = null, N4 = null; // profil a týdny, podle kterých se právě počítá
  function make(id, week, first, n) {
    const w = N4[week], k = typeOf(id), [sets, lo, hi] = w[k], st = START[id] || {}, it = { id, sets, lo, hi, rest: GOAL[P.goal].rest[k] };
    if (st.kg) it.kg = Math.max(1, st.kg * power(id, P)); else if (st.band !== undefined) it.band = st.band;
    if (w.easy) it.easy = 1;
    else if (k !== 'S' && k !== 'K') { if (P.level === 1 && sets > 3) it.sets = 3; if (P.level === 3 && (k === 'M' || k === 'L') && sets < 4 && P.goal !== 'health') it.sets++; }
    if (P.time === 20) { it.sets = Math.min(3, it.sets); it.rest = Math.min(90, it.rest); }
    if (first && it.kg && P.goal !== 'health' && P.time > 20) it.prep = 1;
    if (SIDE.includes(id)) it.side = 1;
    if (k === 'K' && !SEC.includes(id) && !it.kg) Object.assign(it, { lo: P.level === 1 ? 6 : lo, hi: P.level === 1 ? 8 : hi });
    if (SEC.includes(id)) Object.assign(it, { sec: 1, ...(k === 'S' ? {} : { lo: w.s - (P.level === 1 ? 10 : 0), hi: w.s + 10 }) });
    return it;
  }
  window.itemOf = (id, week = 0) => make(id, week);
  // Odhad délky položky v sekundách včetně pauz a přechodu k dalšímu cviku.
  const secs = it => it.sets * ((it.side ? (it.sec ? 1 : 2) : 1) * (it.sec ? it.lo : it.lo * 3.6) + it.rest) + (it.prep ? 75 : 0) + 20;
  window.minutes = items => Math.round(items.reduce((s, i) => s + secs(i), 0) / 60);

  // ---------- výběr cviků ----------
  const prime = (id, m) => EX[id].work[m] === 1;
  const big = id => ['M', 'L', 'P'].includes(typeOf(id)) ? 1 : 0;
  // „Hlavní“ partie cviku: u cviků na dvě partie se počítá pro obě.
  function rank(id, m, c) {
    const e = EX[id], t = typeOf(id), loaded = !!(START[id] || {}).kg, multi = Object.values(e.work).reduce((a, b) => a + b, 0);
    let s = 0;
    s += loaded ? 3 : e.gear.some(g => g === 'bar' || g === 'trx' || g === 'dip') ? 2.8 : START[id] && START[id].band !== undefined ? 1.8 : e.gear.includes('loop') || e.gear.includes('ball') || e.gear.includes('wheel') ? 1.6 : 0.8;
    if (loaded) { // příliš lehké nebo příliš těžké náčiní cvik sráží
      const w = weights(id, P), need = START[id].kg * power(id, P);
      if (w[0] > need * 1.5) s -= 4; else if (w[w.length - 1] < need * 0.55) s -= 1.6;
      if (e.tool === 'bb') s += P.goal === 'strength' ? 1.2 : 0.2;
    }
    s += c.slot < 3 ? big(id) * 1.6 + multi * 0.35 : 0;
    if (c.slot >= 3) s += t === 'I' || t === 'X' ? 0.9 : 0;
    s -= Math.max(0, e.lvl - P.level) * 9;
    if (P.level > 1 && EASY.has(id)) s -= 1.2 * P.level;
    if (P.level === 1 && e.lvl === 1) s += 0.6;
    if (e.cardio) s += P.goal === 'tone' ? 0.8 : -2.5;
    if (P.goal === 'strength' && (t === 'M' || t === 'L')) s += 0.6;
    s -= (c.week[id] || 0) * 3.6 + (c.month[id] || 0) * 0.7;   // v týdnu i mezi týdny se cviky střídají
    if (c.prev.some(x => sameMove(x, id))) s -= 0.5;
    return s;
  }
  // Skoky a dopady vynechat u starších a při vyšší váze, klouby to ocení.
  const gentle = () => P.age >= 60 || (P.kg && P.cm && P.kg / (P.cm / 100) ** 2 >= 32), JUMP = ['jumpsquat', 'jack', 'burpee', 'highknees'];
  window.soft = id => gentle() && JUMP.includes(id);
  // Cviky, které si uživatel může přidat k dané partii v daném dni.
  function choose(m, day, c) {
    let best = null, top = -99;
    for (const id in EX) {
      const e = EX[id];
      if (!prime(id, m) || e.stretch || soft(id) || !can(id, P) || e.lvl > P.level) continue;
      if (day.some(i => sameMove(i.id, id))) continue;
      const s = rank(id, m, c);
      if (s > top + 1e-9) { top = s; best = id; }
    }
    return best;
  }
  const CAP = { 1: 8, 2: 10, 3: 12 };
  const STRETCH = { prsa: 'chestopen', ramena: 'chestopen', záda: 'childpose', biceps: 'chestopen', triceps: 'childpose', stehna: 'quadstretch', hýždě: 'hipflexor', 'zadní stehna': 'hamfold', lýtka: 'calfstretch', břicho: 'cobra' };
  const POSE = ['childpose', 'downdog', 'hipflexor', 'cobra', 'deepsquat', 'chestopen', 'hamfold', 'quadstretch', 'calfstretch'];
  function warmUp(kind, week) {
    const arms = P.gear.band && P.gear.band.length ? { id: 'pullapart', lo: 15, band: 0 } : { id: 'armraise', lo: 12 }, legs = kind === 'low' ? { id: 'airsquat', lo: 12 } : kind === 'full' ? { id: week % 2 ? 'warmbridge' : 'airsquat', lo: 12 } : P.goal === 'tone' && !soft('jack') ? { id: 'jack', lo: 30, sec: 1 } : { id: 'warmbridge', lo: 12 };
    return [arms, legs].map((x, i) => ({ sets: 1, rest: i ? 30 : 15, warm: 1, hi: x.lo, ...x }));
  }
  window.buildPlan = profile => {
    P = profile; const g = GOAL[P.goal]; N4 = g.weeks;
    const { days, name, why } = shape(P), target = targets(P), plan = {}, month = {};
    const budget = P.time * 60;
    N4.forEach((w, wi) => {
      const done = {}, week = {}; let prev = [];
      const list = days.map((kind, di) => ({ kind, di, items: [] }));
      for (const d of list) {
        const warm = warmUp(d.kind, wi + d.di), day = [], allow = D[d.kind][1].slice(), sets = {};
        let t = warm.reduce((s, i) => s + secs(i), 0);
        const mob = P.goal === 'health' ? (P.time < 30 ? 2 : 3) : 0, stretchTime = mob * 50;
        const add = id => {
          const it = make(id, wi, day.length === 0, P.days);
          const cost = secs(it);
          if (day.length >= 2 && t + cost + stretchTime > budget * 1.06) { if (it.sets > 2 && t + cost * 0.67 + stretchTime <= budget * 1.06) it.sets--; else return false; }
          day.push(it); t += secs(it); week[id] = (week[id] || 0) + 1;
          for (const m in EX[id].work) { done[m] = (done[m] || 0) + it.sets * EX[id].work[m]; sets[m] = (sets[m] || 0) + it.sets * EX[id].work[m]; }
          return true;
        };
        if (d.kind === 'light') {
          const core = Object.keys(EX).filter(id => typeOf(id) === 'C' && can(id, P) && EX[id].lvl <= Math.min(2, P.level) && !EX[id].gear.length);
          for (let k = 0, n = 0; k < core.length && n < 2; k++) { const id = core[(k * 3 + wi * 2) % core.length]; if (!day.some(i => sameMove(i.id, id))) { add(id); n++; } }
          for (let k = 0; k < (P.time < 30 ? 3 : 5); k++) day.push(make(POSE[(k * 2 + wi) % POSE.length], wi));
        } else {
          const core = [...CORE]; // břicho se vejde do každého dne
          let fails = 0;
          // Kolik tréninků ještě tahle partie v týdnu dostane, aby se objem rozdělil rovnoměrně.
          const left = m => Math.max(1, list.filter(x => x.di >= d.di && (CORE.includes(m) ? x.kind !== 'light' : D[x.kind][1].includes(m))).length);
          const skip = new Set();
          const reserve = P.goal === 'tone' ? 150 : 0;
          while (day.length < { 20: 5, 35: 7, 50: 9, 65: 10 }[P.time] && fails < 14) {
            let pick = null, need = -9;
            for (const m of [...allow, ...core]) {
              if (skip.has(m) || (sets[m] || 0) >= CAP[P.level]) continue;
              if (CORE.includes(m) && (day.filter(i => typeOf(i.id) === 'C').length >= (P.focus.includes('břicho') ? 3 : 2) || (done[m] || 0) > target[m] * 1.6)) continue;
              if (BASE[m] < 3 && (done[m] || 0) >= 4) continue;
              const goal = target[m] * (w.easy ? 0.6 : 1), share = (goal - (done[m] || 0)) / left(m), part = 1 - (sets[m] || 0) / Math.max(0.5, (sets[m] || 0) + share);
              // nejdřív velké partie, střed těla a drobné svaly až nakonec
              let v = part * Math.sqrt(BASE[m] * (P.focus.includes(m) ? 2.2 : P.focus.length ? 0.8 : 1));
              if (day.length < 2 && (CORE.includes(m) || BASE[m] < 3)) v -= 3;
              if (!(done[m] > 0) && left(m) === 1 && BASE[m] >= 8) v += 3; // co v týdnu ještě nebylo, má přednost
              if (share <= 0) v = -5 + share * 0.1;
              if (v > need) { need = v; pick = m; }
            }
            if (!pick) break;
            const id = choose(pick, day, { slot: day.length, week, month, prev });
            const over = id && Object.keys(EX[id].work).some(m => (sets[m] || 0) + 3 * EX[id].work[m] > CAP[P.level] + 1.5);
            if (!id || over) { skip.add(pick); fails++; continue; }
            if (t + reserve + 90 > budget * 1.04 && day.length >= 2) break;
            if (!add(id)) { skip.add(pick); fails++; }
          }
          // zbylý čas: série navíc u cviků, které už v tréninku jsou
          for (let k = 0; k < 2 && !w.easy; k++) for (const it of day) {
            const x = secs({ ...it, sets: 1 }) - 20 - (it.prep ? 75 : 0), ms = EX[it.id].work;
            if (it.sets >= 5 || it.sets >= P.level + 3 || CORE.some(m => ms[m] === 1) || t + reserve + x + stretchTime > budget || Object.keys(ms).some(m => (sets[m] || 0) + ms[m] > CAP[P.level])) continue;
            it.sets++; t += x; for (const m in ms) { sets[m] += ms[m]; done[m] += ms[m]; }
          }
          if (P.goal === 'tone') {
            const c = Object.keys(EX).filter(id => EX[id].cardio && typeOf(id) === 'K' && can(id, P) && EX[id].lvl <= P.level && !day.some(i => sameMove(i.id, id)) && !soft(id));
            for (let k = 0; k < 2 && c.length; k++) { // druhá kondiční série cviků jen když zbývá dost času
              const it = make(c[(wi + d.di + k * 2) % c.length], wi);
              if (k && (t > budget * 0.8 || day.some(i => sameMove(i.id, it.id)))) break;
              while (it.sets > 1 && t + secs(it) > budget * 1.1) it.sets--; day.push(it); t += secs(it);
            }
          }
          if (mob) {
            const seen = new Set(), m = Object.keys(sets).sort((a, b) => sets[b] - sets[a]).map(x => STRETCH[x]).filter(x => x && !seen.has(x) && seen.add(x));
            let n = 0;
            for (const id of [...m, ...POSE.filter(x => !m.includes(x))]) { const it = make(id, wi); if (n >= mob && (n >= 7 || t + secs(it) > budget * 0.95)) break; day.push(it); t += secs(it); n++; }
          }
        }
        for (const i of day) month[i.id] = (month[i.id] || 0) + 1;
        // velké cviky napřed, střed těla, kondice a protažení na konec
        const order = i => ({ C: 2, K: 3, S: 4 }[typeOf(i.id)] || (typeOf(i.id) === 'X' ? 1 : big(i.id) ? 0 : 0.5));
        const first = day.map((i, n) => [i, n]).sort((a, b) => order(a[0]) - order(b[0]) || a[1] - b[1]).map(x => x[0]);
        for (const i of first) delete i.prep;
        const lead = first.find(i => i.kg && big(i.id)); if (lead && lead === first[0] && P.goal !== 'health' && P.time > 20) lead.prep = 1;
        prev = first.map(i => i.id);
        const L = String.fromCharCode(65 + d.di), foc = P.focus.filter(m => (sets[m] || 0) >= 3).slice(0, 2);
        let title = D[d.kind][0];
        if (d.kind === 'full' && P.days > 1) title += ', ' + ['trénink A', 'trénink B', 'trénink C'][d.di];
        if (d.kind === 'up' && foc.length) title = 'Horní tělo, důraz na ' + foc.filter(m => UP.includes(m))[0]; if (/undefined/.test(title)) title = 'Horní tělo';
        plan[(wi + 1) + L] = { n: P.days, title, week: wi + 1, letter: L, kind: d.kind, items: [...warm, ...first] };
      }
    });
    window.PLAN = plan; window.WEEKS = N4;
    window.SPLIT = { name, why, line: days.map(k => NAMES[k]).join(', ') };
    return plan;
  };
  // Partie, na které s tímhle vybavením není dost cviků.
  window.lacking = () => { const o = {}; for (const k in PLAN) if (PLAN[k].week === 1) for (const [m, v] of Object.entries(workOf(PLAN[k].items))) o[m] = (o[m] || 0) + v; return P.focus.filter(m => !(o[m] >= 3)); };
  window.swapItem = (d, n, id) => {
    const old = PLAN[d].items[n];
    if (old.warm) return { ...old, id, band: id === 'pullapart' ? 0 : undefined, sec: SEC.includes(id) ? 1 : undefined, lo: SEC.includes(id) ? 30 : 12, hi: SEC.includes(id) ? 30 : 12 };
    return { ...make(id, PLAN[d].week - 1, !!old.prep), sets: old.sets };
  };
  // Série na partii v jednom tréninku.
  window.workOf = items => { const o = {}; for (const it of items) if (!it.warm) for (const m in EX[it.id].work) o[m] = (o[m] || 0) + it.sets * EX[it.id].work[m]; return o; };
  // Má trénink po výměně podobný objem jako plán? Partie, která se ten den cvičí přímo, smí ztratit nejvýš 15 %,
  // žádná nesmí dostat navíc víc než 20 % (nebo 1,5 série) a přes 11 sérií za trénink, pokud je tam nemá už plán.
  window.balanced = (now, plan) => {
    const a = workOf(now), b = workOf(plan), direct = new Set(plan.flatMap(i => i.warm ? [] : Object.keys(EX[i.id].work).filter(m => EX[i.id].work[m] === 1)));
    for (const m of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const x = a[m] || 0, y = b[m] || 0;
      if (direct.has(m) && x < y * 0.85 - 0.01) return false;
      if (x > y + Math.max(1.5, y * 0.2) + 0.01 || x > Math.max(11, y) + 0.01) return false;
    }
    return true;
  };
  // ---------- kontrola profilu ----------
  const num = (v, lo, hi, d) => typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d, pick = (v, l, d) => l.includes(v) ? v : d;
  window.cleanProfile = o => {
    if (!o || typeof o !== 'object') return null;
    const g = o.gear && typeof o.gear === 'object' ? o.gear : {}, range = (x, lo, hi, a, b, c) => { if (!x || typeof x !== 'object') return null; const min = num(x.min, lo, hi, a), max = Math.max(min, num(x.max, lo, hi, b)); return { min, max, step: num(x.step, 0.25, 20, c) }; };
    const db = range(g.db, 0.5, 80, 2, 20, 2); if (db) db.n = g.db.n === 1 ? 1 : 2;
    return {
      sex: o.sex === 'f' ? 'f' : 'm', goal: pick(o.goal, Object.keys(GOAL), 'muscle'), level: pick(o.level, [1, 2, 3], 1), days: Math.round(num(o.days, 1, 7, 3)), time: pick(o.time, [20, 35, 50, 65], 35),
      focus: Array.isArray(o.focus) ? PARTS.map(x => x[0]).filter(m => o.focus.includes(m)) : [],
      gear: { db, bb: range(g.bb, 5, 300, 20, 60, 2.5), kb: Array.isArray(g.kb) ? [...new Set(g.kb.filter(x => typeof x === 'number' && x >= 2 && x <= 60))].sort((a, b) => a - b) : [], band: Array.isArray(g.band) ? [0, 1, 2].filter(x => g.band.includes(x)) : [], bench: pick(g.bench, [0, 1, 2], 0), ...Object.fromEntries(['chair', 'loop', 'bar', 'trx', 'dip', 'ball', 'wheel', 'table'].map(k => [k, !!g[k]])) },
      age: o.age ? num(o.age, 10, 99, 0) : 0, cm: o.cm ? num(o.cm, 100, 230, 0) : 0, kg: o.kg ? num(o.kg, 30, 250, 0) : 0
    };
  };
})();
