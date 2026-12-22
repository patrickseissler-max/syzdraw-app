'use strict';
/* SyZDraw – Menüs nach CorelDRAW-Vorbild (ohne Hilfe) und deren Funktionen */
(function (SD) {
  const U = SD.U, M = SD.M, R = SD.R, S = SD.S, T = SD.T, h = U.h, A = SD.A, row = SD.row, B = SD.B;
  const chk = f => ({ check: f }), dis = f => ({ dis: f }), both = (a, b) => Object.assign({}, a, b);
  const sels = () => SD.selObjs();
  const N0 = () => !sels().length, N2 = () => sels().length < 2;
  const noTable = () => !sels().some(o => o.type === 'table');
  const noText = () => !sels().some(o => o.type === 'text');
  const noImg = () => !sels().some(o => o.type === 'image');
  const D_ = () => SD.cur();
  const reId = o => { o.id = U.uid(); if (o.children) o.children.forEach(reId); return o; };
  const unit = () => R.UNITS[R.unit()].l;
  const numIn = (v, step) => h('input', { type: 'number', value: v, step: step || 1 });

  /* ================= Menüdefinition ================= */
  const MENUS = [
    ['Datei', [
      ['Neu…', 'file.new', 'Strg+N'], '-',
      ['Öffnen…', 'file.open', 'Strg+O'], '-',
      ['Schließen', 'file.close', 'Strg+F4'], ['Alle schließen', 'file.closeall'], '-',
      ['Speichern…', 'file.save', 'Strg+S'], ['Speichern unter…', 'file.saveas', 'Strg+Umschalt+S'], ['Zurücksetzen', 'file.revert', '', dis(() => !(D_().dirty && D_().savedSnap))], '-',
      ['Importieren…', 'file.import', 'Strg+I'], ['Exportieren…', 'file.export', 'Strg+E'], '-',
      ['Als PDF freigeben', 'file.pdf'], '-',
      ['Drucken…', 'file.print', 'Strg+P'], ['Druckvorschau…', 'file.print'], '-',
      ['Dokumenteigenschaften…', 'file.props'], '-',
      ['Beenden', 'file.exit', 'Alt+F4']]],
    ['Bearbeiten', [
      [() => 'Rückgängig' + (lastLbl('lbl', D_().undo) ? ': ' + lastLbl('lbl', D_().undo) : ''), 'edit.undo', 'Strg+Z', dis(() => !D_().undo.length)],
      [() => 'Wiederherstellen' + (lastLbl('rlbl', D_().redo) ? ': ' + lastLbl('rlbl', D_().redo) : ''), 'edit.redo', 'Strg+Umschalt+Z', dis(() => !D_().redo.length)], '-',
      ['Ausschneiden', 'edit.cut', 'Strg+X', dis(N0)], ['Kopieren', 'edit.copy', 'Strg+C', dis(N0)], ['Eigenschaften kopieren von…', 'edit.copyprops', '', dis(N0)],
      ['Einfügen', 'edit.paste', 'Strg+V', dis(() => !S.clip)], ['In Ansicht einfügen', 'edit.pastein', 'Strg+Umschalt+V', dis(() => !S.clip)],
      ['Löschen', 'edit.del', 'Entf', dis(N0)], '-',
      ['Duplizieren', 'edit.dup', 'Strg+D', dis(N0)], '-',
      { sub: 'Alles auswählen', items: [['Objekte', 'edit.all', 'Strg+A'], ['Text', 'edit.seltext']] }, '-',
      ['Suchen und ersetzen…', 'edit.find', 'Strg+F'], ['Vielfach duplizieren…', 'edit.multidup', 'Strg+Umschalt+D', dis(N0)]]],
    ['Ansicht', [
      ['Umriss', 'view.mode', '', both(chk(() => S.viewMode === 'outline'), { radio: true, arg: 'outline' })],
      ['Normal', 'view.mode', '', both(chk(() => S.viewMode === 'normal'), { radio: true, arg: 'normal' })],
      ['Erweitert', 'view.mode', '', both(chk(() => (S.viewMode || 'enhanced') === 'enhanced'), { radio: true, arg: 'enhanced' })],
      ['Pixel', 'view.mode', '', both(chk(() => S.viewMode === 'pixel'), { radio: true, arg: 'pixel' })], '-',
      ['Ganzseitenvorschau', 'view.fullpreview', 'F9'], '-',
      ['Vergrößern', 'view.in', 'Strg++'], ['Verkleinern', 'view.out', 'Strg+-'], ['Ganze Seite', 'view.page', 'Umschalt+F4'], ['Auf Arbeitsfläche zoomen', 'view.all', 'F4'], ['Auswahl', 'view.sel', 'Umschalt+F2', dis(N0)], ['100 %', 'view.100'], '-',
      { sub: 'Gitter', items: [['Dokumentenraster', 'view.grid', '', chk(() => S.grid.on)]] },
      ['Lineale', 'view.rulers', 'Alt+Umschalt+R', chk(() => S.rulers)],
      ['Hilfslinien', 'view.guides', '', chk(() => S.showGuides)], '-',
      { sub: 'Ausrichten an', items: [['Dokumentenraster', 'snap.grid', '', chk(() => S.snap.grid)], ['Hilfslinien', 'snap.guides', '', chk(() => S.snap.guides)], ['Objekte', 'snap.obj', '', chk(() => S.snap.obj)], ['Seite', 'snap.page', '', chk(() => S.snap.page)]] },
      ['Ausrichtung ausgeschaltet', 'snap.off', 'Alt+Q', chk(() => S.snapOff)], '-',
      ['Dokument-Navigator', 'bar.pagebar', '', chk(() => !document.body.classList.contains('hide-pagebar'))]]],
    ['Layout', [
      ['Seite einfügen…', 'page.insert'], ['Seite duplizieren…', 'page.dup'], ['Seite umbenennen…', 'page.rename'], ['Seite löschen…', 'page.del', '', dis(() => SD.doc().pages.length < 2)], ['Gehe zu Seite…', 'page.goto', '', dis(() => SD.doc().pages.length < 2)], '-',
      ['Seitenausrichtung wechseln', 'page.orient'], '-',
      ['Dokumentoptionen…', 'file.props'], ['Seitengröße…', 'page.setup'], ['Seitenhintergrund…', 'page.bg']]],
    ['Objekt', [
      ['Effekt löschen', 'fx.clear', '', dis(N0)], '-',
      { sub: 'Ausrichten und verteilen', items: [['Links', 'al.l', 'L'], ['Rechts', 'al.r', 'R'], ['Oben', 'al.t', 'T'], ['Unten', 'al.b', 'B'], ['Horizontal zentrieren', 'al.ch', 'C'], ['Vertikal zentrieren', 'al.cv', 'E'], ['Auf Seite zentrieren', 'obj.center', 'P'], '-', ['Ausrichten und verteilen…', 'win.align', 'Strg+Umschalt+A']] },
      { sub: 'Transformieren', items: [['Transformation…', 'win.transform', 'Alt+F9'], '-', ['Horizontal spiegeln', 'obj.fliph', '', dis(N0)], ['Vertikal spiegeln', 'obj.flipv', '', dis(N0)]] },
      { sub: 'Anordnung', items: [['In den Vordergrund', 'ord.front', 'Umschalt+BildAuf'], ['In den Hintergrund', 'ord.back', 'Umschalt+BildAb'], ['Eine Ebene nach vorn', 'ord.fwd', 'Strg+BildAuf'], ['Eine Ebene nach hinten', 'ord.bwd', 'Strg+BildAb'], '-', ['Reihenfolge umkehren', 'ord.rev']] },
      { sub: 'Gruppieren', items: [['Gruppieren', 'obj.group', 'Strg+G', dis(N2)], ['Gruppierung aufheben', 'obj.ungroup', 'Strg+U', dis(() => !sels().some(o => o.type === 'group'))], ['Alle Gruppierungen aufheben', 'obj.ungroupall', '', dis(() => !sels().some(o => o.type === 'group'))]] },
      { sub: 'Ausblenden', items: [['Objekt ausblenden', 'obj.hide', '', dis(N0)], ['Alle einblenden', 'obj.showall']] },
      { sub: 'Sperren', items: [['Objekt sperren', 'obj.lock', '', dis(N0)], ['Alle entsperren', 'obj.unlockall']] }, '-',
      { sub: 'Formen', items: [['Vereinen', 'bool.union', '', dis(N2)], ['Abziehen (hinten minus vorn)', 'bool.subtract', '', dis(N2)], ['Abziehen (vorn minus hinten)', 'bool.subfront', '', dis(N2)], ['Schnittmenge', 'bool.intersect', '', dis(N2)]] },
      ['Kombinieren', 'obj.combine', 'Strg+L', dis(N2)], ['Kombination aufheben', 'obj.break', 'Strg+K', dis(() => !sels().some(o => o.subs && o.subs.length))], '-',
      ['Umrissstift…', 'obj.pen', 'F12', dis(() => false)],
      ['In Kurven konvertieren', 'obj.curves', 'Strg+Q', dis(N0)], ['In Bitmap konvertieren…', 'bmp.convert', '', dis(N0)], ['Umriss in Objekt umwandeln', 'obj.outline', 'Strg+Umschalt+Q', dis(N0)], ['Kurven verbinden', 'obj.join', '', dis(() => sels().length !== 2)], '-',
      ['Eigenschaften', 'win.props', 'Alt+Eingabe'], ['Objekte', 'win.objects'], ['Seiten', 'win.pages']]],
    ['Effekte', [
      ['Überblendung…', 'fx.blend', '', dis(() => sels().length !== 2)],
      ['Kontur…', 'fx.contour', 'Strg+F9', dis(() => !sels().some(o => o.type === 'shape' || o.type === 'path' || o.type === 'text'))], '-',
      { sub: 'Schlagschatten', items: [['Schatten hinzufügen', 'fx.shadow', '', dis(N0)], ['Schatten entfernen', 'fx.shadowoff', '', dis(N0)]] },
      { sub: 'Transparenz', items: [['Transparenz hinzufügen (50 %)', 'fx.trans', '', dis(N0)], ['Transparenz entfernen', 'fx.transoff', '', dis(N0)]] },
      { sub: 'Farbverlauf', items: [['Farbverlauf hinzufügen', 'fx.grad', '', dis(N0)], ['Füllung entfernen', 'fx.nofill', '', dis(N0)]] }, '-',
      { sub: 'PowerClip', items: [['In Form einfügen…', 'pc.pick', '', dis(N0)], ['Inhalt aus Form herausnehmen', 'obj.ungroup', '', dis(() => !sels().some(o => o.pc))]] }, '-',
      ['Effekt löschen', 'fx.clear', '', dis(N0)]]],
    ['Bitmaps', [
      ['In Bitmap konvertieren…', 'bmp.convert', '', dis(N0)], '-',
      ['Bitmap anpassen…', 'bmp.adjust', '', dis(noImg)], '-',
      { sub: 'Modus', items: [['Schwarzweiß (1 Bit)', 'bmp.bw', '', dis(noImg)], ['Graustufen (8 Bit)', 'bmp.gray', '', dis(noImg)]] }, '-',
      ['Bitmap vektorisieren…', 'bmp.trace', '', dis(noImg)], ['Blitzvektorisierung', 'bmp.vector', '', dis(noImg)]]],
    ['Text', [
      ['Text bearbeiten…', 'text.edit', 'Strg+Umschalt+T', dis(noText)], '-',
      { sub: 'Format', items: [['Fett', 'text.bold', 'Strg+B', dis(noText)], ['Kursiv', 'text.italic', 'Strg+I', dis(noText)], ['Unterstrichen', 'text.underline', 'Strg+U', dis(noText)]] },
      { sub: 'Ausrichtung', items: [['Links', 'text.left', 'Strg+L', dis(noText)], ['Zentriert', 'text.center', 'Strg+E', dis(noText)], ['Rechts', 'text.right', 'Strg+R', dis(noText)]] }, '-',
      ['Konvertieren', 'text.convert', 'Strg+F8', dis(noText)], ['In Kurven konvertieren', 'obj.curves', 'Strg+Q', dis(noText)], '-',
      ['Text geraderichten', 'text.straight', '', dis(noText)], ['Groß-/Kleinschreibung…', 'text.case', '', dis(noText)]]],
    ['Tabelle', [
      ['Neue Tabelle erstellen…', 'tbl.create'], '-',
      { sub: 'Einfügen', dis: noTable, items: [['Zeile oberhalb', 'tbl.rowAbove'], ['Zeile unterhalb', 'tbl.rowBelow'], ['Spalte links', 'tbl.colLeft'], ['Spalte rechts', 'tbl.colRight']] },
      { sub: 'Löschen', dis: noTable, items: [['Letzte Zeile', 'tbl.delRow'], ['Letzte Spalte', 'tbl.delCol'], ['Tabelle', 'tbl.delTable']] },
      { sub: 'Verteilen', dis: noTable, items: [['Zeilen gleichmäßig verteilen', 'tbl.distRows'], ['Spalten gleichmäßig verteilen', 'tbl.distCols']] }]],
    ['Extras', [
      ['Optionen…', 'tools.options', 'Strg+J'], '-',
      { sub: 'Farbmodus', items: [['CMYK', 'mode.cmyk', '', both(chk(() => SD.doc().colorMode === 'CMYK'), { radio: true })], ['RGB', 'mode.rgb', '', both(chk(() => SD.doc().colorMode === 'RGB'), { radio: true })]] },
      { sub: 'Einheiten', items: ['mm', 'cm', 'in', 'px', 'pt'].map(u => [{ mm: 'Millimeter', cm: 'Zentimeter', in: 'Zoll', px: 'Pixel', pt: 'Punkt' }[u], 'unit.' + u, '', both(chk(() => SD.cur().units === u), { radio: true })]) }, '-',
      ['Einstellungen als Standard speichern…', 'tools.saveDefaults']]],
    ['Fenster', [
      ['Fenster aktualisieren', 'win.refresh'], ['Fenster schließen', 'file.close', 'Strg+F4'], ['Alle schließen', 'file.closeall'], '-',
      { sub: 'Andockfenster', items: [['Ausrichten und verteilen', 'win.align', 'Strg+Umschalt+A'], ['Objekte', 'win.objects'], ['Seiten', 'win.pages'], ['Transformation', 'win.transform', 'Alt+F9'], ['Formen', 'win.shapes'], ['Eigenschaften', 'win.props', 'Alt+Eingabe'], '-', ['Alle schließen', 'win.close']] },
      { sub: 'Symbolleisten', items: [['Standard', 'bar.toolbar', '', chk(() => !document.body.classList.contains('hide-toolbar'))], ['Eigenschaftsleiste', 'bar.propbar', '', chk(() => !document.body.classList.contains('hide-propbar'))], ['Werkzeugkasten', 'bar.toolbox', '', chk(() => !document.body.classList.contains('hide-toolbox'))]] },
      { sub: 'Farbpaletten', items: [['Farbpalette', 'bar.palette', '', chk(() => !document.body.classList.contains('hide-palette'))], ['Zuletzt verwendete Farben', 'bar.colorbar', '', chk(() => !document.body.classList.contains('hide-colorbar'))]] }, '-',
      () => S.docs.map((d, i) => [(d.file || d.doc.name) + (d.dirty ? '*' : ''), 'win.doc', '', { check: () => i === S.ai, radio: true, arg: i }])]],
    ['Hilfe', [['Tastenkürzel…', 'help.keys', 'F1'], '-', ['Über SyZDraw', 'help.about']]]
  ];
  function lastLbl(key, stack) { const a = D_()[key] || []; return stack.length ? a[a.length - 1] : ''; }
  SD.MENUS.length = 0; MENUS.forEach(m => SD.MENUS.push(m));

  /* ================= Hilfsfunktionen ================= */
  const toggleBody = c => document.body.classList.toggle(c);
  ['pagebar', 'toolbar', 'propbar', 'toolbox', 'palette', 'colorbar'].forEach(k => A['bar.' + k] = () => { toggleBody('hide-' + k); setTimeout(() => SD.refresh(), 20); });
  const pageClone = p => { const c = U.clone(p); c.id = U.uid(); c.layers.forEach(l => { l.id = U.uid(); l.objs.forEach(reId); }); return c; };
  const allObjs = cb => SD.page().layers.forEach(l => (function w(list) { list.forEach(o => { cb(o); if (o.children) w(o.children); }); })(l.objs));

  /* ================= Datei ================= */
  A['file.closeall'] = () => {
    const doIt = () => { let g = 0; while (S.docs.length > 1 && g++ < 50) SD.closeDoc(0); SD.closeDoc(0); };
    if (S.docs.some(d => d.dirty)) SD.dialog({ title: 'Alle schließen', body: h('p', {}, 'Es gibt ungespeicherte Änderungen. Trotzdem alle Dokumente schließen?'), buttons: [{ label: 'Abbrechen' }, { label: 'Schließen ohne Speichern', primary: true, onclick: doIt }] });
    else doIt();
  };
  A['file.revert'] = () => {
    const D = D_(); if (!D.savedSnap) return;
    SD.dialog({ title: 'Zurücksetzen', body: h('p', {}, 'Alle Änderungen seit dem letzten Speichern verwerfen?'), buttons: [{ label: 'Abbrechen' }, { label: 'Zurücksetzen', primary: true, onclick: () => { M.restore(D.doc, D.savedSnap); D.snap = D.savedSnap; D.undo = []; D.redo = []; D.lbl = []; D.rlbl = []; D.dirty = false; SD.setSel([]); SD.emit('docs'); SD.emit('doc'); SD.refresh(); } }] });
  };
  A['file.props'] = () => {
    const D = D_(), doc = D.doc; doc.meta = doc.meta || {};
    const name = h('input', { type: 'text', value: doc.name }), author = h('input', { type: 'text', value: doc.meta.author || '' }), notes = h('textarea', { rows: 4, style: 'width:100%' }, doc.meta.notes || '');
    const mode = h('select', {}, h('option', { value: 'CMYK' }, 'CMYK (Druck)'), h('option', { value: 'RGB' }, 'RGB (Bildschirm)')); mode.value = doc.colorMode;
    const un = h('select', {}, Object.keys(R.UNITS).map(k => h('option', { value: k }, R.UNITS[k].n))); un.value = D.units || 'mm';
    let objs = 0; doc.pages.forEach(p => p.layers.forEach(l => { objs += l.objs.length; }));
    SD.dialog({ title: 'Dokumenteigenschaften', width: 440, body: [row('Name', name), row('Autor', author), row('Farbmodus', mode), row('Einheiten', un), h('div', {}, 'Notizen'), notes, h('div', { class: 'note' }, `${doc.pages.length} Seite(n), ${objs} Objekt(e) auf oberster Ebene`)],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { doc.name = name.value || doc.name; doc.meta.author = author.value; doc.meta.notes = notes.value; D.units = un.value; if (doc.colorMode !== mode.value) { doc.colorMode = mode.value; SD.rebuildPalette && SD.rebuildPalette(); } D.dirty = true; SD.commit('Dokumenteigenschaften'); SD.emit('docs'); SD.refresh(); SD.emit('sel'); } }] });
  };
  A['file.exit'] = () => {
    if (window.syzDesktop) { window.close(); return; }
    const go = () => { window.close(); SD.toast('Das Browserfenster lässt sich nicht automatisch schließen. Bitte Tab schließen.'); };
    SD.confirmAppClose(go);
  };

  /* ================= Bearbeiten ================= */
  A['edit.pastein'] = () => {
    if (!S.clip) return; SD.paste();
    const s = sels(), b = M.unionBox(s), sz = R.size(), c = R.s2m(sz[0] / 2, sz[1] / 2);
    const dx = c[0] - (b[0] + b[2]) / 2, dy = c[1] - (b[1] + b[3]) / 2; s.forEach(o => M.translate(o, dx, dy)); SD.commit('In Ansicht einfügen');
  };
  A['edit.seltext'] = () => { const ids = []; SD.page().layers.forEach(l => { if (l.visible && !l.locked) l.objs.forEach(o => { if (o.type === 'text' && !o.locked && !o.hidden) ids.push(o.id); }); }); SD.setSel(ids); };
  A['edit.copyprops'] = () => {
    const targets = sels().map(o => o.id);
    const c = ['Füllung', 'Umriss', 'Transparenz', 'Schatten'].map(l => { const i = h('input', { type: 'checkbox', checked: true }); return { l, i }; });
    SD.dialog({ title: 'Eigenschaften kopieren von', width: 340, body: [h('div', {}, 'Folgendes übernehmen:')].concat(c.map(x => h('label', { class: 'frow' }, h('span', {}, x.l), x.i))).concat([h('div', { class: 'note' }, 'Danach auf das Objekt klicken, von dem die Eigenschaften kopiert werden sollen.')]),
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { S._copyProps = { targets, what: c.map(x => x.i.checked) }; SD.setTool('copyprops'); SD.toast('Quellobjekt anklicken'); } }] });
  };
  T.copyprops = {
    cursor: 'crosshair',
    down(e) {
      const id = SD.hitTop(e), cp = S._copyProps; if (!id || !cp) return;
      const src = M.findObj(SD.page(), id).o, w = cp.what;
      cp.targets.forEach(tid => { const f = M.findObj(SD.page(), tid); if (!f || f.o.type === 'group' || f.o === src) return; const t = f.o;
        if (w[0] && src.type !== 'group' && src.type !== 'dim') t.fill = U.clone(src.fill); if (w[1]) t.stroke = U.clone(src.stroke);
        if (w[2]) { t.opacity = src.opacity; t.trans = U.clone(src.trans); } if (w[3]) t.shadow = U.clone(src.shadow); });
      S._copyProps = null; SD.commit('Eigenschaften kopieren'); SD.setTool('select');
    }, move() {}, up() {}, stop() {}
  };
  A['edit.find'] = () => {
    const type = h('select', {}, [['all', 'Alle Objekte'], ['shape', 'Formen'], ['path', 'Kurven'], ['text', 'Text'], ['image', 'Bitmaps'], ['group', 'Gruppen'], ['table', 'Tabellen']].map(a => h('option', { value: a[0] }, a[1])));
    let findCol = null, repCol = null;
    const mkBtn = (label, set, get) => { const b = h('button', { class: 'cbtn', title: label, onclick: () => SD.pickColor(get() || S.fillCol, label, c => { set(c); upd(); }, true) }); const upd = () => { b.innerHTML = ''; const c = get(); b.append(h('i', { class: 'swatch', style: c ? `background:${U.css(c)}` : 'background:#fff' })); }; upd(); return b; };
    const useCol = h('input', { type: 'checkbox' });
    const fb = mkBtn('Gesuchte Füllfarbe', c => { findCol = c; useCol.checked = !!c; }, () => findCol), rb = mkBtn('Ersetzen durch', c => { repCol = c; }, () => repCol);
    const match = o => (type.value === 'all' || o.type === type.value) && !o.locked && !o.hidden && (!useCol.checked || (o.fill && o.fill.col && findCol && U.colEq(o.fill.col, findCol)));
    const found = () => { const r = []; SD.page().layers.forEach(l => { if (l.visible && !l.locked) l.objs.forEach(o => { if (match(o)) r.push(o); }); }); return r; };
    SD.dialog({ title: 'Suchen und ersetzen', width: 420, body: [row('Objekttyp', type), row('Nach Füllfarbe suchen', h('span', {}, useCol, ' ', fb)), row('Füllfarbe ersetzen durch', rb)],
      buttons: [{ label: 'Abbrechen' }, { label: 'Ersetzen', onclick: () => { const f = found(); if (!repCol) { SD.toast('Zuerst eine Ersetzungsfarbe wählen.'); return false; } f.forEach(o => { if (o.type !== 'dim' && o.type !== 'image') o.fill = { t: 'solid', col: U.clone(repCol) }; }); SD.commit('Ersetzen'); SD.toast(f.length + ' Objekt(e) geändert'); } },
        { label: 'Suchen', primary: true, onclick: () => { const f = found(); SD.setSel(f.map(o => o.id)); SD.toast(f.length + ' Objekt(e) gefunden'); } }] });
  };
  A['edit.multidup'] = () => {
    const n = numIn(3), dx = numIn(R.toU(10), 0.1), dy = numIn(0, 0.1);
    SD.dialog({ title: 'Vielfach duplizieren', width: 360, body: [row('Anzahl der Kopien', n), row('Horizontaler Versatz (' + unit() + ')', dx), row('Vertikaler Versatz (' + unit() + ')', dy)],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => {
        const src = sels(), l = SD.layer(), cnt = U.clamp(Math.round(+n.value) || 1, 1, 200), ox = R.fromU(+dx.value), oy = R.fromU(+dy.value), out = [];
        for (let k = 1; k <= cnt; k++) src.forEach(o => { const c = reId(U.clone(o)); M.translate(c, ox * k, oy * k); l.objs.push(c); out.push(c.id); });
        SD.setSel(out); SD.commit('Vielfach duplizieren');
      } }] });
  };

  /* ================= Ansicht ================= */
  A['view.mode'] = m => { S.viewMode = m; SD.refresh(); };
  A['view.guides'] = () => { S.showGuides = !S.showGuides; SD.refresh(); };
  A['snap.guides'] = () => { S.snap.guides = !S.snap.guides; };
  A['snap.off'] = () => {
    if (!S.snapOff) { S._snapSave = Object.assign({}, S.snap); Object.keys(S.snap).forEach(k => S.snap[k] = false); S.snapOff = true; SD.toast('Ausrichtung ausgeschaltet'); }
    else { Object.assign(S.snap, S._snapSave || {}); S.snapOff = false; SD.toast('Ausrichtung eingeschaltet'); }
  };
  A['view.fullpreview'] = () => {
    const doc = SD.doc(), page = SD.page();
    const svg = R.svgDoc(doc, page, { bg: true }).replace(/ width="[\d.]+mm" height="[\d.]+mm"/, '');
    const ov = h('div', { class: 'fullprev', html: svg });
    const close = () => { ov.remove(); document.removeEventListener('keydown', k, true); };
    const k = e => { if (e.key === 'Escape' || e.key === 'F9') { e.preventDefault(); e.stopPropagation(); close(); } };
    ov.addEventListener('click', close); document.addEventListener('keydown', k, true); document.body.append(ov);
    const s = ov.querySelector('svg'); const r = page.w / page.h; s.style.height = '94vh'; s.style.width = 'auto'; s.style.aspectRatio = String(r);
  };

  /* ================= Layout ================= */
  A['page.insert'] = () => {
    const cur = SD.page(), n = numIn(1), where = h('select', {}, h('option', { value: 1 }, 'Nach der aktuellen Seite'), h('option', { value: 0 }, 'Vor der aktuellen Seite'));
    const w = numIn(R.toU(cur.w), 0.1), hh = numIn(R.toU(cur.h), 0.1);
    SD.dialog({ title: 'Seite einfügen', width: 380, body: [row('Anzahl', n), row('Position', where), row('Breite (' + unit() + ')', w), row('Höhe (' + unit() + ')', hh)],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { const doc = SD.doc(), k = U.clamp(Math.round(+n.value) || 1, 1, 100), after = +where.value; for (let i = 0; i < k; i++) { const p = M.newPage('Seite ' + (doc.pages.length + 1), R.fromU(+w.value) || cur.w, R.fromU(+hh.value) || cur.h); doc.pages.splice(doc.cur + after + (after ? i : 0), 0, p); } doc.cur += after ? 1 : 0; SD.setSel([]); SD.commit('Seite einfügen'); SD.fitPage(); SD.refresh(); SD.emit('doc'); } }] });
  };
  A['page.dup'] = () => {
    const where = h('select', {}, h('option', { value: 1 }, 'Nach der aktuellen Seite'), h('option', { value: 0 }, 'Vor der aktuellen Seite'));
    SD.dialog({ title: 'Seite duplizieren', width: 360, body: [row('Position', where)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { const doc = SD.doc(), c = pageClone(SD.page()); c.name = c.name + ' Kopie'; const after = +where.value; doc.pages.splice(doc.cur + after, 0, c); doc.cur += after; SD.setSel([]); SD.commit('Seite duplizieren'); SD.fitPage(); SD.refresh(); SD.emit('doc'); } }] });
  };
  A['page.del'] = () => {
    const doc = SD.doc(); if (doc.pages.length < 2) return;
    SD.dialog({ title: 'Seite löschen', body: h('p', {}, `„${SD.page().name}" mit allen Objekten löschen?`), buttons: [{ label: 'Abbrechen' }, { label: 'Löschen', primary: true, onclick: () => { doc.pages.splice(doc.cur, 1); doc.cur = Math.min(doc.cur, doc.pages.length - 1); SD.setSel([]); SD.commit('Seite löschen'); SD.fitPage(); SD.refresh(); SD.emit('doc'); } }] });
  };
  A['page.goto'] = () => {
    const doc = SD.doc(), n = numIn(doc.cur + 1); n.min = 1; n.max = doc.pages.length;
    SD.dialog({ title: 'Gehe zu Seite', width: 320, body: [row(`Seite (1–${doc.pages.length})`, n)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => SD.gotoPage((Math.round(+n.value) || 1) - 1) }] });
  };
  A['page.orient'] = () => { const p = SD.page(); [p.w, p.h] = [p.h, p.w]; SD.commit('Seitenausrichtung'); SD.fitPage(); SD.refresh(); SD.emit('doc'); };
  A['page.bg'] = () => {
    const p = SD.page();
    SD.pickColor(p.bg || U.rgb(255, 255, 255), 'Seitenhintergrund', c => { p.bg = c && !(c.m === 'rgb' && c.v.every(x => x === 255)) ? c : null; SD.commit('Seitenhintergrund'); SD.refresh(); }, true);
  };

  /* ================= Objekt ================= */
  A['fx.clear'] = () => SD.setStyle(o => { o.shadow = null; o.trans = null; o.opacity = 1; }, 'Effekt löschen');
  A['ord.rev'] = () => {
    const p = SD.page(), fs = sels().map(o => M.findObj(p, o.id)).filter(f => f && f.parent == null); if (fs.length < 2) return;
    const byLayer = new Map(); fs.forEach(f => { if (!byLayer.has(f.list)) byLayer.set(f.list, []); byLayer.get(f.list).push(f); });
    byLayer.forEach((arr, list) => { arr.sort((a, b) => a.i - b.i); const idx = arr.map(f => f.i), objs = arr.map(f => f.o).reverse(); idx.forEach((i, k) => { list[i] = objs[k]; }); });
    SD.commit('Reihenfolge umkehren');
  };
  A['obj.ungroupall'] = () => { let g = 0; while (sels().some(o => o.type === 'group') && g++ < 30) SD.ungroup(); };
  A['obj.hide'] = () => { sels().forEach(o => { o.hidden = true; }); SD.setSel([]); SD.commit('Ausblenden'); };
  A['obj.showall'] = () => { allObjs(o => { delete o.hidden; }); SD.commit('Alle einblenden'); };
  A['obj.lock'] = () => { sels().forEach(o => { o.locked = true; }); SD.setSel([]); SD.commit('Sperren'); };
  A['obj.unlockall'] = () => { allObjs(o => { delete o.locked; }); SD.commit('Alle entsperren'); };
  A['obj.outline'] = () => {
    const p = SD.page(); let n = 0;
    sels().forEach(o => { const r = o.type === 'shape' || o.type === 'path' || o.type === 'text' ? B.strokeToPath(o) : null; if (!r) return; const f = M.findObj(p, o.id); f.list.splice(f.i + 1, 0, r); o.stroke = null; n++; });
    if (!n) { SD.toast('Kein sichtbarer Umriss vorhanden.'); return; } SD.commit('Umriss in Objekt umwandeln');
  };
  A['obj.join'] = () => {
    const s = sels().filter(o => o.type === 'path' && !o.closed && !(o.subs && o.subs.length));
    if (s.length !== 2) { SD.toast('Zwei offene Kurven auswählen.'); return; }
    const wn = o => o.nodes.map(n => { const w = M.toWorld(o, n.x, n.y), q = { x: w[0], y: w[1] }; if (n.i) q.i = M.toWorld(o, n.i[0], n.i[1]); if (n.o) q.o = M.toWorld(o, n.o[0], n.o[1]); return q; });
    const rev = ns => ns.slice().reverse().map(n => { const q = { x: n.x, y: n.y }; if (n.o) q.i = n.o; if (n.i) q.o = n.i; return q; });
    let a = wn(s[0]), b = wn(s[1]), best = 1e18, ra = false, rb = false;
    [[false, false], [false, true], [true, false], [true, true]].forEach(([x, y]) => { const ea = x ? a[0] : a[a.length - 1], eb = y ? b[b.length - 1] : b[0], d = Math.hypot(ea.x - eb.x, ea.y - eb.y); if (d < best) { best = d; ra = x; rb = y; } });
    if (ra) a = rev(a); if (rb) b = rev(b);
    const o = M.newPath(a.concat(b), false, { fill: U.clone(s[0].fill), stroke: U.clone(s[0].stroke), opacity: s[0].opacity });
    const p = SD.page(), f = M.findObj(p, s[0].id); SD.removeIds(s.map(x => x.id)); SD.layer().objs.push(o); SD.setSel([o.id]); SD.commit('Kurven verbinden');
  };

  /* ================= Effekte ================= */
  A['fx.blend'] = () => {
    const n = numIn(5); const p = SD.page();
    SD.dialog({ title: 'Überblendung', width: 340, body: [row('Schritte', n), h('div', { class: 'note' }, 'Es werden Zwischenformen zwischen dem hinteren und vorderen der beiden ausgewählten Objekte erzeugt.')],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => {
        const two = sels().map(o => M.findObj(p, o.id)).sort((a, b) => a.i - b.i), a = two[0], bb = two[1], A_ = a.o, B_ = bb.o, steps = U.clamp(Math.round(+n.value) || 1, 1, 100), L = (x, y, t) => x + (y - x) * t, mode = SD.doc().colorMode === 'RGB' ? 'rgb' : 'cmyk';
        const made = [];
        for (let k = 1; k <= steps; k++) {
          const t = k / (steps + 1), o = reId(U.clone(A_));
          o.cx = L(A_.cx, B_.cx, t); o.cy = L(A_.cy, B_.cy, t); o.w = L(A_.w, B_.w, t); o.h = L(A_.h, B_.h, t); o.rot = L(A_.rot || 0, B_.rot || 0, t); o.opacity = L(A_.opacity, B_.opacity, t);
          if (A_.type === 'path' && B_.type === 'path' && A_.nodes.length === B_.nodes.length && !(A_.subs && A_.subs.length)) {
            o.nodes = A_.nodes.map((nd, i) => { const m = B_.nodes[i], q = { x: L(nd.x, m.x, t), y: L(nd.y, m.y, t) }; if (nd.i && m.i) q.i = [L(nd.i[0], m.i[0], t), L(nd.i[1], m.i[1], t)]; if (nd.o && m.o) q.o = [L(nd.o[0], m.o[0], t), L(nd.o[1], m.o[1], t)]; return q; });
          } else if (A_.type === 'path') { const sx = o.w / (A_.w || 1), sy = o.h / (A_.h || 1); o.nodes = A_.nodes.map(nd => { const q = { x: nd.x * sx, y: nd.y * sy }; if (nd.i) q.i = [nd.i[0] * sx, nd.i[1] * sy]; if (nd.o) q.o = [nd.o[0] * sx, nd.o[1] * sy]; return q; }); }
          if (A_.type === 'shape' && B_.type === 'shape' && A_.shape === 'rect') o.rr = A_.rr.map((v, i) => L(v, (B_.rr || [0, 0, 0, 0])[i], t));
          if (A_.fill && B_.fill && A_.fill.col && B_.fill.col) { const c1 = U.toRgb(A_.fill.col), c2 = U.toRgb(B_.fill.col); o.fill = { t: 'solid', col: U.toMode(U.rgb(Math.round(L(c1[0], c2[0], t)), Math.round(L(c1[1], c2[1], t)), Math.round(L(c1[2], c2[2], t))), mode) }; }
          if (A_.stroke && B_.stroke && A_.stroke.col && B_.stroke.col) { o.stroke.w = L(A_.stroke.w, B_.stroke.w, t); const c1 = U.toRgb(A_.stroke.col), c2 = U.toRgb(B_.stroke.col); o.stroke.col = U.toMode(U.rgb(Math.round(L(c1[0], c2[0], t)), Math.round(L(c1[1], c2[1], t)), Math.round(L(c1[2], c2[2], t))), mode); }
          made.push(o);
        }
        const idx = M.findObj(p, A_.id); a.list.splice(idx.i + 1, 0, ...made); SD.setSel(made.map(o => o.id)); SD.commit('Überblendung');
      } }] });
  };
  A['fx.contour'] = () => {
    const dir = h('select', {}, h('option', { value: 1 }, 'Nach außen'), h('option', { value: -1 }, 'Nach innen')), d = numIn(R.toU(3), 0.1), n = numIn(3);
    SD.dialog({ title: 'Kontur', width: 360, body: [row('Richtung', dir), row('Abstand (' + unit() + ')', d), row('Schritte', n)],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => {
        const dist = (+dir.value) * Math.max(0.05, R.fromU(+d.value)), steps = U.clamp(Math.round(+n.value) || 1, 1, 30), p = SD.page(), made = [];
        sels().filter(o => o.type === 'shape' || o.type === 'path' || o.type === 'text').forEach(o => { const list = B.offset(o, dist, steps); if (!list.length) return; const f = M.findObj(p, o.id); f.list.splice(dist > 0 ? f.i : f.i + 1, 0, ...(dist > 0 ? list.reverse() : list)); list.forEach(x => made.push(x.id)); });
        if (!made.length) { SD.toast('Mit diesen Einstellungen entsteht keine Kontur.'); return false; } SD.commit('Kontur');
      } }] });
  };

  /* ================= Bitmaps ================= */
  const loadImg = url => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = url; });
  async function procImages(fn, label) {
    const doc = SD.doc(); let n = 0;
    for (const o of sels().filter(x => x.type === 'image')) {
      const im = await loadImg(doc.assets[o.asset]); if (!im) continue;
      const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0);
      const d = c.getImageData(0, 0, cv.width, cv.height), px = d.data; fn(px); c.putImageData(d, 0, 0);
      const id = 'a' + U.uid(); doc.assets[id] = cv.toDataURL('image/png'); o.asset = id; n++;
    }
    if (n) SD.commit(label);
  }
  A['bmp.gray'] = () => procImages(px => { for (let i = 0; i < px.length; i += 4) { const g = Math.round(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]); px[i] = px[i + 1] = px[i + 2] = g; } }, 'Graustufen');
  A['bmp.bw'] = () => procImages(px => { for (let i = 0; i < px.length; i += 4) { const g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2] > 127 ? 255 : 0; px[i] = px[i + 1] = px[i + 2] = g; } }, 'Schwarzweiß');
  A['bmp.vector'] = async () => {
    const doc = SD.doc(), p = SD.page(); let n = 0;
    for (const o of sels().filter(x => x.type === 'image')) {
      const im = await loadImg(doc.assets[o.asset]); if (!im) continue;
      const k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.max(1, Math.round(im.naturalWidth * k)), H = Math.max(1, Math.round(im.naturalHeight * k));
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d', { willReadFrequently: true }); c.drawImage(im, 0, 0, W, H);
      const px = c.getImageData(0, 0, W, H).data, mask = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) mask[i] = px[i * 4 + 3] > 127 && (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) < 128 ? 1 : 0;
      const x0 = o.cx - o.w / 2, y0 = o.cy - o.h / 2, s = W / o.w;
      const r = B.maskPath(mask, W, H, s, [x0, y0, x0 + o.w, y0 + o.h], { fill: { t: 'solid', col: U.clone(U.BLACK) }, stroke: null, opacity: o.opacity, shadow: null });
      if (!r) continue; if (o.rot) M.rotateAbout(r, o.cx, o.cy, o.rot);
      const f = M.findObj(p, o.id); f.list.splice(f.i, 1, r); D_().sel = D_().sel.map(i => i === o.id ? r.id : i); n++;
    }
    if (n) SD.commit('Blitzvektorisierung'); else SD.toast('Keine Vektorisierung möglich.');
  };

  /* ================= Text ================= */
  A['text.convert'] = () => A['text.mode']();
  A['text.straight'] = () => { sels().filter(o => o.type === 'text').forEach(o => { o.rot = 0; }); SD.commit('Text geraderichten'); };
  A['text.case'] = () => {
    const sel = h('select', {}, [['sentence', 'Satzanfang großschreiben'], ['lower', 'kleinbuchstaben'], ['upper', 'GROSSBUCHSTABEN'], ['title', 'Wortanfänge Großschreiben'], ['toggle', 'gROSS-/kLEINSCHREIBUNG umschalten']].map(a => h('option', { value: a[0] }, a[1])));
    const fn = { sentence: t => t.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()), lower: t => t.toLowerCase(), upper: t => t.toUpperCase(), title: t => t.toLowerCase().replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()), toggle: t => [...t].map(c => c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase()).join('') };
    SD.dialog({ title: 'Groß-/Kleinschreibung', width: 380, body: [row('Umwandeln in', sel)], buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { sels().filter(o => o.type === 'text').forEach(o => { o.text = fn[sel.value](o.text || ''); R.syncText(o); }); SD.commit('Groß-/Kleinschreibung'); } }] });
  };

  /* ================= Tabelle ================= */
  A['tbl.create'] = () => {
    const page = SD.page(), r = numIn(S.opts.tableRows), c = numIn(S.opts.tableCols), w = numIn(R.toU(Math.min(120, page.w * 0.6)), 1), hh = numIn(R.toU(40), 1);
    SD.dialog({ title: 'Neue Tabelle erstellen', width: 360, body: [row('Zeilen', r), row('Spalten', c), row('Breite (' + unit() + ')', w), row('Höhe (' + unit() + ')', hh)],
      buttons: [{ label: 'Abbrechen' }, { label: 'OK', primary: true, onclick: () => { const rows = U.clamp(Math.round(+r.value) || 1, 1, 50), cols = U.clamp(Math.round(+c.value) || 1, 1, 30), W = R.fromU(+w.value) || 100, H = R.fromU(+hh.value) || 40; const o = SD.newTable((page.w - W) / 2, (page.h - H) / 2, W, H, rows, cols); SD.addObj(o); SD.commit('Tabelle'); SD.setTool('select'); } }] });
  };
  A['tbl.delTable'] = () => { SD.removeIds(sels().filter(o => o.type === 'table').map(o => o.id)); SD.commit('Tabelle löschen'); };
  A['tbl.distRows'] = () => { sels().filter(o => o.type === 'table').forEach(o => { const t = o.rowH.reduce((a, b) => a + b, 0); o.rowH = o.rowH.map(() => t / o.rowH.length); }); SD.commit('Zeilen verteilen'); };
  A['tbl.distCols'] = () => { sels().filter(o => o.type === 'table').forEach(o => { const t = o.colW.reduce((a, b) => a + b, 0); o.colW = o.colW.map(() => t / o.colW.length); }); SD.commit('Spalten verteilen'); };

  /* ================= Extras ================= */
  const DKEY = 'syzdraw.defaults';
  A['tools.saveDefaults'] = () => {
    SD.dialog({ title: 'Einstellungen als Standard speichern', width: 380, body: h('p', {}, 'Aktuelle Einstellungen (Schrittweite, Raster, Fangoptionen, Werkzeugvorgaben wie Konturstärke und Schrift) als Standard für neue Sitzungen speichern?'), buttons: [{ label: 'Abbrechen' }, { label: 'Speichern', primary: true, onclick: () => {
      try { localStorage.setItem(DKEY, JSON.stringify({ opts: S.opts, nudge: S.nudge, grid: S.grid, dupOff: S.dupOff, snap: S.snapOff ? S._snapSave : S.snap, fillCol: S.fillCol })); SD.toast('Standardeinstellungen gespeichert'); } catch (e) { SD.toast('Speichern der Einstellungen ist hier nicht möglich.'); }
    } }] });
  };
  SD.loadDefaults = () => { try { const d = JSON.parse(localStorage.getItem(DKEY) || 'null'); if (d) { Object.assign(S.opts, d.opts || {}); if (d.nudge) S.nudge = d.nudge; if (d.grid) Object.assign(S.grid, d.grid); if (d.dupOff) S.dupOff = d.dupOff; if (d.snap) Object.assign(S.snap, d.snap); if (d.fillCol) S.fillCol = d.fillCol; } } catch (e) { } };

  /* ================= Fenster ================= */
  A['win.refresh'] = () => { SD.refresh(); SD.emit('doc'); };
  A['win.doc'] = i => SD.setActive(i);
  A['win.pages'] = () => SD.openDocker('pages');

  /* ---------- Tastenkürzel ergänzen ---------- */
  Object.assign(SD.KEYS, {
    'ctrl+shift+v': 'edit.pastein', 'ctrl+f': 'edit.find', 'ctrl+shift+d': 'edit.multidup', 'f9': 'view.fullpreview', 'alt+q': 'snap.off', 'ctrl+j': 'tools.options',
    'ctrl+shift+t': 'text.edit', 'ctrl+f8': 'text.convert', 'ctrl+f9': 'fx.contour', 'ctrl+shift+q': 'obj.outline', 'alt+shift+r': 'view.rulers', 'ctrl++': 'view.in', 'ctrl+-': 'view.out', 'ctrl+=': 'view.in', 'alt+enter': 'win.props', 'f12': 'obj.pen'
  });
  delete SD.KEYS['ctrl+w'];
})(window.SD);

/* Desktop-Programm (Electron): eigene Titelleiste ausblenden, per Doppelklick/Dateizuordnung übergebene Dateien öffnen, Schließen mit Rückfrage */
(function () {
  if (!window.syzDesktop) return;
  const go = () => {
    const ap = document.getElementById('app'); if (ap) ap.classList.add('desk');
    window.syzDesktop.onOpenFile(f => { try { SD.IO.openFile(new File([f.data], f.name)); } catch (e) { console.error(e); SD.toast('Datei konnte nicht geöffnet werden: ' + e.message); } });
    window.syzDesktop.onCloseRequest(() => SD.confirmAppClose(() => window.syzDesktop.closeNow()));
  };
  if (document.readyState === 'complete') setTimeout(go, 0); else window.addEventListener('load', () => setTimeout(go, 50));
})();
