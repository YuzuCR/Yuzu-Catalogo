/* =====================================================================
   Yuzu — vitrina.js (rediseño dic 2026)
   · Historia 3D fija justo después del hero (la camiseta gira mientras se baja)
   · Riel de puntos a la derecha con las secciones del inicio
   · Pastilla de búsqueda y atajos de teclado de la paleta (Ctrl/⌘ K, «/», ↑ ↓, Enter, Esc)
   Nada corre en bucle: todo trabaja solo cuando hay scroll o una tecla.
   ===================================================================== */
var YuzuVitrina = (function () {
  var html = document.documentElement;
  var reducido = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ahorro = navigator.connection && navigator.connection.saveData;
  var gl3d = !reducido && !ahorro && window.YuzuPrenda3D && YuzuPrenda3D.soportado();
  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function suavizar(t) { return t * t * (3 - 2 * t); }
  function escH(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function enInicio() { var v = $('vInicio'); return !!(v && v.classList.contains('activa')); }

  /* ---------------------------------------------------------------
     Paleta: pastilla en la cabecera + teclado
     --------------------------------------------------------------- */
  var mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent || '');
  function pastilla() {
    var b = $('btnBuscar'); if (!b || b.__vt) return; b.__vt = 1;
    b.classList.add('vt-busca');
    b.insertAdjacentHTML('beforeend', '<span class="vt-busca-txt">Buscar piezas o series</span><kbd>' + (mac ? '⌘ K' : 'Ctrl K') + '</kbd>');
    b.setAttribute('aria-keyshortcuts', mac ? 'Meta+K' : 'Control+K');
    b.setAttribute('aria-label', 'Buscar piezas o series (' + (mac ? '⌘ K' : 'Ctrl K') + ')');
  }
  function escribiendo(el) { return el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)); }
  function itemsPaleta() { return Array.prototype.slice.call(document.querySelectorAll('#buscaRes .vt-cmd')); }
  function marcar(el) {
    itemsPaleta().forEach(function (x) { x.classList.toggle('on', x === el); x.setAttribute('aria-selected', x === el ? 'true' : 'false'); });
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }
  function mover(d) {
    var l = itemsPaleta(); if (!l.length) return;
    var i = l.indexOf(document.querySelector('#buscaRes .vt-cmd.on'));
    marcar(l[(i + d + l.length) % l.length]);
  }
  document.addEventListener('keydown', function (e) {
    var k = (e.key || '').toLowerCase(), bus = $('buscador'); if (!bus) return;
    var abierta = bus.classList.contains('abierta');
    if ((e.ctrlKey || e.metaKey) && k === 'k') { e.preventDefault(); if (abierta) cerrarBuscador(); else abrirBuscador(); return; }
    if (!abierta) { if (k === '/' && !escribiendo(e.target) && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); abrirBuscador(); } return; }
    if (k === 'escape') { e.preventDefault(); cerrarBuscador(); return; }
    if (k === 'arrowdown' || k === 'arrowup') { e.preventDefault(); mover(k === 'arrowdown' ? 1 : -1); return; }
    if (k === 'enter' && e.target && e.target.id === 'buscaInput') {
      var on = document.querySelector('#buscaRes .vt-cmd.on');
      if (on) { e.preventDefault(); on.click(); }
    }
  });
  document.addEventListener('mousemove', function (e) {
    var it = e.target.closest && e.target.closest('#buscaRes .vt-cmd');
    if (it && !it.classList.contains('on')) marcar(it);
  }, { passive: true });
  // Acciones de la paleta que no son enlaces
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-vt-cmd]'); if (!b) return;
    var c = b.getAttribute('data-vt-cmd');
    setTimeout(function () {
      if (c === 'tema' && $('temaBtn')) $('temaBtn').click();
      if (c === 'bolsa' && $('btnBolsa')) $('btnBolsa').click();
    }, 30);
  });

  /* ---------------------------------------------------------------
     Historia 3D (sticky scroll)
     --------------------------------------------------------------- */
  var H = null, pend = false, intentos = 0;
  var NOMBRES_CAP = ['Elegí', 'Tu talla', 'Impresión', 'A tu puerta'];
  function historia() {
    var sec = $('secHistoria'); if (!sec || sec.__vt || typeof VISIBLES === 'undefined' || !VISIBLES.length) return;
    sec.__vt = 1;
    // La misma cuenta que el menú, el catálogo y el buscador (totalArchivo en index.html): lo que hoy se ve en el archivo.
    // Antes contaba PRODUCTOS, que incluye la pieza que descansa por la rotación, y decía una de más que el catálogo.
    var n = typeof totalArchivo === 'function' ? totalArchivo() : VISIBLES.length;
    var caps = [
      ['Elegí un diseño', n + ' diseños listos en el archivo, o subí el tuyo. Cada pieza se imprime cuando la pedís.', '<span class="vt-dato-vivo"><b>' + n + '</b> diseños en el archivo</span>'],
      ['Mirá tu talla', 'Al cambiar de talla la prenda crece y el diseño mantiene su tamaño real, igual que en la vida real.', '<span class="vt-dato-vivo" data-vt-talla>Talla <b>L</b> · 61 × 74 cm</span>'],
      ['Impresión que dura', 'Algodón 100 % de 190 g con impresión DTF: aguanta entre 100 y 120 lavadas sin agrietarse.', '<span class="vt-dato-vivo" data-vt-dis>Diseño de espalda en tamaño real</span>'],
      ['Llega a tu puerta', 'Producimos los miércoles y llega en una semana. El envío ya está incluido a todo Costa Rica.', '<a class="btn" href="#/c/todo">Ver el catálogo</a><button class="btn btn-hueco" type="button" data-abrir-pers="propio">Armá la tuya</button>']
    ];
    $('histCaps').innerHTML = caps.map(function (c, i) {
      return '<article class="vt-cap" data-i="' + i + '"><span class="vt-cap-paso"><i>' + (i + 1) + '</i>de 4</span><h3>' + c[0] + '</h3><p>' + c[1] + '</p><div class="vt-cap-extra">' + c[2] + '</div></article>';
    }).join('');
    var pin = sec.querySelector('.vt-hist-pin');
    pin.insertAdjacentHTML('beforeend', '<span class="vt-hist-cargando">Cargando la camiseta en 3D…</span><div class="vt-hist-nombre"><span data-vt-nombre></span><button type="button" class="vt-hist-duda" data-vt-duda hidden>¿Se ve raro? Consultá</button></div><div class="vt-hist-puntos" aria-hidden="true">' + caps.map(function () { return '<i></i>'; }).join('') + '</div>');
    if (!gl3d) { sec.classList.add('plano'); return; }
    H = { sec: sec, pin: pin, caps: sec.querySelectorAll('.vt-cap'), puntos: sec.querySelectorAll('.vt-hist-puntos i'), barra: $('histBarra'),
      talla: sec.querySelector('[data-vt-talla]'), dis: sec.querySelector('[data-vt-dis]'), visor: null, cap: -1, tallaAct: 'L', vis: false, top: 0, alto: 0, total: 1 };
    medir();
    addEventListener('resize', function () { medir(); pedirCuadro(); });
    // three.js y la pieza se cargan cuando la historia está por verse: al primer scroll en el inicio o si ya está en pantalla.
    // Antes se armaban al abrir la página (justo debajo del hero siempre «se acercaba») y eso trababa los primeros segundos.
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { if (es[0].isIntersecting) pedir3D(); }, { rootMargin: '0px 0px -12% 0px' });
      io.observe(sec);
      var alBajar = function () { if (enInicio() && (window.scrollY || 0) > 8) pedir3D(); };
      addEventListener('scroll', alBajar, { passive: true });
      H.soltar = function () { io.disconnect(); removeEventListener('scroll', alBajar); clearTimeout(tTarde); };
      pedir3DTarde();
      new IntersectionObserver(function (es) { if (!H) return; H.vis = es[0].isIntersecting; if (H.vis) pedirCuadro(); }, { rootMargin: '120px 0px' }).observe(sec);
      new IntersectionObserver(function (es) { html.classList.toggle('vt-en-historia', es[0].isIntersecting && enInicio()); }, { threshold: 0.6 }).observe(pin);
    } else { H.vis = true; montar3D(); }
    cuadro(true);
  }
  // Arma la 3D en el siguiente rato libre del navegador (una sola vez y solo en el inicio)
  function pedir3D() {
    if (!H || H.pedido || !enInicio()) return; H.pedido = true; if (H.soltar) H.soltar();
    if (window.requestIdleCallback) requestIdleCallback(function () { montar3D(); }, { timeout: 300 }); else setTimeout(montar3D, 60);
  }
  // Si nadie baja, se arma igual un rato después de cargar la página, para que esté lista cuando bajen
  var tTarde = 0;
  function pedir3DTarde() {
    clearTimeout(tTarde);
    var ir = function () { tTarde = setTimeout(pedir3D, 1500); };
    if (document.readyState === 'complete') ir(); else addEventListener('load', ir, { once: true });
  }
  function medir() {
    if (!H) return;
    H.top = parseFloat(getComputedStyle(H.pin).top) || 0;
    H.alto = H.pin.offsetHeight; H.total = Math.max(1, H.sec.offsetHeight - H.alto);
  }
  function elegirPieza() {
    var cand = VISIBLES.filter(function (p) { return typeof esVivo === 'function' && esVivo(p) && window.YuzuMockup && YuzuMockup.disponible('boxy', p.portada || 'Negro'); });
    var dest = cand.filter(function (p) { return p.destacado; }); if (dest.length) cand = dest;
    return cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
  }
  function montar3D() {
    if (!H || H.visor) return;
    var p = elegirPieza();
    if (!p) {
      // Modo índice: las piezas todavía no traen sus versiones → se pide el detalle de una pieza «vivo» y se reintenta
      var v = VISIBLES.filter(function (x) { return x.vivo && !x._full; });
      if (v.length && window.yuzuAsegurarDetalle && intentos < 3) { intentos++; window.yuzuAsegurarDetalle(v[Math.floor(Math.random() * v.length)]).then(montar3D, montar3D); return; }
      H.sec.classList.add('plano'); H = null; return;
    }
    var color = p.portada || (p.colores || [])[0] || 'Negro', vs = YuzuMockup.versionesDe(p);
    var nom = H.sec.querySelector('[data-vt-nombre]'); if (nom) nom.textContent = 'En pantalla: ' + (p.nombre || '');
    var duda = H.sec.querySelector('[data-vt-duda]');
    if (duda && window.yuzuConsultar) { duda.hidden = false; duda.onclick = function () { yuzuConsultar('raro', p, 'En el 3D del inicio · ' + color); }; }
    YuzuPrenda3D.montar(H.sec.querySelector('.vt-hist-prenda'), { prenda: 'boxy', color: color, versiones: vs, iVersion: YuzuMockup.recomendada(vs, color), ajuste: p.ajuste }, { talla: 'L', externo: true, angulo: 0 })
      .then(function (visor) {
        if (!H) return;
        H.visor = visor; H.sec.classList.add('lista'); actualizarTalla();
        // Las otras tallas (S, M y XL) se arman de a una en ratos libres; el capítulo «Mirá tu talla» solo cambia a una que ya esté lista
        var lanzar = window.requestIdleCallback || function (f) { setTimeout(f, 400); };
        lanzar(function () { visor.precargar(['S', 'M', 'XL']); }, { timeout: 2500 });
        cuadro(true);
      })
      .catch(function () { if (H) { H.sec.classList.add('plano'); H = null; } });
  }
  function actualizarTalla() {
    if (!H || !H.visor) return;
    var m = H.visor.medida(), d = H.visor.diseno().filter(function (x) { return x.pz === 'espalda'; })[0];
    if (H.talla) H.talla.innerHTML = 'Talla <b>' + H.visor.tallaActual() + '</b> · ' + m[0] + ' × ' + m[1] + ' cm';
    if (H.dis && d) H.dis.innerHTML = 'Diseño <b>' + d.cm[0].toFixed(0) + ' × ' + d.cm[1].toFixed(0) + ' cm</b> en todas las tallas';
  }
  function pedirCuadro() { if (!H || !H.vis || pend) return; pend = true; requestAnimationFrame(function () { pend = false; cuadro(); }); }
  function cuadro(forzar) {
    if (!H || (!H.vis && !forzar)) return;
    var r = H.sec.getBoundingClientRect();
    var p = clamp((H.top - r.top) / H.total, 0, 1), nC = H.caps.length, f = p * nC, c = Math.min(nC - 1, Math.floor(f)), loc = f - c;
    if (H.barra) H.barra.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    if (c !== H.cap) {
      H.cap = c;
      Array.prototype.forEach.call(H.caps, function (x, i) { x.classList.toggle('on', i === c); });
      Array.prototype.forEach.call(H.puntos, function (x, i) { x.classList.toggle('on', i === c); });
      subRiel(c);
    }
    var v = H.visor; if (!v) return;
    var movil = innerWidth < 960, e = suavizar(clamp(loc, 0, 1));
    if (c === 0) { v.angulo(-0.5 + e * 1.1); v.acercar(1); v.mirar(0); v.ladear(0); }
    else if (c === 1) {
      v.angulo(0.6 + Math.min(1, loc * 2.2) * (Math.PI - 0.6)); v.acercar(1); v.mirar(0);
      var t = loc < 0.3 ? 'S' : loc < 0.5 ? 'M' : loc < 0.72 ? 'L' : 'XL';
      if (t !== H.tallaAct && (!v.lista || v.lista(t))) { H.tallaAct = t; v.talla(t).then(actualizarTalla); }
    }
    else if (c === 2) {
      if (H.tallaAct !== 'L') { H.tallaAct = 'L'; v.talla('L').then(actualizarTalla); }
      var z = Math.sin(Math.min(1, loc * 1.4) * Math.PI / 2);
      v.angulo(Math.PI + Math.sin(loc * Math.PI) * 0.35); v.acercar(1 + z * (movil ? 0.9 : 1.15)); v.mirar(z * v.alto() * 0.16);
    }
    else { v.angulo(Math.PI + e * Math.PI * 2); v.acercar(1 - Math.sin(e * Math.PI) * 0.12); v.mirar(0); }
  }
  // Ir a un capítulo de la historia (desde el riel)
  function irCapitulo(i) {
    var sec = $('secHistoria'); if (!sec) return;
    var y = sec.getBoundingClientRect().top + scrollY;
    if (H) y += (i + 0.5) / H.caps.length * H.total - H.top; else y -= 80;
    scrollTo({ top: Math.max(0, y), behavior: reducido ? 'auto' : 'smooth' });
  }

  /* ---------------------------------------------------------------
     Riel de puntos
     --------------------------------------------------------------- */
  var RIEL = null, ioRiel = null, quietoT = 0;
  function armarRiel() {
    var v = $('vInicio'); if (!v) return;
    var secs = Array.prototype.filter.call(v.querySelectorAll('[data-riel]'), function (s) { return !s.classList.contains('oculto'); });
    if (!RIEL) {
      RIEL = document.createElement('nav'); RIEL.className = 'vt-riel quieto'; RIEL.setAttribute('aria-label', 'Secciones del inicio');
      document.body.appendChild(RIEL);
      RIEL.addEventListener('click', function (e) {
        var a = e.target.closest('a'); if (!a) return; e.preventDefault();
        if (a.hasAttribute('data-cap')) { irCapitulo(Number(a.getAttribute('data-cap'))); return; }
        var s = $(a.getAttribute('data-sec')); if (!s) return;
        if (s.id === 'secHistoria') { irCapitulo(0); return; }
        var y = s.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(html).getPropertyValue('--alto-cab')) || 60) - 12;
        scrollTo({ top: s.id === 'hero' ? 0 : y, behavior: reducido ? 'auto' : 'smooth' });
      });
    }
    RIEL.innerHTML = secs.map(function (s) {
      var h = '<a href="#" data-sec="' + s.id + '"><span>' + escH(s.getAttribute('data-riel')) + '</span><i></i></a>';
      if (s.id === 'secHistoria' && H) h += '<div class="vt-sub">' + NOMBRES_CAP.map(function (n, i) { return '<a href="#" data-cap="' + i + '"><span>' + n + '</span><i></i></a>'; }).join('') + '</div>';
      return h;
    }).join('');
    if (ioRiel) ioRiel.disconnect();
    if (!('IntersectionObserver' in window)) return;
    ioRiel = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        Array.prototype.forEach.call(RIEL.querySelectorAll('a[data-sec]'), function (a) { a.classList.toggle('on', a.getAttribute('data-sec') === id); });
        var sub = RIEL.querySelector('.vt-sub'); if (sub) sub.classList.toggle('on', id === 'secHistoria');
      });
    }, { rootMargin: '-45% 0px -54% 0px' });
    secs.forEach(function (s) { ioRiel.observe(s); });
    if (H && H.cap >= 0) subRiel(H.cap);
  }
  function subRiel(c) {
    if (!RIEL) return;
    Array.prototype.forEach.call(RIEL.querySelectorAll('a[data-cap]'), function (a, i) { a.classList.toggle('on', i === c); });
  }
  // La etiqueta de la sección activa se ve mientras se baja y se esconde al quedarse quieto
  function alScroll() {
    pedirCuadro();
    if (!RIEL || !enInicio()) return;
    if (RIEL.classList.contains('quieto')) RIEL.classList.remove('quieto');
    clearTimeout(quietoT); quietoT = setTimeout(function () { RIEL.classList.add('quieto'); }, 1400);
  }

  /* ---------------------------------------------------------------
     Abrir una camiseta más rápido: al posar el mouse (o tocar) una tarjeta,
     se adelanta la descarga de sus datos y de su diseño. Al hacer clic ya está todo.
     --------------------------------------------------------------- */
  var calientes = {}, tPre = 0;
  function precalentar(a) {
    var m = /#\/p\/([^/?#]+)/.exec(a.getAttribute('href') || ''); if (!m || calientes[m[1]]) return; calientes[m[1]] = 1;
    var p = typeof porRef === 'function' ? porRef(decodeURIComponent(m[1])) : null; if (!p) return;
    var pre = function () {
      if (!window.YuzuMockup || typeof esVivo !== 'function' || !esVivo(p)) return;
      var vs = YuzuMockup.versionesDe(p); if (!vs.length) return;
      var v = vs[YuzuMockup.recomendada(vs, p.portada || 'Negro')] || vs[0];
      ['espalda', 'pecho', 'manga'].forEach(function (k) { if (v[k]) { var im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async'; im.src = v[k]; } });
    };
    (window.yuzuAsegurarDetalle ? window.yuzuAsegurarDetalle(p) : Promise.resolve(p)).then(pre, function () {});
  }
  function tarjetaDe(e) { return e.target && e.target.closest ? e.target.closest('a[href^="#/p/"]') : null; }
  document.addEventListener('pointerover', function (e) { var a = tarjetaDe(e); if (!a) return; clearTimeout(tPre); tPre = setTimeout(function () { precalentar(a); }, 90); }, { passive: true });
  document.addEventListener('touchstart', function (e) { var a = tarjetaDe(e); if (a) precalentar(a); }, { passive: true });

  /* ---------------------------------------------------------------
     Arranque
     --------------------------------------------------------------- */
  function alCambiarRuta() {
    var en = enInicio();
    html.classList.toggle('vt-en-inicio', en);
    if (!en) html.classList.remove('vt-en-historia');
    else { medir(); pedirCuadro(); if (H && !H.pedido) pedir3DTarde(); }
  }
  function iniciar() {
    pastilla();
    addEventListener('scroll', alScroll, { passive: true });
    var esperar = setInterval(function () {
      if (typeof VISIBLES !== 'undefined' && VISIBLES.length) { clearInterval(esperar); historia(); armarRiel(); alCambiarRuta(); }
    }, 200);
    addEventListener('hashchange', function () { setTimeout(alCambiarRuta, 220); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();

  return { riel: armarRiel, capitulo: irCapitulo, estado: function () { return H; } };
})();
