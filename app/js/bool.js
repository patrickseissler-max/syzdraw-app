'use strict';
/* SyZDraw – Formoperationen (Vereinen, Abziehen, Schnittmenge, Radierer, Beschneiden)
   Verfahren: Formen werden fein gerastert, verknüpft und die Umrisse wieder als Vektorpfade nachgezeichnet. */
(function (SD) {
  const U = SD.U, M = SD.M;
  const B = SD.B = {};

  function scaleFor(box) {
    const dim = Math.max(box[2] - box[0], box[3] - box[1], 1);
    return Math.min(12, 3200 / dim);
  }
  function newCtx(box, s) {
    const W = Math.ceil((box[2] - box[0]) * s) + 2, H = Math.ceil((box[3] - box[1]) * s) + 2;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.setTransform(s, 0, 0, s, -box[0] * s + 1, -box[1] * s + 1);
    return { c, ctx, W, H };
  }
  function drawObj(ctx, o, mode) {
    ctx.save();
    ctx.translate(o.cx, o.cy); ctx.rotate(U.rad(o.rot || 0)); ctx.scale(o.fx || 1, o.fy || 1); ctx.translate(-o.w / 2, -o.h / 2);
    if (o.type === 'text') {
      const L = SD.R.textLayout(o);
      ctx.font = SD.R.fontStr(o, L.size); ctx.textBaseline = 'alphabetic';
      ctx.textAlign = o.align === 'center' ? 'center' : o.align === 'right' ? 'right' : 'left';
      const x = o.align === 'center' ? o.w / 2 : o.align === 'right' ? o.w : 0;
      L.lines.forEach((ln, i) => ctx.fillText(ln, x, i * L.lh + L.size * 0.82));
    } else {
      const p = new Path2D(M.localD(o));
      if (mode === 'stroke') { ctx.lineWidth = o.stroke.w; ctx.lineJoin = 'round'; ctx.stroke(p); }
      else ctx.fill(p, 'evenodd');
    }
    ctx.restore();
  }
  function maskFrom(ctxo) {
    const d = ctxo.ctx.getImageData(0, 0, ctxo.W, ctxo.H).data, m = new Uint8Array(ctxo.W * ctxo.H);
    for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 127 ? 1 : 0;
    return m;
  }
  /* Umrisse aus Maske */
  B.trace = function (mask, W, H, s, box) {
    const edges = new Map(), key = (x, y) => y * (W + 1) + x;
    const add = (x0, y0, x1, y1) => { const k = key(x0, y0); let l = edges.get(k); if (!l) { l = []; edges.set(k, l); } l.push(key(x1, y1)); };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (!mask[y * W + x]) continue;
      if (y === 0 || !mask[(y - 1) * W + x]) add(x, y, x + 1, y);
      if (x === W - 1 || !mask[y * W + x + 1]) add(x + 1, y, x + 1, y + 1);
      if (y === H - 1 || !mask[(y + 1) * W + x]) add(x + 1, y + 1, x, y + 1);
      if (x === 0 || !mask[y * W + x - 1]) add(x, y + 1, x, y);
    }
    const loops = [], vx = k => [k % (W + 1), Math.floor(k / (W + 1))];
    while (edges.size) {
      const start = edges.keys().next().value;
      let cur = start; const pts = [];
      for (let guard = 0; guard < 5e6; guard++) {
        pts.push(vx(cur));
        const l = edges.get(cur); if (!l) break;
        const nx = l.pop(); if (!l.length) edges.delete(cur);
        cur = nx;
        if (cur === start) break;
      }
      if (pts.length > 3) loops.push(pts);
    }
    if (B._raw) return loops;
    const eps = 1.3;
    const out = [];
    for (let lp of loops) {
      lp = dropCollinear(lp);
      lp = rdpClosed(lp, eps);
      if (lp.length < 3) continue;
      // Fläche zu klein -> weglassen
      let a = 0; for (let i = 0; i < lp.length; i++) { const p = lp[i], q = lp[(i + 1) % lp.length]; a += p[0] * q[1] - q[0] * p[1]; }
      if (Math.abs(a) / 2 < 3) continue;
      out.push(lp.map(p => [(p[0] - 1) / s + box[0], (p[1] - 1) / s + box[1]]));
    }
    return out;
  };
  function dropCollinear(p) {
    const r = [], n = p.length;
    for (let i = 0; i < n; i++) {
      const a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n];
      if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) !== 0) r.push(b);
    }
    return r;
  }
  function rdp(pts, eps) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const st = [[0, pts.length - 1]];
    while (st.length) {
      const [a, b] = st.pop();
      let md = 0, mi = -1;
      const ax = pts[a][0], ay = pts[a][1], bx = pts[b][0], by = pts[b][1], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
      for (let i = a + 1; i < b; i++) {
        const d = Math.abs((pts[i][0] - ax) * dy - (pts[i][1] - ay) * dx) / l;
        if (d > md) { md = d; mi = i; }
      }
      if (md > eps) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  function rdpClosed(p, eps) {
    if (p.length < 6) return p;
    let i0 = 0, i1 = 0, md = -1;
    for (let i = 1; i < p.length; i++) { const d = Math.hypot(p[i][0] - p[0][0], p[i][1] - p[0][1]); if (d > md) { md = d; i1 = i; } }
    const a = rdp(p.slice(0, i1 + 1), eps), b = rdp(p.slice(i1).concat([p[0]]), eps);
    return a.concat(b.slice(1, -1));
  }

  /* ---- Glatte Kurven statt Polygone: Umrisse gleichmäßig abtasten, glätten, Ecken erkennen, Bézier-Kurven anpassen ---- */
  function resample(lp, step) {
    const n = lp.length, d = [0]; for (let i = 0; i < n; i++) { const a = lp[i], b = lp[(i + 1) % n]; d.push(d[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
    const L = d[n], m = Math.max(8, Math.round(L / step)), out = []; let k = 0;
    for (let i = 0; i < m; i++) { const t = L * i / m; while (d[k + 1] < t) k++; const a = lp[k], b = lp[(k + 1) % n], u = (t - d[k]) / ((d[k + 1] - d[k]) || 1); out.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]); }
    return out;
  }
  function smoothLoop(p, w, passes) {
    const n = p.length; let q = p;
    for (let k = 0; k < passes; k++) { const r = []; for (let i = 0; i < n; i++) { let x = 0, y = 0; for (let j = -w; j <= w; j++) { const c = q[(i + j + n * 4) % n]; x += c[0]; y += c[1]; } r.push([x / (2 * w + 1), y / (2 * w + 1)]); } q = r; }
    return q;
  }
  const v2 = { sub: (a, b) => [a[0] - b[0], a[1] - b[1]], add: (a, b) => [a[0] + b[0], a[1] + b[1]], mul: (a, s) => [a[0] * s, a[1] * s], dot: (a, b) => a[0] * b[0] + a[1] * b[1], len: a => Math.hypot(a[0], a[1]), norm: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; } };
  const bez = (c, t) => { const u = 1 - t; return [u * u * u * c[0][0] + 3 * u * u * t * c[1][0] + 3 * u * t * t * c[2][0] + t * t * t * c[3][0], u * u * u * c[0][1] + 3 * u * u * t * c[1][1] + 3 * u * t * t * c[2][1] + t * t * t * c[3][1]]; };
  const bezD = (c, t) => { const u = 1 - t; return [3 * u * u * (c[1][0] - c[0][0]) + 6 * u * t * (c[2][0] - c[1][0]) + 3 * t * t * (c[3][0] - c[2][0]), 3 * u * u * (c[1][1] - c[0][1]) + 6 * u * t * (c[2][1] - c[1][1]) + 3 * t * t * (c[3][1] - c[2][1])]; };
  const bezDD = (c, t) => { const u = 1 - t; return [6 * u * (c[2][0] - 2 * c[1][0] + c[0][0]) + 6 * t * (c[3][0] - 2 * c[2][0] + c[1][0]), 6 * u * (c[2][1] - 2 * c[1][1] + c[0][1]) + 6 * t * (c[3][1] - 2 * c[2][1] + c[1][1])]; };
  function fitCubic(P, t1, t2, err, out, depth) {
    const n = P.length;
    if (n === 2) { const d = v2.len(v2.sub(P[1], P[0])) / 3; out.push([P[0], v2.add(P[0], v2.mul(t1, d)), v2.add(P[1], v2.mul(t2, d)), P[1]]); return; }
    const u = [0]; for (let i = 1; i < n; i++) u.push(u[i - 1] + v2.len(v2.sub(P[i], P[i - 1]))); for (let i = 1; i < n; i++) u[i] /= u[n - 1];
    const gen = u => {
      let C00 = 0, C01 = 0, C11 = 0, X0 = 0, X1 = 0;
      for (let i = 0; i < n; i++) { const t = u[i], m = 1 - t, b0 = m * m * m, b1 = 3 * t * m * m, b2 = 3 * t * t * m, b3 = t * t * t, A1 = v2.mul(t1, b1), A2 = v2.mul(t2, b2);
        C00 += v2.dot(A1, A1); C01 += v2.dot(A1, A2); C11 += v2.dot(A2, A2);
        const tmp = v2.sub(P[i], v2.add(v2.mul(P[0], b0 + b1), v2.add(v2.mul(P[n - 1], b2 + b3), [0, 0]))); X0 += v2.dot(A1, tmp); X1 += v2.dot(A2, tmp); }
      const det = C00 * C11 - C01 * C01; let a1, a2;
      if (Math.abs(det) > 1e-12) { a1 = (X0 * C11 - X1 * C01) / det; a2 = (C00 * X1 - C01 * X0) / det; }
      const seg = v2.len(v2.sub(P[n - 1], P[0]));
      if (!(a1 > 1e-6 * seg) || !(a2 > 1e-6 * seg)) a1 = a2 = seg / 3;
      return [P[0], v2.add(P[0], v2.mul(t1, a1)), v2.add(P[n - 1], v2.mul(t2, a2)), P[n - 1]];
    };
    const maxErr = (c, u) => { let m = 0, mi = Math.floor(n / 2); for (let i = 1; i < n - 1; i++) { const d = v2.len(v2.sub(bez(c, u[i]), P[i])); if (d > m) { m = d; mi = i; } } return [m, mi]; };
    let c = gen(u), [e, si] = maxErr(c, u);
    if (e < err) { out.push(c); return; }
    if (e < err * 4) for (let it = 0; it < 4; it++) {
      const nu = u.map((t, i) => { const q = bez(c, t), d1 = bezD(c, t), d2 = bezDD(c, t), num = v2.dot(v2.sub(q, P[i]), d1), den = v2.dot(d1, d1) + v2.dot(v2.sub(q, P[i]), d2); return den ? Math.min(1, Math.max(0, t - num / den)) : t; });
      c = gen(nu); [e, si] = maxErr(c, nu); if (e < err) { out.push(c); return; } for (let i = 0; i < n; i++) u[i] = nu[i];
    }
    if (depth > 12 || n < 5) { out.push(c); return; }
    let tc = v2.norm(v2.sub(P[si - 1], P[si + 1]));
    fitCubic(P.slice(0, si + 1), t1, tc, err, out, depth + 1); fitCubic(P.slice(si), v2.mul(tc, -1), t2, err, out, depth + 1);
  }
  /* Ein Umriss (Pixel-Eckpunkte) -> Knotenliste mit Bézier-Griffen */
  function loopToNodes(lp) {
    const step = 1.0, P = smoothLoop(resample(lp, step), 2, 2), n = P.length;
    if (n < 8) return null;
    // Ecken: Richtungswechsel über +-k Abtastpunkte
    const k = 5, ang = new Array(n);
    for (let i = 0; i < n; i++) { const a = P[(i - k + n) % n], b = P[i], c = P[(i + k) % n], u = v2.norm(v2.sub(b, a)), w = v2.norm(v2.sub(c, b)); ang[i] = Math.acos(Math.max(-1, Math.min(1, v2.dot(u, w)))) * 180 / Math.PI; }
    const corners = []; for (let i = 0; i < n; i++) { if (ang[i] < 38) continue; let ok = true; for (let j = -k; j <= k && ok; j++) if (j && ang[(i + j + n) % n] > ang[i] + 1e-9) ok = false; else if (j < 0 && ang[(i + j + n) % n] === ang[i]) ok = false; if (ok) corners.push(i); }
    const tangent = (i, a, b) => v2.norm(v2.sub(P[(i + b + n) % n], P[(i + a + n) % n]));
    let starts = corners.map(i => ({ i, c: true }));
    if (starts.length === 1) starts.push({ i: (starts[0].i + (n >> 1)) % n, c: false });
    if (!starts.length) starts = [{ i: 0, c: false }, { i: n >> 1, c: false }];
    starts.sort((x, y) => x.i - y.i);
    const segs = [];
    for (let s = 0; s < starts.length; s++) {
      const A0 = starts[s], B0 = starts[(s + 1) % starts.length], a = A0.i, b = B0.i; let len = (b - a + n) % n; if (len === 0) len = n;
      const pts = []; for (let j = 0; j <= len; j++) pts.push(P[(a + j) % n]);
      const t1 = A0.c ? tangent(a, 0, 4) : tangent(a, -3, 3), t2 = v2.mul(B0.c ? tangent(b, -4, 0) : tangent(b, -3, 3), -1);
      // gerade Strecke?
      let dev = 0; const A = pts[0], Bp = pts[pts.length - 1], dl = v2.len(v2.sub(Bp, A)) || 1;
      if (A0.c && B0.c) { for (const q of pts) dev = Math.max(dev, Math.abs((q[0] - A[0]) * (Bp[1] - A[1]) - (q[1] - A[1]) * (Bp[0] - A[0])) / dl); }
      const out = [];
      if (A0.c && B0.c && dev < 0.45) out.push([A, A, Bp, Bp, 1]); else fitCubic(pts, t1, t2, 0.8, out, 0);
      segs.push(out);
    }
    const nodes = [];
    segs.forEach(sg => sg.forEach(c => { nodes.push({ p: c[0], o: c[4] ? null : c[1], i: null }); }));
    // Griffe: in-Handle des Folgeknotens
    let idx = 0; const all = []; segs.forEach(sg => sg.forEach(c => all.push(c)));
    const m = all.length; const res = all.map(c => ({ x: c[0][0], y: c[0][1] }));
    all.forEach((c, j) => { const nx = (j + 1) % m; if (!c[4]) { res[j].o = c[1]; res[nx].i = c[2]; } });
    return res;
  }
  /* Maske -> Pfadobjekt mit glatten Kurven (statt Polygon-Treppen) */
  B.traceSmooth = function (mask, W, H, s, box, style) {
    B._raw = true; let raw; try { raw = B.trace(mask, W, H, s, box); } finally { B._raw = false; }
    const subs = [];
    for (const lp of raw) {
      let a = 0; for (let i = 0; i < lp.length; i++) { const p = lp[i], q = lp[(i + 1) % lp.length]; a += p[0] * q[1] - q[0] * p[1]; }
      if (Math.abs(a) / 2 < 12) continue;
      const ns = loopToNodes(lp); if (!ns) continue;
      const tw = p => [(p[0] - 1) / s + box[0], (p[1] - 1) / s + box[1]];
      subs.push({ nodes: ns.map(n => { const q = tw([n.x, n.y]), r = { x: q[0], y: q[1] }; if (n.i) r.i = tw(n.i); if (n.o) r.o = tw(n.o); return r; }), closed: true });
    }
    if (!subs.length) return null;
    const o = M.baseObj('path', { nodes: subs[0].nodes, closed: true, subs: subs.slice(1) });
    if (style) { o.fill = style.fill ? U.clone(style.fill) : null; o.stroke = U.clone(style.stroke); o.opacity = style.opacity; o.shadow = style.shadow ? U.clone(style.shadow) : null; }
    M.normalizePath(o, true); return o;
  };
  /* Schleifen -> Pfadobjekt (zusammengesetzt) */
  B.loopsToPath = function (loops, style) {
    if (!loops.length) return null;
    const subs = loops.map(lp => ({ nodes: lp.map(p => ({ x: p[0], y: p[1] })), closed: true }));
    const o = M.baseObj('path', { nodes: subs[0].nodes, closed: true, subs: subs.slice(1) });
    if (style) { o.fill = style.fill ? U.clone(style.fill) : null; o.stroke = U.clone(style.stroke); o.opacity = style.opacity; o.shadow = style.shadow ? U.clone(style.shadow) : null; }
    M.normalizePath(o, true);
    return o;
  };
  const bounds = list => {
    const b = M.unionBox(list);
    return [b[0] - 1, b[1] - 1, b[2] + 1, b[3] + 1];
  };

  /* op: 'union' | 'subtract' (hinten minus vorne) | 'intersect'.  objs: Reihenfolge von hinten nach vorn */
  B.combine = function (objs, op) {
    const box = bounds(objs), s = scaleFor(box);
    const mk = o => { const c = newCtx(box, s); drawObj(c.ctx, o); return maskFrom(c); };
    const base = objs[0], masks = objs.map(mk), n = masks[0].length, res = new Uint8Array(n);
    const { W, H } = newCtx(box, s);
    for (let i = 0; i < n; i++) {
      let v;
      if (op === 'union') { v = 0; for (const m of masks) if (m[i]) { v = 1; break; } }
      else if (op === 'subtract') { v = masks[0][i]; for (let k = 1; k < masks.length; k++) if (masks[k][i]) { v = 0; break; } }
      else { v = 1; for (const m of masks) if (!m[i]) { v = 0; break; } }
      res[i] = v;
    }
    return B.traceSmooth(res, W, H, s, box, base);
  };
  /* Radierer: Objekt minus gezogener Strich */
  B.erase = function (o, pts, width) {
    const box = bounds([o]); const bb = M.aabb(o);
    const e = [Math.min(...pts.map(p => p[0])) - width, Math.min(...pts.map(p => p[1])) - width, Math.max(...pts.map(p => p[0])) + width, Math.max(...pts.map(p => p[1])) + width];
    if (e[2] < bb[0] || e[0] > bb[2] || e[3] < bb[1] || e[1] > bb[3]) return undefined; // unberührt
    const s = scaleFor(box), a = newCtx(box, s), b = newCtx(box, s);
    drawObj(a.ctx, o);
    b.ctx.lineWidth = width; b.ctx.lineCap = 'round'; b.ctx.lineJoin = 'round'; b.ctx.strokeStyle = '#000'; b.ctx.fillStyle = '#000';
    b.ctx.beginPath(); pts.forEach((p, i) => i ? b.ctx.lineTo(p[0], p[1]) : b.ctx.moveTo(p[0], p[1]));
    if (pts.length === 1) { b.ctx.arc(pts[0][0], pts[0][1], width / 2, 0, 7); b.ctx.fill(); } else b.ctx.stroke();
    const ma = maskFrom(a), mb = maskFrom(b), res = new Uint8Array(ma.length);
    let changed = false;
    for (let i = 0; i < res.length; i++) { res[i] = ma[i] && !mb[i] ? 1 : 0; if (ma[i] && mb[i]) changed = true; }
    if (!changed) return undefined;
    return B.traceSmooth(res, a.W, a.H, s, box, o); // null = komplett gelöscht
  };
  /* Beschneiden auf Rechteck */
  /* Bild wirklich zuschneiden: nur der Ausschnitt bleibt als neues Bild erhalten (Größe/Position = Ausschnitt) */
  B.cropImage = function (o, r) {
    return new Promise(res => {
      const bb = M.aabb(o);
      if (bb[0] >= r[0] && bb[1] >= r[1] && bb[2] <= r[2] && bb[3] <= r[3]) return res('keep');
      if (bb[2] < r[0] || bb[0] > r[2] || bb[3] < r[1] || bb[1] > r[3]) return res('drop');
      if (o.rot || (o.fx || 1) !== 1 || (o.fy || 1) !== 1) { o.clip = [r[0], r[1], r[2] - r[0], r[3] - r[1]]; return res('keep'); }
      const url = SD.doc().assets[o.asset]; const im = new Image();
      im.onload = () => {
        const x0 = Math.max(bb[0], r[0]), y0 = Math.max(bb[1], r[1]), x1 = Math.min(bb[2], r[2]), y1 = Math.min(bb[3], r[3]);
        const kx = im.naturalWidth / o.w, ky = im.naturalHeight / o.h, lx = o.cx - o.w / 2, ly = o.cy - o.h / 2;
        const sx = Math.round((x0 - lx) * kx), sy = Math.round((y0 - ly) * ky), sw = Math.max(1, Math.round((x1 - x0) * kx)), sh = Math.max(1, Math.round((y1 - y0) * ky));
        const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh; cv.getContext('2d').drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
        const jpg = /^data:image\/jpe?g/i.test(url), id = 'a' + U.uid();
        SD.doc().assets[id] = jpg ? cv.toDataURL('image/jpeg', 0.95) : cv.toDataURL('image/png');
        o.asset = id; o.w = x1 - x0; o.h = y1 - y0; o.cx = (x0 + x1) / 2; o.cy = (y0 + y1) / 2; delete o.clip; res('keep');
      };
      im.onerror = () => { o.clip = [r[0], r[1], r[2] - r[0], r[3] - r[1]]; res('keep'); };
      im.src = url;
    });
  };
  B.cropTo = function (o, r) {
    const bb = M.aabb(o);
    if (bb[0] >= r[0] && bb[1] >= r[1] && bb[2] <= r[2] && bb[3] <= r[3]) return o;
    if (bb[2] < r[0] || bb[0] > r[2] || bb[3] < r[1] || bb[1] > r[3]) return null;
    if (o.type === 'shape' || o.type === 'path') {
      const box = [Math.min(bb[0], r[0]) - 1, Math.min(bb[1], r[1]) - 1, Math.max(bb[2], r[2]) + 1, Math.max(bb[3], r[3]) + 1];
      const s = scaleFor(box), a = newCtx(box, s), b = newCtx(box, s);
      drawObj(a.ctx, o);
      b.ctx.fillRect(r[0], r[1], r[2] - r[0], r[3] - r[1]);
      const ma = maskFrom(a), mb = maskFrom(b), res = new Uint8Array(ma.length);
      for (let i = 0; i < res.length; i++) res[i] = ma[i] && mb[i] ? 1 : 0;
      return B.traceSmooth(res, a.W, a.H, s, box, o);
    }
    o.clip = [r[0], r[1], r[2] - r[0], r[3] - r[1]];
    return o;
  };
  /* Text -> Kurven */
  B.textToCurves = function (o) {
    const box = bounds([o]), s = Math.min(40, 4000 / Math.max(box[2] - box[0], box[3] - box[1], 1));
    const c = newCtx(box, s);
    drawObj(c.ctx, o);
    return B.traceSmooth(maskFrom(c), c.W, c.H, s, box, { fill: o.fill, stroke: o.stroke, opacity: o.opacity, shadow: o.shadow });
  };

  /* Kontur: Versatz-Kopien (nach außen/innen) und Umriss in Objekt umwandeln */
  function drawLocal(ctx, o, fn) {
    ctx.save();
    ctx.translate(o.cx, o.cy); ctx.rotate(U.rad(o.rot || 0)); ctx.scale(o.fx || 1, o.fy || 1); ctx.translate(-o.w / 2, -o.h / 2);
    fn(new Path2D(M.localD(o))); ctx.restore();
  }
  B.offset = function (o, dist, steps) {
    const tot = Math.abs(dist) * steps, b0 = M.aabb(o), box = [b0[0] - tot - 2, b0[1] - tot - 2, b0[2] + tot + 2, b0[3] + tot + 2], s = scaleFor(box), out = [];
    for (let k = 1; k <= steps; k++) {
      const c = newCtx(box, s), d = Math.abs(dist) * k;
      drawLocal(c.ctx, o, p => {
        c.ctx.fillStyle = '#000'; c.ctx.strokeStyle = '#000'; c.ctx.lineJoin = 'round'; c.ctx.lineWidth = 2 * d;
        c.ctx.fill(p, 'evenodd');
        if (dist > 0) c.ctx.stroke(p); else { c.ctx.globalCompositeOperation = 'destination-out'; c.ctx.stroke(p); }
      });
      const r = B.traceSmooth(maskFrom(c), c.W, c.H, s, box, o); if (r) out.push(r);
    }
    return out;
  };
  B.strokeToPath = function (o) {
    if (!o.stroke || !o.stroke.col || !(o.stroke.w > 0)) return null;
    const box = bounds([o]); const bb = M.aabb(o), pad = o.stroke.w + 2, bx = [bb[0] - pad, bb[1] - pad, bb[2] + pad, bb[3] + pad], s = scaleFor(bx), c = newCtx(bx, s);
    drawLocal(c.ctx, o, p => { c.ctx.strokeStyle = '#000'; c.ctx.lineWidth = o.stroke.w; c.ctx.lineJoin = o.stroke.join === 'round' ? 'round' : 'miter'; c.ctx.lineCap = o.stroke.cap || 'butt'; c.ctx.stroke(p); });
    return B.loopsToPath(B.trace(maskFrom(c), c.W, c.H, s, bx), { fill: { t: 'solid', col: U.clone(o.stroke.col) }, stroke: null, opacity: o.opacity, shadow: null });
  };
  B.maskPath = function (mask, W, H, s, box, style) {
    const m = new Uint8Array((W + 2) * (H + 2));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[(y + 1) * (W + 2) + x + 1] = mask[y * W + x];
    return B.loopsToPath(B.trace(m, W + 2, H + 2, s, box), style);
  };
  /* Objekt -> Bild (Rasterisierung) */
  B.rasterize = function (doc, o, dpi, opt) {
    opt = opt || {};
    const bb = M.aabb(o), w = bb[2] - bb[0], h = bb[3] - bb[1], s = dpi / 25.4;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(w * s)); cv.height = Math.max(1, Math.round(h * s));
    return new Promise(res => {
      const ctx = { defs: [], doc, hit: false, z: 1 };
      const body = SD.R.objMarkup(o, ctx);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg"${opt.aa === false ? ' shape-rendering="crispEdges"' : ''} width="${cv.width}" height="${cv.height}" viewBox="${bb[0]} ${bb[1]} ${w} ${h}"><defs>${ctx.defs.join('')}</defs>${body}</svg>`;
      const img = new Image();
      img.onload = () => { if (opt.transparent === false) { const c0 = cv.getContext('2d'); c0.fillStyle = '#fff'; c0.fillRect(0, 0, cv.width, cv.height); } cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); res({ url: cv.toDataURL('image/png'), box: bb }); };
      img.onerror = () => res(null);
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });
  };
})(window.SD);
