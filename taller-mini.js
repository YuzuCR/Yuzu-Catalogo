/* =====================================================================
   MINI ANDRE — un muñequito de trazo blanco que vive en el borde inferior
   de la foto «Se hace aquí mismo»: toma una camiseta lisa, la lleva a la
   plancha, la estampa y vuelve con ella. El borde de la foto es su suelo.
   Se pausa fuera de pantalla.
   ===================================================================== */
(function () {
  var caja = document.getElementById('detrasFoto');
  if (!caja) return;
  var NS = 'http://www.w3.org/2000/svg';
  var H = 138, W = 400, SUELO = H - 5;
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
  // Yuzito: la mascota dibujada por Andre. Gorro de lana con costillas, cejas en «Y»,
  // ojos de pastilla, cachetes en rulito, camiseta negra, manos de mitón y patitas cortas.
  // paso: fase de caminar (rad); brazos: 'quieto' | 'carga' | 'alto' | 'agacha'; ojos: 'pastilla' | 'x' | 'cerrados'
  function mini(x, mira, paso, brazos, carga, ojos, vel) {
    var gS = SUELO, camina = brazos !== 'quieto' && vel > 0;
    var b = camina ? Math.abs(Math.sin(paso)) * 2.2 : 0;          // rebote al pisar
    var g = gS - b;                                                // todo el cuerpo sube con el rebote
    var liftI = camina ? Math.max(0, Math.sin(paso)) * 3.5 : 0;
    var liftD = camina ? Math.max(0, -Math.sin(paso)) * 3.5 : 0;
    var o = '<g transform="translate(' + n(x) + ' 0) scale(' + mira + ' 1)">';
    // patitas (siempre tocan el suelo real cuando no se levantan)
    o += '<path d="M-8 ' + n(g - 12) + ' L-8 ' + n(gS - 3 - liftI) + ' Q-8 ' + n(gS - liftI) + ' -5 ' + n(gS - liftI) + ' L-2 ' + n(gS - liftI) + ' Q1 ' + n(gS - liftI) + ' 1 ' + n(gS - 3 - liftI) + ' L1 ' + n(g - 12) + '"/>';
    o += '<path d="M3 ' + n(g - 12) + ' L3 ' + n(gS - 3 - liftD) + ' Q3 ' + n(gS - liftD) + ' 6 ' + n(gS - liftD) + ' L8 ' + n(gS - liftD) + ' Q11 ' + n(gS - liftD) + ' 11 ' + n(gS - 3 - liftD) + ' L11 ' + n(g - 12) + '"/>';
    // camiseta negra (como en el dibujo), con borde blanco
    o += '<path class="lleno" d="M-7 ' + n(g - 31) + ' Q0 ' + n(g - 28.5) + ' 7 ' + n(g - 31) + ' L15 ' + n(g - 25) + ' L12 ' + n(g - 19.5) + ' L10.5 ' + n(g - 20.5) + ' L10.5 ' + n(g - 11) + ' L-10.5 ' + n(g - 11) + ' L-10.5 ' + n(g - 20.5) + ' L-12 ' + n(g - 19.5) + ' L-15 ' + n(g - 25) + ' Z"/>';
    // manos de mitón
    var sw = camina ? Math.sin(paso) * 2.5 : 0, mI, mD;
    if (brazos === 'carga') { mI = [12, g - 24]; mD = [21, g - 22]; }
    else if (brazos === 'alto') { mI = [14, g - 34]; mD = [19, g - 30]; }
    else if (brazos === 'agacha') { mI = [11, gS - 7]; mD = [17, gS - 6]; }
    else { mI = [-15, g - 15 + sw]; mD = [15, g - 15 - sw]; }
    if (carga) o += camiseta(17, g - 23, 0.8, carga === 'estampada');
    o += '<circle cx="' + n(mI[0]) + '" cy="' + n(mI[1]) + '" r="4.3"/><circle cx="' + n(mD[0]) + '" cy="' + n(mD[1]) + '" r="4.3"/>';
    // cabeza grande: solo la parte que asoma bajo el gorro
    var cy = g - 45, f = 1.2, by = g - 54, ty = g - 79; // f: la cara mira un poquito hacia donde camina
    o += '<path d="M-13.2 ' + n(by) + ' A16 16 0 1 0 13.2 ' + n(by) + '"/>';
    // orejitas a los lados
    o += '<path d="M-15.6 ' + n(cy - 1) + ' C-21 ' + n(cy - 1) + ' -21 ' + n(cy + 9) + ' -14.6 ' + n(cy + 8) + ' M15.6 ' + n(cy - 1) + ' C21 ' + n(cy - 1) + ' 21 ' + n(cy + 9) + ' 14.6 ' + n(cy + 8) + '"/>';
    // cejas en «Y» (la Y de Yuzu): dos arcos que bajan al centro y una línea entre los ojos
    o += '<path d="M' + n(f - 10) + ' ' + n(cy - 1) + ' C' + n(f - 8) + ' ' + n(cy - 7) + ' ' + n(f - 2) + ' ' + n(cy - 7) + ' ' + n(f) + ' ' + n(cy + 1) + ' C' + n(f + 2) + ' ' + n(cy - 7) + ' ' + n(f + 8) + ' ' + n(cy - 7) + ' ' + n(f + 10) + ' ' + n(cy - 1) + ' M' + n(f) + ' ' + n(cy + 1) + ' L' + n(f) + ' ' + n(cy + 10) + '" stroke-width="2.2"/>';
    var ey = cy + 2;
    if (ojos === 'x') {
      [-5, 5].forEach(function (d) { var ex = f + d, yy = ey + 3.5; o += '<path d="M' + n(ex - 2.6) + ' ' + n(yy - 2.6) + ' L' + n(ex + 2.6) + ' ' + n(yy + 2.6) + ' M' + n(ex + 2.6) + ' ' + n(yy - 2.6) + ' L' + n(ex - 2.6) + ' ' + n(yy + 2.6) + '" stroke-width="2.2"/>'; });
    } else if (ojos === 'cerrados') {
      o += '<path d="M' + n(f - 8.4) + ' ' + n(ey + 4.5) + ' L' + n(f - 2.8) + ' ' + n(ey + 4.5) + ' M' + n(f + 2.8) + ' ' + n(ey + 4.5) + ' L' + n(f + 8.4) + ' ' + n(ey + 4.5) + '" stroke-width="3"/>';
    } else {
      o += '<rect x="' + n(f - 7.4) + '" y="' + n(ey) + '" width="4.6" height="7.6" rx="2.1"/><rect x="' + n(f + 2.8) + '" y="' + n(ey) + '" width="4.6" height="7.6" rx="2.1"/>';
    }
    // cachetes en rulito
    o += '<path d="M' + n(f) + ' ' + n(cy + 10) + ' C' + n(f - 1) + ' ' + n(cy + 12.5) + ' ' + n(f - 4) + ' ' + n(cy + 12.5) + ' ' + n(f - 6) + ' ' + n(cy + 11) + ' M' + n(f) + ' ' + n(cy + 10) + ' C' + n(f + 1) + ' ' + n(cy + 12.5) + ' ' + n(f + 4) + ' ' + n(cy + 12.5) + ' ' + n(f + 6) + ' ' + n(cy + 11) + '" stroke-width="1.4"/>';
    // gorro de lana, más ancho que la cabeza, con costillas onduladas que suben al nudo
    var punta = (camina ? -2.5 : 0) + (camina ? Math.sin(paso * 0.5) : 0);
    o += '<path d="M-17 ' + n(by) + ' Q-17.5 ' + n(by - 9) + ' -13 ' + n(ty + 10) + ' Q' + n(punta - 6) + ' ' + n(ty + 1) + ' ' + n(punta) + ' ' + n(ty) + ' Q' + n(punta + 6) + ' ' + n(ty + 1) + ' 13 ' + n(ty + 10) + ' Q17.5 ' + n(by - 9) + ' 17 ' + n(by) + ' Z"/>';
    [-11, -5.5, 0, 5.5, 11].forEach(function (c, i) {
      var x0 = c, y0 = by, x1 = punta + c * 0.12, y1 = ty + 2.5, w = (i % 2 ? 1.1 : -1.1);
      var ym = (y0 + y1) / 2, xm = (x0 + x1) / 2;
      o += '<path d="M' + n(x0) + ' ' + n(y0) + ' Q' + n((x0 + xm) / 2 + w) + ' ' + n((y0 + ym) / 2) + ' ' + n(xm) + ' ' + n(ym) + ' T' + n(x1) + ' ' + n(y1) + '" stroke-width="1.3"/>';
    });
    o += '<circle cx="' + n(punta) + '" cy="' + n(ty - 1.2) + '" r="1.5"/>';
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
    var ojos = fase === 'calor' ? 'x' : ((ms % 3400) < 140 ? 'cerrados' : 'pastilla');
    var vel = (fase === 'ida' || fase === 'vuelta') ? 1 : 0;
    o += mini(x, mira, paso, brazos, carga, ojos, vel);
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
  // Con «reducir movimiento» igual camina (es pequeño y lento), pero sin rebote exagerado.
  if ('ResizeObserver' in window) new ResizeObserver(function () { var w = W; medir(); if (w !== W) G = null; }).observe(caja);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) {
      visible = e[0].isIntersecting;
      if (visible && !raf) { if (!t0) t0 = performance.now(); raf = requestAnimationFrame(bucle); }
    }, { rootMargin: '80px' }).observe(caja);
  } else { visible = true; t0 = performance.now(); raf = requestAnimationFrame(bucle); }
})();
