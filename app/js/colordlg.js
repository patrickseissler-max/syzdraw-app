'use strict';
/* SyZDraw – Farbauswahl "Gleichmäßige Füllung" nach CorelDRAW-Vorbild */
(function (SD) {
  const U = SD.U, S = SD.S, h = U.h, ic = SD.icon;
  const cl = (v, a, b) => Math.min(b, Math.max(a, v));
  /* ---- Farbräume (rgb 0..255) ---- */
  const rgb2hsb = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn; let H = 0; if (d) { if (mx === r) H = ((g - b) / d) % 6; else if (mx === g) H = (b - r) / d + 2; else H = (r - g) / d + 4; H *= 60; if (H < 0) H += 360; } return [H, mx ? d / mx * 100 : 0, mx * 100]; };
  const hsb2rgb = ([H, s, v]) => { s /= 100; v /= 100; const f = n => { const k = (n + H / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return [f(5), f(3), f(1)].map(x => Math.round(x * 255)); };
  const rgb2hls = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2; let H = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); if (mx === r) H = ((g - b) / d) % 6; else if (mx === g) H = (b - r) / d + 2; else H = (r - g) / d + 4; H *= 60; if (H < 0) H += 360; } return [H, l * 100, s * 100]; };
  const hls2rgb = ([H, l, s]) => { l /= 100; s /= 100; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((H / 60) % 2 - 1)), m = l - c / 2; let r = 0, g = 0, b = 0; const k = Math.floor(H / 60) % 6; [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][k].forEach((v, i) => { if (i === 0) r = v; else if (i === 1) g = v; else b = v; }); return [r + m, g + m, b + m].map(v => Math.round(cl(v, 0, 1) * 255)); };
  const rgb2yiq = ([r, g, b]) => { const Y = .299 * r + .587 * g + .114 * b, I = .596 * r - .274 * g - .322 * b, Q = .211 * r - .523 * g + .312 * b; return [Y, (I / .5957 + 255) / 2, (Q / .5226 + 255) / 2]; };
  const yiq2rgb = ([Y, i, q]) => { const I = (i * 2 - 255) * .5957, Q = (q * 2 - 255) * .5226; return [Y + .956 * I + .621 * Q, Y - .272 * I - .647 * Q, Y - 1.106 * I + 1.703 * Q].map(v => Math.round(cl(v, 0, 255))); };
  const lin = c => { c /= 255; return c <= .04045 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); };
  const gam = c => 255 * (c <= .0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - .055);
  const rgb2lab = ([r, g, b]) => { r = lin(r); g = lin(g); b = lin(b); const X = (.4124 * r + .3576 * g + .1805 * b) / .95047, Y = .2126 * r + .7152 * g + .0722 * b, Z = (.0193 * r + .1192 * g + .9505 * b) / 1.08883, f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))]; };
  const lab2rgb = ([L, a, b]) => { const fy = (L + 16) / 116, fx = fy + a / 500, fz = fy - b / 200, fi = t => t * t * t > .008856 ? t * t * t : (t - 16 / 116) / 7.787, X = fi(fx) * .95047, Y = fi(fy), Z = fi(fz) * 1.08883; return [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map(v => Math.round(cl(gam(cl(v, 0, 1)), 0, 255))); };
  const NAMES = [['Schwarz', 0, 0, 0], ['Weiß', 255, 255, 255], ['Grau', 128, 128, 128], ['Hellgrau', 200, 200, 200], ['Dunkelgrau', 64, 64, 64], ['Rot', 227, 30, 36], ['Dunkelrot', 140, 0, 20], ['Orange', 255, 140, 0], ['Gelb', 255, 237, 0], ['Hellgrün', 140, 200, 60], ['Grün', 0, 150, 60], ['Dunkelgrün', 0, 90, 40], ['Türkis', 0, 170, 170], ['Cyan', 0, 174, 239], ['Blau', 0, 90, 200], ['Dunkelblau', 20, 30, 120], ['Violett', 110, 50, 150], ['Magenta', 230, 0, 126], ['Rosa', 245, 160, 190], ['Braun', 130, 80, 40], ['Beige', 225, 200, 160]];
  const nameOf = ([r, g, b]) => { let best = null, bd = 1e9; NAMES.forEach(n => { const d = (n[1] - r) ** 2 + (n[2] - g) ** 2 + (n[3] - b) ** 2; if (d < bd) { bd = d; best = n[0]; } }); return best; };

  SD.pickColor = function (initial, title, cb, allowNone) {
    const mode0 = SD.doc().colorMode === 'RGB' ? 'rgb' : 'cmyk';
    const orig = initial ? U.clone(initial) : U.cmyk(0, 0, 0, 100);
    let col = U.clone(orig), hsb = rgb2hsb(U.toRgb(col)), view = 'views';
    const rgbNow = () => U.toRgb(col).map(Math.round);
    const setRgb = rgb => { rgb = rgb.map(v => cl(Math.round(v), 0, 255)); col = col.m === 'cmyk' ? U.toMode(U.rgb(...rgb), 'cmyk') : U.rgb(...rgb); };
    const setHsb = a => { hsb = a; setRgb(hsb2rgb(a)); };
    /* Bildfläche */
    const SZ = 336, sb = h('canvas', { width: SZ, height: SZ, class: 'cd-sb' }), hue = h('canvas', { width: SZ, height: 22, class: 'cd-hue' });
    const left = h('div', { class: 'cd-left' });
    function drawSB() {
      const c = sb.getContext('2d'), g1 = c.createLinearGradient(0, 0, SZ, 0); g1.addColorStop(0, '#fff'); g1.addColorStop(1, `rgb(${hsb2rgb([hsb[0], 100, 100]).join(',')})`);
      c.fillStyle = g1; c.fillRect(0, 0, SZ, SZ); const g2 = c.createLinearGradient(0, 0, 0, SZ); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, '#000'); c.fillStyle = g2; c.fillRect(0, 0, SZ, SZ);
      const x = hsb[1] / 100 * SZ, y = (1 - hsb[2] / 100) * SZ; c.lineWidth = 1.5; c.strokeStyle = '#000'; c.strokeRect(x - 7, y - 7, 14, 14); c.strokeStyle = '#fff'; c.strokeRect(x - 6, y - 6, 12, 12);
      const d = hue.getContext('2d'), g = d.createLinearGradient(0, 0, SZ, 0); ['#f00', '#ff0', '#0f0', '#0ff', '#00f', '#f0f', '#f00'].forEach((s, i) => g.addColorStop(i / 6, s)); d.fillStyle = g; d.fillRect(0, 0, SZ, 22);
      const hx = hsb[0] / 360 * (SZ - 6) + 3; d.strokeStyle = '#000'; d.lineWidth = 2; d.strokeRect(hx - 3, 1, 6, 20); d.strokeStyle = '#fff'; d.lineWidth = 1; d.strokeRect(hx - 2, 2, 4, 18);
    }
    const drag = (el, f) => { el.addEventListener('pointerdown', e => { el.setPointerCapture(e.pointerId); const m = ev => { const r = el.getBoundingClientRect(); f(cl((ev.clientX - r.left) / r.width, 0, 1), cl((ev.clientY - r.top) / r.height, 0, 1)); }; m(e); const up = () => { el.removeEventListener('pointermove', m); el.removeEventListener('pointerup', up); }; el.addEventListener('pointermove', m); el.addEventListener('pointerup', up); }); };
    drag(sb, (x, y) => { setHsb([hsb[0], x * 100, (1 - y) * 100]); sync(true); });
    drag(hue, x => { setHsb([x * 360, hsb[1] || 0, hsb[2]]); sync(true); });
    const prev = h('div', { class: 'cd-prev', title: 'Neue Farbe' }), oldp = h('div', { class: 'cd-old', title: 'Ursprüngliche Farbe' });
    const swap = h('button', { class: 'pbtn', title: 'Ursprüngliche Farbe wiederherstellen', html: ic('undo', 22), onclick: () => { col = U.clone(orig); hsb = rgb2hsb(U.toRgb(col)); sync(); } });
    const eye = h('button', { class: 'pbtn', title: 'Farbe vom Bildschirm aufnehmen', html: ic('pipette', 22), onclick: async () => { if (!window.EyeDropper) { SD.toast('Die Bildschirm-Pipette wird von diesem Browser nicht unterstützt.'); return; } try { const r = await new EyeDropper().open(), v = U.fromHex(r.sRGBHex); if (v) { setRgb(U.toRgb(v)); hsb = rgb2hsb(rgbNow()); sync(); } } catch (e) { } } });
    const palBox = h('div', { class: 'cd-palbox' });
    const palView = h('div', { class: 'cd-pal' });
    const palSel = h('select', { class: 'cd-sel', style: 'margin:0 0 6px;width:100%' }, h('option', { value: 'cur' }, 'Aktuelle Palette'), h('option', { value: 'pt' }, 'PANTONE (alle)'));
    const palQ = h('input', { type: 'search', placeholder: 'PANTONE suchen, z. B. 185', style: 'display:none;width:100%;box-sizing:border-box;margin:0 0 6px;padding:5px 7px' });
    let ptName = '';
    const fillPal = () => {
      palView.innerHTML = ''; const pt = palSel.value === 'pt'; palQ.style.display = pt ? '' : 'none';
      if (!pt) { (SD.PAL || []).forEach(c => palView.append(h('div', { class: 'sw', style: `background:${U.css(c)}`, title: (c.name ? c.name + ' – ' : '') + U.colLabel(c), onclick: () => { ptName = c.name || ''; col = U.toMode(U.clone(c), col.m); hsb = rgb2hsb(rgbNow()); sync(); } }))); return; }
      const t = palQ.value.trim().toLowerCase().replace(/^pantone\s*/, '');
      (SD.PANTONE || []).filter(p => !t || p[0].toLowerCase().replace('pantone ', '').includes(t)).forEach(p => palView.append(h('div', { class: 'sw', style: `background:rgb(${p[5]},${p[6]},${p[7]})`, title: p[0] + ' – C:' + p[1] + ' M:' + p[2] + ' Y:' + p[3] + ' K:' + p[4],
        onclick: () => { ptName = p[0]; col = col.m === 'rgb' ? U.rgb(p[5], p[6], p[7]) : U.cmyk(p[1], p[2], p[3], p[4]); hsb = rgb2hsb(rgbNow()); sync(); nameIn.value = p[0]; } })));
    };
    palSel.addEventListener('change', fillPal); palQ.addEventListener('input', fillPal); fillPal();
    palBox.append(palSel, palQ, palView);
    const viewSel = h('select', { class: 'cd-sel' }, h('option', {}, 'HSB - Auf Farbton basierend'));
    const rb = (id, label) => h('label', { class: 'cd-radio' }, h('input', { type: 'radio', name: 'cdv', checked: id === view, onchange: () => { view = id; layout(); } }), label);
    function layout() { left.innerHTML = ''; left.append(h('div', { class: 'cd-radios' }, rb('views', 'Farbansichten'), rb('pal', 'Farbpaletten'))); if (view === 'views') left.append(viewSel, sb, hue); else left.append(palBox); left.append(h('div', { class: 'cd-prevrow' }, h('div', { class: 'cd-pvbox' }, prev, oldp), swap, h('span', { style: 'flex:1' }), eye)); sync(); }
    /* Felder */
    const fields = [];
    function F(label, get, set, max, w) {
      const inp = h('input', { type: 'text', class: 'cd-in' }); inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { inp.blur(); } });
      inp.addEventListener('change', () => { const v = parseFloat(String(inp.value).replace(',', '.')); if (!isNaN(v)) set(v); sync(); });
      fields.push(() => { if (document.activeElement !== inp) inp.value = Math.round(get()); });
      return h('label', { class: 'cd-f' }, h('span', {}, label + ':'), inp);
    }
    const cm = () => U.toMode(U.clone(col), 'cmyk').v;
    const setC = (i, v) => { const a = cm().slice(); a[i] = cl(v, 0, 100); col = col.m === 'cmyk' ? U.cmyk(...a) : U.toMode(U.cmyk(...a), 'rgb'); hsb = rgb2hsb(rgbNow()); };
    const from = (fn, to, i) => ({ get: () => fn(rgbNow())[i], set: v => { const a = fn(rgbNow()).slice(); a[i] = v; const r = to(a); setRgb(r); hsb = rgb2hsb(rgbNow()); if (fn === rgb2hsb) hsb = a; } });
    const mkF = (lab, fn, to, i) => { const q = from(fn, to, i); return F(lab, q.get, q.set); };
    const id = a => a;
    const hex = h('input', { type: 'text', class: 'cd-in cd-hex', maxlength: 7 }); hex.addEventListener('keydown', e => e.stopPropagation()); hex.addEventListener('change', () => { const v = U.fromHex(hex.value); if (v) { setRgb(U.toRgb(v)); hsb = rgb2hsb(rgbNow()); } sync(); }); fields.push(() => { if (document.activeElement !== hex) hex.value = U.hex(col).toUpperCase(); });
    const model = h('select', { class: 'cd-sel', onchange: e => { col = U.toMode(col, e.target.value); sync(); } }, h('option', { value: 'cmyk' }, 'CMYK'), h('option', { value: 'rgb' }, 'RGB')); model.value = col.m;
    const nameIn = h('input', { type: 'text', class: 'cd-name', readOnly: true });
    const grid = h('div', { class: 'cd-grid' },
      h('div', { class: 'cd-col' }, ...['R', 'G', 'B'].map((l, i) => mkF(l, id, id, i)), h('label', { class: 'cd-f' }, hex)),
      h('div', { class: 'cd-col' }, ...['C', 'M', 'Y', 'K'].map((l, i) => F(l, () => cm()[i], v => setC(i, v)))),
      h('div', { class: 'cd-col' }, mkF('L', rgb2lab, lab2rgb, 0), mkF('a', rgb2lab, lab2rgb, 1), mkF('b', rgb2lab, lab2rgb, 2)),
      h('div', { class: 'cd-col' }, mkF('H', rgb2hsb, hsb2rgb, 0), mkF('S', rgb2hsb, hsb2rgb, 1), mkF('B', rgb2hsb, hsb2rgb, 2)),
      h('div', { class: 'cd-col' }, mkF('H', rgb2hls, hls2rgb, 0), mkF('L', rgb2hls, hls2rgb, 1), mkF('S', rgb2hls, hls2rgb, 2)),
      h('div', { class: 'cd-col' }, mkF('Y', rgb2yiq, yiq2rgb, 0), mkF('I', rgb2yiq, yiq2rgb, 1), mkF('Q', rgb2yiq, yiq2rgb, 2)));
    /* RGB-Felder editieren hsb nicht über from(): Korrektur der Farbton-Erhaltung */
    function sync(keep) {
      prev.style.background = U.css(col); oldp.style.background = U.css(orig);
      const rgb = rgbNow(); if (!keep) { const n = rgb2hsb(rgb); if (n[1] > 0 && n[2] > 0) hsb = n; else hsb = [hsb[0], n[1], n[2]]; }
      fields.forEach(f => f()); model.value = col.m; nameIn.value = nameOf(rgb);
      if (view === 'views') drawSB();
    }
    const right = h('div', { class: 'cd-right' }, h('div', { class: 'cd-lab' }, 'Farbmodell:'), model, h('div', { class: 'cd-lab' }, 'Name:'), nameIn, grid);
    const body = h('div', { class: 'cd-wrap' }, left, right);
    layout();
    const buttons = [{ label: 'Abbrechen' }];
    if (allowNone) buttons.push({ label: 'Keine Farbe', onclick: () => cb(null) });
    buttons.push({ label: 'OK', primary: true, onclick: () => cb(col) });
    SD.dialog({ title: title || 'Gleichmäßige Füllung', width: 800, body, buttons });
  };
})(window.SD);
