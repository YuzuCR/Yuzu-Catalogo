/* Yuzu · «¿Cuál es tu par?» (14 dic 2026)
   Tragamonedas de dos rodillos con los diseños visibles del catálogo.
   Cada rodillo cae en un diseño; se puede fijar uno y volver a girar el otro.
   Los precios se piden a la tienda (cfg.costoPar), que usa la misma cuenta que cobra la bolsa.
   Ningún texto de afuera entra como HTML: nombres y enlaces van por textContent / atributos. */
(function () {
  'use strict';
  var CSS =
    '.tg{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(20px,4vw,56px);align-items:center}' +
    '.tg-maq{background:var(--papel-2);border:2px solid var(--linea);border-radius:28px;padding:clamp(14px,2.4vw,26px);transition:border-color .4s,box-shadow .6s}' +
    '.tg-maq.gano{border-color:var(--yuzu);box-shadow:0 0 0 6px color-mix(in srgb,var(--yuzu) 18%,transparent)}' +
    '.tg-rods{display:grid;grid-template-columns:1fr 1fr;gap:clamp(10px,1.6vw,18px)}' +
    '.tg-rod{display:flex;flex-direction:column;gap:10px;min-width:0}' +
    '.tg-ven{position:relative;display:block;aspect-ratio:3/4;border-radius:18px;overflow:hidden;background:#fff;isolation:isolate}' +
    '.tg-ven::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(rgba(11,11,10,.28),rgba(11,11,10,0) 20%,rgba(11,11,10,0) 80%,rgba(11,11,10,.28))}' +
    '.tg-cel{position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;background:#fff;will-change:transform,filter}' +
    '.tg-fij{min-height:44px;border-radius:22px;border:1.5px solid var(--linea);background:transparent;color:var(--tinta);font-family:var(--dato);font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:8px}' +
    '.tg-fij::before{content:"";width:9px;height:9px;border-radius:50%;border:1.5px solid currentColor}' +
    '.tg-fij[aria-pressed="true"]{background:var(--tinta);color:var(--papel);border-color:var(--tinta)}' +
    '.tg-fij[aria-pressed="true"]::before{background:var(--yuzu);border-color:var(--yuzu)}' +
    '.tg-fij:disabled{opacity:.45;cursor:default}' +
    '.tg-gir{width:100%;margin-top:clamp(12px,1.8vw,18px);min-height:60px;border:0;border-radius:30px;background:var(--yuzu);color:#0b0b0a;font-family:var(--display);font-weight:800;font-size:26px;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;transition:transform .2s,opacity .2s}' +
    '[data-tema="hueso"] .tg-gir{color:#f4f1e8}' +
    '.tg-gir:active{transform:scale(.98)}.tg-gir:disabled{opacity:.5;cursor:default}' +
    '.tg-res{display:flex;flex-direction:column;gap:18px;min-width:0}' +
    '.tg-par{display:grid;grid-template-columns:1fr 1fr;gap:14px;transition:opacity .25s}' +
    '.tg-res.girando .tg-par,.tg-res.girando .tg-tot{opacity:.35}' +
    '.tg-pz{border-top:1.5px solid var(--linea);padding-top:12px;min-width:0}' +
    '.tg-pz .dato{display:block;margin-bottom:6px}' +
    '.tg-pz strong{display:block;font-family:var(--display);font-weight:800;font-size:clamp(22px,2.4vw,30px);line-height:1;text-transform:uppercase;overflow-wrap:anywhere}' +
    '.tg-pz .tg-pr{display:block;margin-top:8px;font-family:var(--dato);font-size:14px}' +
    '.tg-pz .tg-pr s{color:var(--tinta-2);margin-right:6px}' +
    '.tg-pz.rebaja .tg-pr b{color:var(--yuzu);font-weight:700}' +
    '.tg-tot{transition:opacity .25s}' +
    '.tg-tot strong{display:block;font-family:var(--display);font-weight:800;font-size:clamp(34px,4.6vw,56px);line-height:.95;text-transform:uppercase}' +
    '.tg-tot span{display:block;margin-top:6px;color:var(--tinta-2)}' +
    '.tg-acc{display:flex;flex-wrap:wrap;gap:10px}' +
    '.tg-acc .btn{flex:1 1 180px}.tg-acc .tg-add{flex-basis:100%}' +
    '.tg-talla{width:100%;min-height:44px;margin-top:10px;padding:0 10px;border-radius:12px;border:1.5px solid var(--linea);background:var(--papel);color:var(--tinta);font-size:16px}' +
    '.tg-talla.falta{border-color:var(--oferta)}.tg-aviso{flex-basis:100%;min-height:1.2em;margin:0;font-size:13px;color:var(--oferta)}' +
    '.tg-son{align-self:flex-start;min-height:40px;padding:0 4px;border:0;background:none;color:var(--tinta-2);font-family:var(--dato);font-size:10px;letter-spacing:.14em;text-transform:uppercase;cursor:pointer;text-decoration:underline;text-underline-offset:4px}' +
    '.tg-pista{margin-top:10px;font-size:13px;color:var(--tinta-2);text-align:center}' +
    '.tg-pop{animation:tgPop .28s cubic-bezier(.33,1,.68,1)}@keyframes tgPop{0%{transform:scale(.94);opacity:.4}60%{transform:scale(1.03);opacity:1}100%{transform:scale(1)}}' +
    '.tg-cf{position:absolute;width:9px;height:15px;border-radius:2px;pointer-events:none;z-index:3}' +
    '@media (max-width:899px){.tg{grid-template-columns:1fr}.tg-gir{font-size:22px;min-height:56px}}';

  var reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function cl(x) { return Math.max(0, Math.min(1, x)); }
  // Arranca suave y frena largo (la misma curva del video de la campaña)
  function giro(x) { x = cl(x); var a = 0.16; if (x < a) { var u = x / a; return 0.09 * u * u; } u = (x - a) / (1 - a); return 0.09 + 0.91 * (1 - Math.pow(1 - u, 3.2)); }

  // ---- Sonido (apagado por defecto; se guarda la elección) ----
  var ctx = null;
  function audio() { if (!ctx) { var A = window.AudioContext || window.webkitAudioContext; if (A) ctx = new A(); } if (ctx && ctx.state === 'suspended') ctx.resume(); return ctx; }
  function tono(f, dur, vol, tipo, cuando) {
    var c = audio(); if (!c) return;
    var t = c.currentTime + (cuando || 0), o = c.createOscillator(), g = c.createGain();
    o.type = tipo || 'sine'; o.frequency.value = f;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }

  function montar(raiz, cfg) {
    var lista = (cfg.lista || []).filter(function (p) { return cfg.foto(p); });
    if (lista.length < 2) return false;
    if (!document.getElementById('tg-css')) { var s = el('style'); s.id = 'tg-css'; s.textContent = CSS; document.head.appendChild(s); }
    var N = lista.length;
    var sonido = false; try { sonido = localStorage.getItem('yuzu-traga-sonido') === '1'; } catch (e) {}

    raiz.textContent = '';
    var tg = el('div', 'tg'), maq = el('div', 'tg-maq'), rods = el('div', 'tg-rods');
    var R = [0, 1].map(function (k) {
      var rod = el('div', 'tg-rod'), ven = el('a', 'tg-ven'), fij = el('button', 'tg-fij', 'Fijar');
      fij.type = 'button'; fij.setAttribute('aria-pressed', 'false');
      var cel = [0, 1, 2].map(function () { var i = el('img', 'tg-cel'); i.alt = ''; i.decoding = 'async'; ven.appendChild(i); return i; });
      rod.appendChild(ven); rod.appendChild(fij); rods.appendChild(rod);
      return { ven: ven, fij: fij, cel: cel, pos: 0, fijo: false };
    });
    var gir = el('button', 'tg-gir', 'Girar'); gir.type = 'button';
    maq.appendChild(rods); maq.appendChild(gir);
    maq.appendChild(el('p', 'tg-pista', 'Tocá «Fijar» para quedarte con un diseño y girar solo el otro.'));

    var res = el('div', 'tg-res'); res.setAttribute('aria-live', 'polite');
    var par = el('div', 'tg-par'), pz = [el('div', 'tg-pz'), el('div', 'tg-pz')];
    pz.forEach(function (d) { d.appendChild(el('span', 'dato')); d.appendChild(el('strong')); d.appendChild(el('span', 'tg-pr')); par.appendChild(d); });
    var tallas = !cfg.agregar ? [] : pz.map(function (d, k) {
      var s = el('select', 'tg-talla'); s.setAttribute('aria-label', 'Talla de la ' + (k ? 'segunda' : 'primera'));
      [''].concat(cfg.tallas).forEach(function (t) { var o = el('option', '', t ? 'Talla ' + t : 'Elegí talla'); o.value = t; s.appendChild(o); });
      s.addEventListener('change', function () { s.classList.remove('falta'); aviso.textContent = ''; pintarPar(); });
      d.appendChild(s); return s;
    });
    var tot = el('div', 'tg-tot'); tot.appendChild(el('strong')); tot.appendChild(el('span'));
    var acc = el('div', 'tg-acc'), ver = [el('a', cfg.agregar ? 'btn btn-hueco' : 'btn', 'Ver la primera'), el('a', 'btn btn-hueco', 'Ver la segunda')];
    var add = el('button', 'btn tg-add', 'Agregar las dos a la bolsa'), aviso = el('p', 'tg-aviso'); add.type = 'button'; aviso.setAttribute('role', 'alert');
    if (cfg.agregar) {
      acc.appendChild(add); acc.appendChild(aviso);
      add.addEventListener('click', function () {
        if (girando) return;
        var faltan = tallas.filter(function (s) { s.classList.toggle('falta', !s.value); return !s.value; });
        if (faltan.length) { aviso.textContent = 'Elegí la talla de cada una.'; faltan[0].focus(); return; }
        cfg.agregar(lista[idx(R[0].pos)], lista[idx(R[1].pos)], tallas[0].value, tallas[1].value);
      });
    }
    ver.forEach(function (a) { acc.appendChild(a); });
    var son = el('button', 'tg-son'); son.type = 'button';
    res.appendChild(par); res.appendChild(tot); res.appendChild(acc); res.appendChild(son);
    tg.appendChild(maq); tg.appendChild(res); raiz.appendChild(tg);

    function idx(n) { return ((Math.round(n) % N) + N) % N; }
    function pintarRod(r, v) {
      var base = Math.floor(r.pos);
      for (var j = 0; j < 3; j++) {
        var i = base - 1 + j, img = r.cel[j], src = cfg.foto(lista[((i % N) + N) % N]);
        if (img.getAttribute('src') !== src) img.src = src;
        img.style.transform = 'translateY(' + ((i - r.pos) * 100) + '%)';
        var b = reducido ? 0 : Math.min(9, (v || 0) * 0.32);
        img.style.filter = b > 0.4 ? 'blur(' + b.toFixed(1) + 'px)' : '';
      }
    }
    function pintarSonido() { son.textContent = sonido ? 'Sonido: prendido' : 'Sonido: apagado'; son.setAttribute('aria-pressed', sonido ? 'true' : 'false'); }
    function pintarPar() {
      var a = lista[idx(R[0].pos)], b = lista[idx(R[1].pos)];
      var c = cfg.costoPar(a, b, tallas[0] && tallas[0].value, tallas[1] && tallas[1].value), promo = cfg.promo();
      [a, b].forEach(function (p, k) {
        var d = pz[k], ps = cfg.precio(p, tallas[k] && tallas[k].value), rebajada = c.segunda === k && c.rebaja > 0;
        d.className = 'tg-pz' + (rebajada ? ' rebaja' : '');
        d.children[0].textContent = k ? 'Otra para vos' : 'Una para regalar';
        d.children[1].textContent = p.nombre;
        var pr = d.children[2]; pr.textContent = '';
        if (rebajada) { pr.appendChild(el('s', '', cfg.plata(ps))); pr.appendChild(el('b', '', cfg.plata(ps - c.rebaja))); }
        else pr.textContent = cfg.plata(ps);
        R[k].ven.href = ver[k].href = cfg.href(p);
        R[k].ven.setAttribute('aria-label', 'Ver ' + p.nombre);
        R[k].cel.forEach(function (i) { i.alt = ''; });
      });
      tot.children[0].textContent = 'Las dos: ' + cfg.plata(c.total);
      tot.children[1].textContent = promo && c.ahorro > 0 ? 'Ahorrás ' + cfg.plata(c.ahorro) + ' · la segunda boxy a ' + cfg.plata(promo.precio) + ' · ' + promo.fin
        : promo ? 'La segunda boxy a ' + cfg.plata(promo.precio) + ' · ' + promo.fin
        : c.ahorro > 0 ? 'Ahorrás ' + cfg.plata(c.ahorro) + ' · ' + c.pct + ' % llevando las dos · envío incluido' : c.pct ? 'Ya van en oferta: el ' + c.pct + ' % no se suma · envío incluido' : 'Boxy · hecho a pedido · envío incluido';
    }

    // Arranca con un par al azar, ya quieto
    R[0].pos = Math.floor(Math.random() * N); R[1].pos = R[0].pos + 1 + Math.floor(Math.random() * (N - 1));
    R.forEach(function (r) { pintarRod(r, 0); });
    pintarPar(); pintarSonido();

    var girando = false;
    function actualizarFijar() {
      R.forEach(function (r) { r.fij.setAttribute('aria-pressed', r.fijo ? 'true' : 'false'); r.fij.textContent = r.fijo ? 'Fijada' : 'Fijar'; r.fij.disabled = girando; });
      gir.disabled = girando || (R[0].fijo && R[1].fijo);
      add.disabled = girando;
      gir.textContent = R[0].fijo && R[1].fijo ? 'Soltá una para girar' : girando ? 'Girando…' : 'Girar';
    }
    R.forEach(function (r) { r.fij.addEventListener('click', function () { if (girando) return; r.fijo = !r.fijo; actualizarFijar(); }); });
    son.addEventListener('click', function () { sonido = !sonido; try { localStorage.setItem('yuzu-traga-sonido', sonido ? '1' : '0'); } catch (e) {} pintarSonido(); if (sonido) tono(1318, 0.25, 0.06); });

    function confeti() {
      if (reducido) return;
      var cols = ['var(--yuzu)', 'var(--tinta)', '#e0664f'], caja = maq.getBoundingClientRect();
      maq.style.position = 'relative';
      for (var i = 0; i < 26; i++) {
        var c = el('i', 'tg-cf'); c.style.background = cols[i % 3]; c.style.left = (caja.width / 2) + 'px'; c.style.top = (caja.height * 0.45) + 'px';
        maq.appendChild(c);
        var dx = (Math.random() - 0.5) * caja.width * 1.1, dy = -caja.height * (0.25 + Math.random() * 0.35), rot = (Math.random() - 0.5) * 900;
        var an = c.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 },
          { transform: 'translate(' + dx * 0.6 + 'px,' + dy + 'px) rotate(' + rot / 2 + 'deg)', opacity: 1, offset: 0.45 },
          { transform: 'translate(' + dx + 'px,' + (caja.height * 0.5) + 'px) rotate(' + rot + 'deg)', opacity: 0 }],
          { duration: 1300 + Math.random() * 500, easing: 'cubic-bezier(.2,.6,.4,1)' });
        an.onfinish = (function (n) { return function () { n.remove(); }; })(c);
      }
    }

    gir.addEventListener('click', function () {
      if (girando || (R[0].fijo && R[1].fijo)) return;
      girando = true; actualizarFijar(); res.classList.add('girando'); maq.classList.remove('gano');
      if (sonido) audio();
      // Destinos: si las dos giran, que no caigan en el mismo diseño
      var dest = R.map(function (r) { return idx(r.pos); });
      var libres = [0, 1].filter(function (k) { return !R[k].fijo; });
      libres.forEach(function (k) {
        var otro = dest[1 - k], d;
        do { d = Math.floor(Math.random() * N); } while (N > 1 && (d === otro || (d === dest[k] && N > 2)));
        dest[k] = d;
      });
      var plan = R.map(function (r, k) {
        if (r.fijo) return null;
        var vueltas = reducido ? 0 : (k === 0 ? 2 : 3), desde = r.pos, actual = idx(desde);
        var D = vueltas * N + ((dest[k] - actual + N) % N); if (!reducido && D < N) D += N;
        return { desde: desde, D: D, dur: reducido ? 250 : (k === libres[libres.length - 1] && libres.length === 2 ? 2300 : 1600), tick: Math.floor(desde) };
      });
      var t0 = performance.now(), parados = 0, prev = R.map(function (r) { return r.pos; });
      function cuadro(now) {
        var todos = true;
        R.forEach(function (r, k) {
          var pl = plan[k]; if (!pl) return;
          var x = (now - t0) / pl.dur;
          if (x < 1) {
            todos = false;
            r.pos = pl.desde + pl.D * giro(x);
          } else if (!pl.listo) {
            pl.listo = true; r.pos = pl.desde + pl.D; parados++;
            if (sonido) { tono(110, 0.14, 0.18, 'sine'); tono(k ? 1318 : 988, 0.6, 0.07); }
          }
          if (pl.listo && !pl.rebote && !reducido) { var d = (now - t0 - pl.dur) / 1000; if (d < 0.5) { todos = false; r.pos = pl.desde + pl.D - 0.06 * Math.exp(-d * 8) * Math.sin(d * 26); } else { pl.rebote = true; r.pos = pl.desde + pl.D; } }
          var v = Math.abs(r.pos - prev[k]) * 60; prev[k] = r.pos;
          if (sonido && x < 1 && Math.floor(r.pos + 0.5) !== pl.tick) { pl.tick = Math.floor(r.pos + 0.5); tono(2400, 0.025, 0.035, 'square'); }
          pintarRod(r, x < 1 ? v : 0);
        });
        if (!todos) { requestAnimationFrame(cuadro); return; }
        R.forEach(function (r) { r.pos = idx(r.pos); pintarRod(r, 0); });
        girando = false; res.classList.remove('girando'); maq.classList.add('gano');
        pintarPar(); actualizarFijar(); confeti();
        [tot, par].forEach(function (n) { n.classList.remove('tg-pop'); void n.offsetWidth; n.classList.add('tg-pop'); });
        if (sonido) [1047, 1319, 1568, 2093].forEach(function (f, i) { tono(f, 0.5, 0.05, 'sine', i * 0.08); });
        if (cfg.evento) cfg.evento(lista[idx(R[0].pos)], lista[idx(R[1].pos)]);
      }
      requestAnimationFrame(cuadro);
    });

    // Precarga liviana: las fotos se piden cuando la sección se acerca a la pantalla
    var precargado = false;
    function precargar() { if (precargado) return; precargado = true; lista.forEach(function (p) { var i = new Image(); i.decoding = 'async'; i.src = cfg.foto(p); }); }
    if ('IntersectionObserver' in window) { var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { precargar(); io.disconnect(); } }, { rootMargin: '600px' }); io.observe(raiz); }
    else precargar();
    return true;
  }

  window.YuzuTraga = { montar: montar };
})();
