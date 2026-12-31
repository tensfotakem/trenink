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

  const L = { torso: 0.46, shoulder: 0.185, upper: 0.29, fore: 0.26, hip: 0.095, thigh: 0.42, shank: 0.42 };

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

  const SKIN = [0.965, 0.945, 0.915], SKIN2 = [0.90, 0.87, 0.84], HOT = [0.83, 0.16, 0.25];
  const IRON = [0.17, 0.16, 0.20], PAD = [0.24, 0.23, 0.29], STEEL = [0.66, 0.66, 0.70], BAND = [0.36, 0.20, 0.62];

  function capsule(a, b, r0, r1, col, o) {
    const d = sub(b, a), l = len(d), Y = l > 1e-5 ? mul(d, 1 / l) : [0, 1, 0];
    const X = norm(cross(Math.abs(Y[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0], Y)), Z = cross(X, Y);
    return { c: mul(add(a, b), 0.5), X, Y, Z, h: [0, l / 2, 0], r0, r1, s: [1, 1, 1], col, ...o };
  }
  const blob = (c, X, Y, size, col) => ({ c, X, Y, Z: cross(X, Y), h: [0, 0, 0], r0: 1, r1: 1, s: size, col });
  const box = (c, X, Y, half, r, col, o) => ({ c, X, Y, Z: cross(X, Y), h: half.map(v => Math.max(0, v - r)), r0: r, r1: r, s: [1, 1, 1], col, ...o });

  function dumbbell(out, c, axis, kg) {
    const k = 0.05 + 0.028 * Math.sqrt((kg || 8) / 24);
    axis = norm(axis);
    out.push(capsule(at(c, axis, -0.13), at(c, axis, 0.13), 0.014, 0.014, STEEL));
    for (const s of [-1, 1]) for (const [o, r] of [[0.075, k], [0.108, k * 0.82]]) {
      const p = capsule(at(c, axis, s * o - 0.007), at(c, axis, s * o + 0.007), r, r, IRON);
      p.s = [1, 0.011 / r, 1];
      out.push(p);
    }
  }

  function build(ex, J, kg) {
    const out = [], hot = new Set(ex.muscles), m = (n, c) => hot.has(n) ? HOT : (c || SKIN);
    const { P, T, F } = J, Z = [0, 0, 1];
    const loc = (t, f, z) => add(add(at(P, T, t), mul(F, f)), [0, 0, z]);
    // trup
    out.push(capsule(loc(0, 0, -0.055), loc(0, 0, 0.055), 0.108, 0.108, SKIN2));
    out.push(capsule(loc(0.04, 0, 0), loc(0.24, 0, 0), 0.102, 0.108, SKIN));
    out.push(capsule(loc(0.09, 0.040, 0), loc(0.23, 0.045, 0), 0.075, 0.08, m('abs')));
    for (const s of [-1, 1]) {
      out.push(capsule(loc(0.22, -0.005, s * 0.035), loc(0.40, 0, s * 0.085), 0.098, 0.098, SKIN));
      out.push(blob(loc(0.375, 0.062, s * 0.078), F, T, [0.052, 0.072, 0.088], m('chest')));
      out.push(capsule(loc(0.20, -0.045, s * 0.055), loc(0.39, -0.045, s * 0.105), 0.055, 0.075, m('back')));
      out.push(capsule(loc(0.50, -0.02, s * 0.02), loc(0.45, -0.02, s * 0.15), 0.045, 0.045, m('back')));
      out.push(blob(loc(-0.03, -0.06, s * 0.065), F, T, [0.078, 0.088, 0.075], m('glutes', SKIN2)));
    }
    const nk = loc(0.47, 0, 0), { T: HT, F: HF } = torso({ p: [0, 0], th: J.head });
    const hl = (t, f) => add(at(nk, HT, t), mul(HF, f));
    out.push(capsule(nk, hl(0.10, 0.012), 0.05, 0.046, SKIN2));
    out.push(blob(hl(0.215, 0.028), HF, HT, [0.094, 0.118, 0.08], SKIN));
    out.push(blob(hl(0.195, 0.115), HF, HT, [0.016, 0.022, 0.014], SKIN));
    for (const q of J.sides) {
      out.push(capsule(q.sh, at(q.sh, norm(sub(q.elbow, q.sh)), 0.05), 0.066, 0.056, m('delts')));
      const ud = norm(sub(q.elbow, q.sh));
      // biceps leží na straně, kam se ohýbá předloktí; triceps na opačné
      let bend = sub(q.f, mul(ud, dot(q.f, ud)));
      bend = len(bend) > 0.08 ? norm(bend) : norm(sub(F, mul(ud, dot(F, ud))));
      out.push(capsule(at(q.sh, ud, 0.05), q.elbow, 0.046, 0.038, SKIN));
      out.push(capsule(at(at(q.sh, ud, 0.10), bend, 0.019), at(at(q.sh, ud, 0.21), bend, 0.015), 0.044, 0.038, m('biceps')));
      out.push(capsule(at(at(q.sh, ud, 0.09), bend, -0.020), at(at(q.sh, ud, 0.21), bend, -0.014), 0.044, 0.037, m('triceps')));
      out.push(capsule(q.elbow, q.wrist, 0.040, 0.027, SKIN));
      out.push(capsule(at(q.wrist, q.hd, 0.02), at(q.wrist, q.hd, 0.075), 0.033, 0.029, SKIN2));
      out.push(capsule(q.hip, q.knee, 0.083, 0.054, m('legs')));
      out.push(capsule(q.knee, q.ankle, 0.053, 0.034, SKIN));
      out.push(capsule(at(q.ankle, q.toe, -0.03), at(at(q.ankle, q.toe, 0.15), [0, 1, 0], q.toe[1] > -0.2 && q.toe[1] < 0.2 ? -0.02 : 0), 0.042, 0.032, IRON));
    }
    // náčiní
    const [R, Lf] = J.sides;
    if (ex.db === 'n' || ex.db === 'z') {
      for (const q of J.sides) dumbbell(out, q.palm, ex.db === 'z' ? Z : cross(q.f, Z), kg);
    } else if (ex.db === 'goblet') {
      dumbbell(out, at(mul(add(R.palm, Lf.palm), 0.5), F, 0.0), T, kg);
    } else if (ex.db === 'hip') {
      dumbbell(out, loc(-0.03, 0.165, 0), Z, kg);
    }
    if (ex.anchor) {
      const A = [...ex.anchor, 0];
      for (const q of J.sides) {
        out.push(capsule(q.palm, A, 0.009, 0.009, BAND, { nofit: 1 }));
        out.push(capsule(add(q.palm, [0, 0, -0.045]), add(q.palm, [0, 0, 0.045]), 0.017, 0.017, IRON));
      }
      out.push(box([A[0] + 0.04, 1.02, 0], [1, 0, 0], [0, 1, 0], [0.022, 1.02, 0.42], 0.012, [0.93, 0.91, 0.88], { nofit: 1, noshadow: 1 }));
      out.push(blob(A, [1, 0, 0], [0, 1, 0], [0.028, 0.028, 0.028], STEEL));
    }
    if (ex.pullband) {
      const mid = mul(add(R.palm, Lf.palm), 0.5);
      mid[0] = Math.max(mid[0], J.sides[0].sh[0] + 0.15);
      out.push(capsule(R.palm, mid, 0.01, 0.01, BAND), capsule(mid, Lf.palm, 0.01, 0.01, BAND));
    }
    const leg = (x, top) => {
      out.push(capsule([x, top, 0], [x, 0.03, 0], 0.018, 0.018, STEEL));
      out.push(capsule([x, 0.022, -0.2], [x, 0.022, 0.2], 0.02, 0.02, IRON));
    };
    if (ex.bench) {
      const bA = torso(ex.frames[0][0]);
      if (ex.bench === 'flat') {
        const [x0, x1, top] = ex.benchBox;
        out.push(box([(x0 + x1) / 2, top - 0.035, 0], [1, 0, 0], [0, 1, 0], [(x1 - x0) / 2, 0.035, 0.135], 0.022, PAD));
        leg(x0 + 0.15, top - 0.05); leg(x1 - 0.12, top - 0.05);
      } else {
        const front = ex.bench === 'prone', sg = front ? 1 : -1, o = front ? 0.155 : 0.165;
        const s0 = front ? -0.24 : -0.02, s1 = front ? 0.50 : 0.84;
        const c = add(at(bA.P, bA.T, (s0 + s1) / 2), mul(bA.F, sg * o));
        out.push(box(c, bA.F, bA.T, [0.035, (s1 - s0) / 2, 0.135], 0.022, PAD));
        const low = add(at(bA.P, bA.T, s0), mul(bA.F, sg * o));
        const top = front ? low[1] : bA.P[1] - (ex.flatback ? 0.13 : 0.115);
        const x0 = front ? low[0] - 0.36 : low[0] + (ex.flatback ? -0.1 : 0.01), x1 = front ? low[0] - 0.02 : bA.P[0] + 0.2;
        out.push(box([(x0 + x1) / 2, top - 0.035, 0], [1, 0, 0], [0, 1, 0], [(x1 - x0) / 2, 0.035, 0.135], 0.022, PAD));
        const hi = add(at(bA.P, bA.T, s1 - 0.25), mul(bA.F, sg * (o + 0.04)));
        leg((x0 + x1) / 2, top - 0.05);
        const bx = front ? low[0] + 0.5 : low[0] - 0.55;
        out.push(capsule(hi, [bx, 0.03, 0], 0.018, 0.018, STEEL));
        out.push(capsule([bx, 0.022, -0.2], [bx, 0.022, 0.2], 0.02, 0.02, IRON));
        out.push(capsule([(x0 + x1) / 2, 0.05, 0], [bx, 0.05, 0], 0.018, 0.018, STEEL));
      }
    }
    return out;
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

  const VS = `
    attribute vec3 d; uniform mat4 vp; uniform vec3 c,h,s; uniform mat3 B; uniform vec2 r; uniform float sh;
    varying vec3 n,w;
    void main(){
      vec3 l = d*s*(d.y>0.0 ? r.y : r.x) + sign(d)*h;
      w = c + B*l; n = B*normalize(d/s);
      if(sh>0.5){ float y=max(w.y,0.0); w = vec3(w.x + y*0.30, 0.0, w.z - y*0.22); }
      gl_Position = vp*vec4(w,1.0);
    }`;
  const FS = `
    precision highp float; uniform vec3 col,eye; uniform float sh; varying vec3 n,w;
    void main(){
      if(sh>0.5){ gl_FragColor=vec4(0.10,0.08,0.14,1.0)*0.20; return; }
      vec3 N=normalize(n), V=normalize(eye-w), K=normalize(vec3(-0.30,1.0,0.32));
      vec3 K2=normalize(V+vec3(0.0,0.35,0.0));
      float hemi=0.5+0.5*N.y;
      float li=0.40+0.20*hemi+0.34*max(dot(N,K),0.0)+0.22*max(dot(N,K2),0.0);
      float sp=pow(max(dot(N,normalize(K+V)),0.0),36.0)*0.14;
      float rim=pow(1.0-max(dot(N,V),0.0),3.0)*0.10;
      gl_FragColor=vec4(col*li*vec3(1.0,0.985,0.97)+sp+rim,1.0);
    }`;

  class Stage {
    constructor(canvas) {
      this.cv = canvas;
      const gl = this.gl = canvas.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
      this.time = 0; this.last = 0; this.kg = 8; this.yaw = 0.6; this.pitch = 0.2; this.ex = null;
      if (!gl) return;
      this.init();
      canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.init(); });
      let p = null;
      canvas.addEventListener('pointerdown', e => { p = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); });
      canvas.addEventListener('pointermove', e => {
        if (!p) return;
        this.yaw -= (e.clientX - p[0]) * 0.010;
        this.pitch = Math.max(0.04, Math.min(1.3, this.pitch + (e.clientY - p[1]) * 0.007));
        p = [e.clientX, e.clientY];
      });
      const up = () => { p = null; };
      canvas.addEventListener('pointerup', up);
      canvas.addEventListener('pointercancel', up);
      canvas.addEventListener('dblclick', () => this.resetView());
      const loop = now => {
        const dt = Math.min(0.05, (now - this.last) / 1000);
        this.last = now;
        if (!this.paused) this.time += dt;
        if (this.ex && !this.lost && canvas.clientWidth && !document.hidden) this.draw();
        requestAnimationFrame(loop);
      };
      requestAnimationFrame(loop);
    }

    init() {
      const gl = this.gl, pr = this.pr = gl.createProgram();
      for (const [t, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
        const s = gl.createShader(t);
        gl.shaderSource(s, src); gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
        gl.attachShader(pr, s);
      }
      gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(pr));
      gl.useProgram(pr);
      // koule bez vrcholů na rovníku; roztažením podle znaménka z ní vznikne kapsle i zaoblený kvádr
      const N = 28, M = 19, v = [], idx = [];
      for (let i = 0; i <= M; i++) for (let j = 0; j <= N; j++) {
        const a = Math.PI * i / M, b = 2 * Math.PI * (j + 0.5) / N, q = i === 0 || i === M ? 0 : Math.sin(a);
        v.push(q * Math.cos(b), Math.cos(a), q * Math.sin(b));
      }
      for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) {
        const a = i * (N + 1) + j, b = a + N + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
      this.n = idx.length;
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(pr, 'd');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      this.u = {};
      for (const k of ['vp', 'c', 'h', 's', 'B', 'r', 'sh', 'col', 'eye']) this.u[k] = gl.getUniformLocation(pr, k);
      gl.enable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
    }

    show(ex, kg) {
      this.kg = kg || 8;
      if (this.ex === ex) return;
      this.ex = ex; this.time = 0;
      this.resetView();
      const lo = [9, 9, 9], hi = [-9, -9, -9], total = ex.frames.reduce((s, f) => s + f[1], 0);
      for (let i = 0; i < 12; i++) for (const p of build(ex, sample(ex, total * i / 12), 12)) {
        if (p.nofit) continue;
        const e = [0, 1, 2].map(k => Math.abs(p.X[k]) * p.h[0] + Math.abs(p.Y[k]) * p.h[1] + Math.abs(p.Z[k]) * p.h[2] + Math.max(p.r0, p.r1) * Math.max(...p.s));
        for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.c[k] - e[k]); hi[k] = Math.max(hi[k], p.c[k] + e[k]); }
      }
      this.center = mul(add(lo, hi), 0.5);
      this.size = sub(hi, lo);
    }

    resetView() { this.yaw = (this.ex.yaw === undefined ? 35 : this.ex.yaw) * Math.PI / 180; this.pitch = (this.ex.pitch || 13) * Math.PI / 180; }

    draw() {
      const gl = this.gl, cv = this.cv, u = this.u, dpr = Math.min(2, window.devicePixelRatio || 1);
      const w = Math.round(cv.clientWidth * dpr), h = Math.round(cv.clientHeight * dpr);
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const as = w / h, tan = Math.tan(14 * Math.PI / 180), s = this.size;
      const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw), cp = Math.cos(this.pitch), sp = Math.sin(this.pitch);
      const wide = Math.abs(cy) * s[0] + Math.abs(sy) * s[2], deep = Math.abs(sy) * s[0] + Math.abs(cy) * s[2];
      const tall = cp * s[1] + sp * deep;
      const dist = Math.max(wide / as, tall) * 0.54 / tan + deep * 0.4;
      const fwd = [sy * cp, sp, cy * cp];
      const eye = at(this.center, fwd, dist);
      const X = norm(cross([0, 1, 0], fwd)), Y = cross(fwd, X);
      const n = 0.1, f = 40, a = 1 / (tan * as), b = 1 / tan, q = (f + n) / (n - f), e = 2 * f * n / (n - f);
      const tx = -dot(X, eye), ty = -dot(Y, eye), tz = -dot(fwd, eye);
      const vp = [];
      for (let i = 0; i < 3; i++) vp.push(X[i] * a, Y[i] * b, fwd[i] * q, -fwd[i]);
      vp.push(tx * a, ty * b, tz * q + e, -tz);
      gl.uniformMatrix4fv(u.vp, false, vp);
      gl.uniform3fv(u.eye, eye);
      const prims = build(this.ex, sample(this.ex, this.time), this.kg);
      for (const pass of [1, 0]) {
        gl.uniform1f(u.sh, pass);
        gl.depthMask(!pass);
        for (const p of prims) {
          if (pass && p.noshadow) continue;
          gl.uniform3fv(u.c, p.c); gl.uniform3fv(u.h, p.h); gl.uniform3fv(u.s, p.s);
          gl.uniformMatrix3fv(u.B, false, [...p.X, ...p.Y, ...p.Z]);
          gl.uniform2f(u.r, p.r0, p.r1); gl.uniform3fv(u.col, p.col);
          gl.drawElements(gl.TRIANGLES, this.n, gl.UNSIGNED_SHORT, 0);
        }
      }
    }
  }
  window.Stage = Stage;
})();
