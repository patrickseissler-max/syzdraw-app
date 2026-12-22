'use strict';
/* SyZDraw – Hilfslinien: aus den Linealen ziehen, verschieben, zurück ins Lineal ziehen zum Löschen */
(function (SD) {
  const U = SD.U, R = SD.R, S = SD.S;
  S.showGuides = true; S.snap.guides = true;
  R.renderGuides = function (D, page) {
    const g = R.svg.querySelector('#guides'); if (!g) return;
    if (!S.showGuides || !(page.guides || []).length) { g.innerHTML = ''; return; }
    const z = D.view.z;
    g.innerHTML = page.guides.map(q => {
      const sel = q === S.selGuide, hov = q === S.hoverGuide, col = sel ? '#e0321c' : hov ? '#0a6ea8' : '#18b5d8', w = (sel || hov ? 2 : 1) / z, da = sel ? '' : `stroke-dasharray="${4 / z} ${3 / z}"`;
      return q.o === 'v'
        ? `<line x1="${q.pos}" y1="-100000" x2="${q.pos}" y2="100000" stroke="${col}" stroke-width="${w}" ${da}/>`
        : `<line x1="-100000" y1="${q.pos}" x2="100000" y2="${q.pos}" stroke="${col}" stroke-width="${w}" ${da}/>`;
    }).join('');
  };
  function drag(guide, page, fromRuler) {
    const rect = () => R.svg.getBoundingClientRect();
    const move = e => {
      const r = rect(), inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      const p = R.evtPt(e); let pos = guide.o === 'v' ? p[0] : p[1];
      if (S.snap.grid) pos = Math.round(pos / S.grid.size) * S.grid.size;
      guide.pos = pos; guide._out = !inside; SD.refresh();
    };
    const up = () => {
      document.removeEventListener('pointermove', move); document.removeEventListener('pointerup', up);
      if (guide._out) { const i = page.guides.indexOf(guide); if (i >= 0) page.guides.splice(i, 1); }
      delete guide._out; SD.commit(fromRuler ? 'Hilfslinie' : 'Hilfslinie verschieben');
    };
    document.addEventListener('pointermove', move); document.addEventListener('pointerup', up);
  }
  SD.initGuides = function () {
    const mk = (id, kind) => {
      const el = document.getElementById(id);
      el.addEventListener('pointerdown', e => {
        if (!SD.cur()) return; e.preventDefault();
        const page = SD.page(); page.guides = page.guides || [];
        const p = R.evtPt(e), g = { o: kind, pos: kind === 'v' ? p[0] : p[1] }; page.guides.push(g); S.showGuides = true; S.selGuide = g; drag(g, page, true);
      });
    };
    mk('rulerH', 'h'); mk('rulerV', 'v');
    /* Mausover: Doppelpfeil und Hervorhebung */
    const nearGuide = e => {
      const page = SD.page(), v = SD.cur().view, r = R.svg.getBoundingClientRect(); let best = null;
      (page.guides || []).forEach(g => { const d = Math.abs((g.o === 'v' ? g.pos * v.z + v.ox + r.left - e.clientX : g.pos * v.z + v.oy + r.top - e.clientY)); if (d < 4 && (!best || d < best[0])) best = [d, g]; });
      return best && best[1];
    };
    let gcur = false;
    R.svg.addEventListener('pointermove', e => {
      if (!SD.cur() || e.buttons) return;
      const ok = S.showGuides && (S.tool === 'select' || S.tool === 'zoom' || S.tool === 'pan') && !(e.target.closest && e.target.closest('[data-h]')) && !SD.hitTop(e);
      const g = ok ? nearGuide(e) : null;
      if (g) { R.svg.style.cursor = g.o === 'v' ? 'ew-resize' : 'ns-resize'; gcur = true; }
      else if (gcur) { R.svg.style.cursor = ''; gcur = false; }
      if (g !== S.hoverGuide) { S.hoverGuide = g; R.renderGuides(SD.cur(), SD.page()); }
    });
    R.svg.addEventListener('pointerleave', () => { if (S.hoverGuide) { S.hoverGuide = null; R.renderGuides(SD.cur(), SD.page()); } if (gcur) { R.svg.style.cursor = ''; gcur = false; } });
    /* Entf löscht die ausgewählte Hilfslinie */
    document.addEventListener('keydown', e => {
      if ((e.key !== 'Delete' && e.key !== 'Backspace') || !S.selGuide || !SD.cur() || SD.cur().sel.length) return;
      const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
      const page = SD.page(), i = (page.guides || []).indexOf(S.selGuide);
      S.selGuide = null; S.hoverGuide = null;
      if (i >= 0) { page.guides.splice(i, 1); SD.commit('Hilfslinie löschen'); SD.refresh(); }
      e.preventDefault(); e.stopImmediatePropagation();
    }, true);
    R.svg.addEventListener('pointerdown', e => {
      if (S.selGuide && !(e.target.closest && e.target.closest('[data-h]'))) { const was = S.selGuide; if (!nearGuide(e) || nearGuide(e) !== was) { S.selGuide = null; R.renderGuides(SD.cur(), SD.page()); } }
    }, true);
    R.svg.addEventListener('pointerdown', e => {
      if (!S.showGuides || !SD.cur() || e.button !== 0 || (e.target.closest && e.target.closest('[data-h]'))) return;
      const page = SD.page(), v = SD.cur().view, r = R.svg.getBoundingClientRect(); let best = null;
      (page.guides || []).forEach(g => { const d = Math.abs((g.o === 'v' ? g.pos * v.z + v.ox + r.left - e.clientX : g.pos * v.z + v.oy + r.top - e.clientY)); if (d < 4 && (!best || d < best[0])) best = [d, g]; });
      if (best && !SD.hitTop(e) && (S.tool === 'select' || S.tool === 'zoom' || S.tool === 'pan')) { e.stopImmediatePropagation(); e.preventDefault(); if (SD.cur().sel.length) SD.setSel([]); S.selGuide = best[1]; drag(best[1], page, false); R.renderGuides(SD.cur(), page); }
    }, true);
  };
  /* Hilfslinien im Dokument speichern (page.guides gehört zur Seite) */
})(window.SD);
