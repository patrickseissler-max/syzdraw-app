'use strict';
/* SyZDraw – Oberfläche: Menüs, Symbolleiste, Werkzeugkasten, Palette, Seitenleiste, Statuszeile, Tastenkürzel, Dialoge */
(function (SD) {
  const U = SD.U, M = SD.M, R = SD.R, S = SD.S, T = SD.T, h = U.h, $ = U.$, ic = SD.icon;
  const A = SD.A = {};

  /* ---------- Dialoge ---------- */
  SD.dialog = function (o) {
    const back = h('div', { class: 'modal-back' });
    const box = h('div', { class: 'modal', style: o.width ? `width:${o.width}px` : '' });
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey, true); };
    const onKey = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'SELECT' && o.buttons) { const p = o.buttons.find(b => b.primary); if (p) { e.preventDefault(); if (p.onclick() !== false) close(); } } };
    box.append(h('div', { class: 'modal-title' }, o.title, h('button', { class: 'x', onclick: close, html: ic('x', 14) })));
    const body = h('div', { class: 'modal-body' }); body.append(...[].concat(o.body)); box.append(body);
    if (o.buttons) box.append(h('div', { class: 'modal-btns' }, o.buttons.map(b => h('button', { class: b.primary ? 'primary' : '', onclick: () => { if (b.onclick && b.onclick() === false) return; close(); } }, b.label))));
    back.append(box); document.body.append(back);
    document.addEventListener('keydown', onKey, true);
    const f = box.querySelector('input,select'); if (f) setTimeout(() => f.focus(), 0);
    return { close, box };
  };
  const row = (label, el) => h('label', { class: 'frow' }, h('span', {}, label), el);
  SD.row = row;

  /* ---------- Menüs ---------- */
  const chk = f => ({ check: f });
  const MENUS = SD.MENUS = [
    ['Datei', [
      ['Neu…', 'file.new', 'Strg+N'], ['Öffnen…', 'file.open', 'Strg+O'], ['Speichern', 'file.save', 'Strg+S'], ['Speichern unter…', 'file.saveas', 'Strg+Umschalt+S'], '-',
      ['Importieren…', 'file.import', 'Strg+I'], ['Exportieren…', 'file.export', 'Strg+E'], '-',
      ['Drucken…', 'file.print', 'Strg+P'], '-', ['Dokument schließen', 'file.close', 'Strg+F4']]],
    ['Bearbeiten', [
      ['Rückgängig', 'edit.undo', 'Strg+Z'], ['Wiederholen', 'edit.redo', 'Strg+Umschalt+Z'], '-',
      ['Ausschneiden', 'edit.cut', 'Strg+X'], ['Kopieren', 'edit.copy', 'Strg+C'], ['Einfügen', 'edit.paste', 'Strg+V'], ['Duplizieren', 'edit.dup', 'Strg+D'], ['Löschen', 'edit.del', 'Entf'], '-',
      ['Alles auswählen', 'edit.all', 'Strg+A'], ['Auswahl aufheben', 'edit.none', 'Esc']]],
    ['Ansicht', [
      ['Ganze Seite', 'view.page', 'Umschalt+F4'], ['Alle Objekte', 'view.all', 'F4'], ['Auswahl', 'view.sel', 'Umschalt+F2'], ['100 %', 'view.100'], ['Vergrößern', 'view.in', '+'], ['Verkleinern', 'view.out', '-'], '-',
      ['Lineale', 'view.rulers', '', chk(() => S.rulers)], ['Raster', 'view.grid', '', chk(() => S.grid.on)], '-',
      ['Fangen an Raster', 'snap.grid', '', chk(() => S.snap.grid)], ['Fangen an Objekten', 'snap.obj', '', chk(() => S.snap.obj)], ['Fangen an Seitenrändern', 'snap.page', '', chk(() => S.snap.page)]]],
    ['Layout', [
      ['Seite nach der aktuellen einfügen', 'page.add'], ['Seite vor der aktuellen einfügen', 'page.addbefore'], ['Seite löschen', 'page.del'], ['Seite umbenennen…', 'page.rename'], '-',
      ['Seiteneinrichtung…', 'page.setup']]],
    ['Objekt', [
      ['Ausrichten und verteilen', 'win.align', 'Strg+Umschalt+A'], ['Transformation', 'win.transform', 'Alt+F9'], '-',
      { sub: 'Anordnen', items: [['In den Vordergrund', 'ord.front', 'Umschalt+BildAuf'], ['In den Hintergrund', 'ord.back', 'Umschalt+BildAb'], ['Eine Ebene nach vorn', 'ord.fwd', 'Strg+BildAuf'], ['Eine Ebene nach hinten', 'ord.bwd', 'Strg+BildAb']] },
      { sub: 'Formen', items: [['Vereinen', 'bool.union'], ['Abziehen (hinten minus vorn)', 'bool.subtract'], ['Abziehen (vorn minus hinten)', 'bool.subfront'], ['Schnittmenge', 'bool.intersect']] }, '-',
      ['Gruppieren', 'obj.group', 'Strg+G'], ['Gruppierung aufheben', 'obj.ungroup', 'Strg+U'], ['Kombinieren', 'obj.combine', 'Strg+L'], ['Auflösen', 'obj.break', 'Strg+K'], ['In Kurven umwandeln', 'obj.curves', 'Strg+Q'], '-',
      ['Horizontal spiegeln', 'obj.fliph'], ['Vertikal spiegeln', 'obj.flipv'], ['Auf Seite zentrieren', 'obj.center', 'P']]],
    ['Effekte', [
      ['Schatten hinzufügen', 'fx.shadow'], ['Schatten entfernen', 'fx.shadowoff'], '-',
      ['Transparenz hinzufügen (50 %)', 'fx.trans'], ['Transparenz entfernen', 'fx.transoff'], '-',
      ['Farbverlauf hinzufügen', 'fx.grad'], ['Füllung entfernen', 'fx.nofill']]],
    ['Bitmaps', [['Bitmap importieren…', 'file.import'], ['Bitmap vektorisieren…', 'bmp.trace'], ['In Bitmap umwandeln…', 'bmp.convert'], ['Seite als Bild exportieren…', 'file.export']]],
    ['Text', [
      ['Text bearbeiten', 'text.edit'], '-', ['Fett', 'text.bold'], ['Kursiv', 'text.italic'], ['Unterstrichen', 'text.underline'], '-',
      ['Linksbündig', 'text.left'], ['Zentriert', 'text.center'], ['Rechtsbündig', 'text.right'], '-',
      ['Künstlerischer Text ⇄ Absatztext', 'text.mode'], ['In Kurven umwandeln', 'obj.curves']]],
    ['Tabelle', [
      ['Tabelle erstellen…', 'tbl.create'], '-', ['Zeile oben einfügen', 'tbl.rowAbove'], ['Zeile unten einfügen', 'tbl.rowBelow'], ['Spalte links einfügen', 'tbl.colLeft'], ['Spalte rechts einfügen', 'tbl.colRight'], '-',
      ['Letzte Zeile löschen', 'tbl.delRow'], ['Letzte Spalte löschen', 'tbl.delCol']]],
    ['Extras', [
      ['Optionen…', 'tools.options'], '-',
      ['Farbmodus: CMYK', 'mode.cmyk', '', chk(() => SD.doc().colorMode === 'CMYK')], ['Farbmodus: RGB', 'mode.rgb', '', chk(() => SD.doc().colorMode === 'RGB')], '-',
      { sub: 'Einheiten', items: [['Millimeter', 'unit.mm', '', chk(() => SD.cur().units === 'mm')], ['Zentimeter', 'unit.cm', '', chk(() => SD.cur().units === 'cm')], ['Zoll', 'unit.in', '', chk(() => SD.cur().units === 'in')], ['Pixel', 'unit.px', '', chk(() => SD.cur().units === 'px')], ['Punkt', 'unit.pt', '', chk(() => SD.cur().units === 'pt')]] }]],
    ['Fenster', [
      ['Ausrichten und verteilen', 'win.align', 'Strg+Umschalt+A'], ['Objekte', 'win.objects'], ['Transformation', 'win.transform', 'Alt+F9'], ['Formen', 'win.shapes'], ['Eigenschaften', 'win.props', 'Alt+Enter'], '-', ['Docker schließen', 'win.close']]],
    ['Hilfe', [['Tastenkürzel…', 'help.keys'], ['Über SyZDraw', 'help.about']]]
  ];

  let openMenu = null;
  function closeMenus() { U.$$('.menu-pop').forEach(e => e.remove()); U.$$('#menubar .mi.open').forEach(e => e.classList.remove('open')); openMenu = null; }
  function buildMenuPop(items) {
    const pop = h('div', { class: 'menu-pop' });
    items = items.reduce((a, it) => a.concat(typeof it === 'function' ? it() : [it]), []);
    items.forEach(it => {
      if (it === '-') { pop.append(h('div', { class: 'sep' })); return; }
      if (it.sub) {
        const dis = it.dis && it.dis();
        const li = h('div', { class: 'mitem has-sub' + (dis ? ' dis' : '') }, h('span', { class: 'mc' }), h('span', { class: 'ml' }, it.sub), h('span', { class: 'mk' }, '▸'));
        let subPop = null;
        li.addEventListener('mouseenter', () => { if (subPop || dis) return; subPop = buildMenuPop(it.items); subPop.classList.add('sub'); li.append(subPop); });
        li.addEventListener('mouseleave', () => { if (subPop) { subPop.remove(); subPop = null; } });
        pop.append(li); return;
      }
      const [label0, act, key, opts] = it, o = opts || {}, on = o.check && o.check(), dis = o.dis && o.dis();
      const label = typeof label0 === 'function' ? label0() : label0;
      const li = h('div', { class: 'mitem' + (dis ? ' dis' : '') }, h('span', { class: 'mc' }, on ? (o.radio ? '●' : '✓') : ''), h('span', { class: 'ml' }, label), h('span', { class: 'mk' }, key || ''));
      li.addEventListener('click', e => { e.stopPropagation(); if (dis) return; closeMenus(); run(act, o.arg); });
      pop.append(li);
    });
    return pop;
  }
  SD.buildMenuPop = buildMenuPop; SD.closeMenus = closeMenus;
  function run(act, arg) { const f = A[act]; if (f) { try { const r = f(arg); if (r && r.catch) r.catch(e => console.error(e)); } catch (e) { console.error(e); SD.toast('Fehler: ' + e.message); } } else SD.toast('Noch nicht verfügbar'); }
  SD.run = run;
  function buildMenubar() {
    const bar = $('#menubar');
    MENUS.forEach(([name, items]) => {
      const mi = h('div', { class: 'mi' }, name);
      const show = () => { closeMenus(); mi.classList.add('open'); const pop = buildMenuPop(items); mi.append(pop); openMenu = mi; };
      mi.addEventListener('click', e => { if (mi.classList.contains('open')) closeMenus(); else show(); e.stopPropagation(); });
      mi.addEventListener('mouseenter', () => { if (openMenu && openMenu !== mi) show(); });
      bar.append(mi);
    });
    document.addEventListener('click', closeMenus);
  }

  /* Kontextmenü (rechte Maustaste) */
  SD.on('ctxmenu', e => {
    if (SD._noCtx) { SD._noCtx = false; return; }
    if (SD.rdActive && SD.rdActive(e)) return;
    closeMenus();
    const sel = SD.selObjs(), one = sel[0], isG = sel.some(o => o.type === 'group' && !o.pc), isPC = sel.some(o => o.pc), hasSubs = sel.some(o => o.subs && o.subs.length);
    const items = sel.length ? [
      ...(sel.some(o => o.type === 'shape' || o.type === 'text') ? [['In Kurven konvertieren', 'obj.curves', 'Strg+Q']] : []),
      ...(sel.length >= 2 ? [['Gruppieren', 'obj.group', 'Strg+G']] : []),
      ...(isG ? [['Gruppierung aufheben', 'obj.ungroup', 'Strg+U']] : []),
      ...(isPC ? [['Inhalt aus Form herausnehmen', 'obj.ungroup']] : []),
      ...(hasSubs ? [['Kombination aufheben', 'obj.break', 'Strg+K']] : []), '-',
      ['Ausschneiden', 'edit.cut', 'Strg+X'], ['Kopieren', 'edit.copy', 'Strg+C'], ['Löschen', 'edit.del', 'Entf'], '-',
      { sub: 'Anordnung', items: [['Nach vorn auf der Seite', 'ord.pfront', 'Strg+Pos1'], ['Nach hinten auf der Seite', 'ord.pback', 'Strg+Ende'], '-',
        ['Nach vorn auf der Ebene', 'ord.front', 'Umschalt+Bild↑'], ['Nach hinten auf der Ebene', 'ord.back', 'Umschalt+Bild↓'], ['Eins nach vorn', 'ord.fwd', 'Strg+Bild↑'], ['Eins nach hinten', 'ord.bwd', 'Strg+Bild↓'], '-',
        ['Vor…', 'ord.before'], ['Hinter…', 'ord.after'], '-', ['Reihenfolge umkehren', 'ord.rev', '', { dis: () => sel.length < 2 }]] }, '-',
      ['Ausblenden', 'obj.hide'], ['Sperren', 'obj.lock'], '-',
      ['In Form einfügen…', 'pc.pick'], '-',
      ['Eigenschaften', 'win.props', 'Alt+Eingabe']] : [['Einfügen', 'edit.paste', 'Strg+V'], ['Alles auswählen', 'edit.all', 'Strg+A'], '-', ['Ganze Seite', 'view.page']];
    const pop = buildMenuPop(items); pop.style.cssText = `position:fixed;left:${e.clientX}px;top:${e.clientY}px`; pop.classList.add('ctx'); document.body.append(pop);
  });

  /* ---------- Symbolleiste ---------- */
  function tbtn(icon, title, act, extra) { const b = h('button', { class: 'tbn', title, onclick: () => run(act), html: ic(icon) }); if (extra) extra(b); return b; }
  function buildToolbar() {
    const bar = $('#toolbar');
    const sep = () => h('span', { class: 'tsep' });
    const zoomSel = h('select', { id: 'zoomsel', class: 'zoomsel', title: 'Zoom', onchange: e => { const v = e.target.value; if (v === 'page') SD.fitPage(), SD.refresh(); else if (v === 'all') SD.zoomAll(); else SD.setZoomPct(+v); } });
    [25, 50, 75, 100, 122, 150, 200, 300, 400, 800].forEach(p => zoomSel.append(h('option', { value: p }, p + '%')));
    zoomSel.append(h('option', { value: 'page' }, 'Ganze Seite'), h('option', { value: 'all' }, 'Alle Objekte'));
    const snapBtn = h('button', { class: 'tbn wide', title: 'Fangen', onclick: e => { e.stopPropagation(); snapMenu(snapBtn); } }, 'Ausrichten an ▾');
    bar.append(
      tbtn('new', 'Neu (Strg+N)', 'file.new'), tbtn('open', 'Öffnen (Strg+O)', 'file.open'), tbtn('save', 'Speichern (Strg+S)', 'file.save'), tbtn('print', 'Drucken (Strg+P)', 'file.print'), sep(),
      tbtn('cut', 'Ausschneiden', 'edit.cut'), tbtn('copy', 'Kopieren', 'edit.copy'), tbtn('paste', 'Einfügen', 'edit.paste'), sep(),
      tbtn('undo', 'Rückgängig (Strg+Z)', 'edit.undo'), tbtn('redo', 'Wiederholen (Strg+Umschalt+Z)', 'edit.redo'), sep(),
      tbtn('import', 'Importieren (Strg+I)', 'file.import'), tbtn('export', 'Exportieren (Strg+E)', 'file.export'), tbtn('pdf', 'Als PDF exportieren', 'file.pdf'), sep(),
      zoomSel, tbtn('fit', 'Ganze Seite (Umschalt+F4)', 'view.page'), sep(),
      tbtn('rulers', 'Lineale ein/aus', 'view.rulers', b => b.id = 'btnRulers'), tbtn('grid', 'Raster ein/aus', 'view.grid', b => b.id = 'btnGrid'), sep(),
      snapBtn, sep(), tbtn('gear', 'Optionen', 'tools.options'));
  }
  function snapMenu(anchor) {
    closeMenus();
    const r = anchor.getBoundingClientRect();
    const pop = buildMenuPop([['Raster', 'snap.grid', '', chk(() => S.snap.grid)], ['Objekte', 'snap.obj', '', chk(() => S.snap.obj)], ['Seitenränder und -mitte', 'snap.page', '', chk(() => S.snap.page)]]);
    pop.style.cssText = `position:fixed;left:${r.left}px;top:${r.bottom}px`; document.body.append(pop);
  }

  /* ---------- Werkzeugkasten ---------- */
  const GROUPS = [
    { id: 'sel', tools: [['select', 'Auswahl', ''], ['freeselect', 'Freihandauswahl', ''], ['freetransform', 'Freie Änderung', '']] },
    { id: 'node', tools: [['node', 'Form', 'F10']] },
    { id: 'crop', tools: [['crop', 'Beschneiden', ''], ['eraser', 'Radierer', 'X']] },
    { id: 'zoom', tools: [['zoom', 'Zoom', 'Z'], ['pan', 'Schwenken', 'H']] },
    { id: 'curve', tools: [['freehand', 'Freihand', 'F5'], ['line2', '2-Punkt-Linie', ''], ['bezier', 'Bézier', ''], ['pen', 'Stift', ''], ['bspline', 'B-Spline', ''], ['polyline', 'Polylinie', ''], ['curve3', '3-Punkt-Kurve', '']] },
    { id: 'shape', tools: [['rect', 'Rechteck', 'F6'], ['ellipse', 'Ellipse', 'F7'], ['polygon', 'Polygon', 'Y'], ['star', 'Stern', ''], ['triangle', 'Dreieck', ''], ['arrow', 'Pfeil', ''], ['heart', 'Herz', '']] },
    { id: 'text', tools: [['text', 'Text', 'F8'], ['table', 'Tabelle', '']] },
    { id: 'dim', tools: [['dim_par', 'Parallele Bemaßung', ''], ['dim_hv', 'Horizontale oder vertikale Bemaßung', ''], ['dim_angle', 'Winkelbemaßung', ''], ['dim_seg', 'Segmentbemaßung', ''], ['callout', '2-Segment-Beschriftungslinie', '']] },
    { id: 'shadow', tools: [['shadow', 'Schatten', ''], ['contour', 'Kontur', '']] },
    { id: 'trans', tools: [['trans', 'Transparenz', '']] },
    { id: 'pipette', tools: [['pipette', 'Pipette', '']] },
    { id: 'fill', tools: [['fill', 'Füllung (Farbeimer)', '']] }
  ];
  GROUPS.forEach(g => g.cur = g.tools[0][0]);
  const toolName = id => { for (const g of GROUPS) for (const t of g.tools) if (t[0] === id) return t; return null; };
  SD.toolName = toolName;
  let flyout = null;
  function closeFly() { if (flyout) { flyout.remove(); flyout = null; } }
  function buildToolbox() {
    const box = $('#toolbox'); box.innerHTML = '';
    GROUPS.forEach(g => {
      const t = toolName(g.cur);
      const b = h('button', { class: 'tool', 'data-g': g.id, title: t[1] + (t[2] ? ' (' + t[2] + ')' : '') });
      b.innerHTML = ic(g.cur, 20) + (g.tools.length > 1 ? '<i class="tri"></i>' : '');
      b.addEventListener('click', e => {
        const tri = e.target.closest('.tri'), r = b.getBoundingClientRect();
        if (tri || (g.tools.length > 1 && e.clientX > r.right - 9 && e.clientY > r.bottom - 9)) { e.stopPropagation(); showFly(g, b); }
        else SD.setTool(g.cur);
      });
      let hold = null;
      b.addEventListener('pointerdown', () => { if (g.tools.length > 1) hold = setTimeout(() => showFly(g, b), 420); });
      b.addEventListener('pointerup', () => clearTimeout(hold)); b.addEventListener('pointerleave', () => clearTimeout(hold));
      b.addEventListener('contextmenu', e => { e.preventDefault(); if (g.tools.length > 1) showFly(g, b); });
      box.append(b);
    });
    updateToolbox();
  }
  function showFly(g, b) {
    closeFly(); closeMenus();
    const r = b.getBoundingClientRect();
    const pop = h('div', { class: 'flyout' });
    g.tools.forEach(t => { pop.append(h('div', { class: 'fitem' + (S.tool === t[0] ? ' on' : ''), onclick: e => { e.stopPropagation(); closeFly(); g.cur = t[0]; SD.setTool(t[0]); } }, h('span', { class: 'fi', html: ic(t[0], 20) }), h('span', { class: 'fl' }, t[1]), h('span', { class: 'fk' }, t[2]))); });
    pop.style.left = (r.right + 2) + 'px'; pop.style.top = r.top + 'px';
    document.body.append(pop); flyout = pop;
  }
  document.addEventListener('click', closeFly);
  function updateToolbox() {
    GROUPS.forEach(g => { if (g.tools.some(t => t[0] === S.tool)) g.cur = S.tool; });
    U.$$('#toolbox .tool').forEach(b => {
      const g = GROUPS.find(x => x.id === b.dataset.g), t = toolName(g.cur);
      b.classList.toggle('on', g.tools.some(x => x[0] === S.tool));
      b.innerHTML = ic(g.cur, 20) + (g.tools.length > 1 ? '<i class="tri"></i>' : '');
      b.title = t[1] + (t[2] ? ' (' + t[2] + ')' : '');
    });
  }
  SD.on('tool', updateToolbox);

  /* ---------- Dokument-Reiter ---------- */
  function buildTabs() {
    const bar = $('#doctabs'); bar.innerHTML = '';
    bar.append(h('button', { class: 'home', title: 'Neues Dokument', onclick: () => run('file.new'), html: '<svg viewBox="0 0 20 20" width="18" height="18"><path d="M3 10l7-6 7 6v7h-4v-5H7v5H3z" fill="#444"/></svg>' }));
    S.docs.forEach((D, i) => {
      const t = h('div', { class: 'dtab' + (i === S.ai ? ' on' : ''), onclick: () => SD.setActive(i) }, (D.file || D.doc.name) + (D.dirty ? '*' : ''), h('button', { class: 'dx', title: 'Schließen', onclick: e => { e.stopPropagation(); closeDocConfirm(i); }, html: '×' }));
      bar.append(t);
    });
    bar.append(h('button', { class: 'plus', title: 'Neues Dokument', onclick: () => run('file.new'), html: '+' }));
  }
  /* Ungespeichert: Abbrechen / Schließen ohne Speichern / Speichern unter… */
  SD.askUnsaved = function (i, onDone) {
    const D = S.docs[i];
    SD.dialog({
      title: 'SyZDraw', width: 380,
      body: h('p', { style: 'margin:14px 6px' }, `Änderungen in ${(D.file || D.doc.name || 'Unbenannt').replace(/\.(sdr|txt)$/i, '')} speichern?`),
      buttons: [
        { label: 'Ja', primary: true, onclick: () => { (async () => { const k = S.docs.indexOf(D); if (k < 0) return; SD.setActive(k); try { await SD.IO.save(false); } catch (e) { console.error(e); } if (!D.dirty) onDone(); })(); } },
        { label: 'Nein', onclick: () => { onDone(); } },
        { label: 'Abbrechen' }
      ]
    });
  };
  function closeDocConfirm(i) {
    const D = S.docs[i];
    if (!D.dirty) { SD.closeDoc(i); return; }
    SD.askUnsaved(i, () => { const k = S.docs.indexOf(D); if (k >= 0) SD.closeDoc(k); });
  }
  /* Programm beenden: jedes ungespeicherte Dokument der Reihe nach fragen */
  SD.confirmAppClose = function (onAllDone) {
    const list = S.docs.filter(d => d.dirty);
    const next = () => {
      const D = list.shift(); if (!D) return onAllDone();
      const i = S.docs.indexOf(D); if (i < 0 || !D.dirty) return next();
      SD.setActive(i); SD.askUnsaved(i, next, 'Programm beenden');
    };
    next();
  };
  SD.on('docs', buildTabs); SD.on('dirty', buildTabs);

  /* ---------- Farbpalette ---------- */
  const hx = h6 => [parseInt(h6.slice(0, 2), 16), parseInt(h6.slice(2, 4), 16), parseInt(h6.slice(4, 6), 16)];
  const PSETS = {
    std: ['Standard', ['E4002B', 'F04E1B', 'F58220', 'FDB913', 'D4A017', 'FFE600', 'B5D334', '7AC143', '2E9F3F', '00A76D', '0B6B3A', '00B2A9', '00AEEF', '5BC0EB', '0072CE', '1C3F94', '14235E', '3F2B96', '7B2D8E', 'A05EB5', 'E6007E', 'FF5CA8', 'F7A8C4', 'C77B8B', '7A1230', '9B1B1E', '7A4A21', 'B5651D', 'A67B5B', 'E3CBA8', '6B7A23', 'A3A06A', '8C6A2F', 'B8E6D0', 'C9B8E8', 'FFCBA4']],
    pastell: ['Pastell', ['FFB3BA', 'FFCBA4', 'FFDFBA', 'FFF3B0', 'E6F2B0', 'BAFFC9', 'B0EBD8', 'BAE1FF', 'B3C7FF', 'D0B8FF', 'F0B8F0', 'FFB8DC', 'F2D0D0', 'D9C7B0', 'C7D9C7', 'C7D5E0']],
    erde: ['Erdtöne', ['3B2A1E', '5C4033', '7A4A21', '8C6A2F', 'A0522D', 'B5651D', 'C68E5A', 'D2B48C', 'E3CBA8', 'F0E2C8', '556B2F', '6B7A23', '8A9A5B', 'A3A06A', '4E5B4A', '7A5C58', '9B6B6B', 'B08D7B']],
    grau: ['Graustufen', []],
    pantone: ['PANTONE (alle)', []]
  };
  S.palSet = S.palSet || 'std'; S.palMode = S.palMode || 'cmyk';
  S.palEdit = S.palEdit || {};
  try { const sv = JSON.parse(localStorage.getItem('sd.palEdit') || 'null'); if (sv) S.palEdit = sv; } catch (e) { }
  /* gespeicherte Paletten: alte Mischtöne für Gelb/Cyan/Magenta durch reines Y/C/M ersetzen */
  (function migratePure() {
    const MAP = [['FFE600', [0, 0, 100, 0]], ['00AEEF', [100, 0, 0, 0]], ['E6007E', [0, 100, 0, 0]]];
    let ch = false;
    Object.keys(S.palEdit).forEach(k => {
      const list = S.palEdit[k]; if (!Array.isArray(list)) return;
      list.forEach((c, i) => MAP.forEach(([h6, pure]) => {
        const rgb = hx(h6); let match = false;
        if (c && c.m === 'cmyk') { const o = U.rgbToCmyk(...rgb); match = c.v.every((x, j) => Math.abs(x - o[j]) < 1.5); }
        else if (c && c.m === 'rgb') match = c.v.every((x, j) => Math.abs(x - rgb[j]) < 2);
        if (match) { list[i] = c.m === 'rgb' ? U.toMode(U.cmyk(...pure), 'rgb') : U.cmyk(...pure); ch = true; }
      }));
    });
    Object.keys(S.palEdit).forEach(k => {      // Tiefschwarz in gespeicherte Paletten einfügen
      const list = S.palEdit[k]; if (!Array.isArray(list)) return;
      const rich = k.endsWith('/rgb') ? U.toMode(U.cmyk(95, 95, 45, 95), 'rgb') : U.cmyk(95, 95, 45, 95);
      if (!list.some(c => c && c.m === rich.m && c.v.every((x, j) => Math.abs(x - rich.v[j]) < 1.5))) { list.unshift(rich); ch = true; }
    });
    if (ch) try { localStorage.setItem('sd.palEdit', JSON.stringify(S.palEdit)); } catch (e) { }
  })();
  function paletteColors() {
    const arr = [], m = S.palMode;
    if (S.palSet === 'pantone' && SD.PANTONE) return SD.PANTONE.map(p => { const c = m === 'rgb' ? U.rgb(p[5], p[6], p[7]) : U.cmyk(p[1], p[2], p[3], p[4]); c.name = p[0]; return c; });
    if (S.palEdit[S.palSet + '/' + m]) return U.clone(S.palEdit[S.palSet + '/' + m]);
    const mk = rgb => m === 'rgb' ? U.rgb(...rgb) : U.cmyk(...U.rgbToCmyk(...rgb));
    arr.push(m === 'rgb' ? U.toMode(U.cmyk(95, 95, 45, 95), 'rgb') : U.cmyk(95, 95, 45, 95));   // Tiefschwarz ganz oben
    for (let k = 100; k >= 0; k -= (S.palSet === 'grau' ? 4 : 10)) arr.push(U.cmyk(0, 0, 0, k));
    const PURE = { 'FFE600': [0, 0, 100, 0], '00AEEF': [100, 0, 0, 0], 'E6007E': [0, 100, 0, 0] };   // reines Y, C, M
    PSETS[S.palSet][1].forEach(c => arr.push(PURE[c] ? (m === 'rgb' ? U.toMode(U.cmyk(...PURE[c]), 'rgb') : U.cmyk(...PURE[c])) : mk(hx(c))));
    if (m === 'rgb') return arr.map(c => c.m === 'rgb' ? c : U.toMode(c, 'rgb'));
    return arr;
  }
  let PAL = SD.PAL = paletteColors();
  SD.A['pal.set'] = k => { S.palSet = k; buildPalette(); };
  SD.A['pal.edit'] = function () {
    const key = S.palSet + '/' + S.palMode; let list = U.clone(SD.PAL), sel = -1;
    const grid = h('div', { class: 'pe-grid' });
    const draw = () => {
      grid.innerHTML = '';
      list.forEach((c, i) => {
        const sw = h('div', { class: 'sw pe' + (i === sel ? ' on' : ''), style: `background:${U.css(c)}`, title: U.colLabel(c) + ' (Doppelklick: ändern)' });
        sw.addEventListener('click', () => { sel = i; draw(); });
        sw.addEventListener('dblclick', () => SD.pickColor(c, 'Palettenfarbe ändern', nc => { if (nc) { list[i] = nc; draw(); } }));
        grid.append(sw);
      });
    };
    const btn = (t, f) => h('button', { onclick: f }, t);
    const bar = h('div', { class: 'pe-bar' },
      btn('Farbe hinzufügen…', () => SD.pickColor(U.cmyk(0, 0, 0, 50), 'Farbe zur Palette hinzufügen', nc => { if (nc) { list.push(S.palMode === 'rgb' ? U.toMode(nc, 'rgb') : U.toMode(nc, 'cmyk')); sel = list.length - 1; draw(); } })),
      btn('Farbe ändern…', () => { if (sel < 0) return SD.toast('Erst eine Farbe anklicken.'); SD.pickColor(list[sel], 'Palettenfarbe ändern', nc => { if (nc) { list[sel] = nc; draw(); } }); }),
      btn('Farbe entfernen', () => { if (sel < 0) return SD.toast('Erst eine Farbe anklicken.'); list.splice(sel, 1); sel = -1; draw(); }),
      btn('Nach vorn', () => { if (sel > 0) { const c = list.splice(sel, 1)[0]; list.splice(sel - 1, 0, c); sel--; draw(); } }),
      btn('Nach hinten', () => { if (sel >= 0 && sel < list.length - 1) { const c = list.splice(sel, 1)[0]; list.splice(sel + 1, 0, c); sel++; draw(); } }),
      btn('Zurücksetzen', () => { delete S.palEdit[key]; const o = S.palEdit; list = (() => { const keep = S.palEdit; S.palEdit = {}; const r = paletteColors(); S.palEdit = keep; return r; })(); sel = -1; draw(); }));
    draw();
    SD.dialog({ title: 'Palette bearbeiten – ' + PSETS[S.palSet][0] + ' (' + S.palMode.toUpperCase() + ')', width: 560, body: [bar, grid, h('div', { class: 'pe-hint' }, 'Farbe anklicken zum Auswählen, Doppelklick zum Ändern.')],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { S.palEdit[key] = list; try { localStorage.setItem('sd.palEdit', JSON.stringify(S.palEdit)); } catch (e) { } buildPalette(); } }] });
  };

  SD.A['pal.pantone'] = function () {
    const P = SD.PANTONE || [], m = S.palMode;
    const col = p => { const c = m === 'rgb' ? U.rgb(p[5], p[6], p[7]) : U.cmyk(p[1], p[2], p[3], p[4]); c.name = p[0]; return c; };
    const q = h('input', { type: 'search', placeholder: 'Suchen: Nummer oder Name, z. B. 185 oder Cool Gray', style: 'width:100%;padding:6px 8px;box-sizing:border-box' });
    const info = h('div', { class: 'pe-hint' }, '');
    const grid = h('div', { class: 'pe-grid', style: 'max-height:340px;overflow:auto' });
    const draw = () => {
      const t = q.value.trim().toLowerCase().replace(/^pantone\s*/, ''); grid.innerHTML = '';
      const list = P.filter(p => !t || p[0].toLowerCase().replace('pantone ', '').includes(t));
      list.slice(0, 400).forEach(p => {
        const sw = h('div', { class: 'sw pe', style: `background:rgb(${p[5]},${p[6]},${p[7]})`, title: p[0] + ' – C:' + p[1] + ' M:' + p[2] + ' Y:' + p[3] + ' K:' + p[4] });
        sw.addEventListener('mouseenter', () => info.textContent = p[0] + '   C ' + p[1] + '  M ' + p[2] + '  Y ' + p[3] + '  K ' + p[4] + '   |   R ' + p[5] + '  G ' + p[6] + '  B ' + p[7]);
        sw.addEventListener('click', () => SD.setFillColor(col(p)));
        sw.addEventListener('contextmenu', e => { e.preventDefault(); SD.setStrokeColor(col(p)); });
        grid.append(sw);
      });
      if (!list.length) grid.append(h('div', { class: 'pe-hint' }, 'Keine Treffer.'));
      else if (list.length > 400) grid.append(h('div', { class: 'pe-hint' }, list.length + ' Treffer – bitte Suche eingrenzen.'));
    };
    q.addEventListener('input', draw); draw();
    SD.dialog({ title: 'PANTONE-Farben', width: 560, body: [q, grid, info, h('div', { class: 'pe-hint' }, 'Linksklick: Füllung, Rechtsklick: Umriss. Werte sind Näherungen (CMYK/RGB), kein Original-Pantone-Fächer.')], buttons: [{ label: 'Schließen', primary: true }] });
  };
  SD.A['pal.mode'] = k => { S.palMode = k; buildPalette(); };
  function palMenu(btn) {
    closeMenus();
    const pop = buildMenuPop([
      ...Object.keys(PSETS).map(k => [PSETS[k][0], 'pal.set', '', { arg: k, radio: true, check: () => S.palSet === k }]), '-',
      ['PANTONE-Farben suchen…', 'pal.pantone'], ['Palette bearbeiten…', 'pal.edit'], '-',
      ['CMYK-Farben', 'pal.mode', '', { arg: 'cmyk', radio: true, check: () => S.palMode === 'cmyk' }],
      ['RGB-Farben', 'pal.mode', '', { arg: 'rgb', radio: true, check: () => S.palMode === 'rgb' }]]);
    const r = btn.getBoundingClientRect(); pop.style.position = 'fixed'; pop.style.top = r.top + 'px'; pop.style.right = (innerWidth - r.left + 4) + 'px'; pop.style.left = 'auto';
    document.body.append(pop);
  }
  function buildPalette() {
    const pal = $('#palette'); pal.innerHTML = ''; PAL = SD.PAL = paletteColors();
    const btn = h('div', { class: 'pal-btn', title: 'Palette wählen / CMYK ↔ RGB umschalten', html: '<svg width="14" height="14" viewBox="0 0 14 14"><rect x="1" y="1" width="5" height="5" fill="#e4002b"/><rect x="8" y="1" width="5" height="5" fill="#0072ce"/><rect x="1" y="8" width="5" height="5" fill="#2e9f3f"/><rect x="8" y="8" width="5" height="5" fill="#fdb913"/></svg><span>▾</span>' });
    btn.addEventListener('click', e => { e.stopPropagation(); palMenu(btn); });
    const inner = h('div', { class: 'pal-in' });
    const none = h('div', { class: 'sw none', title: 'Keine (Linksklick: Füllung, Rechtsklick: Umriss)' });
    none.addEventListener('click', () => SD.setFillColor(null)); none.addEventListener('contextmenu', e => { e.preventDefault(); SD.setStrokeColor(null); });
    inner.append(none);
    PAL.forEach(col => {
      const sw = h('div', { class: 'sw', style: `background:${U.css(col)}`, title: (col.name ? col.name + ' – ' : '') + U.colLabel(col) + ' (Linksklick: Füllung, Rechtsklick: Umriss)' });
      sw.addEventListener('click', () => SD.setFillColor(U.clone(col)));
      sw.addEventListener('contextmenu', e => { e.preventDefault(); SD.setStrokeColor(U.clone(col)); });
      inner.append(sw);
    });
    pal.append(btn, inner);
    if (!pal._w) { pal._w = 1; pal.addEventListener('wheel', e => { e.preventDefault(); const i = pal.querySelector('.pal-in'); if (i) i.scrollTop += e.deltaY; }, { passive: false }); }
  }
  function buildColorBar() {
    const bar = $('#colorbar'); bar.innerHTML = '';
    bar.append(h('span', { class: 'cb-eye', html: ic('pipette', 14), title: 'Pipette', onclick: () => SD.setTool('pipette') }));
    if (!S.recent.length) bar.append(h('span', { class: 'cb-hint' }, 'Zuletzt verwendete Farben erscheinen hier'));
    S.recent.forEach(col => {
      const sw = h('div', { class: 'sw sm', style: `background:${U.css(col)}`, title: U.colLabel(col) });
      sw.addEventListener('click', () => SD.setFillColor(col)); sw.addEventListener('contextmenu', e => { e.preventDefault(); SD.setStrokeColor(col); });
      bar.append(sw);
    });
  }
  SD.on('recent', buildColorBar);

  /* ---------- Seitenleiste ---------- */
  function buildPageBar() {
    const bar = $('#pagebar'); if (!SD.cur()) return; bar.innerHTML = '';
    const doc = SD.doc(), n = doc.pages.length;
    const b = (icon, title, f) => h('button', { class: 'pb', title, onclick: f, html: ic(icon, 14) });
    bar.append(b('plus', 'Seite hinzufügen', () => run('page.addbefore')), b('first', 'Erste Seite', () => gotoPage(0)), b('prev', 'Vorherige Seite', () => gotoPage(doc.cur - 1)),
      h('span', { class: 'pcount' }, `${doc.cur + 1} von ${n}`),
      b('next', 'Nächste Seite', () => gotoPage(doc.cur + 1)), b('last', 'Letzte Seite', () => gotoPage(n - 1)), b('plus', 'Seite hinzufügen', () => run('page.add')));
    doc.pages.forEach((p, i) => {
      const t = h('div', { class: 'ptab' + (i === doc.cur ? ' on' : ''), onclick: () => gotoPage(i), ondblclick: () => run('page.rename') }, p.name);
      t.addEventListener('contextmenu', e => { e.preventDefault(); gotoPage(i); const pop = buildMenuPop([['Seite nach dieser einfügen', 'page.add'], ['Seite vor dieser einfügen', 'page.addbefore'], ['Umbenennen…', 'page.rename'], ['Seite löschen', 'page.del'], ['Seiteneinrichtung…', 'page.setup']]); pop.style.cssText = `position:fixed;left:${Math.min(e.clientX, innerWidth - 250)}px;top:auto;bottom:${innerHeight - e.clientY}px`; pop.classList.add('ctx'); document.body.append(pop); });
      bar.append(t);
    });
  }
  const pageViews = new WeakMap(); /* Ansicht (Zoom/Position) je Seite merken */
  function gotoPage(i) {
    const doc = SD.doc(), D = SD.cur(); const k = U.clamp(i, 0, doc.pages.length - 1); if (k === doc.cur) return;
    pageViews.set(doc.pages[doc.cur], { ox: D.view.ox, oy: D.view.oy, z: D.view.z });
    doc.cur = k; SD.setSel([]);
    const pv = pageViews.get(doc.pages[k]);
    if (pv) { D.view.ox = pv.ox; D.view.oy = pv.oy; D.view.z = pv.z; SD.emit('view'); } else SD.fitPage();
    SD.refresh(); buildPageBar(); SD.emit('doc');
  }
  SD.gotoPage = gotoPage;
  SD.on('doc', buildPageBar); SD.on('dirty', buildPageBar);

  /* ---------- Statuszeile ---------- */
  const HINTS = {
    select: 'Klicken zum Auswählen, Ziehen zum Verschieben. Umschalt+Klick: mehrere. Erneut klicken: Drehen/Skalieren umschalten.',
    node: 'Knoten anklicken und ziehen. Doppelklick auf Linie: Knoten hinzufügen, Doppelklick auf Knoten: löschen.',
    crop: 'Rahmen aufziehen und mit Enter beschneiden.', eraser: 'Ziehen, um Teile ausgewählter Objekte zu radieren.', zoom: 'Klick: vergrößern, Rechtsklick/Umschalt+Klick: verkleinern, Ziehen: Ausschnitt.',
    pan: 'Ziehen, um die Ansicht zu verschieben.', freehand: 'Ziehen zum Zeichnen. Klick-Klick: gerade Linien, Doppelklick beendet.', line2: 'Von Punkt zu Punkt ziehen (Strg: 15°-Schritte).',
    bezier: 'Klicken für Eckpunkt, Klicken und Ziehen für Kurve. Doppelklick/Enter beendet.', pen: 'Klicken für Eckpunkt, Klicken und Ziehen für Kurve. Doppelklick/Enter beendet.', bspline: 'Kontrollpunkte anklicken. Doppelklick/Enter beendet.',
    polyline: 'Punkte anklicken. Doppelklick/Enter beendet.', curve3: 'Linie ziehen, dann Kurvenhöhe festlegen und klicken.', brush: 'Ziehen zum Malen.',
    rect: 'Ziehen zum Zeichnen (Strg: Quadrat, Umschalt: von der Mitte).', ellipse: 'Ziehen zum Zeichnen (Strg: Kreis, Umschalt: von der Mitte).', polygon: 'Ziehen zum Zeichnen (Seitenzahl in der Eigenschaftsleiste).',
    star: 'Ziehen zum Zeichnen.', triangle: 'Ziehen zum Zeichnen.', arrow: 'Ziehen zum Zeichnen.', heart: 'Ziehen zum Zeichnen.',
    text: 'Klicken für künstlerischen Text, Ziehen für Absatztext.', table: 'Ziehen, um eine Tabelle aufzuziehen.', dim_par: 'Zwei Punkte setzen, dann Abstand der Maßlinie klicken.',
    dim_hv: 'Zwei Punkte setzen, dann Abstand der Maßlinie klicken.', dim_angle: 'Scheitel, ersten und zweiten Schenkel, dann Radius klicken.', dim_seg: 'Auf ein Segment klicken, dann Abstand klicken.',
    callout: 'Pfeilspitze, Knick, Textende klicken.', shadow: 'Objekt anklicken und ziehen: Schatten. Vom Objektrand aus ziehen: Schatten geht von dieser Kante weg.', contour: 'Objekt anklicken und nach außen ziehen: Kontur. Die Breite steht in der Eigenschaftsleiste.', trans: 'Objekt anklicken und ziehen: Transparenzverlauf.',
    pipette: 'Farbe aufnehmen, dann auf ein Objekt klicken (Umschalt: Umriss).', fill: 'Objekt anklicken und ziehen: Farbverlauf. Klick: Füllung setzen.', freeselect: 'Ziehen, um Objekte einzukreisen.', freetransform: 'Ziehen zum Drehen.'
  };
  function typeName(o) {
    const n = { rect: 'Rechteck', ellipse: 'Ellipse', polygon: 'Polygon', star: 'Stern', triangle: 'Dreieck', arrow: 'Pfeil', heart: 'Herz' };
    if (o.type === 'shape') return n[o.shape] || 'Form';
    return { path: 'Kurve', text: o.mode === 'paragraph' ? 'Absatztext' : 'Künstlerischer Text', image: 'Bitmap', group: 'Gruppe', table: 'Tabelle', dim: 'Bemaßung' }[o.type] || o.type;
  }
  SD.typeName = typeName;
  function pickStatus(stroke) {
    const sel = SD.selObjs(), o = sel[0];
    const cur = stroke ? (o && o.stroke ? o.stroke.col : S.opts.defaultStroke.col) : (o ? (o.fill ? o.fill.col : null) : S.fillCol);
    SD.pickColor(cur, stroke ? 'Umrissfarbe' : 'Gleichmäßige Füllung', c => {
      if (sel.length) { if (stroke) SD.setStrokeColor(c); else SD.setFillColor(c); }
      else if (stroke) S.opts.defaultStroke.col = c; else { S.opts.defaultFill = c ? { t: 'solid', col: c } : null; if (c) S.fillCol = c; }
      SD.emit('sel');
    }, true);
  }
  function buildStatus() {
    const bar = $('#statusbar'); if (!SD.cur()) return;
    const sel = SD.selObjs(), D = SD.cur();
    let txt, imgInfo = '';
    if (!sel.length) txt = HINTS[S.tool] || '';
    else if (sel.length === 1) {
      const f = M.findObj(SD.page(), sel[0].id), o1 = sel[0];
      if (o1.type === 'image') { const inf = o1.info || { mode: 'RGB', dpi: [72, 72] }; txt = `Bitmap (${inf.mode}) auf ${f ? f.layer.name : 'Ebene 1'}`; imgInfo = `${inf.dpi[0]} x ${inf.dpi[1]} dpi`; }
      else txt = typeName(o1) + ' auf ' + (f ? f.layer.name : 'Ebene 1');
    }
    else txt = sel.length + ' Objekte ausgewählt auf ' + SD.layer().name;
    const o = sel[0];
    const fillCol = o ? (o.fill ? (o.fill.t === 'solid' ? o.fill.col : o.fill.col) : null) : null;
    const strokeCol = o && o.stroke ? o.stroke.col : null;
    bar.innerHTML = '';
    bar.append(h('span', { class: 'st-l' }, txt, imgInfo ? h('span', { style: 'margin-left:36px' }, imgInfo) : ''), h('span', { class: 'st-sp' }), h('span', { class: 'st-xy', id: 'xy' }, ''),
      h('span', { class: 'st-ind', title: 'Füllung – Doppelklick: Farbe wählen', style: 'cursor:pointer', ondblclick: () => pickStatus(false) }, h('i', { class: 'swatch', style: fillCol ? `background:${U.css(fillCol)}` : 'background:#fff url(data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'14\' height=\'14\'><path d=\'M1 13L13 1\' stroke=\'red\'/></svg>)' }), fillCol ? U.colLabel(fillCol) : 'Keine'),
      h('span', { class: 'st-ind', title: 'Umriss – Doppelklick: Umrissstift', style: 'cursor:pointer', ondblclick: () => SD.penDialog() }, h('i', { class: 'swatch pen', style: strokeCol ? `background:${U.css(strokeCol)}` : 'background:#fff' }), strokeCol ? U.colLabel(strokeCol) + ' ' + R.fmt(o.stroke.w) : 'Keine'));
  }
  SD.on('sel', buildStatus); SD.on('tool', buildStatus); SD.on('doc', buildStatus); SD.on('dirty', buildStatus);
  SD.on('cursor', p => {
    const page = SD.page(), e = $('#xy'); if (!e) return;
    e.textContent = `X: ${R.fmt(p[0], false)}  Y: ${R.fmt(page.h - p[1], false)}`;
  });
  SD.on('view', () => { const z = $('#zoomsel'); if (z) { const pct = SD.zoomPct(); let opt = [...z.options].find(o => o.value == pct); if (!opt) { opt = h('option', { value: pct, class: 'tmp' }, pct + '%'); U.$$('option.tmp', z).forEach(x => x.remove()); z.prepend(opt); } z.value = pct; } });

  /* ---------- Aktionen ---------- */
  A['file.new'] = () => {
    const sizeSel = h('select', {}, Object.keys(M.PAPERS).map(k => h('option', { value: k }, `${k} (${M.PAPERS[k][0]} × ${M.PAPERS[k][1]} mm)`)));
    sizeSel.value = 'A4';
    const w = h('input', { type: 'number', value: 210, step: 0.1 }), hh = h('input', { type: 'number', value: 297, step: 0.1 });
    const orient = h('select', {}, h('option', { value: 'p' }, 'Hochformat'), h('option', { value: 'l' }, 'Querformat'));
    const mode = h('select', {}, h('option', { value: 'CMYK' }, 'CMYK (Druck)'), h('option', { value: 'RGB' }, 'RGB (Bildschirm)'));
    const apply = () => { let [a, b] = M.PAPERS[sizeSel.value]; if (orient.value === 'l') [a, b] = [b, a]; w.value = a; hh.value = b; };
    sizeSel.onchange = apply; orient.onchange = apply;
    SD.dialog({ title: 'Neues Dokument', width: 380, body: [row('Seitenformat', sizeSel), row('Breite (mm)', w), row('Höhe (mm)', hh), row('Ausrichtung', orient), row('Farbmodus', mode)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { SD.newDocument({ w: +w.value || 210, h: +hh.value || 297, mode: mode.value }); } }] });
  };
  A['file.open'] = () => SD.IO.open();
  A['file.save'] = () => SD.IO.save(false); A['file.saveas'] = () => SD.IO.save(true);
  A['file.import'] = () => SD.IO.import();
  A['file.close'] = () => closeDocConfirm(S.ai);
  A['file.export'] = (fmt0) => {
    const fmt = h('select', {}, [['png', 'PNG – Bild'], ['jpg', 'JPG – Foto'], ['webp', 'WebP – Bild'], ['svg', 'SVG – Vektorgrafik'], ['pdf', 'PDF – Dokument']].map(a => h('option', { value: a[0] }, a[1])));
    if (typeof fmt0 === 'string') fmt.value = fmt0;
    const dpi = h('select', {}, [72, 96, 150, 300, 600].map(v => h('option', { value: v }, v + ' dpi'))); dpi.value = 300;
    const bg = h('input', { type: 'checkbox', checked: true }), all = h('select', {}, h('option', { value: 'cur' }, 'Aktuelle Seite'), h('option', { value: 'all' }, 'Alle Seiten'));
    const hasSel = SD.selObjs().length > 0;
    const onlySel = h('input', { type: 'checkbox', checked: hasSel, disabled: !hasSel });
    const note = h('div', { class: 'note' }, '');
    const upd = () => { const v = fmt.value; all.disabled = onlySel.checked; dpi.disabled = v === 'svg'; bg.disabled = v === 'jpg' || v === 'pdf'; note.textContent = v === 'pdf' ? 'Hinweis: Formen, Kurven und Text bleiben im PDF Vektoren. Verläufe, Schatten, Transparenzverläufe und Bilder werden mit 300 dpi eingebettet.' : ''; };
    fmt.onchange = upd; onlySel.onchange = upd; upd();
    const D0 = SD.cur(), nameIn = h('input', { type: 'text', value: (D0.file || D0.doc.name || 'Unbenannt').replace(/\.(sdr|txt)$/gi, ''), style: 'width:100%' });
    const MIMES = { png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml', pdf: 'application/pdf' };
    SD.dialog({ title: 'Exportieren', width: 400, body: [row('Dateiname', nameIn), row('Format', fmt), row('Auflösung', dpi), row('Weißer Hintergrund', bg), row(hasSel ? 'Nur Auswahl (' + SD.selObjs().length + ' Objekt' + (SD.selObjs().length > 1 ? 'e' : '') + ')' : 'Nur Auswahl', onlySel), row('Seiten', all), note], buttons: [{ label: 'Abbrechen' }, { label: 'Exportieren…', primary: true, onclick: async () => {
      const f = fmt.value, name = (nameIn.value || 'Unbenannt').trim().replace(/[\\/:*?"<>|]+/g, '-').replace(new RegExp('\\.' + f + '$', 'i'), '') || 'Unbenannt';
      const opts = { dpi: +dpi.value, bg: bg.checked, all: all.value === 'all' && !onlySel.checked, sel: onlySel.checked, name };
      /* Speicherort wählen: der Dialog muss direkt im Klick geöffnet werden (vor jeder Wartezeit) */
      const single = !opts.all || SD.doc().pages.length < 2;
      if (single && window.showSaveFilePicker && !(SD.native && SD.native.save) && !(window.claude && window.claude.use)) {
        try { opts.handle = await window.showSaveFilePicker({ suggestedName: name + '.' + f, types: [{ description: f.toUpperCase(), accept: { [MIMES[f]]: ['.' + f] } }] }); }
        catch (e) { if (e && e.name === 'AbortError') return false; }
      }
      SD.IO.exportDoc(f, opts);
    } }] });
  };
  A['file.pdf'] = () => A['file.export']('pdf');
  A['file.print'] = () => {
    const pages = h('select', {}, h('option', { value: 'all' }, 'Alle Seiten'), h('option', { value: 'cur' }, 'Aktuelle Seite'));
    const paper = h('select', {}, h('option', { value: 'doc' }, 'Seitengröße des Dokuments verwenden'), h('option', { value: 'auto' }, 'Papierformat des Druckers verwenden'));
    const fit = h('input', { type: 'checkbox' });
    const page = SD.page();
    const prev = h('div', { class: 'print-prev', html: R.svgDoc(SD.doc(), page, { bg: true }).replace(/width="[\d.]+mm" height="[\d.]+mm"/, 'width="100%" height="100%"') });
    SD.dialog({ title: 'Drucken', width: 480, body: [prev, row('Seiten', pages), row('Papier', paper), row('An Papier anpassen', fit), h('div', { class: 'note' }, 'Im nächsten Schritt öffnet sich der Systemdialog. Dort wählst du Drucker, Papierformat und weitere Optionen.')], buttons: [{ label: 'Abbrechen' }, { label: 'Drucken…', primary: true, onclick: () => { setTimeout(() => SD.IO.print({ all: pages.value === 'all', paper: paper.value, fit: fit.checked }), 50); } }] });
  };
  A['edit.undo'] = () => SD.undo(); A['edit.redo'] = () => SD.redo();
  A['edit.cut'] = () => SD.cutSel(); A['edit.copy'] = () => SD.copySel(); A['edit.paste'] = () => SD.paste();
  A['edit.dup'] = () => SD.duplicate(); A['edit.del'] = () => SD.deleteSel();
  A['edit.all'] = () => { SD.selectAll(); SD.setTool(S.tool === 'node' ? 'select' : S.tool); };
  A['edit.none'] = () => SD.setSel([]);
  A['view.page'] = () => { SD.fitPage(); SD.refresh(); }; A['view.all'] = () => SD.zoomAll(); A['view.sel'] = () => SD.zoomSel();
  A['view.100'] = () => SD.setZoomPct(100); A['view.in'] = () => SD.zoomAt(1.4); A['view.out'] = () => SD.zoomAt(1 / 1.4);
  A['view.rulers'] = () => { S.rulers = !S.rulers; document.body.classList.toggle('no-rulers', !S.rulers); setTimeout(() => SD.refresh(), 10); };
  A['view.grid'] = () => { S.grid.on = !S.grid.on; SD.refresh(); updToggles(); };
  A['snap.grid'] = () => { S.snap.grid = !S.snap.grid; }; A['snap.obj'] = () => { S.snap.obj = !S.snap.obj; }; A['snap.page'] = () => { S.snap.page = !S.snap.page; };
  function updToggles() { const g = $('#btnGrid'); if (g) g.classList.toggle('on', S.grid.on); const r = $('#btnRulers'); if (r) r.classList.toggle('on', S.rulers); }
  A['page.add'] = () => addPage(1); A['page.addbefore'] = () => addPage(0);
  function addPage(after) {
    const doc = SD.doc(), cur = SD.page(), p = M.newPage('Seite ' + (doc.pages.length + 1), cur.w, cur.h);
    doc.pages.splice(doc.cur + after, 0, p); doc.cur += after; SD.setSel([]); SD.commit('Seite'); SD.fitPage(); SD.refresh(); SD.emit('doc');
  }
  A['page.del'] = () => { const doc = SD.doc(); if (doc.pages.length < 2) { SD.toast('Die letzte Seite kann nicht gelöscht werden.'); return; } doc.pages.splice(doc.cur, 1); doc.cur = Math.min(doc.cur, doc.pages.length - 1); SD.setSel([]); SD.commit('Seite löschen'); SD.fitPage(); SD.refresh(); SD.emit('doc'); };
  A['page.rename'] = () => { const p = SD.page(), inp = h('input', { type: 'text', value: p.name }); SD.dialog({ title: 'Seite umbenennen', body: [row('Name', inp)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { p.name = inp.value || p.name; SD.commit('Seite'); SD.emit('doc'); } }] }); };
  A['page.setup'] = () => {
    const p = SD.page(), sizeSel = h('select', {}, h('option', { value: '' }, 'Benutzerdefiniert'), Object.keys(M.PAPERS).map(k => h('option', { value: k }, k)));
    const w = h('input', { type: 'number', value: p.w, step: 0.1 }), hh = h('input', { type: 'number', value: p.h, step: 0.1 });
    const orient = h('select', {}, h('option', { value: 'p' }, 'Hochformat'), h('option', { value: 'l' }, 'Querformat')); orient.value = p.w > p.h ? 'l' : 'p';
    const all = h('input', { type: 'checkbox' });
    sizeSel.value = Object.keys(M.PAPERS).find(k => { const [a, b] = M.PAPERS[k]; return (a === p.w && b === p.h) || (a === p.h && b === p.w); }) || '';
    const apply = () => { if (!sizeSel.value) return; let [a, b] = M.PAPERS[sizeSel.value]; if (orient.value === 'l') [a, b] = [b, a]; w.value = a; hh.value = b; };
    sizeSel.onchange = apply; orient.onchange = () => { if (sizeSel.value) apply(); else { const t = w.value; w.value = hh.value; hh.value = t; } };
    SD.dialog({ title: 'Seiteneinrichtung', width: 380, body: [row('Seitenformat', sizeSel), row('Breite (mm)', w), row('Höhe (mm)', hh), row('Ausrichtung', orient), row('Für alle Seiten übernehmen', all)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { const doc = SD.doc(); (all.checked ? doc.pages : [p]).forEach(q => { q.w = +w.value || q.w; q.h = +hh.value || q.h; }); SD.commit('Seite einrichten'); SD.fitPage(); SD.refresh(); } }] });
  };
  A['ord.front'] = () => SD.arrange('front'); A['ord.back'] = () => SD.arrange('back'); A['ord.fwd'] = () => SD.arrange('fwd'); A['ord.bwd'] = () => SD.arrange('bwd');
  A['bool.subfront'] = () => SD.boolean('subfront'); A['bool.union'] = () => SD.boolean('union'); A['bool.subtract'] = () => SD.boolean('subtract'); A['bool.intersect'] = () => SD.boolean('intersect');
  A['obj.group'] = () => SD.group(); A['obj.ungroup'] = () => SD.ungroup(); A['obj.combine'] = () => SD.combine(); A['obj.break'] = () => SD.breakApart();
  A['obj.curves'] = () => SD.toCurves(); A['obj.fliph'] = () => SD.flipSel(true); A['obj.flipv'] = () => SD.flipSel(false); A['obj.center'] = () => SD.centerOnPage();
  A['fx.shadow'] = () => SD.setStyle(o => { o.shadow = { on: true, dx: 2, dy: 2, blur: 3, col: U.BLACK, op: 0.6 }; }, 'Schatten');
  A['fx.shadowoff'] = () => SD.setStyle(o => { o.shadow = null; }, 'Schatten entfernen');
  A['fx.trans'] = () => SD.setStyle(o => { o.opacity = 0.5; }, 'Transparenz'); A['fx.transoff'] = () => SD.setStyle(o => { o.opacity = 1; o.trans = null; }, 'Transparenz');
  A['fx.grad'] = () => SD.setStyle(o => { if (o.type === 'dim' || o.type === 'image') return; const c = o.fill && o.fill.col || S.fillCol; o.fill = { t: 'linear', col: c, c2: U.WHITE, angle: 90 }; }, 'Farbverlauf');
  A['fx.nofill'] = () => SD.setStyle(o => { o.fill = null; }, 'Füllung entfernen');
  A['bmp.convert'] = () => {
    const sel = SD.selObjs(); if (!sel.length) { SD.toast('Zuerst ein Objekt auswählen.'); return; }
    const doc = SD.doc(), page = SD.page();
    const dpi = h('input', { type: 'text', value: '300', list: 'dpiList', style: 'width:90px' }), dl = h('datalist', { id: 'dpiList' }, [72, 96, 150, 200, 300, 500, 600, 1200].map(v => h('option', { value: v })));
    const mode = h('select', {}, [['rgb', 'RGB-Farbe (24 Bit)'], ['cmyk', 'CMYK-Farbe (32 Bit)'], ['gray', 'Graustufen (8 Bit)'], ['bw', 'Schwarzweiß (1 Bit)']].map(a => h('option', { value: a[0], selected: a[0] === (doc.colorMode === 'CMYK' ? 'cmyk' : 'rgb') }, a[1])));
    const dith = h('input', { type: 'checkbox' }), over = h('input', { type: 'checkbox' }), aa = h('input', { type: 'checkbox', checked: true }), tr = h('input', { type: 'checkbox', checked: true });
    const lab = (el, t, id) => h('label', { style: 'display:flex;align-items:center;gap:6px' }, el, t);
    const size = h('div', { class: 'pu' }, '');
    const bpp = () => ({ rgb: 3, cmyk: 4, gray: 1, bw: 1 / 8 })[mode.value];
    const upd = () => {
      dith.disabled = mode.value !== 'bw'; if (dith.disabled) dith.checked = false; over.disabled = mode.value !== 'cmyk'; if (over.disabled) over.checked = false;
      const d = Math.max(1, +String(dpi.value).replace(',', '.') || 300), s = d / 25.4; let tot = 0;
      sel.forEach(o => { const bb = M.aabb(o); tot += Math.max(1, Math.round((bb[2] - bb[0]) * s)) * Math.max(1, Math.round((bb[3] - bb[1]) * s)) * bpp(); });
      size.textContent = 'Unkomprimierte Dateigröße: ' + (tot / 1048576).toFixed(2).replace('.', ',') + ' MB';
    };
    [dpi, mode].forEach(e => { e.addEventListener('input', upd); e.addEventListener('change', upd); });
    const grp = (t, ...c) => h('fieldset', { style: 'border:1px solid #bbb;border-radius:3px;margin:4px 0;padding:8px 10px;display:flex;flex-direction:column;gap:6px' }, h('legend', { style: 'padding:0 4px' }, t), ...c);
    const body = h('div', {}, dl, row('Auflösung:', h('span', { style: 'display:flex;gap:6px;align-items:center' }, dpi, 'dpi')),
      grp('Farbe', row('Farbmodus:', mode), lab(dith, 'Gerastert'), lab(over, 'Schwarz immer überdrucken')),
      grp('Optionen', lab(aa, 'Anti-Alias'), lab(tr, 'Transparenter Hintergrund')), size);
    upd();
    SD.dialog({ title: 'In Bitmap konvertieren', width: 420, body, buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: async () => {
      const d = Math.min(1200, Math.max(10, +String(dpi.value).replace(',', '.') || 300)), md = mode.value;
      for (const o of sel) {
        const bb = M.aabb(o); if ((bb[2] - bb[0]) * (bb[3] - bb[1]) * (d / 25.4) ** 2 > 6e7) { SD.toast('Auflösung zu hoch für diese Größe.'); return; }
        const r = await SD.B.rasterize(doc, o, d, { aa: aa.checked, transparent: tr.checked }); if (!r) continue;
        let url = r.url;
        if (md !== 'rgb' || !aa.checked) {
          const im = await new Promise(rs => { const i = new Image(); i.onload = () => rs(i); i.src = url; });
          const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0);
          const dt = c.getImageData(0, 0, cv.width, cv.height), px = dt.data, W = cv.width, H = cv.height;
          if (md === 'cmyk') { const cache = new Map(); for (let i = 0; i < px.length; i += 4) { const key = (px[i] << 16) | (px[i + 1] << 8) | px[i + 2]; let v = cache.get(key); if (!v) { v = U.cmykToRgb(...U.rgbToCmyk(px[i], px[i + 1], px[i + 2])); cache.set(key, v); } px[i] = v[0]; px[i + 1] = v[1]; px[i + 2] = v[2]; } }
          else if (md === 'gray') { for (let i = 0; i < px.length; i += 4) { const g = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]); px[i] = px[i + 1] = px[i + 2] = g; } }
          else if (md === 'bw') {
            const g = new Float32Array(W * H); for (let i = 0; i < W * H; i++) g[i] = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2];
            if (dith.checked) { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, old = g[i], nv = old < 128 ? 0 : 255, er = old - nv; g[i] = nv; if (x + 1 < W) g[i + 1] += er * 7 / 16; if (y + 1 < H) { if (x > 0) g[i + W - 1] += er * 3 / 16; g[i + W] += er * 5 / 16; if (x + 1 < W) g[i + W + 1] += er / 16; } } }
            for (let i = 0; i < W * H; i++) { const v = g[i] < 128 ? 0 : 255; px[i * 4] = px[i * 4 + 1] = px[i * 4 + 2] = v; }
          }
          if (!aa.checked) for (let i = 3; i < px.length; i += 4) px[i] = px[i] >= 128 ? 255 : 0;
          c.putImageData(dt, 0, 0); url = cv.toDataURL('image/png');
        }
        const id = 'a' + U.uid(); doc.assets[id] = url;
        const b = r.box, img = M.baseObj('image', { asset: id, w: b[2] - b[0], h: b[3] - b[1], cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2 }); img.stroke = null;
        img.info = { mode: { rgb: 'RGB', cmyk: 'CMYK', gray: 'Graustufen', bw: 'Schwarzweiß' }[md], dpi: [Math.round(d), Math.round(d)], overprintBlack: over.checked };
        const f = M.findObj(page, o.id); f.list.splice(f.i, 1, img); SD.cur().sel = SD.cur().sel.map(i => i === o.id ? img.id : i);
      }
      SD.commit('In Bitmap konvertieren');
    } }] });
  };
  const textObjs = () => SD.selObjs().filter(o => o.type === 'text');
  const setText = (fn, l) => { const t = textObjs(); if (!t.length) { SD.toast('Zuerst einen Text auswählen.'); return; } t.forEach(o => { fn(o); R.syncText(o); }); SD.commit(l || 'Text'); };
  A['text.edit'] = () => { const t = textObjs()[0]; if (t) SD.editText(t); else SD.toast('Zuerst einen Text auswählen.'); };
  A['text.bold'] = () => setText(o => o.bold = !o.bold); A['text.italic'] = () => setText(o => o.italic = !o.italic); A['text.underline'] = () => setText(o => o.underline = !o.underline);
  A['text.left'] = () => setText(o => o.align = 'left'); A['text.center'] = () => setText(o => o.align = 'center'); A['text.right'] = () => setText(o => o.align = 'right');
  A['text.mode'] = () => setText(o => { if (o.mode === 'artistic') { o.mode = 'paragraph'; o.w = Math.max(o.w, 40); } else o.mode = 'artistic'; });
  A['tbl.create'] = () => { SD.setTool('table'); SD.toast('Tabelle mit gedrückter Maustaste aufziehen. Zeilen und Spalten stehen in der Eigenschaftsleiste.'); };
  ['rowAbove', 'rowBelow', 'colLeft', 'colRight', 'delRow', 'delCol'].forEach(k => A['tbl.' + k] = () => SD.tableOp(k));
  A['mode.cmyk'] = () => { SD.doc().colorMode = 'CMYK'; SD.commit('Farbmodus'); buildPalette(); }; A['mode.rgb'] = () => { SD.doc().colorMode = 'RGB'; SD.commit('Farbmodus'); buildPalette(); };
  ['mm', 'cm', 'in', 'px', 'pt'].forEach(u => A['unit.' + u] = () => { SD.cur().units = u; SD.refresh(); SD.emit('sel'); });
  A['tools.options'] = () => {
    const nud = h('input', { type: 'number', value: R.toU(S.nudge), step: 0.1 }), grid = h('input', { type: 'number', value: R.toU(S.grid.size), step: 1 }), dx = h('input', { type: 'number', value: R.toU(S.dupOff[0]) }), dy = h('input', { type: 'number', value: R.toU(S.dupOff[1]) });
    SD.dialog({ title: 'Optionen (Einheit: ' + R.UNITS[R.unit()].l + ')', width: 360, body: [row('Schrittweite (Pfeiltasten)', nud), row('Rasterabstand', grid), row('Duplizieren: Versatz X', dx), row('Duplizieren: Versatz Y', dy)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { S.nudge = R.fromU(+nud.value) || 0.1; S.grid.size = Math.max(0.5, R.fromU(+grid.value) || 10); S.dupOff = [R.fromU(+dx.value), R.fromU(+dy.value)]; SD.refresh(); } }] });
  };
  A['help.about'] = () => SD.dialog({ title: 'Über SyZDraw', width: 380, body: [h('div', { class: 'about' }, h('img', { src: 'assets/icon-128.png', width: 96 }), h('h2', {}, 'SyZDraw'), h('p', {}, 'Eigenes Vektor-Grafikprogramm. Dateiformat: .sdr'), h('p', { class: 'note' }, 'Version 0.1 – erste Testversion'))], buttons: [{ label: 'OK', primary: true }] });
  A['help.keys'] = () => {
    const rows = [['Strg+N / O / S', 'Neu / Öffnen / Speichern'], ['Strg+E / I / P', 'Exportieren / Importieren / Drucken'], ['Strg+Z / Strg+Umschalt+Z', 'Rückgängig / Wiederholen'], ['Strg+C / X / V / D', 'Kopieren / Ausschneiden / Einfügen / Duplizieren'],
      ['Strg+G / U', 'Gruppieren / Gruppierung aufheben'], ['Strg+L / K / Q', 'Kombinieren / Auflösen / In Kurven'], ['Strg+Umschalt+A', 'Ausrichten und verteilen'], ['Alt+F7 bis F10', 'Transformation (Position, Drehen, Skalieren, Größe)'],
      ['L R T B E C P', 'Links, rechts, oben, unten, horizontal mittig, vertikal mittig, auf Seitenmitte'], ['F4 / Umschalt+F4 / Umschalt+F2', 'Alle Objekte / ganze Seite / Auswahl'],
      ['F5 / F6 / F7 / F8 / F10', 'Freihand / Rechteck / Ellipse / Text / Form'], ['Z / H / X / Y', 'Zoom / Schwenken / Radierer / Polygon'], ['Leertaste', 'Zwischen Auswahl und letztem Werkzeug wechseln'],
      ['Pfeiltasten', 'Auswahl verschieben (Umschalt: größere Schritte)'], ['Bild auf / ab', 'Vorherige / nächste Seite'], ['Strg+Bild auf/ab, Umschalt+Bild auf/ab', 'Anordnen: eine Ebene / ganz nach vorn bzw. hinten']];
    SD.dialog({ title: 'Tastenkürzel', width: 560, body: [h('table', { class: 'keys' }, rows.map(r => h('tr', {}, h('td', {}, r[0]), h('td', {}, r[1]))))], buttons: [{ label: 'OK', primary: true }] });
  };

  /* ---------- Tastatur ---------- */
  const KEYS = {
    'ctrl+n': 'file.new', 'ctrl+o': 'file.open', 'ctrl+s': 'file.save', 'ctrl+shift+s': 'file.saveas', 'ctrl+i': 'file.import', 'ctrl+e': 'file.export', 'ctrl+p': 'file.print', 'ctrl+f4': 'file.close',
    'ctrl+z': 'edit.undo', 'ctrl+shift+z': 'edit.redo', 'ctrl+y': 'edit.redo', 'ctrl+x': 'edit.cut', 'ctrl+c': 'edit.copy', 'ctrl+v': 'edit.paste', 'ctrl+d': 'edit.dup', 'delete': 'edit.del', 'ctrl+a': 'edit.all',
    'ctrl+g': 'obj.group', 'ctrl+u': 'obj.ungroup', 'ctrl+l': 'obj.combine', 'ctrl+k': 'obj.break', 'ctrl+q': 'obj.curves',
    'ctrl+shift+a': 'win.align', 'alt+enter': 'win.props', 'alt+f7': 'win.pos', 'alt+f8': 'win.rot', 'alt+f9': 'win.scale', 'alt+f10': 'win.size',
    'f4': 'view.all', 'shift+f4': 'view.page', 'shift+f2': 'view.sel', 'shift+pageup': 'ord.front', 'shift+pagedown': 'ord.back', 'ctrl+pageup': 'ord.fwd', 'ctrl+pagedown': 'ord.bwd',
    'f2': 'tool.zoom', 'f3': 'view.out', 'f5': 'tool.freehand', 'f6': 'tool.rect', 'f7': 'tool.ellipse', 'f8': 'tool.text', 'f10': 'tool.node', 'z': 'tool.zoom', 'h': 'tool.pan', 'x': 'tool.eraser', 'y': 'tool.polygon',
    'l': 'al.l', 'r': 'al.r', 't': 'al.t', 'b': 'al.b', 'c': 'al.ch', 'e': 'al.cv', 'p': 'obj.center', '+': 'view.in', '=': 'view.in', '-': 'view.out', 'pageup': 'pg.prev', 'pagedown': 'pg.next'
  };
  SD.KEYS = KEYS;
  ['zoom', 'freehand', 'rect', 'ellipse', 'text', 'node', 'pan', 'eraser', 'polygon', 'select'].forEach(t => A['tool.' + t] = () => SD.setTool(t));
  ['l', 'r', 't', 'b', 'ch', 'cv'].forEach(k => A['al.' + k] = () => { const n = SD.selObjs().length; if (n) SD.align(k, n === 1 ? 'edge' : 'sel'); });
  A['pg.prev'] = () => gotoPage(SD.doc().cur - 1); A['pg.next'] = () => gotoPage(SD.doc().cur + 1);
  document.addEventListener('keydown', e => {
    const tag = e.target.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (document.querySelector('.modal-back')) return;
    const ctrl = e.ctrlKey || e.metaKey, k = e.key;
    const t = T[S.tool]; if (t && t.key && t.key(e)) { e.preventDefault(); return; }
    if (!SD.cur()) return;
    if (k === 'Escape') { if (SD.selObjs().length) SD.setSel([]); else if (S.tool !== 'select') SD.setTool('select'); closeMenus(); return; }
    if (k === ' ') { e.preventDefault(); if (S.tool === 'select') { if (S.prevTool && S.prevTool !== 'select') SD.setTool(S.prevTool); } else { S.prevTool = S.tool; SD.setTool('select'); } return; }
    if (k.startsWith('Arrow')) {
      const sel = SD.selObjs(); if (!sel.length || S.tool === 'node') return; e.preventDefault();
      const st = S.nudge * (e.shiftKey ? 10 : ctrl ? 0.2 : 1), d = { ArrowLeft: [-st, 0], ArrowRight: [st, 0], ArrowUp: [0, -st], ArrowDown: [0, st] }[k];
      sel.forEach(o => M.translate(o, d[0], d[1])); SD.commit('Verschieben'); return;
    }
    const name = (ctrl ? 'ctrl+' : '') + (e.altKey ? 'alt+' : '') + (e.shiftKey && (ctrl || e.altKey || k.length > 1) ? 'shift+' : '') + (k.length > 1 ? k.toLowerCase() : k.toLowerCase());
    const act = KEYS[name];
    if (act) { e.preventDefault(); run(act); }
  });
  window.addEventListener('beforeunload', e => { if (S.docs.some(d => d.dirty)) { e.preventDefault(); e.returnValue = ''; } });

  /* Drag & Drop, Einfügen von Bildern */
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => { e.preventDefault(); [...(e.dataTransfer.files || [])].forEach(f => SD.IO.openFile(f)); });
  document.addEventListener('paste', e => {
    if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return;
    const f = [...(e.clipboardData && e.clipboardData.files || [])].find(x => /^image\//.test(x.type));
    if (f) { e.preventDefault(); SD.IO.importFile(f); }
  });

  /* ---------- Start ---------- */
  SD.initUI = function () {
    buildMenubar(); buildToolbar(); buildToolbox(); buildPalette(); buildColorBar();
    R.init(); SD.initInput(); SD.initGuides && SD.initGuides();
    updToggles();
    window.addEventListener('resize', () => { SD.refresh(); });
    new ResizeObserver(() => { if (SD.cur()) SD.refresh(); }).observe($('#svg'));
  };
  SD.rebuildPalette = buildPalette;
})(window.SD);
