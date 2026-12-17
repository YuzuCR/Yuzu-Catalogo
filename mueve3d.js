/* mueve3d.js · «Mover en 3D»: cada pieza del diseño se arrastra sobre la prenda, se agranda, se gira y se voltea, y la prenda da vuelta
   mientras tanto. Lo usan la ficha y la personalizada (el cliente) y el admin (la posición del catálogo).
   Guarda un mapa { id: { c, x, y, w, r, f, o } } en píxeles de foto: ver «Acomodo libre» en mockup.js. Necesita mockup.js y prenda3d.js.
   YuzuMueve3D.abrir({ prenda, color, versiones, iVersion, ajuste, opc, titulo, admin, prendas, colores, alGuardar(mapa | mapasPorPrenda) }) */
(function () {
  'use strict';
  var CSS = '.mv3{position:fixed;inset:0;z-index:9600;background:radial-gradient(ellipse at 50% 40%,#3a362e,#12100e 78%);color:#f4f1ea;display:flex;flex-direction:column;font:14px/1.4 system-ui,-apple-system,sans-serif;opacity:0;transition:opacity .2s}.mv3.on{opacity:1}.mv3 *{box-sizing:border-box}' +
    '.mv3 button{font:inherit;color:inherit;cursor:pointer}.mv3 button:focus-visible,.mv3 input:focus-visible,.mv3 select:focus-visible{outline:2px solid #d8d75a;outline-offset:2px}' +
    '.mv3-cab{display:flex;align-items:center;gap:10px;padding:10px 14px;flex:none}.mv3-cab b{font-weight:600;font-size:15px;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.mv3-x{width:44px;height:44px;border:0;background:none;font-size:20px!important;border-radius:50%}.mv3-ok{min-height:44px;padding:0 22px;border:0;border-radius:999px;background:#d8d75a;color:#14130f!important;font-weight:600!important}' +
    '.mv3-cab select{min-height:40px;max-width:130px;border:1px solid rgba(255,255,255,.25);background:#1d1a17;color:inherit;border-radius:10px;padding:0 8px;font:inherit}' +
    '.mv3-cuerpo{flex:1;min-height:0;display:flex;flex-direction:column}.mv3-esc{position:relative;flex:1;min-height:0;overflow:hidden}.mv3-esc .y3d{position:absolute;inset:0;touch-action:none}.mv3-esc.sobre .y3d{cursor:move}' +
    '.mv3-capa{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}.mv3-capa polygon{fill:none;stroke:#d8d75a;stroke-width:1.6;vector-effect:non-scaling-stroke}.mv3-capa polygon.otra{stroke:rgba(255,255,255,.4);stroke-dasharray:4 5}.mv3-capa line{stroke:#ff5d8f;stroke-width:1.4;stroke-dasharray:5 5}' +
    '.mv3-asa{position:absolute;width:44px;height:44px;margin:-22px 0 0 -22px;border:0;background:none;padding:0;touch-action:none;display:grid;place-items:center}.mv3-asa i{width:26px;height:26px;border-radius:50%;background:#d8d75a;color:#14130f;display:grid;place-items:center;font:700 14px/1 system-ui;font-style:normal;box-shadow:0 2px 8px rgba(0,0,0,.45)}.mv3-asa[data-asa=tam]{cursor:nwse-resize}.mv3-asa[data-asa=giro]{cursor:grab}' +
    '.mv3-vistas{position:absolute;left:0;right:0;bottom:10px;display:flex;gap:6px;justify-content:center;pointer-events:none}.mv3-vistas button{pointer-events:auto;min-height:40px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(18,16,14,.72)}' +
    '.mv3-aviso{position:absolute;left:50%;top:10px;transform:translateX(-50%);width:max-content;max-width:92%;padding:8px 14px;border-radius:999px;background:rgba(18,16,14,.82);font-size:13px;text-align:center;pointer-events:none;transition:opacity .3s}.mv3-aviso.no{opacity:0}' +
    '.mv3-panel{flex:none;background:#1a1714;padding:12px 14px calc(12px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px;max-height:46vh;overflow:auto}' +
    '.mv3-fila{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;margin:0 -14px;padding:0 14px;flex:none}.mv3-fila::-webkit-scrollbar{display:none}.mv3-pz{flex:none;display:flex;align-items:center;gap:8px;min-height:48px;padding:4px 14px 4px 5px;border:1px solid rgba(255,255,255,.2);background:none;border-radius:14px;white-space:nowrap}.mv3-pz.on{border-color:#d8d75a;background:rgba(216,215,90,.13)}.mv3-pz.quitada{opacity:.5}.mv3-pz canvas{width:38px;height:38px;border-radius:9px;background:#77716a}.mv3-pz small{display:block;font-size:12px;opacity:.72}.mv3-pz span{text-align:left;line-height:1.2}' +
    '.mv3-lug{flex:none;min-height:40px;padding:0 14px;border:1px solid rgba(255,255,255,.2);background:none;border-radius:999px;white-space:nowrap}.mv3-lug.on{background:#f4f1ea;color:#14130f}' +
    '.mv3 label.mv3-des{display:grid;font:inherit;color:inherit;margin:0;letter-spacing:0;text-transform:none;grid-template-columns:62px 1fr 108px;gap:10px;align-items:center}.mv3-des input{width:100%;margin:0;padding:0;min-height:32px;accent-color:#d8d75a}.mv3-des output{font-variant-numeric:tabular-nums;text-align:right;font-size:13px;white-space:nowrap}' +
    '.mv3-acc{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}.mv3-acc button{min-height:46px;border:1px solid rgba(255,255,255,.2);background:none;border-radius:12px;font-size:13px;line-height:1.15;padding:4px}.mv3-acc button:disabled{opacity:.35;cursor:default}' +
    '.mv3-salir{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.mv3-salir p{flex:1 1 180px;margin:0}.mv3-salir button{min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:none}.mv3 [hidden]{display:none!important}' +
    '@media(min-width:900px){.mv3-cuerpo{flex-direction:row}.mv3-panel{width:372px;max-height:none;padding:22px 20px;gap:20px}.mv3-fila{flex-wrap:wrap;margin:0;padding:0}.mv3-piezas{flex-direction:column}.mv3-cab{padding:12px 20px}}@media(prefers-reduced-motion:reduce){.mv3{transition:none}}';
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function norma(a) { a = ((a % 360) + 360) % 360; return a > 180 ? a - 360 : a; }
  var LUGARES = [['pecho', 'Pecho al centro'], ['corazon', 'Corazón'], ['izq', 'Manga izquierda'], ['der', 'Manga derecha'], ['nuca', 'Nuca'], ['espalda', 'Espalda']];

  function abrir(cfg) {
    var M = window.YuzuMockup;
    if (!document.getElementById('mv3-css')) { var st = document.createElement('style'); st.id = 'mv3-css'; st.textContent = CSS; document.head.appendChild(st); }
    var ov = el('<div class="mv3" tabindex="-1" style="outline:0" role="dialog" aria-modal="true" aria-label="Mover el diseño en 3D"><div class="mv3-cab"><button type="button" class="mv3-x" data-k="x" aria-label="Cerrar sin guardar">✕</button><b>' + esc(cfg.titulo || 'Mové tu diseño') + '</b>' +
      (cfg.prendas ? '<select data-k="prenda" aria-label="Prenda">' + cfg.prendas.map(function (k) { return '<option value="' + esc(k) + '"' + (k === cfg.prenda ? ' selected' : '') + '>' + esc(M.PRENDAS[k].nombre) + '</option>'; }).join('') + '</select>' : '') +
      '<button type="button" class="mv3-ok" data-k="ok">Listo</button></div><div class="mv3-cuerpo"><div class="mv3-esc"><div class="mv3-lugar" style="position:absolute;inset:0"></div><svg class="mv3-capa" aria-hidden="true"></svg>' +
      '<button type="button" class="mv3-asa" data-asa="giro" aria-label="Girar la pieza" hidden><i>↻</i></button><button type="button" class="mv3-asa" data-asa="tam" aria-label="Cambiar el tamaño" hidden><i>⤡</i></button>' +
      '<div class="mv3-aviso" role="status">Arrastrá una pieza, o la tela para girarla</div>' +
      '<div class="mv3-vistas"><button type="button" data-v="0">Frente</button><button type="button" data-v="3.1416">Espalda</button></div></div>' +
      '<div class="mv3-panel"><div class="mv3-salir" hidden><p>¿Salir sin guardar lo que moviste?</p><button type="button" data-k="no">Seguir acá</button><button type="button" data-k="si">Salir</button></div><div class="mv3-fila mv3-piezas"></div><div class="mv3-fila mv3-lugares"></div>' +
      '<label class="mv3-des"><span>Tamaño</span><input type="range" data-k="tam" min="0" max="1000"><output data-o="tam"></output></label><label class="mv3-des"><span>Giro</span><input type="range" data-k="giro" min="-180" max="180" step="1"><output data-o="giro"></output></label>' +
      '<div class="mv3-acc"><button type="button" data-k="voltear">⇋<br>Voltear</button><button type="button" data-k="quitar">Quitar</button><button type="button" data-k="deshacer">↶<br>Deshacer</button><button type="button" data-k="reset">Como venía</button></div><div class="mv3-salir" data-k="heredar" hidden><p>Esta prenda tiene posición propia: no sigue a la boxy.</p><button type="button" data-k="seguir">Seguir a la boxy</button></div></div></div></div>');
    document.body.appendChild(ov);
    var $ = function (s) { return ov.querySelector(s); }, escena = $('.mv3-esc'), capa = $('.mv3-capa'), asaG = $('[data-asa=giro]'), asaT = $('[data-asa=tam]'), aviso = $('.mv3-aviso');
    var antesFoco = document.activeElement, scroll0 = document.body.style.overflow; document.body.style.overflow = 'hidden';
    requestAnimationFrame(function () { ov.classList.add('on'); });

    var P = cfg.prenda, color = cfg.color, vis = null, mapa = {}, inicial = {}, sel = null, IM = {}, chico = {}, puntos = {}, pila = [], guardados = {}, vivo = true, tocadas = {}, turno = 0, tokR = { f: 0, e: 0 }, guia = false;
    var cm = function () { return (M.PRENDAS[P] || {}).cmPx || 0.1; };

    // ---------- Carga de una prenda ----------
    function cargar() {
      var tk = ++turno; if (vis) { vis.destruir(); vis = null; } $('.mv3-lugar').innerHTML = ''; asaG.hidden = asaT.hidden = true; capa.innerHTML = '';
      var propio = guardados[P], opc = propio ? { libre: propio } : cfg.opc;
      // Si en esta sesión se movió la boxy, las demás prendas sin posición propia la heredan
      var hereda = cfg.admin && P !== 'boxy' && !propio && (guardados[P] === null || !tienePropia(P)), deBoxy = guardados.boxy || ((cfg.versiones[cfg.iVersion || 0] || {}).libre || {}).boxy;
      $('[data-k=heredar]').hidden = !(cfg.admin && P !== 'boxy' && deBoxy && !hereda);
      if (hereda && deBoxy) opc = { libre: M.adaptarLibre(deBoxy, 'boxy', P) };
      return M.aLibre(P, color, cfg.versiones, cfg.iVersion || 0, cfg.ajuste, opc).then(function (m) {
        if (!vivo || tk !== turno) return;
        mapa = {}; Object.keys(m).forEach(function (id) { if (M.srcLibre(cfg.versiones, cfg.iVersion || 0, id, color)) mapa[id] = m[id]; });
        // Piezas del diseño que hoy no se ven (por ejemplo el logo cuando se eligió «sin logo»): quedan quitadas y se pueden poner
        ['logo'].concat(((cfg.versiones[cfg.iVersion || 0] || {}).extras || []).map(function (x) { return x.id; })).forEach(function (id) {
          if (mapa[id] || !M.srcLibre(cfg.versiones, cfg.iVersion || 0, id, color) || (id === 'logo' && (cfg.sinLogo || M.srcLibre(cfg.versiones, cfg.iVersion || 0, 'frente', color)))) return;
          var L = M.lugar(P, 'corazon'); mapa[id] = { c: L.c, x: L.x, y: L.y, w: Math.round(8 / cm()), r: 0, f: 0, o: 1 };
        });
        mapa = redondo(mapa); inicial = copia(mapa); pila = [];
        var ids = Object.keys(mapa);
        return Promise.all(ids.map(function (id) { var s = M.srcLibre(cfg.versiones, cfg.iVersion || 0, id, color); return typeof s === 'string' ? M.cargar(s) : s; })).then(function (im) {
          if (!vivo || tk !== turno) return;
          ids.forEach(function (id, k) { IM[id] = im[k]; preparar(id, im[k]); });
          sel = ids.filter(function (id) { return !mapa[id].o; })[0] || ids[0] || null;
          var deEspalda = sel && mapa[sel].c === 'e';
          return YuzuPrenda3D.montar($('.mv3-lugar'), { prenda: P, color: color, versiones: cfg.versiones, iVersion: cfg.iVersion || 0, ajuste: cfg.ajuste, opc: { libre: mapa } }, { modal: true, giro: false, talla: YuzuPrenda3D.REF, angulo: deEspalda ? Math.PI : 0, alBajar: bajar, alRodar: rodar, alCuadro: marcas });
        }).then(function (v) {
          if (!v) return; if (!vivo || tk !== turno) { v.destruir(); return; }
          vis = v; ov._vis = v; var asp = escena.clientWidth / Math.max(1, escena.clientHeight); if (asp < 1) vis.zoom(Math.max(0.8, Math.min(1, asp * 1.1)));   // en el celular entran las dos mangas
          pintarPanel(); marcas();
          return vis.pintarVivo(capas('fe')).then(function () { refinar('f', 0); refinar('e', 0); });
        });
      }).catch(function (e) { decir('No pude abrir el 3D. ' + (e && e.message || ''), true); });
    }
    function tienePropia(k) { var v = cfg.versiones[cfg.iVersion || 0]; return !!(v && v.libre && v.libre[k]); }
    // Copia chica para pintar en vivo, y puntos con tinta para saber si la pieza cabe en la tela
    function preparar(id, im) {
      var m = M.medidas(im), e = Math.min(1, 900 / Math.max(m[0], m[1])), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(m[0] * e)); c.height = Math.max(1, Math.round(m[1] * e));
      var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); chico[id] = c;
      var N = 13, s = document.createElement('canvas'); s.width = s.height = N; var h = s.getContext('2d'); h.drawImage(c, 0, 0, N, N); var d = h.getImageData(0, 0, N, N).data, l = [];
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) if (d[(y * N + x) * 4 + 3] > 40) l.push([(x + 0.5) / N - 0.5, (y + 0.5) / N - 0.5]);
      puntos[id] = l.length ? l : [[0, 0]];
    }
    function alto(id, w) { var c = chico[id]; return w * c.height / c.width; }

    // ---------- Pintado ----------
    function capas(caras) {
      var out = {}; caras.split('').forEach(function (c) {
        out[c] = Object.keys(mapa).filter(function (id) { return mapa[id].c === c && !mapa[id].o && chico[id]; }).map(function (id) { var p = mapa[id]; return { img: chico[id], x: p.x, y: p.y, w: p.w, r: p.r, f: p.f }; });
      }); return out;
    }
    var pend = '', cuadro = 0;
    function pintar(caras) {
      caras.split('').forEach(function (c) { if (pend.indexOf(c) === -1) pend += c; tokR[c]++; });
      if (!cuadro) cuadro = requestAnimationFrame(function () { cuadro = 0; var k = pend; pend = ''; if (vis && vivo) { vis.pintarVivo(capas(k)); marcas(); } });
    }
    function refinar(c, ms) {
      var t = ++tokR[c]; setTimeout(function () { if (!vivo || !vis || t !== tokR[c]) return; vis.refinar(c, { libre: copia(mapa) }, function () { return vivo && t === tokR[c]; }); }, ms == null ? 220 : ms);
    }
    // Contorno y asas de la pieza elegida, pegados a la tela
    function marcas() {
      if (!vis || !vivo) return; var h = '', p = sel && mapa[sel];
      if (guia && p) { var a = vis.proyectar(p.c, 540, p.y - alto(sel, p.w) / 2 - 60), b = vis.proyectar(p.c, 540, p.y + alto(sel, p.w) / 2 + 60); h += '<line x1="' + a.x + '" y1="' + a.y + '" x2="' + b.x + '" y2="' + b.y + '"/>'; }
      var ver = false;
      if (p && !p.o && chico[sel]) {
        var q = esquinas(sel, p, 6).map(function (k) { return vis.proyectar(p.c, k[0], k[1]); }), ce = vis.proyectar(p.c, p.x, p.y); ver = ce.ve;
        if (ver) {
          h += '<polygon points="' + q.map(function (k) { return k.x.toFixed(1) + ',' + k.y.toFixed(1); }).join(' ') + '"/>';
          var A = { x: escena.clientWidth, y: escena.clientHeight }, pone = function (asa, k) {   // las asas no se salen de la pantalla ni se encaraman en piezas chicas
            var dx = k.x - ce.x, dy = k.y - ce.y, d = Math.max(1, Math.hypot(dx, dy)), f = Math.max(1, 40 / d); asa.style.left = Math.max(24, Math.min(A.x - 24, ce.x + dx * f)) + 'px'; asa.style.top = Math.max(24, Math.min(A.y - 70, ce.y + dy * f)) + 'px';
          };
          pone(asaT, q[2]); pone(asaG, q[1]);
        }
      }
      asaG.hidden = asaT.hidden = !ver; capa.innerHTML = h;
    }
    function esquinas(id, p, mar) {
      var w = p.w / 2 + (mar || 0), h = alto(id, p.w) / 2 + (mar || 0), a = (p.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      return [[-w, -h], [w, -h], [w, h], [-w, h]].map(function (k) { return [p.x + k[0] * c - k[1] * s, p.y + k[0] * s + k[1] * c]; });
    }

    // ---------- Límites ----------
    // Cuánta tinta queda fuera de la tela (0 a 1)
    function fuera(id, p) {
      var a = (p.r || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), h = alto(id, p.w), n = 0, l = puntos[id];
      for (var i = 0; i < l.length; i++) { var x = l[i][0] * p.w, y = l[i][1] * h; var X = p.x + x * c - y * s, Y = p.y + x * s + y * c; if (!vis.dentro(p.c, X, Y) || M.enCuello(P, p.c, X, Y)) n++; }
      return n / l.length;
    }
    function cabe(id, n) { var f = fuera(id, n); return f <= 0.02 || (mapa[id].c === n.c && f <= fuera(id, mapa[id]) + 0.0001); }
    function topes(id) {
      var p = mapa[id], asp = alto(id, 1), px = 1 / cm(), T = M.topeCm(P, p.c === 'e' ? 'espalda' : 'pechoGrande') || { w: 400, h: 500 }, mayor = Math.max(1, asp);
      var max = Math.min(T.w, T.h / asp), min = 2.5 * px / mayor, o = inicial[id] || p;
      if (!cfg.admin && id !== 'espalda') max = Math.min(max, Math.max(16 * px / mayor, o.w * 1.6));   // las piezas chicas no pasan a ser un segundo estampado grande
      if (cfg.admin) max = Math.max(max, 45 * px / mayor);
      return { min: Math.min(min, max), max: Math.max(max, o.w) };
    }
    function poner(id, n, sinTope) {   // aplica si cabe; si no, deja deslizar por un solo eje
      var p = mapa[id]; n = Object.assign({}, p, n);
      if (!sinTope) { var t = topes(id); n.w = Math.max(t.min, Math.min(t.max, n.w)); }
      var l = [n, Object.assign({}, n, { x: p.x }), Object.assign({}, n, { y: p.y })];
      if (n.c !== p.c) l = [n];
      for (var i = 0; i < l.length; i++) if (cabe(id, l[i])) { var c0 = p.c; mapa[id] = l[i]; tocadas[P] = true; pintar(c0 === n.c ? n.c : c0 + n.c); return true; }
      return false;
    }
    function recordar() { pila.push(JSON.stringify(mapa)); if (pila.length > 60) pila.shift(); }
    function cerrarPaso() { var j = JSON.stringify(mapa); if (pila[pila.length - 1] === j) pila.pop(); pintarPanel(); refinar('f'); refinar('e'); }

    // ---------- Arrastre, pellizco y asas ----------
    var dedos = {}, arr = null, pell = null, borde = 0;
    function enPieza(h) {
      var ids = Object.keys(mapa).filter(function (id) { return mapa[id].c === h.c && !mapa[id].o; });
      var da = function (id, mar) { var p = mapa[id], a = -(p.r || 0) * Math.PI / 180, x = h.x - p.x, y = h.y - p.y, u = x * Math.cos(a) - y * Math.sin(a), v = x * Math.sin(a) + y * Math.cos(a); return Math.abs(u) <= p.w / 2 + mar && Math.abs(v) <= alto(id, p.w) / 2 + mar; };
      // Primero las chicas: si el sello está sobre el panel grande, se agarra el sello
      ids.sort(function (a, b) { return mapa[a].w * alto(a, mapa[a].w) - mapa[b].w * alto(b, mapa[b].w); });
      return ids.filter(function (id) { return da(id, 0); })[0] || ids.filter(function (id) { return da(id, 22); })[0] || null;
    }
    function bajar(e) {
      if (!vis) return false; dedos[e.pointerId] = { x: e.clientX, y: e.clientY };
      var k = Object.keys(dedos);
      if (k.length === 2 && sel && !mapa[sel].o) {
        vis.soltarGiro(); if (!arr) recordar(); arr = null;
        pell = { ids: k, d: dist(k), a: angulo(k), w: mapa[sel].w, r: mapa[sel].r || 0 }; return true;
      }
      if (k.length > 1) return true;
      if (e.button) return false;
      var h = vis.tocar(e.clientX, e.clientY), id = h && enPieza(h); if (!id) return false;
      if (id !== sel) { sel = id; pintarPanel(); marcas(); }
      recordar(); arr = { id: id, pid: e.pointerId, dx: mapa[id].x - h.x, dy: mapa[id].y - h.y, px: e.clientX, py: e.clientY };
      try { vis.raiz.setPointerCapture(e.pointerId); } catch (er) {} aviso.classList.add('no');
      e.preventDefault(); return true;
    }
    function dist(k) { return Math.max(20, Math.hypot(dedos[k[0]].x - dedos[k[1]].x, dedos[k[0]].y - dedos[k[1]].y)); }
    function angulo(k) { return Math.atan2(dedos[k[1]].y - dedos[k[0]].y, dedos[k[1]].x - dedos[k[0]].x) * 180 / Math.PI; }
    function iman(id, n) {
      // Al centro de la prenda, y en las mangas la pieza toma la inclinación de la manga
      guia = false; if (!M.esManga(P, n) && Math.abs(n.x - 540) < 9) { n.x = 540; guia = true; }
      var A = M.ANCLAS[P], inc = function (p) { return !M.esManga(P, p) ? 0 : (p.x > 540 ? A.izq[2] : A.der[2]); }, a0 = inc(mapa[id]), a1 = inc(n);
      if (a0 !== a1 && Math.abs(norma((n.r || 0) - a0)) < 2) n.r = a1;
      return n;
    }
    function mover(x, y) {
      var h = vis.tocar(x, y), p = mapa[arr.id]; if (!h) return;
      if (h.c !== p.c) { arr.dx = 0; arr.dy = 0; }
      poner(arr.id, iman(arr.id, Object.assign({}, p, { c: h.c, x: h.x + arr.dx, y: h.y + arr.dy })));
    }
    // Pieza sostenida contra la orilla de la prenda: la prenda da media vuelta y la pieza pasa al otro lado
    function mirarBorde(x) {
      var b = vis.raiz.getBoundingClientRect(), der = x > b.left + b.width / 2, orilla = !vis.tocar(x + (der ? 14 : -14), arr.py) || x < b.left + 18 || x > b.right - 18;
      if (!orilla) { clearTimeout(borde); borde = 0; arr.giro = false; return; }
      if (borde || arr.giro) return;
      borde = setTimeout(function () { borde = 0; if (!arr || !vis) return; arr.giro = true; var a = vis.angulo0(), cara = Math.round(a / Math.PI); girar((cara + (der ? -1 : 1)) * Math.PI, true); decir('Pasando al otro lado…'); setTimeout(function () {   // entra por la orilla del otro lado, en el primer lugar donde cabe
        if (!arr || !vis) return; var c0 = mapa[arr.id].c, b2 = vis.raiz.getBoundingClientRect(), mx = b2.left + b2.width / 2;
        for (var k = 0; k <= 0.8 && mapa[arr.id].c === c0; k += 0.04) mover(arr.px + (mx - arr.px) * k, arr.py);
      }, 900); }, 520);
    }
    function girar(a, exacto) {
      if (!vis) return; if (exacto) { var g = vis.angulo0(); vis.girarSuave(a); if (Math.abs(a - g) > 3.2) vis.girarSuave(a); } else vis.girarSuave(a);
    }
    function alMover(e) {
      if (dedos[e.pointerId]) { dedos[e.pointerId].x = e.clientX; dedos[e.pointerId].y = e.clientY; }
      if (pell) {
        if (!dedos[pell.ids[0]] || !dedos[pell.ids[1]]) return;
        var r = pell.r + norma(angulo(pell.ids) - pell.a); poner(sel, { w: pell.w * dist(pell.ids) / pell.d, r: recto(r) }); leer(); return;
      }
      if (asa) { moverAsa(e); return; }
      if (arr && arr.pid === e.pointerId) { arr.px = e.clientX; arr.py = e.clientY; mover(e.clientX, e.clientY); mirarBorde(e.clientX); return; }
      if (e.pointerType === 'mouse' && vis && !e.buttons && escena.contains(e.target)) { var h = vis.tocar(e.clientX, e.clientY); escena.classList.toggle('sobre', !!(h && enPieza(h))); }
    }
    function alSoltar(e) {
      delete dedos[e.pointerId]; clearTimeout(borde); borde = 0;
      if (pell) { if (Object.keys(dedos).length < 2) { pell = null; cerrarPaso(); } return; }
      if (asa && asa.pid === e.pointerId) { asa = null; cerrarPaso(); return; }
      if (arr && arr.pid === e.pointerId) { arr = null; guia = false; marcas(); cerrarPaso(); }
    }
    function recto(r) { r = norma(r); var k = [0, 90, -90, 180, -180]; for (var i = 0; i < k.length; i++) if (Math.abs(r - k[i]) < 4) return k[i]; return Math.round(r); }
    var asa = null;
    function centro() { var p = mapa[sel], q = vis.proyectar(p.c, p.x, p.y), b = vis.raiz.getBoundingClientRect(); return { x: q.x + b.left, y: q.y + b.top }; }
    function tomarAsa(e) {
      if (!vis || !sel) return; e.preventDefault(); e.stopPropagation(); recordar(); var c = centro();
      asa = { k: e.currentTarget.getAttribute('data-asa'), pid: e.pointerId, c: c, d: Math.max(12, Math.hypot(e.clientX - c.x, e.clientY - c.y)), a: Math.atan2(e.clientY - c.y, e.clientX - c.x) * 180 / Math.PI, w: mapa[sel].w, r: mapa[sel].r || 0 };
      try { e.currentTarget.setPointerCapture(e.pointerId); } catch (er) {} aviso.classList.add('no');
    }
    function moverAsa(e) {
      if (asa.pid !== e.pointerId) return; var dx = e.clientX - asa.c.x, dy = e.clientY - asa.c.y;
      if (asa.k === 'tam') crecer(sel, asa.w * Math.hypot(dx, dy) / asa.d); else poner(sel, { r: recto(asa.r + norma(Math.atan2(dy, dx) * 180 / Math.PI - asa.a)) });
      leer();
    }
    // Al crecer junto a una orilla, la pieza se corre hacia adentro en vez de trabarse
    function crecer(id, w) {
      var p = mapa[id], t = topes(id); w = Math.max(t.min, Math.min(t.max, w)); if (poner(id, { w: w })) return true;
      var A = M.ANCLAS[P], cx = M.esManga(P, p) ? (p.x > 540 ? A.izq[0] : A.der[0]) : 540, cy = M.esManga(P, p) ? A.izq[1] : p.c === 'e' ? A.espalda[1] : A.pecho[1];
      for (var k = 0.06; k <= 0.6; k += 0.06) if (poner(id, { w: w, x: p.x + (cx - p.x) * k, y: p.y + (cy - p.y) * k })) return true;
      return poner(id, { w: p.w + (w - p.w) * 0.35 });
    }
    function rodar(e) {
      if (!vis) return false; var h = vis.tocar(e.clientX, e.clientY), id = h && enPieza(h); if (!id || id !== sel) return false;
      if (!rodar.t) recordar(); clearTimeout(rodar.t); rodar.t = setTimeout(function () { rodar.t = 0; cerrarPaso(); }, 350);
      crecer(id, mapa[id].w * (e.deltaY < 0 ? 1.04 : 1 / 1.04)); leer(); return true;
    }

    // ---------- Panel ----------
    function decir(t, queda) { aviso.textContent = t; aviso.classList.remove('no'); clearTimeout(decir.t); if (!queda) decir.t = setTimeout(function () { aviso.classList.add('no'); }, 2600); }
    function leer() {
      var p = sel && mapa[sel]; if (!p) return; var t = topes(sel), n = function (x) { return (x * cm()).toFixed(1).replace('.0', ''); };
      var r = $('[data-k=tam]'), g = $('[data-k=giro]');
      if (document.activeElement !== r || asa || pell) r.value = Math.round((p.w - t.min) / Math.max(1, t.max - t.min) * 1000); if (document.activeElement !== g || asa || pell) g.value = Math.round(norma(p.r || 0));
      $('[data-o=tam]').textContent = n(p.w) + ' × ' + n(alto(sel, p.w)) + ' cm'; $('[data-o=giro]').textContent = Math.round(norma(p.r || 0)) + '°';
      var bl = ov.querySelector('[data-pz="' + sel + '"] small'); if (bl) bl.textContent = p.o ? 'quitada' : M.nombreLugar(P, p);
    }
    function pintarPanel() {
      var c = $('.mv3-piezas'); c.innerHTML = '';
      Object.keys(mapa).forEach(function (id) {
        var p = mapa[id], b = el('<button type="button" class="mv3-pz' + (id === sel ? ' on' : '') + (p.o ? ' quitada' : '') + '" data-pz="' + esc(id) + '" aria-pressed="' + (id === sel) + '"><canvas width="76" height="76"></canvas><span>' + esc(M.nombreLibre(cfg.versiones, cfg.iVersion || 0, id)) + '<small>' + esc(p.o ? 'quitada' : M.nombreLugar(P, p)) + '</small></span></button>');
        var k = chico[id], g = b.firstChild.getContext('2d'); if (k) { var alto0 = Math.min(k.height, k.width * 2.2), e = Math.min(66 / k.width, 66 / alto0), w = k.width * e, h = alto0 * e; g.imageSmoothingQuality = 'high'; g.drawImage(k, 0, 0, k.width, alto0, 38 - w / 2, 38 - h / 2, w, h); }
        c.appendChild(b);
      });
      var p = sel && mapa[sel], lug = p && !p.o ? M.nombreLugar(P, p) : '';
      $('.mv3-lugares').innerHTML = LUGARES.filter(function (l) { return P !== 'sinmangas' || (l[0] !== 'izq' && l[0] !== 'der'); }).map(function (l) { var L = M.lugar(P, l[0]), on = p && !p.o && p.c === L.c && Math.hypot(p.x - L.x, p.y - L.y) < 30; return '<button type="button" class="mv3-lug' + (on ? ' on' : '') + '" data-lug="' + l[0] + '">' + l[1] + '</button>'; }).join('');
      $('[data-k=quitar]').innerHTML = p && p.o ? 'Poner' : 'Quitar'; $('[data-k=quitar]').disabled = !cfg.admin && sel === 'espalda'; $('[data-k=deshacer]').disabled = !pila.length; $('[data-k=reset]').disabled = JSON.stringify(mapa) === JSON.stringify(inicial);
      leer();
    }
    function cara(c) { if (vis) vis.girarSuave(c === 'e' ? Math.PI : 0); }
    function alLugar(k) {
      var p = mapa[sel], L = M.lugar(P, k); if (!p) return; recordar();
      var n = { c: L.c, x: L.x, y: L.y, r: L.r, o: 0 }, w = p.w, max = k === 'izq' || k === 'der' ? 130 : k === 'nuca' ? 90 : k === 'corazon' ? 110 : 1080, mayor = Math.max(1, alto(sel, 1)); if (w * mayor > max) w = max / mayor;
      // Lo grande arranca debajo del cuello, no centrado en el ancla
      var q = M.CUELLO[P] || [0, 0, 0], techo = L.c === 'f' ? q[0] + q[2] + 24 : M.ANCLAS[P].nuca[1] - 20;
      for (var i = 0; i < 14; i++) { if (k === 'pecho' || k === 'espalda') n.y = Math.max(L.y, techo + alto(sel, w) / 2); if (poner(sel, Object.assign({}, n, { w: w }))) break; w *= 0.93; }
      cara(L.c); cerrarPaso();
    }
    function accion(k) {
      var p = sel && mapa[sel];
      if (k === 'x') { if (hayCambios()) { $('.mv3-panel>.mv3-salir').hidden = false; $('.mv3-panel').scrollTop = 0; $('[data-k=no]').focus(); } else cerrar(); }
      else if (k === 'no') $('.mv3-panel>.mv3-salir').hidden = true;
      else if (k === 'si') cerrar();
      else if (k === 'ok') { guardarPrenda(); var out = cfg.admin ? guardados : mapa, cambio = cfg.admin ? Object.keys(guardados).length > 0 : hayCambios(), ultima = p ? p.c : 'e'; cerrar(); if (cfg.alGuardar && cambio) cfg.alGuardar(copia(out), ultima); }
      else if (k === 'seguir') { guardados[P] = null; sel = null; cargar(); }
      else if (k === 'deshacer') { if (pila.length) { mapa = JSON.parse(pila.pop()); pintar('fe'); cerrarPaso(); } }
      else if (k === 'reset') { recordar(); mapa = copia(inicial); pintar('fe'); cerrarPaso(); if (mapa[sel]) cara(mapa[sel].c); }
      else if (!p) return;
      else if (k === 'voltear') { recordar(); mapa[sel].f = p.f ? 0 : 1; tocadas[P] = true; pintar(p.c); cerrarPaso(); }
      else if (k === 'quitar') { recordar(); mapa[sel].o = p.o ? 0 : 1; tocadas[P] = true; pintar(p.c); cerrarPaso(); if (!mapa[sel].o) cara(p.c); }
    }
    function hayCambios() { return JSON.stringify(mapa) !== JSON.stringify(inicial) || (cfg.admin && Object.keys(guardados).length > 0); }
    function redondo(m) { var o = {}; Object.keys(m).forEach(function (id) { var p = m[id]; o[id] = { c: p.c, x: Math.round(p.x), y: Math.round(p.y), w: Math.round(p.w), r: Math.round(norma(p.r || 0)), f: p.f ? 1 : 0 }; if (p.o) o[id].o = 1; }); return o; }
    function guardarPrenda() { var dif = JSON.stringify(mapa) !== JSON.stringify(inicial); mapa = redondo(mapa); if (dif) guardados[P] = copia(mapa); }
    function cerrar() {
      if (!vivo) return; vivo = false; if (vis) vis.destruir(); vis = null;
      window.removeEventListener('pointermove', alMover); window.removeEventListener('pointerup', alSoltar); window.removeEventListener('pointercancel', alSoltar); document.removeEventListener('keydown', tecla, true);
      document.body.style.overflow = scroll0; ov.remove(); if (antesFoco && antesFoco.focus) try { antesFoco.focus({ preventScroll: true }); } catch (e) {}
      if (cfg.alCerrar) cfg.alCerrar();
    }
    function tecla(e) {
      if (e.key === 'Escape') { e.stopPropagation(); accion('x'); return; }
      if (e.key === 'Tab') { var f = Array.prototype.filter.call(ov.querySelectorAll('button,input,select'), function (b) { return !b.disabled && b.offsetParent; }), i = f.indexOf(document.activeElement); if (i === -1 || (e.shiftKey && i === 0) || (!e.shiftKey && i === f.length - 1)) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } return; }
      if ((e.ctrlKey || e.metaKey) && /^z$/i.test(e.key)) { e.preventDefault(); accion('deshacer'); return; }
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!d || !sel || /INPUT|SELECT/.test(document.activeElement.tagName)) return;
      e.preventDefault(); if (!tecla.t) recordar(); clearTimeout(tecla.t); tecla.t = setTimeout(function () { tecla.t = 0; cerrarPaso(); }, 400);
      var n = (e.shiftKey ? 1 : 0.2) / cm(); poner(sel, { x: mapa[sel].x + d[0] * n, y: mapa[sel].y + d[1] * n }); leer();
    }
    window.addEventListener('pointermove', alMover); window.addEventListener('pointerup', alSoltar); window.addEventListener('pointercancel', alSoltar); document.addEventListener('keydown', tecla, true);
    asaG.addEventListener('pointerdown', tomarAsa); asaT.addEventListener('pointerdown', tomarAsa);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-v')) { if (vis) vis.girarSuave(+b.getAttribute('data-v')); }
      else if (b.hasAttribute('data-pz')) { sel = b.getAttribute('data-pz'); pintarPanel(); cara(mapa[sel].c); marcas(); }
      else if (b.hasAttribute('data-lug')) alLugar(b.getAttribute('data-lug'));
      else if (b.hasAttribute('data-k')) accion(b.getAttribute('data-k'));
    });
    ov.addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-k'); if (!sel || !mapa[sel] || !vis || (k !== 'tam' && k !== 'giro')) return;
      if (!ov._des) { recordar(); ov._des = true; }
      if (k === 'tam') { var t = topes(sel); crecer(sel, t.min + e.target.value / 1000 * (t.max - t.min)); } else poner(sel, { r: +e.target.value });
      leer();
    });
    ov.addEventListener('change', function (e) {
      var k = e.target.getAttribute('data-k');
      if (k === 'prenda') { guardarPrenda(); P = e.target.value; sel = null; cargar(); return; }
      if (ov._des) { ov._des = false; cerrarPaso(); e.target.blur(); }
    });
    ov.focus({ preventScroll: true });
    var listo = cargar();
    return { cerrar: cerrar, listo: listo, mapa: function () { return copia(mapa); }, visor: function () { return vis; } };
  }
  window.YuzuMueve3D = { abrir: abrir };
})();
