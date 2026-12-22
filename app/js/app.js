'use strict';
/* SyZDraw – Anwendungszustand, Dokumente, Auswahl, Verlauf, Aktionen */
(function (SD) {
  const U = SD.U, M = SD.M, R = SD.R;

  /* ---------- Ereignisse ---------- */
  const ev = {};
  SD.on = (n, f) => { (ev[n] = ev[n] || []).push(f); };
  SD.emit = (n, a) => { (ev[n] || []).forEach(f => { try { f(a); } catch (e) { console.error(e); } }); };

  const S = SD.S = {
    docs: [], ai: -1, tool: 'select',
    snap: { grid: false, obj: true, page: true },
    grid: { on: false, size: 10 },
    rulers: true, nudge: 0.1, dupOff: [5, 5], clip: null,
    fillCol: U.cmyk(0, 0, 0, 0), recent: [],
    opts: {
      sides: 5, starSides: 5, starSharp: 53, brushW: 2, smooth: 50, eraserW: 5, font: 'Arial', fontSize: 24,
      tableRows: 3, tableCols: 3, defaultFill: null, defaultStroke: { col: U.BLACK, w: 0.2, dash: 'solid', cap: 'butt', join: 'miter' }
    }
  };
  SD.cur = () => S.docs[S.ai];
  SD.doc = () => SD.cur().doc;
  SD.page = () => { const d = SD.doc(); return d.pages[d.cur]; };
  SD.layer = () => { const p = SD.page(); return p.layers[Math.min(p.curLayer || 0, p.layers.length - 1)]; };

  /* ---------- Dokumente ---------- */
  let docCount = 0;
  SD.addDoc = function (docModel, opts) {
    opts = opts || {};
    const D = {
      doc: docModel, view: { ox: 60, oy: 40, z: U.PX_MM * 1.22 }, sel: [], undo: [], redo: [], file: opts.file || null,
      dirty: !!opts.dirty, units: 'mm', selMode: 'scale', handle: opts.handle || null
    };
    D.snap = M.snapshot(docModel);
    S.docs.push(D); S.ai = S.docs.length - 1;
    SD.fitPage();
    SD.emit('docs'); SD.emit('doc'); SD.refresh();
    return D;
  };
  SD.newDocument = function (opts) {
    docCount++;
    const doc = M.newDoc('Unbenannt-' + docCount, (opts && opts.mode) || 'CMYK');
    if (opts && opts.w) { doc.pages[0].w = opts.w; doc.pages[0].h = opts.h; }
    return SD.addDoc(doc, { dirty: false });
  };
  SD.setActive = function (i) { S.ai = U.clamp(i, 0, S.docs.length - 1); SD.cancelTool && SD.cancelTool(); SD.emit('docs'); SD.emit('doc'); SD.refresh(); };
  SD.closeDoc = function (i) {
    S.docs.splice(i, 1);
    if (!S.docs.length) { SD.newDocument(); return; }
    S.ai = Math.min(S.ai, S.docs.length - 1); if (i < S.ai) S.ai--;
    SD.emit('docs'); SD.emit('doc'); SD.refresh();
  };
  SD.refresh = function () { R.render(); SD.emit('refresh'); };
  SD.refreshFast = function (ids, tf) { if (R.renderFast(ids, tf)) SD.emit('refresh'); else SD.refresh(); };

  /* ---------- Auswahl ---------- */
  SD.selObjs = function () {
    const D = SD.cur(); if (!D || !D.sel.length) return [];
    const p = SD.page(), r = [];
    for (const id of D.sel) { const f = M.findObj(p, id); if (f) r.push(f.o); }
    return r;
  };
  SD.setSel = function (ids, keepMode) {
    const D = SD.cur();
    D.sel = ids.slice();
    if (!keepMode) D.selMode = 'scale';
    SD.emit('sel'); R.renderOverlay();
  };
  SD.isSel = id => SD.cur().sel.includes(id);
  SD.selectAll = function () {
    const p = SD.page(), ids = [];
    p.layers.forEach(l => { if (l.visible && !l.locked) l.objs.forEach(o => { if (!o.locked && !o.hidden) ids.push(o.id); }); });
    SD.setSel(ids);
  };
  SD.topLevelAt = function (id) {   // oberstes Objekt (Gruppe) zu einer id
    const p = SD.page();
    for (const l of p.layers) for (const o of l.objs) { if (o.id === id) return o; }
    return null;
  };

  /* ---------- Verlauf ---------- */
  SD.commit = function (label) {
    const D = SD.cur(), s = M.snapshot(D.doc);
    if (s === D.snap) { SD.refresh(); return; }
    if (SD._coal && D.undo.length && (D.lbl || [])[D.lbl.length - 1] === (label || 'Änderung')) { D.snap = s; D.dirty = true; SD.emit('dirty'); SD.refresh(); SD.emit('sel'); return; }   /* Schieberegler: ein Verlaufseintrag */
    D.undo.push(D.snap); (D.lbl = D.lbl || []).push(label || 'Änderung'); if (D.undo.length > 120) { D.undo.shift(); D.lbl.shift(); }
    D.redo = []; D.rlbl = []; D.snap = s; D.dirty = true;
    SD.emit('dirty'); SD.refresh(); SD.emit('sel');
  };
  function restoreFrom(D, s) {
    M.restore(D.doc, s); D.snap = s; D.dirty = true;
    const p = D.doc.pages[D.doc.cur];
    D.sel = D.sel.filter(id => M.findObj(p, id));
    SD.emit('dirty'); SD.emit('doc'); SD.refresh(); SD.emit('sel');
  }
  SD.undo = function () { const D = SD.cur(); if (!D.undo.length) return; (D.rlbl = D.rlbl || []).push((D.lbl || []).pop() || 'Änderung'); D.redo.push(D.snap); restoreFrom(D, D.undo.pop()); };
  SD.redo = function () { const D = SD.cur(); if (!D.redo.length) return; (D.lbl = D.lbl || []).push((D.rlbl || []).pop() || 'Änderung'); D.undo.push(D.snap); restoreFrom(D, D.redo.pop()); };

  /* ---------- Objekte ---------- */
  SD.addObj = function (o, select = true) {
    const l = SD.layer(); l.objs.push(o);
    if (select) SD.setSel([o.id]);
    return o;
  };
  SD.removeIds = function (ids) {
    const p = SD.page();
    ids.forEach(id => { const f = M.findObj(p, id); if (f) f.list.splice(f.i, 1); });
    const D = SD.cur(); D.sel = D.sel.filter(i => !ids.includes(i));
  };
  SD.deleteSel = function () {
    const sel = SD.selObjs(); if (!sel.length) return;
    SD.removeIds(sel.map(o => o.id)); SD.commit('Löschen'); SD.emit('sel');
  };
  function reId(o) {
    o.id = U.uid();
    if (o.children) o.children.forEach(reId);
    return o;
  }
  SD.copySel = function () { const sel = SD.selObjs(); if (!sel.length) return; S.clip = JSON.stringify(sel.map(o => o)); S.clipAssets = {}; sel.forEach(collectAssets); };
  function collectAssets(o) { if (o.asset) S.clipAssets[o.asset] = SD.doc().assets[o.asset]; if (o.children) o.children.forEach(collectAssets); }
  SD.cutSel = function () { SD.copySel(); SD.deleteSel(); };
  SD.paste = function () {
    if (!S.clip) return;
    const list = JSON.parse(S.clip).map(reId), doc = SD.doc();
    Object.assign(doc.assets, S.clipAssets || {});
    const l = SD.layer(), page = SD.page();
    // Mitte der Seite wie bei Corel, wenn Kopie am gleichen Ort wäre -> versetzen
    list.forEach(o => { M.translate(o, 5, 5); l.objs.push(o); });
    SD.setSel(list.map(o => o.id)); SD.commit('Einfügen');
  };
  SD.duplicate = function () {
    const sel = SD.selObjs(); if (!sel.length) return;
    const l = SD.layer(), out = [];
    sel.forEach(o => { const c = reId(U.clone(o)); M.translate(c, S.dupOff[0], S.dupOff[1]); l.objs.push(c); out.push(c.id); });
    SD.setSel(out); SD.commit('Duplizieren');
  };
  SD.group = function () {
    const sel = SD.selObjs(); if (sel.length < 2) return;
    const p = SD.page(), top = sel.map(o => M.findObj(p, o.id)).filter(f => f.parent == null);
    if (top.length < 2) return;
    const layer = top[0].layer, idx = Math.max(...top.map(f => f.i));
    const ordered = top.sort((a, b) => (a.layer === b.layer ? a.i - b.i : 0)).map(f => f.o);
    top.forEach(f => f.list.splice(f.list.indexOf(f.o), 1));
    const g = M.baseObj('group', { children: ordered });
    M.syncGroup(g); g.opacity = 1; g.stroke = null;
    layer.objs.splice(Math.min(idx - top.length + 1, layer.objs.length), 0, g);
    SD.setSel([g.id]); SD.commit('Gruppieren');
  };
  SD.ungroup = function () {
    const sel = SD.selObjs().filter(o => o.type === 'group'); if (!sel.length) return;
    const ids = [], p = SD.page();
    sel.forEach(g => { const f = M.findObj(p, g.id); f.list.splice(f.i, 1, ...g.children); g.children.forEach(c => ids.push(c.id)); });
    SD.setSel(ids); SD.commit('Gruppierung aufheben');
  };
  /* Anordnen */
  SD.arrange = function (how) {
    const sel = SD.selObjs(); if (!sel.length) return;
    const p = SD.page();
    sel.forEach(o => {
      const f = M.findObj(p, o.id); if (!f) return;
      const L = f.list, i = f.i; L.splice(i, 1);
      let j;
      if (how === 'front') j = L.length; else if (how === 'back') j = 0;
      else if (how === 'fwd') j = Math.min(i + 1, L.length); else j = Math.max(i - 1, 0);
      L.splice(j, 0, o);
    });
    SD.commit('Anordnen');
  };
  /* Ausrichten / Verteilen */
  SD.align = function (kind, ref, pt) {
    const sel = SD.selObjs(); if (!sel.length) return;
    const page = SD.page(), sb = M.unionBox(sel);
    let box;
    if (ref === 'edge' || ref === 'center') box = [0, 0, page.w, page.h];
    else if (ref === 'grid') box = null;
    else box = sb;
    if (ref === 'sel' && sel.length === 1) box = [0, 0, page.w, page.h];
    const gs = S.grid.size;
    sel.forEach(o => {
      const b = M.aabb(o); let dx = 0, dy = 0;
      const cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
      if (ref === 'point') {
        const px = pt[0], py = pt[1];
        if (kind === 'l') dx = px - b[0]; if (kind === 'r') dx = px - b[2]; if (kind === 'ch') dx = px - cx;
        if (kind === 't') dy = py - b[1]; if (kind === 'b') dy = py - b[3]; if (kind === 'cv') dy = py - cy;
      } else if (ref === 'grid') {
        if (kind === 'l') dx = Math.round(b[0] / gs) * gs - b[0]; if (kind === 'r') dx = Math.round(b[2] / gs) * gs - b[2]; if (kind === 'ch') dx = Math.round(cx / gs) * gs - cx;
        if (kind === 't') dy = Math.round(b[1] / gs) * gs - b[1]; if (kind === 'b') dy = Math.round(b[3] / gs) * gs - b[3]; if (kind === 'cv') dy = Math.round(cy / gs) * gs - cy;
      } else {
        const bx = box;
        if (kind === 'l') dx = bx[0] - b[0]; if (kind === 'r') dx = bx[2] - b[2]; if (kind === 'ch') dx = (bx[0] + bx[2]) / 2 - cx;
        if (kind === 't') dy = bx[1] - b[1]; if (kind === 'b') dy = bx[3] - b[3]; if (kind === 'cv') dy = (bx[1] + bx[3]) / 2 - cy;
      }
      M.translate(o, dx, dy);
    });
    SD.commit('Ausrichten');
  };
  SD.centerOnPage = function () {
    const sel = SD.selObjs(); if (!sel.length) return; const page = SD.page(), sb = M.unionBox(sel);
    const dx = page.w / 2 - (sb[0] + sb[2]) / 2, dy = page.h / 2 - (sb[1] + sb[3]) / 2;
    sel.forEach(o => M.translate(o, dx, dy)); SD.commit('Auf Seite zentrieren');
  };
  SD.distribute = function (axis, mode, ref) {
    const sel = SD.selObjs(); if (sel.length < 2) return;
    const page = SD.page(), items = sel.map(o => ({ o, b: M.aabb(o) }));
    const i0 = axis === 'h' ? 0 : 1, i1 = axis === 'h' ? 2 : 3;
    items.sort((a, b) => (a.b[i0] + a.b[i1]) - (b.b[i0] + b.b[i1]));
    const ext = ref === 'page' ? [0, axis === 'h' ? page.w : page.h] : [Math.min(...items.map(i => i.b[i0])), Math.max(...items.map(i => i.b[i1]))];
    const n = items.length;
    if (mode === 'space') {
      const total = items.reduce((s, i) => s + (i.b[i1] - i.b[i0]), 0), gap = (ext[1] - ext[0] - total) / (n - 1);
      let pos = ext[0];
      items.forEach(i => { const d = pos - i.b[i0]; M.translate(i.o, axis === 'h' ? d : 0, axis === 'h' ? 0 : d); pos += (i.b[i1] - i.b[i0]) + gap; });
    } else {
      const key = i => mode === 'min' ? i.b[i0] : mode === 'max' ? i.b[i1] : (i.b[i0] + i.b[i1]) / 2;
      const a = key(items[0]), z = key(items[n - 1]);
      const lo = ref === 'page' ? (mode === 'min' ? 0 : mode === 'max' ? ext[1] : ext[1] / 2) - 0 : a;
      const first = ref === 'page' ? (mode === 'max' ? ext[0] : ext[0]) : a;
      const last = ref === 'page' ? ext[1] : z;
      items.forEach((it, k) => { const target = first + (last - first) * k / (n - 1); const d = target - key(it); M.translate(it.o, axis === 'h' ? d : 0, axis === 'h' ? 0 : d); });
    }
    SD.commit('Verteilen');
  };
  SD.flipSel = function (horiz) {
    const sel = SD.selObjs(); if (!sel.length) return;
    const b = M.unionBox(sel), ax = (b[0] + b[2]) / 2, ay = (b[1] + b[3]) / 2;
    sel.forEach(o => M.flip(o, ax, ay, horiz)); SD.commit('Spiegeln');
  };
  /* Kombinieren / Auflösen / In Kurven */
  SD.toCurves = async function () {
    const sel = SD.selObjs(); if (!sel.length) return;
    const p = SD.page();
    for (const o of sel) {
      if (o.type === 'shape') M.toPath(o);
      else if (o.type === 'text') {
        let c = B_textToCurves(o); if (c) c = lettersGroup(c); if (c) { const f = M.findObj(p, o.id); f.list.splice(f.i, 1, c); const D = SD.cur(); D.sel = D.sel.map(i => i === o.id ? c.id : i); }
      }
    }
    SD.commit('In Kurven umwandeln');
  };
  /* Pfad mit mehreren Konturen in einzelne Buchstaben (Außenkontur + zugehörige Löcher) aufteilen */
  function lettersGroup(c) {
    const subs = M.subpaths(c); if (subs.length < 2) return c;
    const poly = sp => sp.nodes.map(n => { const q = M.toWorld(c, n.x, n.y); return [q[0], q[1]]; });
    const area = pl => { let a = 0; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) a += (pl[j][0] + pl[i][0]) * (pl[j][1] - pl[i][1]); return Math.abs(a / 2); };
    const inside = (pt, pl) => { let r = false; for (let i = 0, j = pl.length - 1; i < pl.length; j = i++) if ((pl[i][1] > pt[1]) !== (pl[j][1] > pt[1]) && pt[0] < (pl[j][0] - pl[i][0]) * (pt[1] - pl[i][1]) / (pl[j][1] - pl[i][1]) + pl[i][0]) r = !r; return r; };
    const info = subs.map((sp, i) => { const pl = poly(sp); return { sp, pl, a: area(pl), i }; }).sort((x, y) => y.a - x.a);
    info.forEach((x, k) => { x.par = []; for (let j = 0; j < k; j++) if (inside(x.pl[0], info[j].pl)) x.par.push(info[j]); x.depth = x.par.length; x.parent = x.par.length ? x.par[x.par.length - 1] : null; });
    const letters = [];
    info.forEach(x => { if (x.depth % 2 === 0) { x.L = { subs: [x] }; letters.push(x.L); } });
    info.forEach(x => { if (x.depth % 2 === 1) x.parent.L.subs.push(x); });
    const w = (pt) => M.toWorld(c, pt[0], pt[1]);
    const objs = letters.map(L => {
      const conv = x => x.sp.nodes.map(n => { const q = w([n.x, n.y]), r = { x: q[0], y: q[1] }; if (n.i) r.i = w(n.i); if (n.o) r.o = w(n.o); return r; });
      const o = M.baseObj('path', { nodes: conv(L.subs[0]), closed: true });
      if (L.subs.length > 1) o.subs = L.subs.slice(1).map(x => ({ nodes: conv(x), closed: true }));
      o.fill = c.fill ? U.clone(c.fill) : null; o.stroke = c.stroke ? U.clone(c.stroke) : null; o.opacity = c.opacity;
      M.normalizePath(o, true); return o;
    });
    objs.sort((a, b) => (a.cx - a.w / 2) - (b.cx - b.w / 2));
    if (objs.length < 2) return c;
    const g = M.baseObj('group', { children: objs }); M.syncGroup(g); g.opacity = 1; g.stroke = null; g.shadow = c.shadow || null;
    return g;
  }
  function B_textToCurves(o) { return SD.B.textToCurves(o); }
  SD.combine = function () {
    const p = SD.page();
    const leaves = o => (o.type === 'group' && !o.pc) ? o.children.reduce((a, c) => a.concat(leaves(c)), []) : (o.type === 'shape' || o.type === 'path') ? [o] : [];
    const tops = SD.selObjs().map(o => ({ o, f: M.findObj(p, o.id) })).filter(x => x.f).sort((a, b) => a.f.i - b.f.i);
    const sel = tops.reduce((a, x) => a.concat(leaves(x.o)), []); if (sel.length < 2) return;
    // alle in Weltkoordinaten bringen
    const subsAll = [];
    sel.forEach(o => {
      M.toPath(o);
      M.subpaths(o).forEach(sp => {
        const w = pt => M.toWorld(o, pt[0], pt[1]);
        subsAll.push({
          closed: sp.closed, nodes: sp.nodes.map(n => {
            const q = w([n.x, n.y]); const r = { x: q[0], y: q[1] };
            if (n.i) r.i = w(n.i); if (n.o) r.o = w(n.o); return r;
          })
        });
      });
    });
    const first = sel[0], o = M.baseObj('path', { nodes: subsAll[0].nodes, closed: subsAll[0].closed, subs: subsAll.slice(1) });
    o.fill = first.fill ? U.clone(first.fill) : null; o.stroke = U.clone(first.stroke);
    M.normalizePath(o, true);
    const layer = tops[0].f.layer;
    SD.removeIds(tops.map(x => x.o.id));
    layer.objs.push(o); SD.setSel([o.id]); SD.commit('Kombinieren');
  };
  SD.breakApart = function () {
    const sel = SD.selObjs().filter(o => o.type === 'path' && o.subs && o.subs.length); if (!sel.length) return;
    const p = SD.page(), ids = [];
    sel.forEach(o => {
      const f = M.findObj(p, o.id), out = [];
      M.subpaths(o).forEach(sp => {
        const w = pt => M.toWorld(o, pt[0], pt[1]);
        const nodes = sp.nodes.map(n => { const q = w([n.x, n.y]); const r = { x: q[0], y: q[1] }; if (n.i) r.i = w(n.i); if (n.o) r.o = w(n.o); return r; });
        const c = M.baseObj('path', { nodes, closed: sp.closed }); c.fill = o.fill ? U.clone(o.fill) : null; c.stroke = U.clone(o.stroke);
        M.normalizePath(c, true); out.push(c); ids.push(c.id);
      });
      f.list.splice(f.i, 1, ...out);
    });
    SD.setSel(ids); SD.commit('Auflösen');
  };
  SD.boolean = function (op) {
    const p = SD.page();
    /* Gruppen (z. B. in Kurven konvertierter Text) werden in ihre Einzelformen zerlegt */
    const leaves = o => (o.type === 'group' && !o.pc) ? o.children.reduce((a, c) => a.concat(leaves(c)), []) : (o.type === 'shape' || o.type === 'path') ? [o] : [];
    const tops = SD.selObjs().map(o => ({ o, f: M.findObj(p, o.id) })).filter(x => x.f).sort((a, b) => a.f.i - b.f.i);
    const order = tops.reduce((a, x) => a.concat(leaves(x.o)), []);
    if (order.length < 2) { SD.toast('Für diese Funktion mindestens zwei Formen auswählen.'); return; }
    const layer = tops[0].f.layer;
    const res = SD.B.combine(op === 'subfront' ? order.slice().reverse() : order, op === 'subfront' ? 'subtract' : op);
    SD.removeIds(tops.map(x => x.o.id));
    if (res) { layer.objs.push(res); SD.setSel([res.id]); } else SD.setSel([]);
    SD.commit(op === 'union' ? 'Vereinen' : op === 'subtract' || op === 'subfront' ? 'Abziehen' : 'Schnittmenge');
  };
  SD.setStyle = function (fn, label) {
    const sel = SD.selObjs(); if (!sel.length) return;
    const walk = o => { if (o.type === 'group') o.children.forEach(walk); else fn(o); };
    sel.forEach(walk); SD.commit(label || 'Ändern');
  };
  SD.setFillColor = function (col, doc) {
    if (col) { S.fillCol = col; pushRecent(col); }
    SD.setStyle(o => { if (o.type === 'dim') return; if (!col) o.fill = null; else if (o.fill && o.fill.t !== 'solid') o.fill = Object.assign(o.fill, { col }); else o.fill = { t: 'solid', col: U.clone(col) }; }, 'Füllung');
  };
  SD.setStrokeColor = function (col) {
    if (col) pushRecent(col);
    SD.setStyle(o => { if (!o.stroke) o.stroke = { w: 0.2, dash: 'solid', cap: 'butt', join: 'miter' }; o.stroke.col = col ? U.clone(col) : null; if (col && !(o.stroke.w > 0)) o.stroke.w = 0.2; }, 'Umriss');
  };
  function pushRecent(col) {
    S.recent = S.recent.filter(c => !U.colEq(c, col)); S.recent.unshift(col); S.recent = S.recent.slice(0, 24); SD.emit('recent');
  }

  /* ---------- Ansicht ---------- */
  SD.viewSize = () => R.size();
  SD.fitPage = function () {
    const D = SD.cur(), p = SD.page(), [W, H] = R.size();
    const w = W || 1000, h = H || 700;
    const z = Math.min((w - 120) / p.w, (h - 100) / p.h);
    D.view.z = z; D.view.ox = (w - p.w * z) / 2; D.view.oy = (h - p.h * z) / 2;
    SD.emit('view');
  };
  SD.zoomBox = function (b, pad = 40) {
    const D = SD.cur(), [W, H] = R.size();
    const bw = Math.max(b[2] - b[0], 1), bh = Math.max(b[3] - b[1], 1);
    const z = U.clamp(Math.min((W - pad * 2) / bw, (H - pad * 2) / bh), 0.2, 400);
    D.view.z = z; D.view.ox = W / 2 - (b[0] + b[2]) / 2 * z; D.view.oy = H / 2 - (b[1] + b[3]) / 2 * z;
    SD.emit('view'); SD.refresh();
  };
  SD.zoomAll = function () {
    const p = SD.page(), objs = M.allObjs(p);
    if (!objs.length) { SD.fitPage(); SD.refresh(); return; }
    SD.zoomBox(M.unionBox(objs));
  };
  SD.zoomSel = function () { const s = SD.selObjs(); if (s.length) SD.zoomBox(M.unionBox(s)); };
  SD.zoomAt = function (factor, sx, sy) {
    const D = SD.cur(), v = D.view, [W, H] = R.size();
    if (sx == null) { sx = W / 2; sy = H / 2; }
    const nz = U.clamp(v.z * factor, 0.15, 800), mx = (sx - v.ox) / v.z, my = (sy - v.oy) / v.z;
    v.z = nz; v.ox = sx - mx * nz; v.oy = sy - my * nz;
    SD.emit('view'); SD.refresh();
  };
  SD.setZoomPct = function (pct) { const D = SD.cur(); SD.zoomAt((pct / 100 * U.PX_MM) / D.view.z); };
  SD.zoomPct = () => Math.round(SD.cur().view.z / U.PX_MM * 100);

  /* ---------- Fangen ---------- */
  SD.snapLines = function (exclude) {
    const page = SD.page(), xs = [], ys = [];
    if (S.snap.page) { xs.push(0, page.w / 2, page.w); ys.push(0, page.h / 2, page.h); }
    if (S.snap.guides) (page.guides || []).forEach(g => { if (g.o === 'v') xs.push(g.pos); else ys.push(g.pos); });
    if (S.snap.obj) {
      page.layers.forEach(l => { if (!l.visible) return; l.objs.forEach(o => {
        if (exclude && exclude.includes(o.id)) return;
        const b = M.aabb(o); xs.push(b[0], (b[0] + b[2]) / 2, b[2]); ys.push(b[1], (b[1] + b[3]) / 2, b[3]);
      }); });
    }
    return { xs, ys };
  };
  /* Knoten-Einrastpunkte: Endpunkte offener Pfade und alle Knoten anderer Objekte */
  function worldNodes(o) {
    const cp = o.type === 'path' ? U.clone(o.nodes) : U.clone(M.nodesOf(o));
    return cp.map(n => { const q = M.toWorld(o, n.x, n.y), r = Object.assign({}, n, { x: q[0], y: q[1] }); if (n.i) r.i = M.toWorld(o, n.i[0], n.i[1]); if (n.o) r.o = M.toWorld(o, n.o[0], n.o[1]); return r; });
  }
  SD.worldNodes = worldNodes;
  SD.snapNode = function (p, exclude) {
    const D = SD.cur(), tol = 10 / D.view.z; let best = null, bd = tol;
    SD.page().layers.forEach(l => { if (!l.visible) return; l.objs.forEach(o => {
      if (o.hidden || (exclude && exclude.includes(o.id)) || (o.type !== 'path' && o.type !== 'shape')) return;
      const ns = worldNodes(o);
      ns.forEach(n => { const d = Math.hypot(n.x - p[0], n.y - p[1]); if (d < bd) { bd = d; best = [n.x, n.y]; } });
    }); });
    return best;
  };
  const rev = ns => ns.slice().reverse().map(n => { const m = Object.assign({}, n); m.i = n.o; m.o = n.i; if (!m.i) delete m.i; if (!m.o) delete m.o; return m; });
  const near = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) < 0.01;
  /* Linie hinzufügen: verbindet mit passenden offenen Pfaden und schließt die Form, wenn Anfang und Ende zusammentreffen */
  SD.addLine = function (o) {
    if (o.type !== 'path' || o.closed || (o.subs && o.subs.length)) return SD.addObj(o);
    let A = worldNodes(o), host = null;
    for (let guard = 0; guard < 8; guard++) {
      let found = null;
      SD.page().layers.forEach(l => { if (l.locked || !l.visible) return; l.objs.forEach(q => {
        if (found || q === host || q.hidden || q.locked || q.type !== 'path' || q.closed || (q.subs && q.subs.length) || q.nodes.length < 2) return;
        const B = worldNodes(q), a0 = A[0], a1 = A[A.length - 1], b0 = B[0], b1 = B[B.length - 1];
        const J = (X, Y) => { const j = Object.assign({}, X[X.length - 1]); if (Y[0].o) j.o = Y[0].o; else delete j.o; return X.slice(0, -1).concat([j], Y.slice(1)); };
        if (near(b1, a0)) found = { q, ns: J(B, A) };
        else if (near(b1, a1)) found = { q, ns: J(B, rev(A)) };
        else if (near(b0, a0)) found = { q, ns: J(rev(B), A) };
        else if (near(b0, a1)) found = { q, ns: J(A, B) };
      }); });
      if (!found) break;
      const q = found.q; A = found.ns;
      if (host) { const f = M.findObj(SD.page(), host.id); if (f) f.list.splice(f.i, 1); }
      host = q;
    }
    if (!host) { if (A.length > 2 && near(A[0], A[A.length - 1])) return finishClosed(o, A, null); return SD.addObj(o); }
    return finishClosed(host, A, host);
  };
  function finishClosed(base, A, host) {
    let closed = false;
    if (A.length > 2 && near(A[0], A[A.length - 1])) { const f = A[0], l = A[A.length - 1]; if (l.i) f.i = l.i; else delete f.i; A = A.slice(0, -1); closed = true; }
    const n = M.newPath(A, closed);
    n.fill = base.fill ? U.clone(base.fill) : (closed && S.opts.defaultFill ? U.clone(S.opts.defaultFill) : null);
    n.stroke = U.clone(base.stroke); n.opacity = base.opacity; n.name = base.name || '';
    if (host) { const f = M.findObj(SD.page(), host.id); if (f) { f.list[f.i] = n; SD.setSel([n.id]); return n; } }
    return SD.addObj(n);
  }
  SD.snapPoint = function (p, exclude, lines) {
    const D = SD.cur(), tol = 7 / D.view.z;
    lines = lines || SD.snapLines(exclude);
    let x = p[0], y = p[1], sx = null, sy = null;
    if (S.snap.grid) { x = Math.round(x / S.grid.size) * S.grid.size; y = Math.round(y / S.grid.size) * S.grid.size; }
    let bx = tol, by = tol;
    const nd = SD.snapNode(p, exclude);
    if (nd) { SD.snapMark = { node: nd }; return [nd[0], nd[1]]; }
    lines.xs.forEach(l => { const d = Math.abs(l - p[0]); if (d < bx) { bx = d; x = l; sx = l; } });
    lines.ys.forEach(l => { const d = Math.abs(l - p[1]); if (d < by) { by = d; y = l; sy = l; } });
    SD.snapMark = (sx != null || sy != null) ? { x: sx, y: sy } : null;
    return [x, y];
  };
  SD.snapDelta = function (box, lines) {
    const D = SD.cur(), tol = 7 / D.view.z;
    let dx = 0, dy = 0, bx = tol, by = tol, sx = null, sy = null;
    const cx = [box[0], (box[0] + box[2]) / 2, box[2]], cy = [box[1], (box[1] + box[3]) / 2, box[3]];
    if (S.snap.grid) {
      const g = S.grid.size, d1 = Math.round(box[0] / g) * g - box[0], d2 = Math.round(box[1] / g) * g - box[1];
      if (Math.abs(d1) < bx) { bx = Math.abs(d1); dx = d1; } if (Math.abs(d2) < by) { by = Math.abs(d2); dy = d2; }
    }
    cx.forEach(v => lines.xs.forEach(l => { const d = l - v; if (Math.abs(d) < bx) { bx = Math.abs(d); dx = d; sx = l; } }));
    cy.forEach(v => lines.ys.forEach(l => { const d = l - v; if (Math.abs(d) < by) { by = Math.abs(d); dy = d; sy = l; } }));
    SD.snapMark = (sx != null || sy != null) ? { x: sx, y: sy } : null;
    return [dx, dy];
  };

  /* ---------- Hinweise ---------- */
  SD.toast = function (msg, ms = 3200) {
    let t = document.getElementById('toast');
    if (!t) { t = U.h('div', { id: 'toast' }); document.body.append(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(SD._tt); SD._tt = setTimeout(() => t.classList.remove('show'), ms);
  };
})(window.SD);
