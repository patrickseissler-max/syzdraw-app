'use strict';
/* SyZDraw – Rechtsklick-Ziehen: verschieben / kopieren / in Form einfügen (PowerClip) */
(function (SD) {
  const U = SD.U, M = SD.M, S = SD.S, A = SD.A;
  let rd = null, pend = null;
  const TARGET_CUR = 'url("data:image/svg+xml;utf8,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='26' height='26'><circle cx='13' cy='13' r='7' fill='none' stroke='white' stroke-width='4'/><path d='M13 1v7M13 18v7M1 13h7M18 13h7' stroke='white' stroke-width='4'/><circle cx='13' cy='13' r='7' fill='none' stroke='black' stroke-width='2'/><path d='M13 1v7M13 18v7M1 13h7M18 13h7' stroke='black' stroke-width='2'/></svg>") + '") 13 13, crosshair';
  /* Vorschau beim Ziehen über eine Form: Form schraffiert, Objekt nur im abgedeckten Teil deckend */
  SD.rdOverlay = function () {
    const r = rd || (pend && pend.view); if (!r || !r.moved || !r.target) return '';
    const pg = SD.page(), t = M.findObj(pg, r.target); if (!t) return '';
    const D = SD.cur(), v = D.view, defs = [], ctx = { defs, doc: D.doc, hit: false, z: v.z };
    const body = r.ids.map((id, i) => { const f = M.findObj(pg, id); if (!f) return ''; const c = U.clone(f.o); c.opacity = r.orig[i].opacity == null ? 1 : r.orig[i].opacity; return SD.R.objMarkup(c, ctx); }).join('');
    const o = t.o, xf = M.xf(o), d = M.localD(o);
    return `<defs>${defs.join('')}<clipPath id="rdclip" clipPathUnits="userSpaceOnUse"><path transform="${xf}" d="${d}" clip-rule="evenodd"/></clipPath><pattern id="rdhatch" width="1.6" height="1.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V1.6" stroke="#2a6fd6" stroke-width="0.35"/></pattern></defs>` +
      `<g transform="translate(${v.ox} ${v.oy}) scale(${v.z})" pointer-events="none"><g clip-path="url(#rdclip)">${body}</g><path transform="${xf}" d="${d}" fill="url(#rdhatch)" opacity="0.55"/></g>`;
  };
  const newIds = o => { o.id = U.uid(); if (o.children) o.children.forEach(newIds); return o; };
  SD.rdActive = e => { if (rd) { rd.ctx = e; return true; } return false; };
  function shapeAt(p, skip) {   // Form unter dem Punkt (auch ohne Füllung)
    const cx = document.createElement('canvas').getContext('2d'), pg = SD.page();
    for (let li = pg.layers.length - 1; li >= 0; li--) { const l = pg.layers[li]; if (!l.visible) continue;
      const inShape = o => { if (o.type === 'group') return !o.pc && o.children.some(inShape); if ((o.type !== 'shape' && o.type !== 'path') || (o.type === 'path' && !o.closed)) return false;
        const q = M.toLocal(o, p[0], p[1]); try { return cx.isPointInPath(new Path2D(M.localD(o)), q[0], q[1], 'evenodd'); } catch (er) { return false; } };
      for (let i = l.objs.length - 1; i >= 0; i--) { const o = l.objs[i]; if ((skip && skip.includes(o.id)) || o.hidden || o.locked || l.locked) continue;
        if (inShape(o)) return o; } }
    return null;
  }
  const zOf = o => { const pg = SD.page(); for (let li = 0; li < pg.layers.length; li++) { const i = pg.layers[li].objs.indexOf(o); if (i >= 0) return li * 1e6 + i; } return -1; };
  /* Oberstes Objekt unter dem Mauszeiger: Treffer auf Kontur/Füllung oder innerhalb einer (auch ungefüllten) Form */
  SD.topAt = function (e, p, skip) {
    let best = null, bz = -2;
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const t = el.closest && el.closest('#content [data-layer] > g[data-id]'); if (!t) continue;
      const f = M.findObj(SD.page(), t.getAttribute('data-id')); if (f && !f.parent && !(skip && skip.includes(f.o.id))) { best = f.o; bz = zOf(f.o); } break;
    }
    const s = shapeAt(p, skip); if (s && zOf(s) > bz) best = s;
    return best ? best.id : null;
  };
  SD.pickObject = function (msg, cb) {
    const svg = SD.R.svg; SD.toast(msg, 7000); const old = svg.style.cursor; svg.style.cursor = 'crosshair';
    const done = () => { svg.removeEventListener('pointerdown', h, true); document.removeEventListener('keydown', k, true); svg.style.cursor = old; };
    const k = ev => { if (ev.key === 'Escape') { done(); ev.stopPropagation(); } };
    const h = ev => { ev.stopPropagation(); ev.preventDefault(); done(); if (ev.button !== 0) return; const sc = SD.R.evtScr(ev), pt = SD.R.s2m(sc[0], sc[1]); const id = SD.topAt(ev, pt); if (id) cb(id); else SD.toast('Kein Objekt getroffen.'); };
    svg.addEventListener('pointerdown', h, true); document.addEventListener('keydown', k, true);
  };
  function otherCenters(skip) { const r = []; SD.page().layers.forEach(l => { if (!l.visible) return; l.objs.forEach(o => { if (skip.includes(o.id) || o.hidden) return; const b = M.aabb(o); r.push([(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]); }); }); const pg = SD.page(); r.push([pg.w / 2, pg.h / 2]); return r; }
  SD.rdragStart = function (e, p, sc) {
    const id = SD.topAt(e, p); if (!id) return false;
    if (!SD.isSel(id)) SD.setSel([id]);
    const objs = SD.selObjs(); if (!objs.length) return false;
    rd = { start: p, sc, moved: false, orig: objs.map(o => U.clone(o)), ids: objs.map(o => o.id), box: M.unionBox(objs), lines: SD.snapLines(objs.map(o => o.id)), centers: otherCenters(objs.map(o => o.id)) };
    return true;
  };
  SD.rdragMove = function (e, p, sc) {
    if (!rd) return false;
    if (!rd.moved && Math.hypot(sc[0] - rd.sc[0], sc[1] - rd.sc[1]) < 4) return true;
    rd.moved = true;
    const pg = SD.page(); let dx = p[0] - rd.start[0], dy = p[1] - rd.start[1];
    if (!e.ctrlKey) {   // Mittelpunkte rasten bevorzugt ein, danach Kanten
      const b = rd.box, tol = 8 / SD.cur().view.z, mx = (b[0] + b[2]) / 2 + dx, my = (b[1] + b[3]) / 2 + dy; let bx = tol, by = tol, sx = null, sy = null;
      rd.centers.forEach(c => { const a = Math.abs(c[0] - mx), q = Math.abs(c[1] - my); if (a < bx) { bx = a; sx = c[0]; } if (q < by) { by = q; sy = c[1]; } });
      const d = SD.snapDelta([b[0] + dx, b[1] + dy, b[2] + dx, b[3] + dy], rd.lines); let ax = d[0], ay = d[1], mark = SD.snapMark || {};
      if (sx != null) { ax = sx - mx; mark = Object.assign({}, mark, { x: sx }); }
      if (sy != null) { ay = sy - my; mark = Object.assign({}, mark, { y: sy }); }
      dx += ax; dy += ay; SD.snapMark = (mark.x != null || mark.y != null) ? mark : null;
    } else SD.snapMark = null;
    const tid = SD.topAt(e, p, rd.ids), tf = tid && M.findObj(pg, tid), ok = tf && (tf.o.type === 'shape' || tf.o.type === 'path') && !tf.o.pc;
    rd.target = ok ? tid : null;
    rd.ids.forEach((id, i) => { const f = M.findObj(pg, id); if (!f) return; SD.restoreObj(f.o, rd.orig[i]); M.translate(f.o, dx, dy); if (ok) f.o.opacity = Math.min(1, rd.orig[i].opacity == null ? 1 : rd.orig[i].opacity) * 0.3; });
    SD.R.svg.style.cursor = ok ? TARGET_CUR : '';
    SD.refresh(); SD.emit('sel'); return true;
  };
  function unghost() { if (!pend) return; const pg = SD.page(); pend.ids.forEach((id, i) => { const f = M.findObj(pg, id); if (f) f.o.opacity = pend.orig[i].opacity; }); }
  function restore() {
    if (!pend) return; const pg = SD.page();
    pend.ids.forEach((id, i) => { const f = M.findObj(pg, id); if (f) SD.restoreObj(f.o, pend.orig[i]); });
    pend = null; SD.refresh(); SD.emit('sel');
  }
  SD.rdragEnd = function (e, p, sc) {
    if (!rd) return false;
    const d = rd; rd = null; SD.R.svg.style.cursor = ''; SD.snapMark = null;
    if (!d.moved) { if (d.ctx) SD.emit('ctxmenu', d.ctx); return d.ctx ? true : false; }   // einfacher Rechtsklick -> normales Kontextmenü
    SD._noCtx = true; setTimeout(() => { SD._noCtx = false; }, 400);
    let target = null;
    target = shapeAt(p, d.ids);
    for (const el of document.elementsFromPoint(e.clientX, e.clientY)) {
      const t = el.closest && el.closest('#content [data-layer] > g[data-id]'); if (!t) continue;
      const id = t.getAttribute('data-id'); if (d.ids.includes(id)) continue;
      const f = M.findObj(SD.page(), id); if (f && !f.parent) { const g = f.o; if (!target || g.type === 'group') target = g; } break;
    }
    pend = { view: d, ids: d.ids, orig: d.orig, target: target && (target.type === 'shape' || target.type === 'path') && !target.pc ? target.id : null };
    const items = [['Hierher verschieben', 'rd.move'], ['Hierher kopieren', 'rd.copy']];
    if (pend.target) items.push('-', ['In Form einfügen (Form mit Inhalt füllen)', 'rd.pc']);
    items.push('-', ['Abbrechen', 'rd.cancel']);
    const pop = SD.buildMenuPop(items); pop.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px`; pop.classList.add('ctx'); pop.setAttribute('data-rd', '1');
    document.body.append(pop);
    return true;
  };
  document.addEventListener('pointerdown', e => { if (pend && !(e.target.closest && e.target.closest('[data-rd]'))) restore(); }, true);
  document.addEventListener('contextmenu', e => { if (SD._noCtx || rd || (e.target.closest && e.target.closest('.menu-pop'))) e.preventDefault(); }, true);
  A['rd.cancel'] = () => restore();
  A['rd.move'] = () => { if (!pend) return; unghost(); pend = null; SD.commit('Verschieben'); SD.emit('sel'); };
  A['rd.copy'] = () => {
    if (!pend) return; unghost(); const pg = SD.page(), ids = [];
    const moved = pend.ids.map(id => { const f = M.findObj(pg, id); return f ? { f, c: U.clone(f.o) } : null; }).filter(Boolean);
    restore();
    moved.forEach(m => { const c = newIds(m.c); const l = m.f.layer || SD.layer(); l.objs.push(c); ids.push(c.id); });
    SD.setSel(ids); SD.commit('Kopieren');
  };
  function doPC(contentIds, targetId) {
    const pg = SD.page(), tf = M.findObj(pg, targetId); if (!tf) return;
    const cont = tf.o, content = [];
    contentIds.forEach(id => { const f = M.findObj(pg, id); if (f && f.o !== cont) { content.push(f.o); f.list.splice(f.list.indexOf(f.o), 1); } });
    if (!content.length) return;
    const cb = M.aabb(cont), cw = cb[2] - cb[0], ch = cb[3] - cb[1], ccx = (cb[0] + cb[2]) / 2, ccy = (cb[1] + cb[3]) / 2;
    const ub = M.unionBox(content), overlap = ub[0] < cb[2] && ub[2] > cb[0] && ub[1] < cb[3] && ub[3] > cb[1];
    if (!overlap) { const dx = ccx - (ub[0] + ub[2]) / 2, dy = ccy - (ub[1] + ub[3]) / 2; content.forEach(c => M.translate(c, dx, dy)); }   // sonst bleibt der Inhalt dort, wo er abgelegt wurde
    const tf2 = M.findObj(SD.page(), cont.id), g = M.baseObj('group', { children: [cont].concat(content) });
    g.pc = true; g.opacity = 1; g.stroke = null; M.syncGroup(g);
    tf2.list.splice(tf2.list.indexOf(cont), 1, g);
    SD.setSel([g.id]); SD.commit('In Form eingefügt');
  }
  A['rd.pc'] = () => { if (!pend) return; unghost(); const q = pend; pend = null; doPC(q.ids, q.target); };
  A['pc.pick'] = () => { const ids = SD.selObjs().map(o => o.id); if (!ids.length) return; SD.pickObject('Auf die Form klicken, in die der Inhalt eingefügt werden soll (Esc = Abbrechen).', id => { if (ids.includes(id)) { SD.toast('Bitte eine andere Form anklicken.'); return; } const t = M.findObj(SD.page(), id); if (t && (t.o.type === 'shape' || t.o.type === 'path') && !t.o.pc) doPC(ids, id); else SD.toast('Das ist keine Form, in die man einfügen kann.'); }); };
  /* Anordnung auf der Seite / vor oder hinter ein anderes Objekt */
  A['ord.pfront'] = () => { const sel = SD.selObjs(), pg = SD.page(); if (!sel.length) return; const L = pg.layers.filter(l => !l.locked && l.visible).pop() || pg.layers[pg.layers.length - 1];
    sel.forEach(o => { const f = M.findObj(pg, o.id); if (f && !f.parent) { f.list.splice(f.i, 1); L.objs.push(o); } }); SD.commit('Nach vorn auf der Seite'); };
  A['ord.pback'] = () => { const sel = SD.selObjs(), pg = SD.page(); if (!sel.length) return; const L = pg.layers.filter(l => !l.locked && l.visible)[0] || pg.layers[0];
    sel.slice().reverse().forEach(o => { const f = M.findObj(pg, o.id); if (f && !f.parent) { f.list.splice(f.i, 1); L.objs.unshift(o); } }); SD.commit('Nach hinten auf der Seite'); };
  function relTo(before) {
    const ids = SD.selObjs().map(o => o.id); if (!ids.length) return;
    SD.pickObject(before ? 'Auf das Objekt klicken, vor das die Auswahl gesetzt werden soll.' : 'Auf das Objekt klicken, hinter das die Auswahl gesetzt werden soll.', tid => {
      if (ids.includes(tid)) return; const pg = SD.page(), objs = ids.map(id => M.findObj(pg, id)).filter(f => f && !f.parent).map(f => f.o);
      objs.forEach(o => { const f = M.findObj(pg, o.id); f.list.splice(f.i, 1); });
      const t = M.findObj(pg, tid); if (!t) return; t.list.splice(t.i + (before ? 1 : 0), 0, ...objs); SD.commit(before ? 'Vor Objekt setzen' : 'Hinter Objekt setzen');
    });
  }
  A['ord.before'] = () => relTo(true); A['ord.after'] = () => relTo(false);
  SD.KEYS['ctrl+home'] = 'ord.pfront'; SD.KEYS['ctrl+end'] = 'ord.pback';
})(window.SD);
