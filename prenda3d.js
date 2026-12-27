/* =====================================================================
   Yuzu — prenda en 3D (Three.js, compartido por la tienda y el admin)
   La camiseta se modela a partir de la silueta de las fotos de plantilla
   (images/plantillas/{prenda}-negro-{frente|espalda}.jpg) y se "infla"
   para darle volumen. Como textura lleva el mockup real (con sus pliegues).
   Al cambiar de talla la prenda crece o se achica y el diseño conserva su
   tamaño impreso en cm (la lámina DTF no cambia), igual que en la vida real.
   Uso:
     YuzuPrenda3D.montar(div, cfg, { talla: 'L', giro: true })  → Promise<visor>
     YuzuPrenda3D.abrir(cfg, { talla: 'M', titulo: 'Nombre' })     → visor a pantalla completa
     cfg = { prenda, color, versiones, iVersion, ajuste, opc }    (lo mismo que YuzuMockup.generar)
   ===================================================================== */
var YuzuPrenda3D = (function () {
  var BASE = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^\/]*$/, '');
  var URL_THREE = BASE + 'vendor/three.module.min.js';
  var W = 1080, H = 1440, ESC = 4;              // fotos 1080×1440, máscara a 1/4
  var PASO = 2;                                 // malla: 1 vértice cada 2 celdas de máscara (8 px de foto)

  // Medidas en plano (ancho de pecho × largo, cm). La foto de plantilla es la talla de referencia.
  var TALLAS = {
    boxy: { S: [51, 66], M: [56, 71], L: [61, 74], XL: [66, 76] },
    unisex: { XS: [41, 61], S: [46, 69], M: [51, 71], L: [56, 74], XL: [61, 76], '2XL': [66, 79], '3XL': [71, 81] }
  };
  var REF = 'L';
  function tablaDe(prenda) {
    if (prenda === 'boxy') return (typeof MEDIDAS !== 'undefined' && MEDIDAS.L) ? MEDIDAS : TALLAS.boxy;
    return (typeof MEDIDAS_UNISEX !== 'undefined' && MEDIDAS_UNISEX.L) ? MEDIDAS_UNISEX : TALLAS.unisex;
  }
  function escalaTalla(prenda, talla) {
    var t = tablaDe(prenda), r = t[REF], m = t[talla] || r;
    return { sx: m[0] / r[0], sy: m[1] / r[1], cm: m };
  }

  var T = null;
  function three() { return T || (T = import(URL_THREE)); }
  // Devuelve el control al navegador entre pasos pesados: así armar la prenda nunca traba el scroll ni los toques
  function pausa(v) { return new Promise(function (ok) { if (window.scheduler && scheduler.yield) scheduler.yield().then(function () { ok(v); }); else setTimeout(function () { ok(v); }, 0); }); }
  function soportado() {
    try { var c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
  }
  function cmPx(prenda) { return (YuzuMockup.PRENDAS[prenda] || {}).cmPx || 0.1; }

  // ---------- Silueta: máscara, distancia con signo y malla ----------
  var SIL = {};
  function silueta(prenda) {
    if (SIL[prenda]) return SIL[prenda];
    var r = YuzuMockup.RUTA + prenda + '-negro-';
    return (SIL[prenda] = Promise.all([YuzuMockup.cargar(r + 'frente.jpg'), YuzuMockup.cargar(r + 'espalda.jpg')]).then(pausa).then(function (im) {
      var mw = W / ESC, mh = H / ESC, n = mw * mh;
      var cv = document.createElement('canvas'); cv.width = mw; cv.height = mh;
      var x = cv.getContext('2d', { willReadFrequently: true });
      function mascara(img, espejo) {
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, mw, mh);
        if (espejo) { x.translate(mw, 0); x.scale(-1, 1); }
        x.drawImage(img, 0, 0, mw, mh);
        var d = x.getImageData(0, 0, mw, mh).data, claro = new Uint8Array(n), fondo = new Uint8Array(n), pila = [];
        for (var i = 0; i < n; i++) claro[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) > 185 ? 1 : 0;
        function sem(i) { if (claro[i] && !fondo[i]) { fondo[i] = 1; pila.push(i); } }
        for (var a = 0; a < mw; a++) { sem(a); sem(n - mw + a); }
        for (var b = 0; b < mh; b++) { sem(b * mw); sem(b * mw + mw - 1); }
        while (pila.length) { var k = pila.pop(), cx = k % mw; if (cx > 0) sem(k - 1); if (cx < mw - 1) sem(k + 1); if (k >= mw) sem(k - mw); if (k < n - mw) sem(k + mw); }
        var m = new Uint8Array(n); for (var j = 0; j < n; j++) m[j] = fondo[j] ? 0 : 1;
        return m;
      }
      var mf = mascara(im[0], false), mb = mascara(im[1], false), mbE = mascara(im[1], true), u = new Uint8Array(n);
      for (var i = 0; i < n; i++) u[i] = mf[i] || mbE[i] ? 1 : 0;
      var sd = distancia(u, mw, mh);
      for (var p = 0; p < 3; p++) sd = suavizar(sd, mw, mh);
      var y0 = mh, y1 = 0; for (var q = 0; q < n; q++) if (u[q]) { var yy = (q / mw) | 0; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
      return { mw: mw, mh: mh, sd: sd, cuello: y0 * ESC, abajo: y1 * ESC, alfa: { frente: alfaCanvas(erosionar(mf, mw, mh), mw, mh), espalda: alfaCanvas(erosionar(mb, mw, mh), mw, mh) } };
    }));
  }
  // Distancia (chaflán 3-4) adentro positiva, afuera negativa, en celdas de máscara
  function distancia(m, w, h) {
    function dt(dentro) {
      var INF = 1e9, d = new Float32Array(w * h);
      for (var i = 0; i < w * h; i++) d[i] = (m[i] === (dentro ? 1 : 0)) ? INF : 0;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
        var k = y * w + x, v = d[k]; if (!v) continue;
        if (x > 0) v = Math.min(v, d[k - 1] + 3);
        if (y > 0) { v = Math.min(v, d[k - w] + 3); if (x > 0) v = Math.min(v, d[k - w - 1] + 4); if (x < w - 1) v = Math.min(v, d[k - w + 1] + 4); }
        d[k] = v;
      }
      for (var y2 = h - 1; y2 >= 0; y2--) for (var x2 = w - 1; x2 >= 0; x2--) {
        var k2 = y2 * w + x2, v2 = d[k2]; if (!v2) continue;
        if (x2 < w - 1) v2 = Math.min(v2, d[k2 + 1] + 3);
        if (y2 < h - 1) { v2 = Math.min(v2, d[k2 + w] + 3); if (x2 < w - 1) v2 = Math.min(v2, d[k2 + w + 1] + 4); if (x2 > 0) v2 = Math.min(v2, d[k2 + w - 1] + 4); }
        d[k2] = v2;
      }
      return d;
    }
    var a = dt(true), b = dt(false), s = new Float32Array(w * h);
    for (var i = 0; i < w * h; i++) s[i] = m[i] ? (a[i] / 3 - 0.5) : -(b[i] / 3 - 0.5);
    return s;
  }
  function suavizar(s, w, h) {
    var o = new Float32Array(w * h);
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var t = 0, c = 0;
      for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) { var X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; t += s[Y * w + X]; c++; }
      o[y * w + x] = t / c;
    }
    return o;
  }
  function erosionar(m, w, h) {
    var o = new Uint8Array(w * h);
    for (var y = 1; y < h - 1; y++) for (var x = 1; x < w - 1; x++) { var k = y * w + x; o[k] = m[k] && m[k - 1] && m[k + 1] && m[k - w] && m[k + w] ? 1 : 0; }
    return o;
  }
  function alfaCanvas(m, w, h) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var x = c.getContext('2d'), d = x.createImageData(w, h);
    for (var i = 0; i < w * h; i++) { d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = 255; d.data[i * 4 + 3] = m[i] ? 255 : 0; }
    x.putImageData(d, 0, 0); return c;
  }

  // Malla de una cara (frente o espalda) en cm, centrada
  function malla(THREE, S, prenda, cara) {
    var mw = S.mw, mh = S.mh, sd = S.sd, cp = cmPx(prenda), cmCelda = ESC * cp;
    var nx = Math.floor((mw - 1) / PASO) + 1, ny = Math.floor((mh - 1) / PASO) + 1;
    var R = 11, PROF = prenda === 'hoodie' ? 12 : 9.5;
    function s(x, y) { x = Math.max(0, Math.min(mw - 1.001, x)); y = Math.max(0, Math.min(mh - 1.001, y)); var x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, k = y0 * mw + x0; return sd[k] * (1 - fx) * (1 - fy) + sd[k + 1] * fx * (1 - fy) + sd[k + mw] * (1 - fx) * fy + sd[k + mw + 1] * fx * fy; }
    var cy = (S.cuello + S.abajo) / 2;
    var pos = [], uv = [], idx = [], mapa = new Int32Array(nx * ny).fill(-1), dentro = new Uint8Array(nx * ny);
    for (var j = 0; j < ny; j++) for (var i = 0; i < nx; i++) dentro[j * nx + i] = s(i * PASO, j * PASO) > 0 ? 1 : 0;
    function vert(i, j) {
      var k = j * nx + i; if (mapa[k] >= 0) return mapa[k];
      var x = i * PASO, y = j * PASO, v = s(x, y);
      if (v < 0.35) { // se lleva al borde exacto siguiendo el gradiente
        for (var it = 0; it < 3; it++) { var gx = s(x + 0.5, y) - s(x - 0.5, y), gy = s(x, y + 0.5) - s(x, y - 0.5), g = Math.hypot(gx, gy) || 1; v = s(x, y); x += gx / g * -v; y += gy / g * -v; }
        v = 0;
      }
      var px = (x + 0.5) * ESC, py = (y + 0.5) * ESC, d = Math.max(0, v) * cmCelda, t = Math.min(1, d / R);
      var z = PROF * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t)));
      z *= 1 - 0.18 * Math.max(0, (py - S.cuello) / (S.abajo - S.cuello) - 0.75) / 0.25; // el ruedo se aplana un poco
      pos.push((px - W / 2) * cp, (cy - py) * cp, cara === 'frente' ? z : -z);
      uv.push(cara === 'frente' ? px / W : 1 - px / W, 1 - py / H);
      return (mapa[k] = pos.length / 3 - 1);
    }
    for (var j2 = 0; j2 < ny - 1; j2++) for (var i2 = 0; i2 < nx - 1; i2++) {
      var a = j2 * nx + i2; if (!(dentro[a] || dentro[a + 1] || dentro[a + nx] || dentro[a + nx + 1])) continue;
      var v00 = vert(i2, j2), v10 = vert(i2 + 1, j2), v01 = vert(i2, j2 + 1), v11 = vert(i2 + 1, j2 + 1);
      if (cara === 'frente') idx.push(v00, v01, v10, v10, v01, v11); else idx.push(v00, v10, v01, v10, v11, v01);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  // Profundidad de la tela en un punto de la foto del frente (misma cuenta que malla())
  function fondoZ(S, prenda) {
    var mw = S.mw, mh = S.mh, sd = S.sd, cm = ESC * cmPx(prenda), R = 11, PROF = prenda === 'hoodie' ? 12 : 9.5;
    return function (px, py) {
      var x = Math.max(0, Math.min(mw - 1.001, px / ESC - 0.5)), y = Math.max(0, Math.min(mh - 1.001, py / ESC - 0.5)), x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0, k = y0 * mw + x0;
      var v = sd[k] * (1 - fx) * (1 - fy) + sd[k + 1] * fx * (1 - fy) + sd[k + mw] * (1 - fx) * fy + sd[k + mw + 1] * fx * fy, t = Math.min(1, Math.max(0, v) * cm / R);
      return PROF * Math.sqrt(Math.max(0, 1 - (1 - t) * (1 - t))) * (1 - 0.18 * Math.max(0, (py - S.cuello) / (S.abajo - S.cuello) - 0.75) / 0.25);
    };
  }

  // ---------- El diseño a su tamaño en cm para una talla ----------
  // La foto es siempre la de la talla L y el diseño conserva sus cm: en una talla más chica ocupa más prenda
  // y en una más grande, menos. Lo usan la textura de la 3D y la vista plana, para que las dos muestren lo mismo.
  function rectTalla(rc, e, cuello) {
    var cx = rc.x + rc.w / 2, w = rc.w / e.sx, h = rc.h / e.sx;
    return { x: Math.round(W / 2 + (cx - W / 2) / e.sx - w / 2), y: Math.round(cuello + (rc.y - cuello) / e.sy), w: Math.round(w), h: Math.round(h) };
  }
  function tallasDe(prenda) { return Object.keys(tablaDe(prenda || 'boxy')); }
  // Para YuzuMockup.generarVistas(…, tr): promesa con la función que lleva cada pieza a esa talla,
  // o con null si es la talla de la foto (no hay nada que mover). La vista de lado no existe en 3D: ahí solo cambia el tamaño.
  function ajusteTalla(prenda, talla) {
    prenda = prenda || 'boxy';
    if (!talla || talla === REF || !tablaDe(prenda)[talla]) return Promise.resolve(null);
    var e = escalaTalla(prenda, talla);
    return silueta(prenda).then(function (S) {
      return function (rc, pz, vista) {
        if (vista === 'frente' || vista === 'espalda') return rectTalla(rc, e, S.cuello);
        var w = rc.w / e.sx, h = rc.h / e.sx;
        return { x: Math.round(rc.x + rc.w / 2 - w / 2), y: Math.round(rc.y + rc.h / 2 - h / 2), w: Math.round(w), h: Math.round(h) };
      };
    });
  }

  // ---------- Texturas: mockup real, con el diseño a su tamaño en cm para la talla ----------
  function textura(cfg, vista, talla, S) {
    var prenda = cfg.prenda || 'boxy', color = cfg.color || 'Negro', f = YuzuMockup.fuente(prenda, color, vista);
    if (!f) return Promise.reject(new Error('Sin foto de ' + vista));
    var hay = cfg.versiones && cfg.versiones.length ? YuzuMockup.capasDe(prenda, color, vista, cfg.versiones, cfg.iVersion || 0, cfg.ajuste, cfg.opc) : Promise.resolve([]);
    return Promise.all([YuzuMockup.cargar(f.foto), hay]).then(pausa).then(function (r) {
      var e = escalaTalla(prenda, talla), info = [];
      var capas = r[1].map(function (c) {
        info.push({ pz: c.pz, cm: [c.rect.w * cmPx(prenda), c.rect.h * cmPx(prenda)] });
        return { pz: c.pz, img: c.img, rect: rectTalla(c.rect, e, S.cuello), rot: c.rot, espejo: c.espejo };
      });
      var cv = YuzuMockup.componer(r[0], f.tinte, capas);
      return pausa().then(function () { return { canvas: sangrar(cv, siluetaLlena(S, vista), YuzuMockup.HEX[color] || '#888'), info: info }; });
    });
  }
  // Silueta a tamaño completo, sin 2 px del borde: ahí la foto trae el blanco del fondo mezclado (la línea blanca del contorno).
  // Es la misma para todas las texturas de una vista: se arma una sola vez.
  function siluetaLlena(S, vista) {
    S.llena = S.llena || {};
    if (S.llena[vista]) return S.llena[vista];
    var alfa = S.alfa[vista], o = document.createElement('canvas'); o.width = W; o.height = H;
    var g = o.getContext('2d'); g.imageSmoothingEnabled = true;
    g.drawImage(alfa, 0, 0, W, H);
    g.globalCompositeOperation = 'destination-in';
    [[2, 0], [-2, 0], [0, 2], [0, -2]].forEach(function (d) { g.drawImage(alfa, d[0], d[1], W, H); });
    return (S.llena[vista] = o);
  }
  // Quita el fondo de la foto y estira el borde de la tela hacia afuera (así la costura no muestra blanco)
  function sangrar(cv, sil, hex) {
    var o = document.createElement('canvas'); o.width = W; o.height = H;
    var g = o.getContext('2d'); g.imageSmoothingEnabled = true;
    g.drawImage(cv, 0, 0);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(sil, 0, 0);
    // El estirado hacia afuera se arma a 1/4 de resolución (16 veces menos píxeles que antes): afuera de la silueta
    // solo hace falta el color de la tela del borde, no el detalle. Mismo alcance que antes: 4 + 8 + 16 + 32 + 64 px.
    var w4 = Math.round(W / 4), h4 = Math.round(H / 4);
    var q = document.createElement('canvas'); q.width = w4; q.height = h4; var qg = q.getContext('2d');
    qg.imageSmoothingEnabled = true; qg.drawImage(o, 0, 0, w4, h4);
    var tmp = document.createElement('canvas'); tmp.width = w4; tmp.height = h4; var tg = tmp.getContext('2d');
    qg.globalCompositeOperation = 'destination-over';
    [1, 2, 4, 8, 16].forEach(function (r) {
      tg.clearRect(0, 0, w4, h4); tg.drawImage(q, 0, 0);
      for (var a = 0; a < 8; a++) { var an = a * Math.PI / 4; qg.drawImage(tmp, Math.round(Math.cos(an) * r), Math.round(Math.sin(an) * r)); }
    });
    qg.fillStyle = hex; qg.fillRect(0, 0, w4, h4);
    g.globalCompositeOperation = 'destination-over'; g.drawImage(q, 0, 0, W, H);
    g.globalCompositeOperation = 'source-over';
    return o;
  }

  // ---------- Visor ----------
  var CSS = '.y3d{position:relative;width:100%;height:100%;touch-action:pan-y;cursor:grab;-webkit-user-select:none;user-select:none}.y3d.agarrado{cursor:grabbing}.y3d canvas{display:block;width:100%!important;height:100%!important}' +
    '.y3d-sombra{position:absolute;left:50%;bottom:4%;width:56%;height:7%;transform:translateX(-50%);background:radial-gradient(ellipse at center,rgba(0,0,0,.38),transparent 70%);filter:blur(4px);pointer-events:none}' +
    '.y3d-carga{position:absolute;inset:0;display:grid;place-items:center;font:12px/1.4 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;opacity:.6;pointer-events:none}' +
    '.y3d-modal{position:fixed;inset:0;z-index:9500;background:radial-gradient(ellipse at 50% 42%,#2b2822,#0b0a09 72%);color:#f2f0eb;display:flex;flex-direction:column;opacity:0;transition:opacity .3s}.y3d-modal.on{opacity:1}' +
    '.y3d-modal .y3d{flex:1;touch-action:none}.y3d-cab{display:flex;align-items:center;justify-content:space-between;padding:14px 18px;gap:12px}.y3d-cab b{font:600 15px/1.2 system-ui,sans-serif}.y3d-x{width:40px;height:40px;border:1px solid rgba(255,255,255,.25);background:none;color:inherit;font-size:18px;cursor:pointer}.y3d-raro{margin-left:auto;display:inline-flex;align-items:center;gap:8px;min-height:36px;padding:0 14px 0 8px;border-radius:30px;border:1px solid rgba(255,255,255,.22);background:rgba(10,10,9,.6);color:inherit;font:600 10px/1 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;white-space:nowrap;cursor:pointer;transition:background .25s,color .25s}.y3d-raro i{width:18px;height:18px;flex:none;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;background:#c3c24d;color:#0b0b0a;font:700 11px/1 ui-monospace,monospace;font-style:normal;letter-spacing:0}.y3d-raro:hover{background:#c3c24d;color:#0b0b0a}.y3d-raro:hover i{background:#0b0b0a;color:#c3c24d}@media(max-width:520px){.y3d-raro .mas{display:none}}' +
    '.y3d-pie{padding:12px 18px 20px;display:flex;flex-direction:column;gap:10px;align-items:center}.y3d-tallas{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.y3d-tallas button{min-width:46px;padding:9px 0;border:1px solid rgba(255,255,255,.28);background:none;color:inherit;font:12px ui-monospace,monospace;cursor:pointer;transition:background .2s,color .2s}.y3d-tallas button.on{background:#c3c24d;border-color:#c3c24d;color:#111}' +
    '.y3d-dato{font:11px/1.5 ui-monospace,monospace;letter-spacing:.06em;opacity:.75;text-align:center}.y3d-vistas{display:flex;gap:6px}.y3d-vistas button{padding:7px 12px;border:1px solid rgba(255,255,255,.2);background:none;color:inherit;font:11px ui-monospace,monospace;text-transform:uppercase;letter-spacing:.1em;cursor:pointer}';
  function estilos() { if (document.getElementById('y3d-css')) return; var s = document.createElement('style'); s.id = 'y3d-css'; s.textContent = CSS; document.head.appendChild(s); }

  function montar(cont, cfg, op) {
    op = op || {}; estilos();
    if (!soportado()) return Promise.reject(new Error('Este navegador no tiene WebGL'));
    var raiz = document.createElement('div'); raiz.className = 'y3d';
    raiz.innerHTML = '<div class="y3d-sombra"></div><div class="y3d-carga">Armando la prenda…</div>';
    cont.appendChild(raiz);
    if (op.modal) raiz.style.touchAction = 'none';
    var prenda = (cfg.prenda = cfg.prenda || 'boxy');
    return Promise.all([three(), silueta(prenda)]).then(pausa).then(function (r) {
      var THREE = r[0], S = r[1];
      var ren = new THREE.WebGLRenderer({ antialias: !op.externo, alpha: true, powerPreference: 'low-power' });
      ren.setPixelRatio(Math.min(window.devicePixelRatio || 1, op.modal ? 2 : op.externo ? 1.25 : 1.5));
      ren.outputColorSpace = THREE.SRGBColorSpace;
      raiz.insertBefore(ren.domElement, raiz.firstChild);
      var escena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 10, 2000);
      escena.add(new THREE.HemisphereLight(0xffffff, 0x9a9488, 2.1));
      var sol = new THREE.DirectionalLight(0xffffff, 1.15); sol.position.set(60, 120, 160); escena.add(sol);
      var contra = new THREE.DirectionalLight(0xfff1d6, 0.9); contra.position.set(-140, 60, -120); escena.add(contra);
      var grupo = new THREE.Group(); escena.add(grupo);
      var cuerpo = new THREE.Group(); grupo.add(cuerpo);
      var gF = malla(THREE, S, prenda, 'frente'), gB = malla(THREE, S, prenda, 'espalda');
      // Tela de algodón: brillo «sheen» suave (como el que tiene la tela al rozar la luz) y relieve fino de tejido.
      // Sin esto la camiseta se ve de plástico.
      var tejido = (function () {
        var N = 64, cv = document.createElement('canvas'); cv.width = cv.height = N;
        var c = cv.getContext('2d'), im = c.createImageData(N, N), s = 98765;
        for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
          s = (s * 1103515245 + 12345) % 2147483648;
          var col = Math.sin((x + (y % 2) * 0.5) * Math.PI * 2 / 2.5) * 0.5 + 0.5, v = 110 + col * 90 + (s / 2147483648 - 0.5) * 50, i = (y * N + x) * 4;
          im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
        }
        c.putImageData(im, 0, 0);
        var tx = new THREE.CanvasTexture(cv); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(70, 90);
        return tx;
      })();
      function mat() {
        return new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, sheen: 0.22, sheenRoughness: 0.8, sheenColor: new THREE.Color(0x8a8a8a), bumpMap: tejido, bumpScale: 0.3 });
      }
      var mF = mat(), mB = mat();
      cuerpo.add(new THREE.Mesh(gF, mF), new THREE.Mesh(gB, mB));
      var altoCm = (S.abajo - S.cuello) * cmPx(prenda);
      var estado = { talla: op.talla || REF, cfg: cfg, ang: op.angulo != null ? op.angulo : -0.5, vel: op.giro === false || op.externo ? 0 : 0.006, arr: null, zoom: 1, vivo: true, visible: true, info: [], tok: 0,
        objAng: op.angulo || 0, objZoom: 1, objX: 0, inclX: 0.05, ladeo: 0 };

      function tamano() {
        var w = raiz.clientWidth || 300, h = raiz.clientHeight || 400;
        ren.setSize(w, h, false); cam.aspect = w / h; camara();
      }
      function camara() {
        var dist = (altoCm * 1.32) / (2 * Math.tan(cam.fov * Math.PI / 360)) / Math.min(1, cam.aspect / 0.62);
        var my = estado.mirar || 0; cam.position.set(0, altoCm * 0.06 + my, dist / estado.zoom); cam.lookAt(0, -altoCm * 0.02 + my, 0); cam.updateProjectionMatrix();
      }
      var cacheTex = {}, listas = {};   // talla → { f, b, info } (texturas ya armadas: cambiar de talla es instantáneo)
      function texturasDe(talla) {
        if (cacheTex[talla]) return cacheTex[talla];
        // Frente y espalda una después de la otra (cada una en su turno): así nunca hay un bloque largo que trabe la página
        var cfgT = estado.cfg, frente;
        return (cacheTex[talla] = textura(cfgT, 'frente', talla, S).then(function (f) { frente = f; return textura(cfgT, 'espalda', talla, S); }).then(function (b) {
          // Se sube a la tarjeta de video ya (en este rato libre) y no en el primer cuadro en que se usa, que suele ser en pleno scroll
          function tx(cv) { var x = new THREE.CanvasTexture(cv); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = Math.min(8, ren.capabilities.getMaxAnisotropy()); if (ren.initTexture && estado.vivo) try { ren.initTexture(x); } catch (e) {} return x; }
          if (cacheTex[talla]) listas[talla] = true;
          return { f: tx(frente.canvas), b: tx(b.canvas), info: frente.info.concat(b.info) };
        }).catch(function (e) { delete cacheTex[talla]; throw e; }));
      }
      function vaciarCache() { Object.keys(cacheTex).forEach(function (k) { cacheTex[k].then(function (t) { t.f.dispose(); t.b.dispose(); }).catch(function () {}); }); cacheTex = {}; listas = {}; }
      function aplicarTalla() {
        var e = escalaTalla(prenda, estado.talla); estado.escala = e;
        if (!estado.objEscala) cuerpo.scale.set(e.sx, e.sy, e.sx);
        estado.objEscala = e;
        var tok = ++estado.tok;
        return texturasDe(estado.talla).then(function (t) {
          if (tok !== estado.tok || !estado.vivo) return;
          mF.map = t.f; mB.map = t.b; mF.needsUpdate = mB.needsUpdate = true;
          estado.info = t.info;
          var c = raiz.querySelector('.y3d-carga'); if (c) c.remove();
          if (op.alCambiar) op.alCambiar(visor);
        });
      }
      // Arrastre: solo horizontal; el vertical sigue siendo scroll de la página
      var ultimoX = 0, ultimoT = 0, movio = false;
      if (op.externo) raiz.style.cursor = 'default', raiz.style.touchAction = 'auto';
      if (!op.externo) raiz.addEventListener('pointerdown', function (e) { if (op.alBajar && op.alBajar(e)) { estado.vel = 0; return; } estado.arr = { x: e.clientX, y: e.clientY, a: estado.ang, id: e.pointerId }; ultimoX = e.clientX; ultimoT = performance.now(); movio = false; bucle(); });
      raiz.addEventListener('pointermove', function (e) {
        var A = estado.arr; if (!A || A.id !== e.pointerId) return;
        var dx = e.clientX - A.x, dy = e.clientY - A.y;
        if (!movio) { if (Math.abs(dx) < 6) return; if (!op.modal && Math.abs(dy) > Math.abs(dx)) { estado.arr = null; return; } movio = true; raiz.classList.add('agarrado'); try { raiz.setPointerCapture(e.pointerId); } catch (er) {} }
        var ahora = performance.now(); estado.vel = (e.clientX - ultimoX) * 0.009 / Math.max(1, (ahora - ultimoT) / 16); ultimoX = e.clientX; ultimoT = ahora;
        estado.ang = A.a + dx * 0.009;
      });
      function soltar() { if (!estado.arr) return; estado.arr = null; raiz.classList.remove('agarrado'); if (Math.abs(estado.vel) < 0.002 && op.giro !== false) estado.vel = 0.006 * (estado.vel < 0 ? -1 : 1); }
      raiz.addEventListener('pointerup', soltar); raiz.addEventListener('pointercancel', soltar);
      raiz.addEventListener('click', function (e) { if (movio) { e.stopPropagation(); e.preventDefault(); movio = false; return; } if (op.alTocar) op.alTocar(); });
      if (op.modal) raiz.addEventListener('wheel', function (e) { e.preventDefault(); if (op.alRodar && op.alRodar(e)) return; estado.zoom = Math.max(0.8, Math.min(2.6, estado.zoom * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); camara(); }, { passive: false });

      var io = new IntersectionObserver(function (es) { estado.visible = es[0].isIntersecting; if (estado.visible) bucle(); }, { rootMargin: '80px' });
      io.observe(raiz);
      var ro = window.ResizeObserver ? new ResizeObserver(tamano) : null; if (ro) ro.observe(raiz); else addEventListener('resize', tamano);
      var corriendo = false;
      function bucle() {
        if (corriendo || !mF.map) return; corriendo = true;   // sin textura todavía no se dibuja (se vería una camiseta blanca)
        (function cuadro() {
          if (!estado.vivo || !estado.visible || document.hidden) { corriendo = false; return; }
          var tt = performance.now();
          if (op.externo) {
            // Modo controlado desde afuera (historia con scroll): se mueve hacia el objetivo y, cuando llega, deja de dibujar.
            // Así no gasta batería ni trabaja mientras nadie hace scroll. Cualquier cambio (angulo, acercar, talla…) lo despierta.
            estado.ang += (estado.objAng - estado.ang) * 0.14; estado.zoom += (estado.objZoom - estado.zoom) * 0.12; estado.mirar = (estado.mirar || 0) + ((estado.objMirar || 0) - (estado.mirar || 0)) * 0.12; camara(); grupo.rotation.x = estado.inclX; grupo.position.x += (estado.objX - grupo.position.x) * 0.12;
            var oe0 = estado.objEscala, quieto = Math.abs(estado.objAng - estado.ang) < 0.001 && Math.abs(estado.objZoom - estado.zoom) < 0.001 && Math.abs((estado.objMirar || 0) - estado.mirar) < 0.02 && Math.abs(estado.objX - grupo.position.x) < 0.02 && (!oe0 || Math.abs(oe0.sx - cuerpo.scale.x) < 0.0005 && Math.abs(oe0.sy - cuerpo.scale.y) < 0.0005);
            estado.quietos = quieto ? (estado.quietos || 0) + 1 : 0;
          }
          else { if (estado.destino != null) { if (estado.arr) estado.destino = null; else { estado.ang += (estado.destino - estado.ang) * 0.16; if (Math.abs(estado.destino - estado.ang) < 0.004) { estado.ang = estado.destino; estado.destino = null; } } } if (!estado.arr) { estado.ang += estado.vel; if (op.giro !== false) estado.vel += ((estado.vel < 0 ? -0.006 : 0.006) - estado.vel) * 0.02; else estado.vel *= 0.95; } grupo.rotation.x = op.reposo ? 0.06 : 0.06 + Math.sin(tt / 1800) * 0.015; }
          var oe = estado.objEscala; if (oe) { cuerpo.scale.x += (oe.sx - cuerpo.scale.x) * 0.12; cuerpo.scale.y += (oe.sy - cuerpo.scale.y) * 0.12; cuerpo.scale.z = cuerpo.scale.x; }
          grupo.rotation.y = estado.ang + (estado.ladeo || 0); grupo.position.y = op.externo || op.reposo ? 0 : Math.sin(tt / 1400) * 0.8;
          ren.render(escena, cam); if (op.alCuadro) op.alCuadro();
          // Modo reposo (vista dentro de un panel): sin flotar ni girar solo; deja de dibujar cuando nadie la toca
          if (op.reposo && !op.externo) {
            var oeR = estado.objEscala, mueve = estado.arr || estado.destino != null || Math.abs(estado.vel) > 0.0004 || (oeR && (Math.abs(oeR.sx - cuerpo.scale.x) > 0.0005 || Math.abs(oeR.sy - cuerpo.scale.y) > 0.0005));
            estado.quietos = mueve ? 0 : (estado.quietos || 0) + 1;
            if (estado.quietos > 2) { corriendo = false; return; }
          }
          if (op.externo && estado.quietos > 2) { corriendo = false; return; }
          requestAnimationFrame(cuadro);
        })();
      }
      document.addEventListener('visibilitychange', function () { if (!document.hidden) bucle(); });

      /* ---------- Para el editor «Mover en 3D» (mueve3d.js): siempre en la talla de la foto ---------- */
      var rayo = null, vivas = null, mallas = cuerpo.children.slice(0, 2);
      // Toque en la pantalla → punto de la prenda en píxeles de foto: { c: 'f' | 'e', x, y } o null si no toca la tela
      function tocar(px, py) {
        var b = ren.domElement.getBoundingClientRect(); if (!b.width) return null;
        rayo = rayo || new THREE.Raycaster();
        rayo.setFromCamera(new THREE.Vector2((px - b.left) / b.width * 2 - 1, 1 - (py - b.top) / b.height * 2), cam);
        var h = rayo.intersectObjects(mallas, false)[0]; if (!h || !h.uv) return null;
        return { c: h.object === mallas[0] ? 'f' : 'e', x: h.uv.x * W, y: (1 - h.uv.y) * H };
      }
      var profundo = fondoZ(S, prenda), cyF = (S.cuello + S.abajo) / 2, cpF = cmPx(prenda), pv = new THREE.Vector3(), nv = new THREE.Vector3();
      // Punto de la foto → pantalla (relativo al visor): { x, y, ve } (ve = si está de este lado)
      function proyectar(c, x, y) {
        var mx = c === 'f' ? x : W - x, z = profundo(mx, y), d = 6, s = c === 'f' ? 1 : -1;
        var zx = (profundo(mx + d, y) - profundo(mx - d, y)) / (2 * d * cpF), zy = (profundo(mx, y + d) - profundo(mx, y - d)) / (2 * d * cpF);
        pv.set((mx - W / 2) * cpF, (cyF - y) * cpF, s * z); nv.set(-zx, zy, 1).normalize(); if (s < 0) nv.set(-zx, zy, -1).normalize();
        cuerpo.updateWorldMatrix(true, false); pv.applyMatrix4(cuerpo.matrixWorld); nv.transformDirection(cuerpo.matrixWorld);
        var ve = nv.dot(new THREE.Vector3().subVectors(cam.position, pv)) > 0;
        pv.project(cam); return { x: (pv.x + 1) / 2 * raiz.clientWidth, y: (1 - pv.y) / 2 * raiz.clientHeight, ve: ve };
      }
      // Pintado en vivo: la prenda lisa se arma una vez y en cada cuadro solo se dibujan las piezas encima.
      // Al soltar, refinar() la deja con los pliegues y el tejido, igual que la foto de la tienda.
      function enVivo() {
        if (vivas) return vivas;
        var lisa = { prenda: prenda, color: cfg.color, versiones: [] };
        return (vivas = textura(lisa, 'frente', REF, S).then(function (f) { return textura(lisa, 'espalda', REF, S).then(function (b) {
          function cara(base) { var cv = document.createElement('canvas'); cv.width = W; cv.height = H; var tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; return { base: base, cv: cv, g: cv.getContext('2d'), tx: tx }; }
          return { f: cara(f.canvas), e: cara(b.canvas) };
        }); }));
      }
      function pintarVivo(capas) {   // capas = { f: [{ img, x, y, w, r, f }], e: [...] }; solo las caras que vengan
        return enVivo().then(function (V) {
          if (!estado.vivo) return; estado.tok++;
          ['f', 'e'].forEach(function (c) {
            var v = V[c]; if (!capas[c]) return;
            var g = v.g; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.drawImage(v.base, 0, 0);
            g.globalAlpha = 0.95; g.imageSmoothingQuality = 'medium';
            capas[c].forEach(function (p) { var m = YuzuMockup.medidas(p.img), h = p.w * m[1] / m[0]; g.setTransform(1, 0, 0, 1, p.x, p.y); g.rotate((p.r || 0) * Math.PI / 180); if (p.f) g.scale(-1, 1); g.drawImage(p.img, -p.w / 2, -h / 2, p.w, h); });
            v.tx.needsUpdate = true; var m0 = c === 'f' ? mF : mB; if (m0.map !== v.tx) { m0.map = v.tx; m0.needsUpdate = true; }
          });
          var ca = raiz.querySelector('.y3d-carga'); if (ca) ca.remove();
          bucle();
        });
      }
      function refinar(c, opc, sigue) {
        return enVivo().then(function (V) { return textura({ prenda: prenda, color: cfg.color, versiones: cfg.versiones, iVersion: cfg.iVersion, ajuste: cfg.ajuste, opc: opc }, c === 'f' ? 'frente' : 'espalda', REF, S).then(function (t) {
          if (!estado.vivo || (sigue && !sigue())) return; var v = V[c]; v.g.setTransform(1, 0, 0, 1, 0, 0); v.g.globalAlpha = 1; v.g.drawImage(t.canvas, 0, 0); v.tx.needsUpdate = true; bucle();
        }); });
      }

      var visor = {
        tocar: tocar, proyectar: proyectar, pintarVivo: pintarVivo, refinar: refinar, dibujar: function () { bucle(); },
        girarSuave: function (a) { estado.vel = 0; var k = Math.round((estado.ang - a) / (2 * Math.PI)); estado.destino = a + k * 2 * Math.PI; bucle(); },
        angulo0: function () { return estado.ang; }, soltarGiro: function () { estado.arr = null; estado.vel = 0; raiz.classList.remove('agarrado'); }, raiz: raiz,
        zoom: function (z) { estado.zoom = Math.max(0.8, Math.min(3.2, z)); camara(); bucle(); }, zoom0: function () { return estado.zoom; },
        dentro: function (c, x, y) { return profundo(c === 'f' ? x : W - x, y) > 0.4; },
        talla: function (t) { if (t && t !== estado.talla) { estado.talla = t; return aplicarTalla().then(function (x) { bucle(); return x; }); } return Promise.resolve(); },
        tallaActual: function () { return estado.talla; },
        lista: function (t) { return !!listas[t]; },
        tallas: function () { return Object.keys(tablaDe(prenda)); },
        medida: function () { return escalaTalla(prenda, estado.talla).cm; },
        diseno: function () { return estado.info; },
        config: function (c) { estado.cfg = c; c.prenda = prenda; vaciarCache(); return aplicarTalla(); },
        precargar: function (lista) { return (lista || []).reduce(function (pr, t) { return pr.then(function () { return new Promise(function (ok) { setTimeout(ok, 60); }); }).then(function () { return texturasDe(t); }).catch(function () {}); }, Promise.resolve()); },
        angulo: function (a) { estado.objAng = a; bucle(); },
        acercar: function (z) { estado.objZoom = z; bucle(); },
        correr: function (x) { estado.objX = x; bucle(); },
        mirar: function (y) { estado.objMirar = y; bucle(); },
        alto: function () { return altoCm; },
        _dbg: function () { return { zoom: estado.zoom, objZoom: estado.objZoom, mirar: estado.mirar, cam: cam.position.toArray(), esc: cuerpo.scale.toArray(), w: raiz.clientWidth, h: raiz.clientHeight, aspect: cam.aspect }; },
        ladear: function (a) { estado.ladeo = a; bucle(); },
        girarA: function (vista) { estado.vel = 0; var obj = vista === 'espalda' ? Math.PI : 0, k = Math.round((estado.ang - obj) / (2 * Math.PI)); estado.ang = obj + k * 2 * Math.PI; },
        captura: function () { ren.render(escena, cam); return ren.domElement.toDataURL('image/png'); },
        destruir: function () { estado.vivo = false; io.disconnect(); if (ro) ro.disconnect(); [gF, gB].forEach(function (g) { g.dispose(); }); vaciarCache(); [mF, mB].forEach(function (m) { m.dispose(); }); ren.dispose(); raiz.remove(); },
        elemento: raiz
      };
      tamano();
      // Los sombreadores se compilan sin trabar la página (si el navegador lo permite) antes del primer cuadro
      return aplicarTalla().then(function () { return ren.compileAsync ? ren.compileAsync(escena, cam).catch(function () {}) : null; })
        .then(function () { bucle(); return visor; });
    }).catch(function (e) { raiz.remove(); throw e; });
  }

  // Visor a pantalla completa: tallas, frente/espalda, medidas reales
  function abrir(cfg, op) {
    op = op || {}; estilos();
    var ov = document.createElement('div'); ov.className = 'y3d-modal';
    ov.innerHTML = '<div class="y3d-cab"><b>' + (op.titulo ? String(op.titulo).replace(/</g, '&lt;') : 'Tu prenda en 3D') + '</b>' + (op.consulta ? '<button type="button" class="y3d-raro"><i aria-hidden="true">?</i>¿Se ve raro?<span class="mas">&nbsp;Consultá</span></button>' : '') + '<button class="y3d-x" aria-label="Cerrar">✕</button></div><div class="y3d-lugar" style="flex:1;display:flex"></div>' +
      '<div class="y3d-pie"><div class="y3d-vistas"><button data-v="frente">Frente</button><button data-v="espalda">Espalda</button></div><div class="y3d-tallas"></div><div class="y3d-dato"></div><div class="y3d-dato" style="opacity:.5">Arrastrá para girar · rueda para acercar</div></div>';
    document.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add('on'); });
    var visor = null, vivo = true;
    function cerrar() { vivo = false; ov.classList.remove('on'); document.removeEventListener('keydown', tecla); setTimeout(function () { if (visor) visor.destruir(); ov.remove(); if (op.alCerrar) op.alCerrar(visor ? visor.tallaActual() : null); }, 300); }
    function tecla(e) { if (e.key === 'Escape') cerrar(); }
    document.addEventListener('keydown', tecla);
    ov.querySelector('.y3d-x').onclick = cerrar;
    var raro = ov.querySelector('.y3d-raro'); if (raro) raro.onclick = function () { op.consulta(); };   // «¿Se ve raro? Consultá» (solo la tienda lo pide)
    function dato() {
      if (!visor) return;
      var m = visor.medida(), d = visor.diseno().filter(function (x) { return x.pz === 'espalda' || x.pz === 'pechoGrande'; })[0] || visor.diseno()[0];
      ov.querySelector('.y3d-dato').textContent = 'Talla ' + visor.tallaActual() + ': ' + m[0] + ' × ' + m[1] + ' cm' + (d ? ' · diseño ' + d.cm[0].toFixed(0) + ' × ' + d.cm[1].toFixed(0) + ' cm (igual en todas las tallas)' : '');
      Array.prototype.forEach.call(ov.querySelectorAll('.y3d-tallas button'), function (b) { b.classList.toggle('on', b.getAttribute('data-t') === visor.tallaActual()); });
    }
    montar(ov.querySelector('.y3d-lugar'), cfg, { talla: op.talla, modal: true, angulo: op.vista === 'espalda' ? Math.PI : 0, giro: false, alCambiar: dato }).then(function (v) {
      if (!vivo) { v.destruir(); return; }
      visor = v;
      ov.querySelector('.y3d-tallas').innerHTML = v.tallas().map(function (t) { return '<button data-t="' + t + '">' + t + '</button>'; }).join('');
      ov.querySelector('.y3d-tallas').onclick = function (e) { var b = e.target.closest('[data-t]'); if (b) v.talla(b.getAttribute('data-t')).then(dato); };
      ov.querySelector('.y3d-vistas').onclick = function (e) { var b = e.target.closest('[data-v]'); if (b) v.girarA(b.getAttribute('data-v')); };
      dato();
    }).catch(function (e) { ov.querySelector('.y3d-lugar').innerHTML = '<p style="margin:auto;opacity:.7">No se pudo mostrar en 3D: ' + e.message + '</p>'; });
    return { cerrar: cerrar };
  }

  return { montar: montar, abrir: abrir, soportado: soportado, TALLAS: TALLAS, REF: REF, escalaTalla: escalaTalla, tallasDe: tallasDe, ajusteTalla: ajusteTalla, precargar: function () { return three(); } };
})();
