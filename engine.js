// 3D figurína: malý WebGL renderer bez knihoven + kinematika kostry.
// Osy: x = dopředu, y = nahoru, z = do strany (pravá strana těla je +z). Jednotky jsou metry.
(function () {
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const norm = a => mul(a, 1 / (len(a) || 1));
  const mix = (a, b, t) => a + (b - a) * t;
  const mix3 = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
  const at = (o, d, k) => add(o, mul(d, k));

  function slerp(a, b, t) {
    a = norm(a); b = norm(b);
    const w = Math.acos(Math.max(-1, Math.min(1, dot(a, b))));
    if (w < 1e-3) return b;
    const s = Math.sin(w);
    return norm(add(mul(a, Math.sin((1 - t) * w) / s), mul(b, Math.sin(t * w) / s)));
  }

  const L = { torso: 0.46, shoulder: 0.185, upper: 0.308, fore: 0.25, hip: 0.090, thigh: 0.42, shank: 0.408 };

  // Dvoukostní inverzní kinematika: vrátí směry obou kostí.
  function ik(a, target, pole, l1, l2) {
    const v = sub(target, a);
    const d = Math.max(0.08, Math.min(l1 + l2 - 0.002, len(v)));
    const n = norm(v);
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
    const p = norm(sub(pole, mul(n, dot(pole, n))));
    const mid = add(mul(n, x), mul(p, h));
    return { u: norm(mid), f: norm(sub(mul(n, d), mid)) };
  }

  const flip = v => [v[0], v[1], -v[2]];
  const flipArm = a => {
    const o = {};
    for (const k in a) o[k] = flip(a[k]);
    return o;
  };

  function torso(pose) {
    const r = pose.th * Math.PI / 180;
    const P = [pose.p[0], pose.p[1], 0];
    return { P, T: [Math.sin(r), Math.cos(r), 0], F: [Math.cos(r), -Math.sin(r), 0] };
  }

  function armDirs(arm, body, side) {
    if (arm.u) return { u: norm(arm.u), f: norm(arm.f) };
    const sh = add(at(body.P, body.T, L.torso), [0, 0, side * L.shoulder]);
    const target = arm.h || add(add(at(body.P, body.T, arm.ht[0]), mul(body.F, arm.ht[1])), [0, 0, arm.ht[2]]);
    return ik(sh, target, arm.pole, L.upper, L.fore);
  }

  function side(pose, s) {
    const right = s > 0;
    const pick = k => (!right && pose[k + 'L']) ? pose[k + 'L'] : pose[k];
    return {
      arm: right ? pose.arm : flipArm(pick('arm')),
      foot: right ? pose.foot : flip(pick('foot')),
      knee: right ? (pose.knee || [1, 0.3, 0.15]) : flip(pick('knee') || [1, 0.3, 0.15]),
      toe: right ? (pose.toe || [1, 0, 0.12]) : flip(pick('toe') || [1, 0, 0.12])
    };
  }

  // Spočítá klouby pro prolnutí dvou póz.
  function solve(A, B, t) {
    const pose = { p: [mix(A.p[0], B.p[0], t), mix(A.p[1], B.p[1], t)], th: mix(A.th, B.th, t) };
    const b = torso(pose), bA = torso(A), bB = torso(B);
    const J = { ...b, head: mix(A.head === undefined ? A.th : A.head, B.head === undefined ? B.th : B.head, t), sides: [] };
    for (const s of [1, -1]) {
      const a = side(A, s), c = side(B, s);
      const sh = add(at(b.P, b.T, L.torso), [0, 0, s * L.shoulder]);
      let d;
      const kind = a.arm.h && c.arm.h ? 'h' : a.arm.ht && c.arm.ht ? 'ht' : null;
      if (kind) {
        d = armDirs({ [kind]: mix3(a.arm[kind], c.arm[kind], t), pole: mix3(a.arm.pole, c.arm.pole, t) }, b, s);
      } else {
        const x = armDirs(a.arm, bA, s), y = armDirs(c.arm, bB, s);
        d = { u: slerp(x.u, y.u, t), f: slerp(x.f, y.f, t) };
      }
      const elbow = at(sh, d.u, L.upper), wrist = at(elbow, d.f, L.fore);
      const hd = slerp(a.arm.hd || d.f, c.arm.hd || d.f, t);
      const hip = add(b.P, [0, 0, s * L.hip]);
      const g = ik(hip, mix3(a.foot, c.foot, t), mix3(a.knee, c.knee, t), L.thigh, L.shank);
      const knee = at(hip, g.u, L.thigh), ankle = at(knee, g.f, L.shank);
      J.sides.push({ s, sh, elbow, wrist, f: d.f, hd, palm: at(wrist, hd, 0.055), hip, knee, ankle, toe: slerp(a.toe, c.toe, t) });
    }
    return J;
  }

  // ---------- kostra: souřadné soustavy kostí ----------
  const frontOf = (d, T, F) => {
    const v = add(add(mul(F, -dot(d, T)), mul(T, dot(d, F))), mul(F, 0.25));
    return norm(sub(v, mul(d, dot(v, d))));
  };
  // Přední směr po ohnutí kosti u do směru f.
  const turn = (b, u, f) => {
    const v = sub(mul(b, dot(u, f)), mul(u, dot(f, b)));
    return norm(sub(v, mul(f, dot(v, f))));
  };
  const spin = (v, ax, a) => add(add(mul(v, Math.cos(a)), mul(cross(ax, v), Math.sin(a))), mul(ax, dot(ax, v) * (1 - Math.cos(a))));
  const perpTo = (v, d) => sub(v, mul(d, dot(v, d)));

  // palm: kam míří dlaň – 'front' (biceps), 'med' (k tělu), nebo směr [x, y, z ven od těla]
  function frames(J, palmR, palmL) {
    const { P, T, F } = J, h = torso({ p: [0, 0], th: J.head });
    const out = { P, T, F, nk: at(P, T, 0.47), HT: h.T, HF: h.F, sides: [] };
    for (const q of J.sides) {
      const k = q.s, ud = norm(sub(q.elbow, q.sh)), fd = norm(q.f);
      const pp = perpTo(fd, ud), b0 = add(pp, mul(frontOf(ud, T, F), 0.25 * Math.max(0, 1 - len(pp))));
      const b = norm(perpTo(b0, ud)), so = mul(cross(ud, b), k), fb = turn(b, ud, fd), med = mul(so, -1), hd = norm(q.hd);
      const palm = k < 0 && palmL ? palmL : palmR;
      const hint = palm === 'front' ? fb : palm === 'med' || !palm ? med : [palm[0], palm[1], palm[2] * k];
      let pf = perpTo(hint, hd);
      pf = len(pf) > 0.05 ? norm(pf) : norm(perpTo(med, hd));
      const p1 = turn(pf, hd, fd), tw = Math.atan2(dot(cross(fd, med), p1), dot(med, p1));
      const td = norm(sub(q.knee, q.hip)), tb = frontOf(td, T, F), to = mul(cross(td, tb), k);
      const sd = norm(sub(q.ankle, q.knee)), kb = turn(tb, td, sd), toe = norm(q.toe);
      const fu = norm(perpTo(add(mul(sd, -dot(toe, kb)), mul(kb, dot(toe, sd))), toe));
      out.sides.push({ ...q, k, ud, fd, b, so, fb, med, hd, pf, tw, td, tb, to, sd, kb, toe, fu, fl: (1 - dot(ud, fd)) / 2 });
    }
    return out;
  }

  // Úpony svalů v dané póze. Stejný seznam tvaruje povrch těla (tools/gen.js) i oranžové zvýraznění.
  function muscles(fr) {
    const list = [], { P, T, F, nk, HT, HF } = fr;
    const loc = (t, f, z) => add(add(at(P, T, t), mul(F, f)), [0, 0, z]);
    const hl = (t, f, z) => add(add(at(nk, HT, t), mul(HF, f)), [0, 0, z || 0]);
    let k = 1;
    const mus = (g, a, b, w, dp, dir, o = {}) => {
      const Y = norm(sub(b, a)), Z = norm(perpTo(dir, Y));
      list.push({ g, k, c: at(mul(add(a, b), 0.5), Z, o.lift || 0), X: cross(Y, Z), Y, Z, w, l: len(sub(b, a)) / 2, dp });
    };
    for (const q of fr.sides) {
      k = q.k;
      const out1 = [0, 0, k], fz = (f, z) => add(mul(F, f), [0, 0, z * k]), { ud, fd, b, so, fb, td, tb, to, sd, kb, fl } = q;
      const frame = (o, d, f, sd2) => (t, x, c) => add(add(at(o, d, t), mul(f, x)), mul(sd2, c));
      const A = frame(q.sh, ud, b, so), W = frame(q.elbow, fd, fb, so), H = frame(q.hip, td, tb, to), K = frame(q.knee, sd, kb, to);
      const bz = 1 + 0.55 * fl, tz = 1.22 - 0.35 * fl;
      // přímý břišní sval s příčnými šlachami
      [[0.005, 0.075], [0.080, 0.137], [0.142, 0.196], [0.201, 0.272]].forEach(([x, y], i) =>
        mus('abs', loc(x, 0.080, k * (0.027 + i * 0.002)), loc(y, 0.084, k * (0.030 + i * 0.002)), 0.033, 0.022, fz(1, 0.15), { ten: 0.8 }));
      // šikmé břišní svaly a pilovitý sval
      for (let i = 0; i < 6; i++) mus('abs', loc(-0.005 + i * 0.042, 0.066, k * (0.060 + i * 0.007)), loc(0.070 + i * 0.042, -0.030, k * (0.094 + i * 0.010)), 0.028, 0.022, fz(0.6, 1), { ten: 0.5, lift: 0.014 });
      for (let i = 0; i < 4; i++) mus('serratus', loc(0.232 + i * 0.034, 0.068, k * (0.098 + i * 0.008)), loc(0.275 + i * 0.034, -0.015, k * (0.132 + i * 0.009)), 0.020, 0.018, fz(0.6, 1), { ten: 0.6, lift: 0.012 });
      // vzpřimovače, trapéz, podhřebenový sval
      mus('back', loc(-0.03, -0.080, k * 0.026), loc(0.31, -0.082, k * 0.030), 0.024, 0.024, mul(F, -1));
      mus('back', hl(0.080, -0.032, k * 0.014), loc(0.484, -0.016, k * 0.150), 0.026, 0.022, add(T, fz(-0.6, 0.4)), { lift: -0.004 });
      mus('back', hl(0.06, -0.044, k * 0.012), loc(0.478, -0.045, k * 0.150), 0.030, 0.022, fz(-1, 0.1), { lift: 0.006 });
      for (let i = 0; i < 4; i++) mus('back', loc(0.455 - i * 0.055, -0.084, k * 0.010), loc(0.470 - i * 0.012, -0.066, k * (0.145 - i * 0.012)), 0.027, 0.018, fz(-1, 0.1), { lift: 0.016 });
      mus('neck', hl(0.125, -0.008, k * 0.040), loc(0.470, 0.050, k * 0.016), 0.012, 0.011, add(HF, out1));
      mus('neck', hl(0.110, -0.024, k * 0.034), loc(0.476, 0.008, k * 0.070), 0.013, 0.011, out1);
      mus('biceps', A(0.045, 0.021, 0.013), A(0.282 - 0.03 * fl, 0.018 + 0.012 * fl, 0.006), 0.022, 0.029 * bz, add(b, mul(so, 0.35)));
      mus('biceps', A(0.045, 0.021, -0.015), A(0.282 - 0.03 * fl, 0.018 + 0.012 * fl, -0.004), 0.021, 0.027 * bz, add(b, mul(so, -0.35)));
      mus('biceps', A(0.130, 0.002, 0.025), A(0.290, 0.008, 0.012), 0.020, 0.018, so);
      mus('triceps', A(0.050, -0.020, 0.020), A(0.255, -0.017, 0.006), 0.022, 0.026 * tz, add(mul(b, -1), mul(so, 0.8)));
      mus('triceps', A(0.040, -0.022, -0.014), A(0.262, -0.018, -0.004), 0.024, 0.029 * tz, add(mul(b, -1), mul(so, -0.4)));
      mus('triceps', A(0.150, -0.012, -0.024), A(0.280, -0.012, -0.010), 0.017, 0.017 * tz, add(mul(b, -0.7), mul(so, -1)));
      mus('forearm', W(-0.045 + 0.03 * fl, 0.010, 0.024), W(0.195, 0.006, 0.012), 0.018, 0.022, add(so, mul(fb, 0.5)));
      mus('forearm', W(0.005, 0.017, -0.004), W(0.205, 0.012, -0.002), 0.020, 0.021, fb);
      mus('forearm', W(0.005, 0.008, -0.021), W(0.200, 0.006, -0.010), 0.019, 0.019, mul(so, -1));
      mus('forearm', W(0.005, -0.015, 0.012), W(0.210, -0.010, 0.006), 0.019, 0.019, add(mul(fb, -1), mul(so, 0.5)));
      mus('forearm', W(0.005, -0.015, -0.012), W(0.200, -0.010, -0.007), 0.018, 0.018, add(mul(fb, -1), mul(so, -0.6)));

      // deltový sval: přední, střední a zadní hlava
      const ins = A(0.140, 0.004, 0.026);
      for (const [o, w, g] of [[loc(0.484, 0.050, k * 0.118), 0.031, 1.0], [loc(0.492, 0.028, k * 0.152), 0.029, 0.5], [loc(0.494, -0.004, k * 0.165), 0.031, 0], [loc(0.488, -0.036, k * 0.150), 0.029, -0.5], [loc(0.478, -0.060, k * 0.118), 0.030, -1.0]])
        mus('delts', o, ins, w, 0.030, add(so, mul(F, g)), { lift: 0.017, ten: 0.6 });
      // prsní sval: vějíř od klíční kosti a hrudní kosti k paži
      const pin = A(0.075, 0.018, 0.002);
      [[0.462, 0.066, 0.056], [0.442, 0.084, 0.008], [0.405, 0.090, 0.004], [0.365, 0.092, 0.004], [0.327, 0.092, 0.010], [0.298, 0.088, 0.028]].forEach(([t, f, z], i) =>
        mus('chest', loc(t, f, k * z), at(pin, ud, -i * 0.006), 0.029, 0.024, add(F, [0, 0, k * 0.30]), { lift: 0.022 + (i > 0 && i < 5 ? 0.007 : 0), ten: 0.7 }));
      // široký sval zádový: vějíř od páteře do podpaží
      const lin = A(0.080, -0.010, -0.018);
      for (let i = 0; i < 6; i++) mus('back', loc(0.045 + i * 0.052, -0.074, k * (0.040 - i * 0.003)), at(lin, ud, -i * 0.007), 0.031, 0.022, add(mul(F, -1), [0, 0, k * (0.9 - i * 0.08)]), { lift: 0.022, ten: 0.7 });
      mus('back', loc(0.385, -0.082, k * 0.070), loc(0.462, -0.050, k * 0.172), 0.026, 0.020, add(mul(F, -1), [0, 0, k * 0.3]), { lift: 0.010 });

      mus('legs', H(-0.01, 0.040, 0.020), H(0.385, 0.036, 0), 0.031, 0.037, tb);
      mus('legs', H(0.030, 0.012, 0.050), H(0.392, 0.020, 0.026), 0.035, 0.034, add(to, mul(tb, 0.6)));
      mus('legs', H(0.140, 0.026, -0.030), H(0.408, 0.022, -0.026), 0.029, 0.031, add(mul(to, -1), mul(tb, 0.9)));
      mus('legs', H(-0.010, 0.050, 0.045), H(0.400, -0.002, -0.036), 0.012, 0.013, add(tb, mul(to, -0.7)), { lift: 0.022 });
      mus('adductors', H(0.000, 0.010, -0.034), H(0.290, 0.004, -0.030), 0.040, 0.034, mul(to, -1));
      mus('hams', H(0.030, -0.036, 0.022), H(0.415, -0.024, 0.030), 0.030, 0.034, add(mul(tb, -1), mul(to, 0.45)));
      mus('hams', H(0.030, -0.036, -0.018), H(0.415, -0.024, -0.026), 0.030, 0.034, add(mul(tb, -1), mul(to, -0.45)));
      // hýždě
      const back = mul(F, -1);
      [[0.075, 0.030], [0.035, 0.022], [-0.005, 0.020], [-0.045, 0.026]].forEach(([t, z], i) =>
        mus('glutes', loc(t, -0.066, k * z), H(0.070 + i * 0.022, -0.030, 0.046 - i * 0.010), 0.040, 0.046, add(back, [0, 0, k * 0.45]), { lift: 0.026, ten: 0.5 }));
      for (let i = 0; i < 3; i++) mus('glutes', loc(0.060 - i * 0.045, -0.072, k * 0.022), loc(-0.010 - i * 0.040, -0.050 + i * 0.020, k * 0.105), 0.034, 0.034, add(back, mul(T, -0.4 * i)), { lift: 0.020, ten: 0.4 });
      mus('glutes', loc(0.085, -0.010, k * 0.088), H(0.045, 0, 0.062), 0.042, 0.026, [0, 0, k], { lift: 0.004, ten: 0.6 });
      // lýtko
      mus('calves', K(0.000, -0.026, 0.018), K(0.225, -0.022, 0.010), 0.024, 0.033, add(mul(kb, -1), mul(to, 0.4)));
      mus('calves', K(0.000, -0.026, -0.018), K(0.240, -0.022, -0.010), 0.025, 0.035, add(mul(kb, -1), mul(to, -0.4)));
      mus('calves', K(0.080, -0.010, 0), K(0.370, -0.018, 0), 0.034, 0.022, mul(kb, -1));
      mus('calves', K(0.030, 0.016, 0.018), K(0.350, 0.012, 0.002), 0.019, 0.020, add(kb, mul(to, 0.6)));
      mus('calves', K(0.030, -0.002, 0.030), K(0.350, -0.008, 0.018), 0.017, 0.018, to);
    }
    return list;
  }

  const REST = { p: [0, 0.905], th: 0, foot: [0, 0.08, 0.17], knee: [1, 0, 0.1], toe: [1, 0, 0.1], arm: { u: [0, -0.64, 0.77], f: [0.05, -0.64, 0.77] } };
  const restFr = frames(solve(REST, REST, 0), 'med');

  // ---------- kosti pro ohýbání povrchu ----------
  const quat = (N, R) => { // rotace, která převádí soustavu R na N (sloupce = osy)
    const m = [0, 1, 2].map(i => [0, 1, 2].map(j => N[0][i] * R[0][j] + N[1][i] * R[1][j] + N[2][i] * R[2][j]));
    const t = m[0][0] + m[1][1] + m[2][2];
    let q;
    if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [(m[2][1] - m[1][2]) / s, (m[0][2] - m[2][0]) / s, (m[1][0] - m[0][1]) / s, s / 4]; }
    else {
      const i = m[0][0] > m[1][1] && m[0][0] > m[2][2] ? 0 : m[1][1] > m[2][2] ? 1 : 2, j = (i + 1) % 3, l = (i + 2) % 3;
      const s = Math.sqrt(1 + m[i][i] - m[j][j] - m[l][l]) * 2;
      q = []; q[i] = s / 4; q[j] = (m[j][i] + m[i][j]) / s; q[l] = (m[l][i] + m[i][l]) / s; q[3] = (m[l][j] - m[j][l]) / s;
    }
    const n = Math.hypot(...q);
    return q.map(v => v / n);
  };
  const half = (a, b) => { // rotace v půli cesty, aby se kloub při ohnutí nezúžil
    const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + s * b[i]), n = Math.hypot(...q) || 1;
    return q.map(v => v / n);
  };
  const rows = q => {
    const [x, y, z, w] = q;
    return [[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]];
  };
  const NB = 24; // 0 trup, 1 hlava, pak 11 kostí na každou stranu
  function axes(fr) {
    const Z = [0, 0, 1], o = { trunk: [fr.T, fr.F, Z], head: [fr.HT, fr.HF, Z], sides: [] };
    for (const q of fr.sides) {
      const mid = spin(q.med, q.fd, q.tw / 2), end = spin(q.med, q.fd, q.tw), tri = (d, f) => [d, f, mul(cross(d, f), q.k)];
      o.sides.push({ up: tri(q.ud, q.b), f0: tri(q.fd, q.fb), fh: tri(q.fd, mid), f1: tri(q.fd, end), th: tri(q.td, q.tb), sk: tri(q.sd, q.kb), ft: tri(q.toe, q.fu) });
    }
    return o;
  }
  const restAx = axes(restFr);
  function boneData(fr) {
    const ax = axes(fr), data = new Float32Array(NB * 12);
    const put = (i, q, now, was) => {
      const r = rows(q);
      for (let a = 0; a < 3; a++) data.set([r[a][0], r[a][1], r[a][2], now[a] - dot(r[a], was)], i * 12 + a * 4);
    };
    const t = quat(ax.trunk, restAx.trunk);
    put(0, t, fr.P, restFr.P);
    put(1, quat(ax.head, restAx.head), fr.nk, restFr.nk);
    fr.sides.forEach((q, i) => {
      const n = ax.sides[i], r = restAx.sides[i], w = restFr.sides[i], o = 2 + i * 11, Q = {};
      for (const k in n) Q[k] = quat(n[k], r[k]);
      put(o, half(t, Q.up), q.sh, w.sh); put(o + 1, Q.up, q.sh, w.sh);
      put(o + 2, half(Q.up, Q.f0), q.elbow, w.elbow);
      put(o + 3, Q.f0, q.elbow, w.elbow); put(o + 4, Q.fh, q.elbow, w.elbow); put(o + 5, Q.f1, q.elbow, w.elbow);
      put(o + 6, half(t, Q.th), q.hip, w.hip); put(o + 7, Q.th, q.hip, w.hip);
      put(o + 8, half(Q.th, Q.sk), q.knee, w.knee); put(o + 9, Q.sk, q.knee, w.knee); put(o + 10, Q.ft, q.ankle, w.ankle);
    });
    return data;
  }

  // ---------- náčiní ----------
  const IRON = [0.13, 0.13, 0.15], PAD = [0.15, 0.155, 0.18], FRAME = [0.21, 0.215, 0.245], STEEL = [0.55, 0.56, 0.60], BAND = [0.50, 0.72, 0.98], DOOR = [0.13, 0.14, 0.18];
  function capsule(a, b, r0, r1, col, o) {
    const d = sub(b, a), l = len(d), Y = l > 1e-5 ? mul(d, 1 / l) : [0, 1, 0];
    const X = norm(cross(Math.abs(Y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], Y));
    return { c: mul(add(a, b), 0.5), X, Y, Z: cross(X, Y), h: [0, l / 2, 0], r0, r1, col, ...o };
  }
  const box = (c, X, Y, hf, r, col, o) => ({ c, X, Y, Z: cross(X, Y), h: hf.map(v => Math.max(0, v - r)), r0: r, r1: r, col, ...o });
  const GRIP = [0.088, 0.027]; // střed úchopu vůči zápěstí: podél ruky, směrem do dlaně

  function gear(ex, fr, kg) {
    const out = [], hex = [], { P, T, F } = fr;
    const loc = (t, f, z) => add(add(at(P, T, t), mul(F, f)), [0, 0, z]);
    const db = (c, axis) => {
      const Y = norm(axis), R = 0.044 + 0.026 * Math.sqrt((kg || 8) / 24), l = 0.030 + 0.030 * Math.sqrt((kg || 8) / 24);
      const X = norm(perpTo(Math.abs(Y[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], Y));
      out.push(capsule(at(c, Y, -0.07), at(c, Y, 0.07), 0.0135, 0.0135, STEEL));
      for (const s of [-1, 1]) hex.push({ c: at(c, Y, s * (0.062 + l)), X, Y, Z: cross(X, Y), R, l });
    };
    const grips = fr.sides.map(q => add(at(q.wrist, q.hd, GRIP[0]), mul(q.pf, GRIP[1])));
    if (ex.db === 'pair' || ex.db === 'right') fr.sides.forEach((q, i) => { if (!i || ex.db === 'pair') db(grips[i], cross(q.pf, q.hd)); });
    else if (ex.db === 'goblet') db(at(mul(add(grips[0], grips[1]), 0.5), T, -0.07), T);
    else if (ex.db === 'hip') db(loc(-0.02, 0.185, 0), [0, 0, 1]);
    if (ex.anchor) {
      const A = [...ex.anchor, 0];
      fr.sides.forEach((q, i) => {
        const g = norm(cross(q.pf, q.hd));
        out.push(capsule(grips[i], A, 0.007, 0.007, BAND, { nofit: 1 }), capsule(at(grips[i], g, -0.058), at(grips[i], g, 0.058), 0.014, 0.014, IRON));
      });
      out.push(box([A[0] + 0.04 * Math.sign(A[0]), 1.02, 0], [1, 0, 0], [0, 1, 0], [0.022, 1.02, 0.42], 0.012, DOOR, { nofit: 1, noshadow: 1 }));
      out.push(capsule(A, A, 0.024, 0.024, STEEL));
    }
    if (ex.pullband) {
      const mid = mul(add(grips[0], grips[1]), 0.5);
      mid[0] = Math.max(mid[0], fr.sides[0].sh[0] + 0.17);
      out.push(capsule(grips[0], mid, 0.008, 0.008, BAND), capsule(mid, grips[1], 0.008, 0.008, BAND));
    }
    const beam = (a, b, w = 0.024) => { const Y = norm(sub(b, a)); out.push(box(mul(add(a, b), 0.5), cross(Y, [0, 0, 1]), Y, [w, len(sub(b, a)) / 2, w], 0.006, FRAME)); };
    const leg = (x, top) => { beam([x, top, 0], [x, 0.04, 0]); out.push(box([x, 0.022, 0], [1, 0, 0], [0, 1, 0], [0.032, 0.022, 0.21], 0.008, FRAME)); };
    if (ex.bench === 'flat') {
      const [x0, x1, top, bz = 0] = ex.benchBox, from = out.length;
      out.push(box([(x0 + x1) / 2, top - 0.035, 0], [1, 0, 0], [0, 1, 0], [(x1 - x0) / 2, 0.035, 0.135], 0.022, PAD));
      leg(x0 + 0.13, top - 0.06); leg(x1 - 0.13, top - 0.06);
      beam([x0 + 0.05, top - 0.085, 0], [x1 - 0.05, top - 0.085, 0], 0.02);
      for (const p of out.slice(from)) p.c = add(p.c, [0, 0, bz]);
    } else if (ex.bench) {
      const B = torso(ex.frames[0][0]), front = ex.bench === 'prone', sg = front ? 1 : -1, o = front ? 0.158 : 0.160;
      const s0 = front ? -0.24 : -0.02, s1 = front ? 0.47 : 0.84, on = (s, d) => add(at(B.P, B.T, s), mul(B.F, sg * d));
      out.push(box(on((s0 + s1) / 2, o), B.F, B.T, [0.035, (s1 - s0) / 2, 0.135], 0.022, PAD));
      const low = on(s0, o), top = front ? low[1] : B.P[1] - (ex.flatback ? 0.125 : 0.115);
      const x0 = front ? low[0] - 0.36 : low[0] + (ex.flatback ? -0.1 : 0.01), x1 = front ? low[0] - 0.02 : B.P[0] + 0.2, xm = (x0 + x1) / 2;
      out.push(box([xm, top - 0.035, 0], [1, 0, 0], [0, 1, 0], [(x1 - x0) / 2, 0.035, 0.135], 0.022, PAD));
      leg(xm, top - 0.06);
      const bx = front ? low[0] + 0.5 : low[0] - 0.55;
      beam(on(s1 - 0.25, o + 0.045), [bx, 0.05, 0]);
      out.push(box([bx, 0.022, 0], [1, 0, 0], [0, 1, 0], [0.032, 0.022, 0.21], 0.008, FRAME));
      beam([xm, 0.06, 0], [bx, 0.06, 0], 0.018);
    }
    return { out, hex };
  }

  function sample(ex, time) {
    const fr = ex.frames, total = fr.reduce((s, f) => s + f[1], 0);
    let t = time % total, i = 0;
    while (t > fr[i][1]) { t -= fr[i][1]; i = (i + 1) % fr.length; }
    const hold = 0.3, d = fr[i][1];
    let k = Math.max(0, Math.min(1, (t - hold) / Math.max(0.1, d - hold)));
    k = k * k * (3 - 2 * k);
    return solve(fr[i][0], fr[(i + 1) % fr.length][0], k);
  }

  // ---------- shadery ----------
  const SCALE = 16000;
  const SHADOW = `if(sh>0.5){ float y=max(w.y,0.0); w=vec3(w.x+y*ld.x,0.0,w.z+y*ld.y); }`;
  const LIGHT = `
    uniform vec3 eye,vx,vy,vz;
    vec3 lit(vec3 base, vec3 N, vec3 w, float ao, float gloss){
      vec3 V=normalize(eye-w);
      vec3 K=normalize(vy*0.95-vx*0.55+vz*0.55), R=normalize(vx*0.95+vy*0.25-vz*0.45);
      float key=max((dot(N,K)+0.22)/1.22,0.0), side=max(dot(N,R),0.0), nv=max(dot(N,V),0.0);
      float fr=pow(1.0-nv,3.0);
      vec3 c=base*(vec3(0.27,0.29,0.35)*(0.62+0.38*N.y)*ao + vec3(1.0,0.965,0.92)*key*0.88*mix(ao,1.0,0.35) + vec3(0.45,0.60,0.95)*side*0.34*ao);
      c+=vec3(0.55,0.68,1.0)*fr*(0.10+0.30*side)*ao;
      c+=vec3(1.0,0.97,0.93)*pow(max(dot(N,normalize(K+V)),0.0),mix(18.0,60.0,gloss))*(0.07+0.22*gloss)*ao;
      return c;
    }`;
  const PVS = `
    attribute vec3 d; uniform mat4 vp; uniform vec3 c,h; uniform mat3 B; uniform vec2 r,ld; uniform float sh; varying vec3 n,w;
    void main(){
      vec3 l=d*(d.y>0.0?r.y:r.x)+sign(d)*h;
      w=c+B*l; n=B*d; ${SHADOW}
      gl_Position=vp*vec4(w,1.0);
    }`;
  const PFS = `
    precision highp float; uniform vec3 col; uniform float sh; varying vec3 n,w; ${LIGHT}
    void main(){
      if(sh>1.5){ float g=exp(-dot(w.xz,w.xz)*0.9); gl_FragColor=vec4(0.20,0.24,0.34,1.0)*g*0.55; return; }
      if(sh>0.5){ gl_FragColor=vec4(0.0,0.0,0.0,0.22); return; }
      gl_FragColor=vec4(lit(col,normalize(n),w,1.0,0.75),1.0);
    }`;
  const NM = 34;
  const MVS = `
    attribute vec3 p; attribute vec4 q,bi,bw;
    uniform mat4 vp; uniform vec4 bm[${NB * 3}]; uniform vec4 bulge[2]; uniform vec2 ld; uniform float sh;
    varying vec3 n,w,rp; varying float ao;
    void main(){
      vec3 pp=p/${SCALE}.0, nn=q.xyz, x=pp;
      for(int i=0;i<2;i++){ vec3 e=pp-bulge[i].xyz; x+=nn*bulge[i].w*exp(-dot(e,e)*420.0); }
      vec4 X=vec4(0.0),Y=vec4(0.0),Z=vec4(0.0);
      for(int i=0;i<4;i++){ int b=int(bi[i]+0.5)*3; X+=bm[b]*bw[i]; Y+=bm[b+1]*bw[i]; Z+=bm[b+2]*bw[i]; }
      vec4 v=vec4(x,1.0);
      w=vec3(dot(X,v),dot(Y,v),dot(Z,v)); n=vec3(dot(X.xyz,nn),dot(Y.xyz,nn),dot(Z.xyz,nn));
      rp=pp; ao=q.w; ${SHADOW}
      gl_Position=vp*vec4(w,1.0);
    }`;
  const MFS = `
    #extension GL_OES_standard_derivatives : enable
    precision highp float;
    uniform vec3 col; uniform float sh,kind; uniform int nm; uniform vec4 mc[${NM}],my[${NM}],mz[${NM}]; uniform vec4 hem;
    varying vec3 n,w,rp; varying float ao; ${LIGHT}
    void main(){
      if(sh>0.5){ gl_FragColor=vec4(0.0,0.0,0.0,0.22); return; }
      vec3 N=normalize(n), base=col; float gloss=kind>1.5?0.8:0.35, glow=0.0, a=mix(0.35,1.0,ao);
      if(kind>0.5 && kind<1.5){
        vec3 p=vec3(rp.xy,abs(rp.z));
        // šortky: od pasu po lem na stehně
        float px=length(fwidth(rp));
        float waist=hem.x-rp.y-0.010*cos(rp.x*9.0), low=rp.y-hem.y, sd=min(min(waist,low),0.30-p.z);
        float cloth=smoothstep(-px,px,sd);
        float seam=smoothstep(0.0022+px,0.0012,abs(low-0.016))+smoothstep(0.0022+px,0.0012,abs(waist-0.024));
        base=mix(base,vec3(0.045,0.046,0.052)+0.05*seam,cloth); gloss=mix(gloss,0.05,cloth);
        // zvýrazněné svaly se počítají v klidové póze, takže drží na povrchu i při pohybu
        float f1=-9.0,f2=-9.0,fs=-9.0,u=0.0,yy=0.0,wd=0.03;
        for(int i=0;i<${NM};i++){
          if(i>=nm) break;
          vec3 e=p-mc[i].xyz; float dz=dot(e,mz[i].xyz);
          if(dz<-0.25*mz[i].w||dz>0.075) continue;
          float y=dot(e,my[i].xyz)/my[i].w; if(abs(y)>1.0) continue;
          float x=dot(e,cross(my[i].xyz,mz[i].xyz))/abs(mc[i].w), y2=y*y, t=sqrt(max(1.0-(mc[i].w<0.0?y2*y2*y2:y2),0.0004)), f=1.0-x*x/(t*t)-y*y*0.10*step(0.0,x*x);
          f*=t; float hh=max(0.7-abs(fs-f),0.0)/0.7; fs=max(fs,f)+hh*hh*0.175;
          if(f>f1){ f2=f1; f1=f; u=x/t; yy=y; wd=abs(mc[i].w)*t; } else if(f>f2) f2=f;
        }
        float fw=max(fwidth(fs),0.004), edge=min(fs-0.09,(p.z-0.005)*30.0), m=smoothstep(0.0,max(fw,0.05),edge)*(1.0-cloth*hem.z);
        if(m>0.0){
          float s=u*wd, ps=max(length(fwidth(rp)),0.0002);
          float fine=1.0-smoothstep(0.25,0.9,ps/0.0042), mid=1.0-smoothstep(0.25,0.9,ps/0.011);
          float l1=pow(0.5+0.5*cos(6.2832*s/0.0042+1.2*sin(yy*7.0)),6.0)*fine;
          float l2=pow(0.5+0.5*cos(6.2832*s/0.011+0.6*sin(yy*5.0)),14.0)*mid;
          float gap=f2>0.0?1.0-smoothstep(0.0,0.05+fw*1.2,f1-f2):0.0;
          vec3 o=mix(vec3(0.93,0.22,0.030),vec3(1.0,0.42,0.09),clamp(f1*1.1,0.0,1.0));
          o=mix(o,vec3(1.0,0.70,0.45),clamp(l1*0.30+l2*0.42,0.0,1.0));
          o=mix(o,vec3(1.0,0.84,0.70),gap*0.75);
          o=mix(vec3(1.0,0.78,0.60),o,smoothstep(0.0,0.10,edge));
          base=mix(base,o,m); glow=m; gloss=mix(gloss,0.55,m);
        }
      }
      vec3 c=lit(base,N,w,a,gloss);
      gl_FragColor=vec4(c+base*glow*0.26,1.0);
    }`;

  class Stage {
    constructor(canvas) {
      this.cv = canvas;
      const gl = this.gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true, stencil: true });
      this.time = 0; this.last = 0; this.kg = 8; this.ex = null; this.region = null;
      if (!gl) return;
      this.init();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); });
      this.controls();
      const loop = now => {
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        if (!this.paused) this.time += dt;
        if (this.ex && !this.lost && canvas.clientWidth && !document.hidden) this.draw();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    controls() {
      const canvas = this.cv;
      // jeden prst otáčí, dva prsty přibližují
      const pts = new Map(), spread = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; };
      canvas.addEventListener('pointerdown', e => { pts.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => {
        const p = pts.get(e.pointerId);
        if (!p) return;
        const before = pts.size === 2 ? spread() : 0;
        pts.set(e.pointerId, [e.clientX, e.clientY]);
        if (pts.size === 1) {
          this.yaw -= (e.clientX - p[0]) * 0.010;
          this.pitch = Math.max(0.04, Math.min(1.3, this.pitch + (e.clientY - p[1]) * 0.007));
        } else if (before) this.setZoom(this.zoom * spread() / before);
      });
      const up = e => pts.delete(e.pointerId);
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('wheel', e => { e.preventDefault(); this.setZoom(this.zoom * Math.exp(-e.deltaY * 0.002)); }, { passive: false });
      canvas.addEventListener('dblclick', () => this.resetView());
    }

    program(vs, fs, names) {
      const gl = this.gl, pr = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(t);
        gl.shaderSource(s, src.trim()); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      ['d', 'q', 'bi', 'bw'].forEach((k, i) => gl.bindAttribLocation(pr, i, k));
      if (vs === MVS) gl.bindAttribLocation(pr, 0, 'p');
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(pr));
      const u = {};
      for (const k of names) u[k] = gl.getUniformLocation(pr, k);
      return { pr, u };
    }

    init() {
      const gl = this.gl, common = ['vp', 'sh', 'ld', 'col', 'eye', 'vx', 'vy', 'vz'];
      gl.getExtension('OES_standard_derivatives');
      this.P = this.program(PVS, PFS, [...common, 'c', 'h', 'B', 'r']);
      this.M = this.program(MVS, MFS, [...common, 'bm', 'bulge', 'kind', 'nm', 'mc', 'my', 'mz', 'hem']);
      // koule bez vrcholů na rovníku; roztažením podle znaménka z ní vznikne kapsle i zaoblený kvádr
      const N = 24, R = 15, v = [], idx = [];
      for (let i = 0; i <= R; i++) for (let j = 0; j <= N; j++) {
        const a = Math.PI * i / R, b = 2 * Math.PI * (j + 0.5) / N, q = i === 0 || i === R ? 0 : Math.sin(a);
        v.push(q * Math.cos(b), Math.cos(a), q * Math.sin(b));
      }
      for (let i = 0; i < R; i++) for (let j = 0; j < N; j++) {
        const a = i * (N + 1) + j, b = a + N + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      this.ball = { v: this.buffer(new Float32Array(v)), i: this.buffer(new Uint16Array(idx), 1), n: idx.length };
      this.hexMesh = this.upload(...hexagon());
      this.meshes = null;
      this.load();
      gl.enable(gl.DEPTH_TEST);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
    }

    buffer(data, index) {
      const gl = this.gl, t = index ? gl.ELEMENT_ARRAY_BUFFER : gl.ARRAY_BUFFER, b = gl.createBuffer();
      gl.bindBuffer(t, b); gl.bufferData(t, data, gl.STATIC_DRAW);
      return b;
    }
    upload(verts, idx) { return { v: this.buffer(verts), i: this.buffer(idx, 1), n: idx.length }; }

    async load() {
      try {
        Stage.body = Stage.body || fetch('body.bin').then(r => { if (!r.ok) throw new Error('body.bin ' + r.status); return r.arrayBuffer(); });
        const buf = await Stage.body, head = new Uint32Array(buf, 0, 6), out = [];
        let o = 24;
        for (let i = 0; i < 3; i++) {
          const nv = head[i * 2] * 20, ni = head[i * 2 + 1];
          out.push(this.upload(new Uint8Array(buf, o, nv), new Uint16Array(buf, o + nv, ni)));
          o += nv + ni * 2;
        }
        this.meshes = { body: out[0], grip: out[1], flat: out[2] };
      } catch (e) {
        Stage.body = null;
        setTimeout(() => { if (!this.meshes) this.load(); }, 3000);
      }
    }

    show(ex, kg) {
      this.kg = kg || 8;
      if (this.ex === ex) return;
      this.ex = ex; this.time = 0;
      this.resetView();
      const list = restMuscles.filter(m => m.k > 0 && ex.muscles.includes(m.g)).slice(0, NM);
      this.mus = { n: list.length, c: new Float32Array(NM * 4), y: new Float32Array(NM * 4), z: new Float32Array(NM * 4) };
      list.forEach((m, i) => {
        this.mus.c.set([...m.c, m.w * ({ triceps: 1.65, legs: 1.55, hams: 1.5, glutes: 1.6, back: 1.5 }[m.g] || 1.38) * (m.g === 'chest' || m.g === 'back' || m.g === 'glutes' ? -1 : 1)], i * 4); this.mus.y.set([...m.Y, m.l * 1.10], i * 4); this.mus.z.set([...m.Z, m.dp], i * 4);
      });
      const lo = [9, 9, 9], hi = [-9, -9, -9], total = ex.frames.reduce((s, f) => s + f[1], 0);
      const grow = (c, r) => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], c[k] - (r[k] === undefined ? r : r[k])); hi[k] = Math.max(hi[k], c[k] + (r[k] === undefined ? r : r[k])); } };
      for (let i = 0; i < 12; i++) {
        const fr = frames(sample(ex, total * i / 12), ex.palm, ex.palmL), g = gear(ex, fr, 12);
        grow(at(fr.nk, fr.HT, 0.2), 0.12); grow(fr.P, 0.12); grow(at(fr.P, fr.T, 0.35), 0.13);
        for (const q of fr.sides) { grow(q.sh, 0.07); grow(q.elbow, 0.05); grow(at(q.wrist, q.hd, 0.08), 0.07); grow(q.knee, 0.06); grow(q.ankle, 0.07); grow(at(q.ankle, q.toe, 0.16), 0.03); }
        for (const h of g.hex) grow(h.c, h.R);
        for (const p of g.out) if (!p.nofit) grow(p.c, [0, 1, 2].map(k => Math.abs(p.X[k]) * p.h[0] + Math.abs(p.Y[k]) * p.h[1] + Math.abs(p.Z[k]) * p.h[2] + p.r0));
      }
      this.center = mul(add(lo, hi), 0.5);
      this.size = sub(hi, lo);
    }

    setZoom(z) { this.zoom = Math.max(1, Math.min(4, z)); }
    resetView() { this.zoom = 1; this.yaw = (this.ex.yaw === undefined ? 35 : this.ex.yaw) * Math.PI / 180; this.pitch = (this.ex.pitch || 13) * Math.PI / 180; }

    draw() {
      const gl = this.gl, cv = this.cv, dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.depthMask(true); gl.stencilMask(255);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      // plátno je přes celou obrazovku, postava se ale vejde do volného místa mezi panely
      const rg = this.region || { top: 0, height: cv.clientHeight }, part = Math.max(0.15, rg.height / cv.clientHeight);
      const shift = 1 - 2 * (rg.top + rg.height / 2) / cv.clientHeight;
      const as = w / h, tan = Math.tan(14 * Math.PI / 180), s = this.size;
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const wide = Math.abs(cy) * s[0] + Math.abs(sy) * s[2], deep = Math.abs(sy) * s[0] + Math.abs(cy) * s[2];
      const dist = Math.max(wide / as, (cp * s[1] + sp * deep) / part) * 0.52 / tan / this.zoom + deep * 0.4;
      const J = sample(this.ex, this.time), fr = frames(J, this.ex.palm, this.ex.palmL), look = this.focus || mix3(this.center, at(J.P, J.T, 0.36), Math.min(1, (this.zoom - 1) * 0.9));
      const fwd = [sy * cp, sp, cy * cp], eye = at(look, fwd, dist), X = norm(cross([0, 1, 0], fwd)), Y = cross(fwd, X);
      const n = 0.1, f = 40, a = 1 / (tan * as), b = 1 / tan, q = (f + n) / (n - f), e = 2 * f * n / (n - f), vp = [];
      for (let i = 0; i < 3; i++) vp.push(X[i] * a, Y[i] * b - fwd[i] * shift, fwd[i] * q, -fwd[i]);
      const tz = -dot(fwd, eye);
      vp.push(-dot(X, eye) * a, -dot(Y, eye) * b - tz * shift, tz * q + e, -tz);

      const { out, hex } = gear(this.ex, fr, this.kg), bones = boneData(fr), P = this.P, M = this.M, G = this.meshes;
      const hold = this.ex.db === 'pair' || this.ex.db === 'right' || this.ex.anchor || this.ex.pullband;
      for (const S of [P, M]) {
        gl.useProgram(S.pr);
        gl.uniformMatrix4fv(S.u.vp, false, vp); gl.uniform3fv(S.u.eye, eye);
        gl.uniform3fv(S.u.vx, X); gl.uniform3fv(S.u.vy, Y); gl.uniform3fv(S.u.vz, fwd);
      }
      gl.uniform4f(M.u.hem, restFr.P[1] + 0.081, restFr.P[1] - 0.146, this.ex.muscles.some(g => g === 'glutes' || g === 'legs' || g === 'hams') ? 0 : 1, 0);
      const bl = [];
      fr.sides.forEach((s2, i) => { const r = restFr.sides[i]; bl.push(...add(at(r.sh, r.ud, 0.165), mul(r.b, 0.045)), 0.013 * s2.fl); });
      gl.uniform4fv(M.u.bulge, bl);

      const attr = i => { for (let k = 0; k < 4; k++) k < i ? gl.enableVertexAttribArray(k) : gl.disableVertexAttribArray(k); };
      const prims = shadow => {
        gl.useProgram(P.pr); attr(1);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.ball.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ball.i);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
        for (const p of shadow === 2 ? [box([0, -0.004, 0], [1, 0, 0], [0, 1, 0], [6, 0.002, 6], 0.001, IRON)] : out) {
          if (shadow === 1 && p.noshadow) continue;
          gl.uniform3fv(P.u.c, p.c); gl.uniform3fv(P.u.h, p.h);
          gl.uniformMatrix3fv(P.u.B, false, [...p.X, ...p.Y, ...p.Z]);
          gl.uniform2f(P.u.r, p.r0, p.r1); gl.uniform3fv(P.u.col, p.col);
          gl.drawElements(gl.TRIANGLES, this.ball.n, gl.UNSIGNED_SHORT, 0);
        }
      };
      const mesh = (m, mat, kind, col) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, m.v); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.i);
        gl.vertexAttribPointer(0, 3, gl.SHORT, false, 20, 0); gl.vertexAttribPointer(1, 4, gl.BYTE, true, 20, 8);
        gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, false, 20, 12); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 20, 16);
        gl.uniform4fv(M.u.bm, mat); gl.uniform1f(M.u.kind, kind); gl.uniform3fv(M.u.col, col);
        gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_SHORT, 0);
      };
      const one = (x, y, z, c) => new Float32Array([x[0], y[0], z[0], c[0], x[1], y[1], z[1], c[1], x[2], y[2], z[2], c[2]]);
      const figure = () => {
        gl.useProgram(M.pr); attr(4);
        gl.uniform1i(M.u.nm, this.mus.n); gl.uniform4fv(M.u.mc, this.mus.c); gl.uniform4fv(M.u.my, this.mus.y); gl.uniform4fv(M.u.mz, this.mus.z);
        if (G) {
          mesh(G.body, bones, 1, WHITE);
          for (const s2 of fr.sides) mesh(hold && (s2.k > 0 || this.ex.db !== 'right') ? G.grip : G.flat, one(s2.hd, s2.pf, mul(cross(s2.hd, s2.pf), s2.k), s2.wrist), 0, WHITE);
        }
        for (const x of hex) mesh(this.hexMesh, one(mul(x.X, x.R), mul(x.Y, x.l), mul(x.Z, x.R), x.c), 2, IRON);
      };

      gl.enable(gl.BLEND); gl.disable(gl.DEPTH_TEST);
      gl.useProgram(P.pr); gl.uniform1f(P.u.sh, 2); prims(2);
      // měkký stín: několik mírně posunutých světel, každé ztmaví pixel nejvýš jednou
      gl.enable(gl.STENCIL_TEST); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR);
      for (const [x, z] of SOFT) {
        gl.stencilMask(255); gl.clear(gl.STENCIL_BUFFER_BIT); gl.stencilFunc(gl.EQUAL, 0, 255);
        for (const S of [P, M]) { gl.useProgram(S.pr); gl.uniform1f(S.u.sh, 1); gl.uniform2f(S.u.ld, x, z); }
        prims(1); figure();
      }
      gl.disable(gl.STENCIL_TEST); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      for (const S of [P, M]) { gl.useProgram(S.pr); gl.uniform1f(S.u.sh, 0); }
      prims(0); figure();
    }
  }
  const WHITE = [0.93, 0.92, 0.915], SOFT = [[0.20, -0.12], [0.235, -0.15], [0.225, -0.095], [0.17, -0.145], [0.165, -0.095]];
  const restMuscles = muscles(restFr);

  // Šestihranný konec činky se zkosenou hranou, ve stejném formátu jako tělo.
  function hexagon() {
    const U = SCALE, tri = [];
    const ring = (r, y) => Array.from({ length: 6 }, (_, i) => { const a = Math.PI * (i / 3 + 1 / 6); return [r * Math.cos(a), y, r * Math.sin(a)]; });
    const R = [ring(0.80, -1), ring(1, -0.72), ring(1, 0.72), ring(0.80, 1)];
    for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) { const k = (i + 1) % 6; tri.push([R[j][i], R[j + 1][i], R[j + 1][k]], [R[j][i], R[j + 1][k], R[j][k]]); }
    for (const [r, y] of [[R[0], -1], [R[3], 1]]) for (let i = 0; i < 6; i++) tri.push([[0, y, 0], r[i], r[(i + 1) % 6]]);
    const dv = new DataView(new ArrayBuffer(tri.length * 60)), idx = new Uint16Array(tri.length * 3);
    tri.forEach((t, j) => {
      let n = norm(cross(sub(t[1], t[0]), sub(t[2], t[0])));
      if (dot(n, add(add(t[0], t[1]), t[2])) < 0) n = mul(n, -1);
      t.forEach((v, i) => {
        const o = (j * 3 + i) * 20;
        v.forEach((c, k) => { dv.setInt16(o + k * 2, Math.round(c * U), true); dv.setInt8(o + 8 + k, Math.round(n[k] * 127)); });
        dv.setInt8(o + 11, 127); dv.setUint8(o + 16, 255); idx[j * 3 + i] = j * 3 + i;
      });
    });
    return [new Uint8Array(dv.buffer), idx];
  }

  window.Stage = Stage;
  window.Rig = { add, sub, mul, dot, cross, len, norm, at, restFr, restMuscles };
})();
