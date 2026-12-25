/* =====================================================================
   LA MASCOTA BRINCA POR EL CATÁLOGO
   El mismo dibujo a lápiz de Andre (calcado a vector) vive en la tienda:
   se para dentro de las miniaturas (el borde de abajo es su suelo) y
   encima de los títulos, y va brincando de una miniatura a un texto y de
   un texto a una miniatura. Parpadea, salta a la prenda que estás mirando,
   hace una voltereta si la tocás (y abre la burbuja para escribirle a la
   tienda) o cuando sumás algo a la bolsa, y se
   duerme si nadie mueve nada. Solo trabaja mientras salta: entre salto y
   salto no gasta nada.
   ===================================================================== */
(function () {
  var D = window.YZ_MASCOTA;
  if (!D || !document.body || !window.requestAnimationFrame) return;
  var M = D.M, OJOS = D.OJOS;
  // Silueta de respaldo (calcomanía): el dibujo se lee igual sobre la página oscura y sobre una miniatura blanca.
  var SIL = {"cuerpo":"M159 981C139 970 132 957 129 927C128 914 128 912 132 908C142 898 147 904 149 926C151 963 164 975 193 964C207 959 212 953 225 926C228 920 232 913 234 910C239 905 239 898 235 893C234 891 232 887 231 884C230 880 228 878 218 874C204 870 203 870 190 879C179 887 169 890 158 890C145 890 145 892 144 833L143 779L129 777C112 775 105 775 96 777C86 779 80 775 80 768C80 752 103 705 126 675C133 665 142 652 145 647C148 641 152 635 154 632C158 624 155 620 143 617C138 615 133 613 131 612C130 611 122 608 114 604L99 598L94 602C86 607 77 612 72 612C66 612 54 601 52 591C51 587 46 574 42 564C33 541 29 518 29 489L29 468L37 460L44 453L45 418C46 399 47 377 48 370C51 355 50 351 40 349C27 346 18 321 17 291C17 269 20 262 36 245C51 229 54 224 57 208C60 191 65 182 74 177C83 173 87 164 85 153C83 137 91 121 107 111C133 94 140 90 143 89C153 86 176 61 181 48C187 33 198 22 206 22C209 22 215 20 219 18C231 12 243 11 256 16C261 18 271 20 277 20C293 20 301 26 312 45C327 70 328 71 347 76C370 82 383 89 389 98C392 103 397 106 403 109C416 113 431 124 437 134C444 143 445 164 441 197C439 213 444 233 452 245C461 257 465 291 459 301C455 307 437 314 427 314C423 314 418 316 416 318L411 322L415 342C416 354 419 374 419 387C421 412 422 418 427 418C439 418 443 432 445 475C446 512 443 525 427 542C421 548 410 551 407 546C404 541 396 544 386 555C380 561 369 570 362 575C355 580 348 585 346 587C345 588 340 591 336 592C318 598 320 602 356 643C363 651 372 662 376 668C381 675 387 682 391 685C405 696 406 698 404 702C403 704 402 714 402 724L402 742L389 748L377 754L375 790C374 830 374 829 391 842L402 851L402 862L401 873L392 873C387 873 380 871 375 869L368 866L362 872C356 879 351 894 352 904C352 908 351 913 350 916C348 921 348 923 350 927C352 931 351 933 345 940C342 944 338 950 336 954C334 960 318 977 309 981C301 986 262 952 259 938C257 929 256 928 251 928C245 928 243 931 236 946C226 966 215 976 196 981C174 986 170 986 159 981Z","manoI":"M134 912C132 911 132 908 135 897C136 889 137 883 137 882C135 879 127 880 125 882C110 897 68 902 50 891C26 875 34 828 64 813C73 809 80 801 80 795C80 794 81 792 82 791C85 789 85 781 82 779C77 776 84 768 92 768C101 768 102 770 98 779C96 783 95 789 95 792C97 803 90 813 68 830C65 832 61 837 59 841C57 845 55 848 54 848C48 848 58 872 67 881C74 887 86 887 106 878C129 868 133 862 135 839C136 828 138 816 139 813C147 797 142 782 128 779C120 777 116 772 120 770C124 767 149 768 152 770C156 775 155 883 150 886C148 888 147 892 147 900C146 913 142 917 134 912Z","manoD":"M396 871C394 869 393 853 396 851C397 850 400 851 403 853C416 862 438 839 441 813C444 794 434 781 421 786C412 789 404 780 411 774C415 771 420 760 420 757C420 747 408 737 401 740C399 741 397 742 396 741C393 739 393 699 396 698C401 696 404 698 407 705C416 723 417 725 424 726C431 727 438 743 438 759C438 764 439 766 444 768C469 777 471 827 448 849C444 853 440 857 440 858C440 865 405 875 396 871Z"};
  var PIE = 0.966;                       // a qué altura del cuadro quedan los pies
  var ALTO = 88, ANCHO = 44;
  function medir() { ALTO = window.innerWidth < 720 ? 62 : 88; ANCHO = ALTO / 2; caja.style.width = ANCHO + 'px'; caja.style.height = ALTO + 'px'; }

  var css = document.createElement('style');
  css.textContent =
    '.masc-salta{position:absolute;left:0;top:0;z-index:80;pointer-events:none;opacity:0;transition:opacity .3s;will-change:transform;-webkit-tap-highlight-color:transparent}' +
    '.masc-salta.ver{opacity:1}' +
    '.masc-salta .ms-a,.masc-salta .ms-g,.masc-salta .ms-r{width:100%;height:100%}' +
    '.masc-salta .ms-a{transform-origin:50% 96.6%}.masc-salta .ms-g{transform-origin:50% 56%}' +
    '.masc-salta .ms-r{transform-origin:50% 96.6%;animation:msResp 3.4s ease-in-out infinite}' +
    '.masc-salta.salta .ms-r{animation:none}' +
    '.masc-salta svg{display:block;width:100%;height:100%;overflow:visible}' +
    '.masc-salta.ver svg{pointer-events:auto;cursor:pointer}' +
    '.masc-salta .lin path{fill:var(--tinta,#ece7db);fill-rule:evenodd}' +
    '.masc-salta .sil{fill:var(--papel,#0b0b0a);stroke:var(--papel,#0b0b0a);stroke-width:26;stroke-linejoin:round}' +
    '.masc-salta .lin .tela{fill:var(--papel,#0b0b0a);stroke:var(--tinta,#ece7db);stroke-width:15}' +
    '.masc-salta .zz{font:800 150px/1 var(--display,sans-serif);fill:var(--tinta,#ece7db);stroke:var(--papel,#0b0b0a);stroke-width:26;paint-order:stroke;opacity:0}' +
    '.masc-salta.dormida .zz{animation:msZz 2.6s ease-in-out infinite}.masc-salta.dormida .zz2{animation-delay:1.3s}' +
    '.masc-salta.dormida .ms-r{animation-duration:5.2s}' +
    '@keyframes msResp{0%,100%{transform:scale(1,1)}50%{transform:scale(1.012,.972)}}' +
    '@keyframes msZz{0%{opacity:0;transform:translate(0,0) scale(.6)}25%{opacity:.95}100%{opacity:0;transform:translate(120px,-300px) scale(1.15)}}' +
    // La burbuja que abre al tocarla (fase 1 del chat: sin servidor, manda a Instagram o WhatsApp)
    '.ms-chat{position:fixed;z-index:120;width:260px;max-width:calc(100vw - 24px);box-sizing:border-box;background:var(--papel,#0b0b0a);color:var(--tinta,#ece7db);border:1px solid var(--linea,rgba(236,231,219,.16));box-shadow:0 18px 40px rgba(0,0,0,.35);padding:14px 14px 12px;font:14px/1.35 var(--texto,sans-serif);opacity:0;transform:translateY(6px);transition:opacity .18s,transform .18s;pointer-events:none}' +
    '.ms-chat.ver{opacity:1;transform:none;pointer-events:auto}' +
    '.ms-chat .ms-frase{margin:0 26px 4px 0;font:800 20px/1.05 var(--display,sans-serif);text-transform:uppercase}' +
    '.ms-chat .ms-sobre{margin:0 0 8px;font:400 11px/1.35 var(--dato,monospace);letter-spacing:.04em;color:var(--tinta-2,#8f897c)}' +
    '.ms-chat .ms-x{position:absolute;top:6px;right:6px;width:30px;height:30px;font-size:18px;line-height:1;color:var(--tinta-2,#8f897c);background:none;border:0;cursor:pointer}' +
    '.ms-chat .ms-caja{display:block;width:100%;box-sizing:border-box;resize:none;padding:8px 10px;background:transparent;color:inherit;border:1px solid var(--linea,rgba(236,231,219,.3));font:400 16px/1.3 var(--texto,sans-serif)}' +
    '.ms-chat .ms-caja:focus{outline:none;border-color:var(--yuzu,#c3c24d)}' +
    '.ms-chat a{display:block;padding:10px 12px;margin-top:6px;border:1px solid var(--linea,rgba(236,231,219,.16));color:inherit;text-decoration:none;font:700 12px/1.2 var(--dato,monospace);letter-spacing:.06em;text-transform:uppercase}' +
    '.ms-chat a:hover,.ms-chat a:focus-visible{border-color:var(--tinta,#ece7db)}' +
    '.ms-chat a.ms-ig{border-color:var(--yuzu,#c3c24d)}' +
    '.ms-chat a span{display:block;margin-top:3px;font:400 11px/1.3 var(--texto,sans-serif);letter-spacing:0;text-transform:none;color:var(--tinta-2,#8f897c)}' +
    '.ms-chat .ms-copiado{margin:8px 0 0;min-height:1.3em;font:400 11px/1.3 var(--dato,monospace);color:var(--yuzu,#c3c24d)}' +
    '@media (prefers-reduced-motion:reduce){.ms-chat{transition:none;transform:none}}';
  document.head.appendChild(css);

  var caja = document.createElement('div');
  caja.className = 'masc-salta';
  caja.setAttribute('aria-hidden', 'true');
  function ruta(d, c) { return '<path' + (c ? ' class="' + c + '"' : '') + ' d="' + d + '"/>'; }
  caja.innerHTML = '<div class="ms-a"><div class="ms-g"><div class="ms-r"><svg viewBox="-10 -30 520 1040" focusable="false">' +
    ruta(SIL.cuerpo, 'sil') +
    '<g class="lin">' + ruta(M.piernaI) + ruta(M.piernaD) + ruta(M.camiseta, 'tela') + ruta(M.cuerpo) + ruta(M.cabeza) + '<g class="ojos">' + OJOS.xchica + '</g><g class="gorro">' + ruta(M.gorro) + '</g></g>' +
    '<g class="mI">' + ruta(SIL.manoI, 'sil') + '<g class="lin">' + ruta(M.manoI) + '</g></g>' +
    '<g class="mD">' + ruta(SIL.manoD, 'sil') + '<g class="lin">' + ruta(M.manoD) + '</g></g>' +
    '<text class="zz" x="380" y="260">z</text><text class="zz zz2" x="380" y="260">z</text>' +
    '</svg></div></div></div>';
  document.body.appendChild(caja);
  var elA = caja.querySelector('.ms-a'), elG = caja.querySelector('.ms-g'), gOjos = caja.querySelector('.ojos'),
      gGorro = caja.querySelector('.gorro'), gMI = caja.querySelector('.mI'), gMD = caja.querySelector('.mD'), svg = caja.querySelector('svg');
  medir();

  /* --- Estado ---------------------------------------------------------- */
  var pos = { x: 0, y: 0 };            // dónde están los pies, en coordenadas de página
  var obj = null;                      // sobre qué está parada: { el, tipo: 'foto' | 'texto', f }
  var A = null;                        // salto en curso
  var mira = 1, visible = false, dormida = false, ojosDe = 'xchica';
  var historial = [], ultimoUso = Date.now(), tCiclo = 0, tParpadeo = 0, tMirar = 0;
  var SUENO = 50000;                   // sin actividad este rato, se duerme

  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ojos(n) { if (n !== ojosDe) { ojosDe = n; gOjos.innerHTML = OJOS[n] || OJOS.xchica; } }
  function manos(ix, iy, dx, dy) {
    gMI.setAttribute('transform', 'translate(' + ix + ' ' + iy + ')');
    gMD.setAttribute('transform', 'translate(' + dx + ' ' + dy + ')');
  }
  function forma(sx, sy, giro, gorro) {
    elA.style.transform = 'scale(' + (sx * mira).toFixed(3) + ',' + sy.toFixed(3) + ')';
    elG.style.transform = giro ? 'rotate(' + giro.toFixed(1) + 'deg)' : '';
    gGorro.setAttribute('transform', gorro ? 'translate(0 ' + gorro.toFixed(0) + ')' : '');
  }
  function poner(x, y) {
    var w = document.documentElement.clientWidth;
    pos.x = lim(x, ANCHO / 2 + 2, w - ANCHO / 2 - 2); pos.y = y;
    caja.style.transform = 'translate3d(' + (pos.x - ANCHO / 2).toFixed(1) + 'px,' + (pos.y - ALTO * PIE).toFixed(1) + 'px,0)';
  }
  function mostrar(si) { if (visible !== si) { visible = si; caja.classList.toggle('ver', si); } }

  /* --- Dónde puede pararse --------------------------------------------- */
  var cab = document.querySelector('header.cab');
  function cabecera() { return cab ? Math.max(0, cab.getBoundingClientRect().bottom) : 0; }
  // Primera línea de un título: de dónde a dónde va el texto de verdad (no la caja entera)
  function linea(el) {
    var rg = document.createRange(); rg.selectNodeContents(el);
    var rs = rg.getClientRects(); if (!rs.length) return null;
    var top = rs[0].top, l = rs[0].left, r = rs[0].right, h = rs[0].height;
    for (var i = 1; i < rs.length; i++) if (Math.abs(rs[i].top - top) < 3) { if (rs[i].left < l) l = rs[i].left; if (rs[i].right > r) r = rs[i].right; }
    return r - l < 40 ? null : { left: l, top: top, width: r - l, height: h };
  }
  // Cuánto baja el borde de arriba de las letras respecto de su caja (para pararse sobre la letra y no en el aire)
  var techos = {}, lienzo = null;
  function techo(el) {
    var cs = getComputedStyle(el), fs = parseFloat(cs.fontSize) || 40, k = cs.fontWeight + '|' + fs + '|' + cs.fontFamily;
    if (techos[k] != null) return techos[k];
    var t = fs * 0.2;
    try {
      lienzo = lienzo || document.createElement('canvas').getContext('2d');
      lienzo.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + fs + 'px ' + cs.fontFamily;
      var m = lienzo.measureText('H');
      if (m.fontBoundingBoxAscent && m.actualBoundingBoxAscent) t = m.fontBoundingBoxAscent - m.actualBoundingBoxAscent;
    } catch (e) {}
    return (techos[k] = t + 1);
  }
  function punto(t, validar) {
    var el = t.el, vx, vy, toca;
    if (!el || !el.isConnected) return null;
    if (t.tipo === 'foto') {
      var r = el.getBoundingClientRect(); if (r.width < 90) return null;
      vx = r.left + r.width * t.f; vy = r.bottom - 3;
      if (validar) { toca = document.elementFromPoint(vx, vy - 10); if (!toca || toca.tagName !== 'IMG' || !el.contains(toca)) return null; }
    } else {
      var l = linea(el); if (!l) return null;
      vx = l.left + l.width * t.f; vy = l.top + techo(el);
      if (validar) { toca = document.elementFromPoint(vx, l.top + l.height / 2); if (!toca || !(toca === el || el.contains(toca))) return null; }
    }
    if (validar && (vy - ALTO < cabecera() + 6 || vy > window.innerHeight - 6 || vx < ANCHO || vx > window.innerWidth - ANCHO)) return null;
    return { x: vx + window.pageXOffset, y: vy + window.pageYOffset };
  }
  function candidatos() {
    var out = [], vh = window.innerHeight, i, r, els;
    els = document.querySelectorAll('.vista .card .card-media');
    for (i = 0; i < els.length; i++) {
      r = els[i].getBoundingClientRect();
      if (r.width < 90 || r.bottom < 60 || r.bottom > vh) continue;
      out.push({ el: els[i], tipo: 'foto', f: Math.random() < 0.5 ? 0.15 : 0.85 });
    }
    els = document.querySelectorAll('.vista .col-cab h1, .vista .sec-cab h2, .vista .vt-hero h1');
    for (i = 0; i < els.length; i++) {
      r = els[i].getBoundingClientRect();
      if (r.width < 60 || r.top < 0 || r.top > vh) continue;
      out.push({ el: els[i], tipo: 'texto', f: 0.5 + Math.random() * 0.4 });   // hacia la derecha: a la izquierda suele haber un renglón chico encima
    }
    return out;
  }
  function elegir() {
    var c = candidatos(), buenos = [], i, t, p;
    for (i = 0; i < c.length; i++) {
      t = c[i]; p = punto(t, true);
      if (!p && t.tipo === 'foto') { t.f = 1 - t.f; p = punto(t, true); }   // si en esa esquina hay un sello, prueba la otra
      if (p) { t.p = p; buenos.push(t); }
    }
    var aqui = obj && obj.el;
    var pool = buenos.filter(function (x) { return x.el !== aqui && historial.indexOf(x.el) < 0; });
    if (!pool.length) pool = buenos.filter(function (x) { return x.el !== aqui; });
    if (!pool.length) return null;
    if (obj) {                                              // de miniatura a texto y de texto a miniatura
      var otro = obj.tipo === 'foto' ? 'texto' : 'foto', pref = pool.filter(function (x) { return x.tipo === otro; });
      if (pref.length) pool = pref;
    }
    pool.sort(function (a, b) { return lejos(a.p) - lejos(b.p); });
    return pool[Math.floor(Math.random() * Math.min(3, pool.length))];
  }
  function lejos(p) { var dx = p.x - pos.x, dy = p.y - pos.y; return dx * dx + dy * dy; }
  function enPantalla() {
    var y = pos.y - window.pageYOffset;
    return visible && y - ALTO > cabecera() - 10 && y < window.innerHeight + 10;
  }

  /* --- El salto --------------------------------------------------------- */
  function saltar(dest, o) {
    o = o || {};
    var dx = dest.x - pos.x, dy = dest.y - pos.y, d = Math.sqrt(dx * dx + dy * dy);
    if (Math.abs(dx) > 8) mira = dx > 0 ? 1 : -1;
    A = { t0: 0, ant: o.caer ? 0 : 120, dur: o.caer ? 430 : lim(330 + d * 0.8, 430, 880), fin: 190,
          x0: pos.x, y0: pos.y, x1: dest.x, y1: dest.y, alto: o.caer ? 0 : lim(34 + d * 0.2, 46, 170) + (o.flip ? 34 : 0), o: o, toco: false };
    caja.classList.add('salta');
    ojos('pastilla');
    requestAnimationFrame(paso);
  }
  function paso(ms) {
    if (!A) return;
    if (!A.t0) A.t0 = ms;
    var t = ms - A.t0, k, u;
    if (t < A.ant) {                                         // se agacha para tomar impulso
      k = t / A.ant;
      forma(1 + 0.16 * k, 1 - 0.24 * k, 0, 0); manos(0, 26 * k, 0, 26 * k);
    } else if (t < A.ant + A.dur) {                          // en el aire
      u = (t - A.ant) / A.dur;
      var x = A.x0 + (A.x1 - A.x0) * u, y;
      if (A.o.caer) y = A.y0 + (A.y1 - A.y0) * u * u;
      else y = A.y0 + (A.y1 - A.y0) * u - 4 * A.alto * u * (1 - u);
      var vel = A.o.caer ? u : Math.abs(1 - 2 * u), sube = Math.sin(Math.PI * u);
      var giro = A.o.flip ? -360 * (u * u * (3 - 2 * u)) : (A.o.caer ? 0 : 9 * Math.sin(Math.PI * 2 * u));
      forma(1 - 0.07 * vel, 1 + 0.13 * vel, giro, -22 * sube);
      k = A.o.caer ? 1 : sube;
      manos(42 * k, -150 * k, -42 * k, -150 * k);
      poner(x, y);
    } else if (t < A.ant + A.dur + A.fin) {                  // cae y se aplasta
      if (!A.toco) { A.toco = true; poner(A.x1, A.y1); ojos('x'); }
      k = (t - A.ant - A.dur) / A.fin;
      var ap = Math.sin(Math.PI * Math.min(1, k * 1.2)) * (1 - k * 0.55) * 0.3;
      forma(1 + ap * 0.75, 1 - ap, 0, 14 * ap);
      manos(30 * (1 - k), 40 * (1 - k) * (1 - k), -30 * (1 - k), 40 * (1 - k) * (1 - k));
    } else {
      forma(1, 1, 0, 0); manos(0, 0, 0, 0);
      caja.classList.remove('salta');
      var o = A.o; A = null;
      setTimeout(function () { if (!A && !dormida) ojos('xchica'); }, 170);
      if (o.llegar) o.llegar();
      return;
    }
    requestAnimationFrame(paso);
  }
  function irA(t, o) {
    var p = t.p || punto(t, true); if (!p || A) return false;
    o = o || {};
    obj = t; historial.push(t.el); if (historial.length > 3) historial.shift();
    if (!enPantalla()) {                                     // no está a la vista: cae desde arriba
      poner(p.x, p.y - Math.min(190, Math.max(90, p.y - window.pageYOffset - cabecera())));
      forma(1, 1, 0, 0); mostrar(true); o.caer = true;
    }
    saltar(p, o);
    return true;
  }
  function voltereta() {
    if (A || !visible) return;
    despertar(); saltar({ x: pos.x, y: pos.y }, { flip: true, llegar: saludar });
  }
  function saludar() {
    var n = 0;
    (function paso2() {
      if (A || dormida) return;
      if (n >= 6) { manos(0, 0, 0, 0); return; }
      manos(0, 0, n % 2 ? -64 : -22, n % 2 ? -150 : -172); n++;
      setTimeout(paso2, 105);
    })();
  }

  /* --- La vida entre salto y salto -------------------------------------- */
  function ciclo() {
    clearTimeout(tCiclo);
    if (document.hidden) return;                              // al volver a la pestaña se reanuda
    if (!dormida && Date.now() - ultimoUso > SUENO && visible) dormir();
    if (!A && !dormida) {
      var actual = obj ? punto(obj, true) : null;
      var t = elegir();
      if (t) irA(t);
      else if (!actual) { obj = null; mostrar(false); }
    }
    tCiclo = setTimeout(ciclo, 4300 + Math.random() * 2600);
  }
  function parpadear() {
    clearTimeout(tParpadeo);
    if (!A && !dormida && visible && !document.hidden) { ojos('cerrados'); setTimeout(function () { if (!A && !dormida) ojos('xchica'); }, 130); }
    tParpadeo = setTimeout(parpadear, 2400 + Math.random() * 3200);
  }
  function dormir() { dormida = true; ojos('cerrados'); caja.classList.add('dormida'); }
  function despertar() {
    if (!dormida) return;
    dormida = false; caja.classList.remove('dormida'); ojos('x');
    setTimeout(function () { if (!A && !dormida) ojos('xchica'); }, 260);
  }
  function uso() { ultimoUso = Date.now(); if (dormida) despertar(); }

  // Pegada a su sitio aunque la página se mueva (títulos fijos, carruseles, imágenes que terminan de cargar)
  var pendiente = false, tFin = 0;
  function pegar() {
    pendiente = false;
    if (A || !obj || !visible) return;
    var p = punto(obj, false); if (p && (Math.abs(p.x - pos.x) > 0.5 || Math.abs(p.y - pos.y) > 0.5)) poner(p.x, p.y);
  }
  function revisar() {
    if (A || document.hidden) return;
    if (!obj) { ciclo(); return; }
    var p = punto(obj, true);
    if (p) { poner(p.x, p.y); return; }
    var t = elegir();                                         // se quedó fuera de la pantalla o tapada: busca otro sitio
    if (t) irA(t); else { obj = null; mostrar(false); }
  }
  // ¿El sitio donde está parada se mueve con el scroll de la página? Solo si está dentro de algo fijo o pegajoso
  // (se mira una vez por sitio). Si no, al bajar la página no hace falta volver a medir en cada cuadro.
  function seMueve(o) {
    if (o._mueve == null) {
      o._mueve = false;
      for (var n = o.el; n && n !== document.body; n = n.parentElement) { var ps = getComputedStyle(n).position; if (ps === 'sticky' || ps === 'fixed') { o._mueve = true; break; } }
    }
    return o._mueve;
  }
  function alMover(e) {
    uso();
    var pagina = !!e && e.type === 'scroll' && (e.target === document || e.target === document.documentElement || e.target === document.body);
    if (!pendiente && !(pagina && obj && !seMueve(obj))) { pendiente = true; requestAnimationFrame(pegar); }
    clearTimeout(tFin); tFin = setTimeout(revisar, 240);
  }
  window.addEventListener('scroll', alMover, { passive: true, capture: true });
  window.addEventListener('resize', function () { medir(); alMover(); }, { passive: true });
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (!pendiente) { pendiente = true; requestAnimationFrame(pegar); } }).observe(document.body);
  window.addEventListener('hashchange', function () { obj = null; historial = []; mostrar(false); clearTimeout(tCiclo); tCiclo = setTimeout(ciclo, 900); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { uso(); clearTimeout(tCiclo); tCiclo = setTimeout(ciclo, 600); } });
  ['pointermove', 'touchstart', 'keydown'].forEach(function (n) {
    var ult = 0;
    window.addEventListener(n, function () { var a = Date.now(); if (a - ult > 400) { ult = a; uso(); } }, { passive: true });
  });

  // Va a la prenda que estás mirando (solo con mouse): se para en la esquina contraria al cursor y saluda
  document.addEventListener('pointerover', function (e) {
    if (e.pointerType !== 'mouse') return;
    var card = e.target.closest ? e.target.closest('.vista .card') : null;
    clearTimeout(tMirar);
    if (!card) return;
    var media = card.querySelector('.card-media'); if (!media || (obj && obj.el === media)) return;
    var cx = e.clientX;
    tMirar = setTimeout(function () {
      if (A || document.hidden) return;
      var r = media.getBoundingClientRect(), t = { el: media, tipo: 'foto', f: cx < r.left + r.width / 2 ? 0.85 : 0.15 };
      t.p = punto(t, true); if (!t.p) { t.f = 1 - t.f; t.p = punto(t, true); }
      if (t.p) { despertar(); irA(t, { llegar: saludar }); clearTimeout(tCiclo); tCiclo = setTimeout(ciclo, 6500); }
    }, 480);
  }, { passive: true });

  // Tocarla = voltereta. También celebra cuando algo entra a la bolsa.
  svg.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); uso(); voltereta(); alternarChat(); });

  /* --- Chat, fase 1: tocarla abre una burbuja para escribirle a la tienda --
     Sin servidor: Instagram (contesta Somnia, la vendedora) o WhatsApp con el
     mensaje ya escrito y la referencia de la pieza que se está mirando.
     Decisión de Andre del 9 dic: la mascota es la que atiende. Nunca dice
     «comprá ya»: una frase y dos puertas. Todo el texto va por textContent. */
  var IG = 'https://ig.me/m/yuzucr', chat = null, yScroll = 0;
  function piezaActual() {
    var m = /^#\/p\/([A-Z0-9-]+)/i.exec(location.hash || '');
    if (!m) return null;
    var h = document.querySelector('.prod .info h1');
    return { ref: m[1].toUpperCase(), nombre: h ? h.textContent.trim() : '' };
  }
  function mensaje(p) {
    return p ? 'Hola, vengo de la tienda. Me interesa ' + (p.nombre ? p.nombre + ' ' : '') + '(' + p.ref + ').' : 'Hola, vengo de la tienda de Yuzu.';
  }
  function contar(m) { try { if (typeof window.evento === 'function') window.evento('mascota_chat', { method: m }); } catch (e) {} }
  function el(tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt) x.textContent = txt; return x; }
  function cerrarChat() { if (!chat) return; var c = chat; chat = null; c.classList.remove('ver'); setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 220); }
  function abrirChat() {
    var p = piezaActual(), r = svg.getBoundingClientRect();
    var c = el('div', 'ms-chat'); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Escribirle a Yuzu');
    var x = el('button', 'ms-x', '×'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.addEventListener('click', cerrarChat);
    c.appendChild(x);
    c.appendChild(el('p', 'ms-frase', p ? '¿Te ayudo con esta?' : '¿Te ayudo a elegir?'));
    if (p) c.appendChild(el('p', 'ms-sobre', (p.nombre ? p.nombre + ' · ' : '') + p.ref));
    var ig = el('a', 'ms-ig', 'Instagram'); ig.href = IG; ig.target = '_blank'; ig.rel = 'noopener';
    ig.appendChild(el('span', '', 'Te contesta Somnia, la asistente de Yuzu'));
    var aviso = el('p', 'ms-copiado'), w = null;
    var caja = el('textarea', 'ms-caja'); caja.rows = 2; caja.maxLength = 500;
    caja.placeholder = 'Escribí tu consulta…'; caja.setAttribute('aria-label', 'Tu mensaje');
    var texto = function () { var t = caja.value.trim(); return t ? mensaje(p) + ' ' + t : mensaje(p); };
    c.appendChild(caja);
    ig.addEventListener('click', function () {
      contar('instagram');
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto()).then(function () { aviso.textContent = 'Te copié el mensaje: pegalo en el chat.'; }, function () {});
      } catch (e) {}
    });
    c.appendChild(ig);
    var wa = window.WHATSAPP ? String(window.WHATSAPP).replace(/\D/g, '') : '';
    if (wa) {
      w = el('a', '', 'Enviar por WhatsApp'); w.target = '_blank'; w.rel = 'noopener';
      var enlazar = function () { w.href = 'https://wa.me/' + wa + '?text=' + encodeURIComponent(texto()); };
      enlazar(); caja.addEventListener('input', enlazar);
      caja.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (caja.value.trim()) w.click(); } });
      w.appendChild(el('span', '', 'Pedidos y personalizadas'));
      w.addEventListener('click', function () { contar('whatsapp'); });
      c.appendChild(w);
    }
    c.appendChild(aviso);
    if (w) c.insertBefore(w, ig);
    document.body.appendChild(c);
    var W = c.offsetWidth, H = c.offsetHeight, vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.max(12, Math.min(vw - W - 12, r.left + r.width / 2 - W / 2));
    var top = r.top - H - 10;
    if (top < 70) top = Math.min(vh - H - 12, r.bottom + 10);
    c.style.left = Math.round(left) + 'px'; c.style.top = Math.round(Math.max(12, top)) + 'px';
    chat = c; yScroll = window.pageYOffset || 0;
    requestAnimationFrame(function () { c.classList.add('ver'); });
    contar('abrir');
  }
  function alternarChat() { if (chat) cerrarChat(); else abrirChat(); }
  document.addEventListener('click', function (e) { if (chat && !chat.contains(e.target) && !svg.contains(e.target)) cerrarChat(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarChat(); });
  window.addEventListener('hashchange', cerrarChat);
  window.addEventListener('scroll', function () { if (chat && !chat.contains(document.activeElement) && Math.abs((window.pageYOffset || 0) - yScroll) > 90) cerrarChat(); }, { passive: true });
  if (typeof window.evento === 'function') {
    var evento0 = window.evento;
    window.evento = function (n, d) {
      if (n === 'add_to_cart' || n === 'cupon_aplicado') setTimeout(voltereta, 250);
      return evento0.apply(this, arguments);
    };
  }

  function arrancar() { tCiclo = setTimeout(ciclo, 1400); tParpadeo = setTimeout(parpadear, 3000); }
  if (document.readyState === 'complete') arrancar(); else window.addEventListener('load', arrancar);
})();
