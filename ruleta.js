/* Yuzu · Ruleta de descuentos (28 dic 2026)
   Diez casillas iguales con premio en todas. Dos giros por día y por navegador (cfg.giros); vence a medianoche de Costa Rica.
   El sorteo es parejo de verdad: se elige la casilla con crypto y la rueda frena ahí. Lo que se ve es lo que hay.
   Los cobros viven en index.html (esGiro, unidadCaza): acá solo se gira y se guarda el resultado.
   Ningún texto de afuera entra como HTML: todo va por textContent / atributos. */
(function () {
  'use strict';
  var CSS =
    '.ru{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:clamp(24px,5vw,72px);align-items:center}' +
    '.ru-maq{position:relative;width:100%;max-width:520px;margin:0 auto;aspect-ratio:1}' +
    '.ru-maq svg{display:block;width:100%;height:100%;overflow:visible}' +
    '.ru-disco{transform-box:view-box;transform-origin:50% 50%;will-change:transform}' +
    '.ru-disco text{font-family:var(--display);font-weight:800;font-size:27px;letter-spacing:-.01em;text-anchor:middle;dominant-baseline:central}' +
    '.ru-luz{fill:#ece8da;opacity:.35}.ru-maq.girando .ru-luz{animation:ruLuz .5s steps(2) infinite}.ru-maq.girando .ru-luz:nth-child(odd){animation-delay:-.25s}' +
    '@keyframes ruLuz{0%{opacity:.25}50%{opacity:1}}' +
    '.ru-maq.gano .ru-luz{opacity:1}' +
    '.ru-gir{position:absolute;left:50%;top:50%;width:27%;height:27%;transform:translate(-50%,-50%);border-radius:50%;border:4px solid #0b0b0a;background:#ece8da;color:#0b0b0a;font-family:var(--display);font-weight:800;font-size:clamp(17px,2vw,25px);letter-spacing:.03em;text-transform:uppercase;cursor:pointer;transition:transform .2s;box-shadow:0 6px 24px rgba(0,0,0,.35)}' +
    '.ru-gir:hover:not(:disabled){transform:translate(-50%,-50%) scale(1.05)}.ru-gir:active:not(:disabled){transform:translate(-50%,-50%) scale(.96)}.ru-gir:disabled{cursor:default;font-size:clamp(13px,1.4vw,17px)}' +
    '.ru-res{min-width:0;display:flex;flex-direction:column;gap:16px}' +
    '.ru-tit{font-family:var(--display);font-weight:800;font-size:clamp(34px,4.6vw,60px);line-height:.98;margin:0;text-transform:uppercase;overflow-wrap:anywhere}' +
    '.ru-txt{margin:0;color:var(--tinta-2);max-width:46ch}' +
    '.ru-quedan{display:flex;align-items:center;gap:8px;font-size:14px;font-weight:600}.ru-quedan i{width:11px;height:11px;border-radius:50%;border:1.5px solid var(--yuzu)}.ru-quedan i.hay{background:var(--yuzu)}.ru-quedan span{margin-left:4px}' +
    '.ru-acc{display:flex;flex-wrap:wrap;gap:10px}.ru-acc:empty{display:none}' +
    '.ru-pzs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}' +
    '.ru-pz{display:block;min-width:0;font-size:13px}.ru-pz img{display:block;width:100%;aspect-ratio:3/4;object-fit:cover;border-radius:14px;background:#fff;margin-bottom:8px}' +
    '.ru-pz s{color:var(--tinta-2);display:block;font-size:12px}.ru-pz b{color:var(--yuzu)}' +
    '.ru-reg{margin:0;font-size:13px;line-height:1.5;color:var(--tinta-2);max-width:56ch}' +
    '.ru-pop{animation:ruPop .32s cubic-bezier(.33,1,.68,1)}@keyframes ruPop{0%{transform:scale(.94);opacity:.4}60%{transform:scale(1.03);opacity:1}100%{transform:scale(1)}}' +
    '@media (max-width:899px){.ru{grid-template-columns:minmax(0,1fr)}.ru-maq{max-width:400px}.ru-acc .btn{flex:1 1 100%}}' +
    '@media (prefers-reduced-motion:reduce){.ru-maq.girando .ru-luz,.ru-pop{animation:none}}';
  var reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function sv(tag, at, txt) { var e = document.createElementNS(NS, tag); Object.keys(at || {}).forEach(function (k) { e.setAttribute(k, at[k]); }); if (txt != null) e.textContent = txt; return e; }
  // Entero parejo de 0 a n-1 (se descarta el sobrante para no cargar ninguna casilla)
  function azar(n) { var a = new Uint32Array(1), tope = Math.floor(4294967296 / n) * n; do { crypto.getRandomValues(a); } while (a[0] >= tope); return a[0] % n; }
  function pol(r, g) { var a = (g - 90) * Math.PI / 180; return [(200 + r * Math.cos(a)).toFixed(2), (200 + r * Math.sin(a)).toFixed(2)]; }

  // cfg: premios [n], giros, leer() → estado, guardar(estado), dia(), codigo(pct), usar(codigo), enUso(codigo), piezas(pct) → [{nombre,foto,href,antes,ahora}], evento(pct)
  function montar(raiz, cfg) {
    var P = cfg.premios, N = P.length, paso = 360 / N, max = Math.max.apply(null, P);
    if (N < 2 || !window.crypto) return false;
    if (!document.getElementById('ru-css')) { var s = el('style'); s.id = 'ru-css'; s.textContent = CSS; document.head.appendChild(s); }
    raiz.textContent = '';
    var ru = el('div', 'ru'), maq = el('div', 'ru-maq'), svg = sv('svg', { viewBox: '0 0 400 400', role: 'img', 'aria-label': 'Ruleta de ' + N + ' casillas iguales: ' + P.join(' %, ') + ' %' });
    svg.appendChild(sv('circle', { cx: 200, cy: 200, r: 198, fill: '#0b0b0a', stroke: '#c3c24d', 'stroke-width': 2 }));
    var luces = sv('g'); for (var q = 0; q < 20; q++) { var c0 = pol(188, q * 18 + 9); luces.appendChild(sv('circle', { cx: c0[0], cy: c0[1], r: 3.2, 'class': 'ru-luz' })); } svg.appendChild(luces);
    var disco = sv('g', { 'class': 'ru-disco' });
    P.forEach(function (pct, i) {
      var a = pol(176, i * paso - paso / 2), b = pol(176, i * paso + paso / 2), top = pct === max;
      var fondo = top ? '#e0664f' : pct >= 10 ? '#c3c24d' : i % 2 ? '#26261f' : '#34342a', letra = top || pct >= 10 ? '#0b0b0a' : '#ece8da';
      disco.appendChild(sv('path', { d: 'M200 200L' + a.join(' ') + 'A176 176 0 0 1 ' + b.join(' ') + 'Z', fill: fondo, stroke: '#0b0b0a', 'stroke-width': 3 }));
      disco.appendChild(sv('text', { x: 200, y: 66, fill: letra, transform: 'rotate(' + i * paso + ' 200 200)' }, pct + ' %'));
    });
    svg.appendChild(disco);
    svg.appendChild(sv('path', { d: 'M200 46L183 6Q200 -4 217 6Z', fill: '#ece8da', stroke: '#0b0b0a', 'stroke-width': 3, 'stroke-linejoin': 'round' }));
    var gir = el('button', 'ru-gir', 'Girar'); gir.type = 'button';
    maq.appendChild(svg); maq.appendChild(gir);
    var res = el('div', 'ru-res'), quedan = el('div', 'ru-quedan'), vivo = el('div'), tit = el('p', 'ru-tit'), txt = el('p', 'ru-txt'), acc = el('div', 'ru-acc'), pzs = el('div', 'ru-pzs');
    vivo.setAttribute('aria-live', 'polite'); vivo.style.cssText = 'display:flex;flex-direction:column;gap:12px'; vivo.appendChild(tit); vivo.appendChild(txt);
    [quedan, vivo, acc, pzs, el('p', 'ru-reg', cfg.reglas)].forEach(function (n) { res.appendChild(n); });
    ru.appendChild(maq); ru.appendChild(res); raiz.appendChild(ru);

    var ang = 0, girando = false;
    function poner(a) { ang = a; disco.style.transform = 'rotate(' + a + 'deg)'; }
    function estado() {
      var e = null; try { e = JSON.parse(cfg.leer() || 'null'); } catch (x) {}
      if (!e || e.dia !== cfg.dia() || !(e.usados >= 0)) e = { dia: cfg.dia(), usados: 0, pct: 0 };
      if (P.indexOf(e.pct) === -1) e.pct = 0;
      return e;
    }
    function pintar(ultimo) {
      var e = estado(), q = Math.max(0, cfg.giros - e.usados);
      quedan.textContent = ''; for (var i = 0; i < cfg.giros; i++) quedan.appendChild(el('i', i < q ? 'hay' : ''));
      quedan.appendChild(el('span', '', q ? (q === 1 ? 'Te queda 1 giro hoy' : 'Tenés ' + q + ' giros hoy') : 'Mañana tenés ' + cfg.giros + (cfg.giros === 1 ? ' giro nuevo' : ' giros nuevos')));
      gir.disabled = girando || !q; gir.textContent = girando ? 'Suerte' : q ? 'Girar' : 'Mañana';
      acc.textContent = ''; pzs.textContent = '';
      if (girando) { tit.textContent = 'Girando…'; txt.textContent = 'La casilla ya está sorteada.'; return; }
      if (!e.pct) { tit.textContent = 'Hasta ' + max + ' % menos'; txt.textContent = 'Todas las casillas tienen premio. Girá y usalo hoy en el diseño que querás del catálogo.'; return; }
      tit.textContent = 'Tenés ' + e.pct + ' %';
      txt.textContent = ultimo && ultimo < e.pct ? 'Salió ' + ultimo + ' %. Te guardamos el ' + e.pct + ' % que ya tenías.' : 'Es tuyo hasta la medianoche.' + (q ? ' Si girás otra vez, te quedás con el mayor.' : '');
      var cod = cfg.codigo(e.pct), b;
      if (cfg.enUso(cod)) { b = el('a', 'btn', 'Ya está en tu bolsa · elegir diseño'); b.href = '#/c/todo'; }
      else { b = el('button', 'btn', 'Usar mi ' + e.pct + ' %'); b.type = 'button'; b.addEventListener('click', function () { cfg.usar(cod); pintar(); }); }
      acc.appendChild(b);
      cfg.piezas(e.pct).forEach(function (p) {
        var a = el('a', 'ru-pz'), im = el('img'); a.href = p.href; im.src = p.foto; im.alt = p.nombre; im.loading = 'lazy'; im.decoding = 'async';
        a.appendChild(im); a.appendChild(el('s', '', p.antes)); a.appendChild(el('b', '', p.ahora)); pzs.appendChild(a);
      });
    }
    gir.addEventListener('click', function () {
      var e = estado(); if (girando || e.usados >= cfg.giros) return pintar();
      var i = azar(N), pct = P[i];
      // Se guarda antes de animar: recargar a medio giro no regala otro
      e.usados++; e.pct = Math.max(e.pct, pct); cfg.guardar(JSON.stringify(e));
      girando = true; maq.classList.remove('gano'); maq.classList.add('girando'); pintar();
      // La casilla i queda bajo la aguja, con un desvío que nunca llega al borde
      var desvio = (Math.random() - .5) * paso * .6, meta = -i * paso + desvio, desde = ang, D = meta - desde;
      D = ((D % 360) + 360) % 360 + (360 * (reducido ? 2 : 6));
      var dur = reducido ? 2000 : 4600,   // con «Reducir movimiento» gira igual, más corto: sin giro parecía trabada
           t0 = performance.now();
      function cuadro(t) {
        var x = Math.min(1, Math.max(0, (t - t0) / dur)); poner(desde + D * (1 - Math.pow(1 - x, 3.6)));
        if (x < 1) return requestAnimationFrame(cuadro);
        poner(((desde + D) % 360 + 360) % 360); girando = false; maq.classList.remove('girando'); maq.classList.add('gano');
        pintar(pct); tit.classList.remove('ru-pop'); void tit.offsetWidth; tit.classList.add('ru-pop');
        if (cfg.evento) cfg.evento(pct);
      }
      requestAnimationFrame(cuadro);
    });
    var hoy = estado(); if (hoy.pct) poner(-P.indexOf(hoy.pct) * paso);   // al volver, la aguja marca el premio guardado (antes siempre quedaba en la primera casilla)
    pintar();
    return { pintar: function () { if (!girando) pintar(); } };
  }
  window.YuzuRuleta = { montar: montar };
})();
