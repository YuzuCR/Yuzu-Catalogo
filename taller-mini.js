/* =====================================================================
   MINI ANDRE — un muñequito de trazo blanco que vive en el borde inferior
   de la foto «Se hace aquí mismo»: toma una camiseta lisa, la lleva a la
   plancha, la estampa y vuelve con ella. El borde de la foto es su suelo.
   Se pausa fuera de pantalla y respeta «reducir movimiento».
   ===================================================================== */
(function () {
  var caja = document.getElementById('detrasFoto');
  if (!caja) return;
  var NS = 'http://www.w3.org/2000/svg';
  var H = 120, W = 400, SUELO = H - 5;
  var svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'mini-taller');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  var g = document.createElementNS(NS, 'g');
  svg.appendChild(g);
  caja.appendChild(svg);

  var reducir = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function medir() {
    W = Math.max(260, Math.round(caja.clientWidth || 400));
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  }

  /* --- Piezas de dibujo ------------------------------------------------ */
  function n(v) { return Math.round(v * 10) / 10; }
  // Camiseta vista de frente, centrada en (cx, cy), ancho ~ 26*s
  function camiseta(cx, cy, s, estampada) {
    var p = [[-6, -9], [-13, -6], [-16, 0], [-11, 2], [-9, -1], [-9, 10], [9, 10], [9, -1], [11, 2], [16, 0], [13, -6], [6, -9], [3, -7], [-3, -7]];
    var d = 'M' + p.map(function (q) { return n(cx + q[0] * s * 0.8) + ' ' + n(cy + q[1] * s * 0.8); }).join(' L') + ' Z';
    var out = '<path d="' + d + '"/>';
    if (estampada) {
      // el diseño: un círculo con un rayo adentro
      out += '<circle cx="' + n(cx) + '" cy="' + n(cy + 1.5 * s) + '" r="' + n(3.6 * s) + '"/>' +
        '<path d="M' + n(cx + 1 * s) + ' ' + n(cy - 1 * s) + ' L' + n(cx - 1.2 * s) + ' ' + n(cy + 2 * s) + ' L' + n(cx + 1.2 * s) + ' ' + n(cy + 1.6 * s) + ' L' + n(cx - 0.8 * s) + ' ' + n(cy + 4.4 * s) + '"/>';
    }
    return out;
  }
  // Pila de camisetas dobladas
  function pila(x, cuantas, estampadas) {
    var o = '';
    for (var i = 0; i < cuantas; i++) {
      var y = SUELO - 4 - i * 5;
      o += '<rect x="' + n(x - 13) + '" y="' + n(y - 4) + '" width="26" height="5" rx="1.5"/>';
      if (estampadas) o += '<circle cx="' + n(x) + '" cy="' + n(y - 1.5) + '" r="1.2"/>';
    }
    return o;
  }
  // Plancha de sublimación: base, columna, brazo y placa superior
  function plancha(x, cierre, calor) {
    var yAbierta = SUELO - 52, yCerrada = SUELO - 30;
    var yp = yAbierta + (yCerrada - yAbierta) * cierre;
    var o = '';
    o += '<path d="M' + (x - 30) + ' ' + SUELO + ' L' + (x + 34) + ' ' + SUELO + '"/>';                 // pata
    o += '<rect x="' + (x - 28) + '" y="' + (SUELO - 24) + '" width="56" height="6" rx="2"/>';          // placa base
    o += '<path d="M' + (x + 4) + ' ' + (SUELO - 18) + ' L' + (x + 4) + ' ' + SUELO + '"/>';             // soporte
    o += '<path d="M' + (x + 32) + ' ' + SUELO + ' L' + (x + 32) + ' ' + (SUELO - 64) + ' L' + n(x + 8) + ' ' + n(yp - 8) + '"/>'; // columna y brazo
    o += '<rect x="' + (x - 28) + '" y="' + n(yp - 6) + '" width="56" height="7" rx="2"/>';              // placa caliente
    o += '<path d="M' + n(x + 8) + ' ' + n(yp - 8) + ' L' + n(x + 8) + ' ' + n(yp - 6) + '"/>';
    o += '<path d="M' + (x + 32) + ' ' + (SUELO - 64) + ' L' + (x + 44) + ' ' + (SUELO - 70) + '"/>';      // palanca
    if (calor > 0) {
      for (var i = -1; i <= 1; i++) {
        var bx = x + i * 14, t = calor;
        o += '<path opacity="' + n(Math.sin(t * Math.PI)) + '" d="M' + bx + ' ' + n(yp - 12 - t * 6) + ' q 3 -4 0 -8 q -3 -4 0 -8"/>';
      }
    }
    return o;
  }
  // El muñequito. paso: fase de caminar (rad); brazos: 'abajo' | 'carga' | 'alto'
  function mini(x, mira, paso, brazos, carga) {
    var cad = SUELO - 24, hom = SUELO - 44, cab = SUELO - 54;
    var bob = brazos === 'quieto' ? 0 : Math.abs(Math.sin(paso)) * 1.6;
    cad -= bob; hom -= bob; cab -= bob;
    var a = Math.sin(paso) * 9;
    var o = '<g transform="translate(' + n(x) + ' 0) scale(' + mira + ' 1)">';
    o += '<circle cx="0" cy="' + n(cab) + '" r="7"/>';                                       // cabeza
    o += '<path d="M3 ' + n(cab - 2) + ' L5 ' + n(cab - 2) + '"/>';                          // un ojo, mira hacia adelante
    o += '<path d="M-7 ' + n(cab - 2) + ' Q -2 ' + n(cab - 12) + ' 7 ' + n(cab - 4) + '"/>'; // gorra
    o += '<path d="M7 ' + n(cab - 4) + ' L12 ' + n(cab - 3) + '"/>';                          // visera
    o += '<path d="M0 ' + n(cab + 7) + ' L0 ' + n(cad) + '"/>';                               // torso
    o += '<path d="M0 ' + n(cad) + ' L' + n(a) + ' ' + SUELO + '"/>';                         // pierna
    o += '<path d="M0 ' + n(cad) + ' L' + n(-a) + ' ' + SUELO + '"/>';                        // pierna
    if (brazos === 'carga') {
      o += '<path d="M0 ' + n(hom) + ' L9 ' + n(hom + 8) + ' L17 ' + n(hom + 4) + '"/>';
      o += '<path d="M0 ' + n(hom) + ' L7 ' + n(hom + 10) + ' L17 ' + n(hom + 8) + '"/>';
    } else if (brazos === 'alto') {
      o += '<path d="M0 ' + n(hom) + ' L10 ' + n(hom - 4) + ' L16 ' + n(hom - 12) + '"/>';
      o += '<path d="M0 ' + n(hom) + ' L8 ' + n(hom - 2) + ' L15 ' + n(hom - 10) + '"/>';
    } else if (brazos === 'agacha') {
      o += '<path d="M0 ' + n(hom) + ' L8 ' + n(hom + 12) + ' L14 ' + n(hom + 22) + '"/>';
      o += '<path d="M0 ' + n(hom) + ' L6 ' + n(hom + 13) + ' L12 ' + n(hom + 23) + '"/>';
    } else {
      o += '<path d="M0 ' + n(hom) + ' L' + n(-a * 0.6) + ' ' + n(hom + 18) + '"/>';
      o += '<path d="M0 ' + n(hom) + ' L' + n(a * 0.6) + ' ' + n(hom + 18) + '"/>';
    }
    if (carga) o += camiseta(18, hom + 6, 0.8, carga === 'estampada');
    return o + '</g>';
  }

  /* --- Guion del ciclo -------------------------------------------------- */
  var VEL = 46; // px por segundo
  var hechas = 0;
  function guion() {
    var xPila = 24, xHechas = 56, xIzq = 92, xPl = W - 58, xDer = xPl - 50;
    var tCamina = (xDer - xIzq) / VEL * 1000;
    return { xPila: xPila, xHechas: xHechas, xIzq: xIzq, xPl: xPl, xDer: xDer, fases: [
      ['toma', 700], ['ida', tCamina], ['deja', 600], ['baja', 450], ['calor', 1100], ['sube', 450],
      ['recoge', 600], ['vuelta', tCamina], ['suelta', 700]
    ] };
  }
  var G = null, t0 = 0;

  function cuadro(ms) {
    if (!G) G = guion();
    var tot = 0; G.fases.forEach(function (f) { tot += f[1]; });
    var t = (ms - t0) % tot, i = 0;
    while (t > G.fases[i][1]) { t -= G.fases[i][1]; i++; }
    var fase = G.fases[i][0], k = t / G.fases[i][1];
    var ciclo = Math.floor((ms - t0) / tot);
    var listas = (ciclo % 4) + (i === 8 && k > .5 ? 1 : 0);
    var o = pila(G.xPila, 4, false) + pila(G.xHechas, listas, true);
    var x = G.xIzq, mira = 1, paso = 0, brazos = 'quieto', carga = null, cierre = 0, calor = 0, enPlancha = null;
    if (fase === 'toma') { brazos = k < .5 ? 'agacha' : 'carga'; carga = k >= .5 ? 'lisa' : null; mira = -1; }
    else if (fase === 'ida') { x = G.xIzq + (G.xDer - G.xIzq) * k; paso = (ms / 1000) * 9; brazos = 'carga'; carga = 'lisa'; }
    else if (fase === 'deja') { x = G.xDer; brazos = 'carga'; if (k < .5) carga = 'lisa'; else enPlancha = 'lisa'; }
    else if (fase === 'baja') { x = G.xDer; brazos = 'alto'; enPlancha = 'lisa'; cierre = k; }
    else if (fase === 'calor') { x = G.xDer; brazos = 'alto'; enPlancha = 'lisa'; cierre = 1; calor = k; }
    else if (fase === 'sube') { x = G.xDer; brazos = 'alto'; enPlancha = 'estampada'; cierre = 1 - k; }
    else if (fase === 'recoge') { x = G.xDer; brazos = 'carga'; if (k < .5) enPlancha = 'estampada'; else carga = 'estampada'; }
    else if (fase === 'vuelta') { x = G.xDer - (G.xDer - G.xIzq) * k; mira = -1; paso = (ms / 1000) * 9; brazos = 'carga'; carga = 'estampada'; }
    else if (fase === 'suelta') { mira = -1; brazos = k < .5 ? 'carga' : 'agacha'; carga = k < .5 ? 'estampada' : null; }
    if (enPlancha) o += '<g>' + camiseta(G.xPl - 2, SUELO - 27, 0.75, enPlancha === 'estampada') + '</g>';
    o += plancha(G.xPl, cierre, calor);
    o += mini(x, mira, paso, brazos, carga);
    g.innerHTML = o;
  }

  var visible = false, raf = 0, ultimo = 0;
  function bucle(ms) {
    raf = 0;
    if (!visible) return;
    if (ms - ultimo > 33) { ultimo = ms; cuadro(ms); } // ~30 cuadros por segundo: suficiente para un trazo
    raf = requestAnimationFrame(bucle);
  }
  medir();
  if (reducir) { G = guion(); t0 = 0; cuadro(G.fases[0][1] + 900); return; } // una pose quieta a medio camino
  if ('ResizeObserver' in window) new ResizeObserver(function () { var w = W; medir(); if (w !== W) G = null; }).observe(caja);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && !raf) { if (!t0) t0 = performance.now(); raf = requestAnimationFrame(bucle); }
    }, { rootMargin: '80px' }).observe(caja);
  } else { visible = true; t0 = performance.now(); raf = requestAnimationFrame(bucle); }
})();
