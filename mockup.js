/* =====================================================================
   Yuzu — mockup automático (compartido por la tienda y el admin)
   Pone diseños PNG transparentes sobre fotos de prendas lisas
   (images/plantillas/{prenda}-{color}-{vista}.jpg), respetando los
   pliegues y sombras de la tela. Todo corre en el navegador (canvas).
   ===================================================================== */
var YuzuMockup = (function () {
  var RUTA = 'images/plantillas/';
  var VISTAS = ['espalda', 'frente', 'lado'];
  var NOMBRE_VISTA = { espalda: 'Espalda', frente: 'Frente', lado: 'Lado' };
  // Piezas de diseño: cada una tiene su archivo, su zona y su posición, y se pinta sobre una de las fotos (vistas).
  // La foto de lado lleva dos piezas: la manga y el costado (abdomen, o donde lo arrastres: gorro del hoodie, etc.)
  var PIEZAS = ['espalda', 'frente', 'lado', 'costado'];
  var NOMBRE_PIEZA = { espalda: 'Espalda', frente: 'Pecho', lado: 'Manga', costado: 'Costado' };
  var FOTO_DE = { espalda: 'espalda', frente: 'frente', lado: 'lado', costado: 'lado' };
  var DISENO_DE_VISTA = { espalda: 'espalda', frente: 'pecho', lado: 'manga', costado: 'costado' };
  // Zonas extra (no son archivos del diseño): el frente grande (cuando el diseño va adelante) y la nuca (logo Yuzu atrás, arriba)
  var PIEZAS_ZONA = PIEZAS.concat(['pechoGrande', 'nuca']);
  NOMBRE_PIEZA.pechoGrande = 'Pecho grande'; NOMBRE_PIEZA.nuca = 'Nuca (logo)';
  FOTO_DE.pechoGrande = 'frente'; FOTO_DE.nuca = 'espalda';

  // cmPx = centímetros por píxel en la foto (aprox., talla L) para mostrar medidas reales
  var PRENDAS = {
    boxy: { nombre: 'Boxy oversize', cmPx: 0.117 },
    sinmangas: { nombre: 'Sin mangas', cmPx: 0.1 },
    mangalarga: { nombre: 'Manga larga', cmPx: 0.1 },
    hoodie: { nombre: 'Hoodie', cmPx: 0.1 }
  };

  // Tamaño máximo físico de impresión (cm) por pieza, para que el cliente no pase del DTF (la hoja de producción es de 56 × 50 cm).
  // Se puede cambiar en data/tienda.json → mockup.maxCm = { espalda: { w: 40, h: 50 } }
  var MAX_CM = { espalda: { w: 40, h: 50 }, pechoGrande: { w: 40, h: 50 } };
  // Tope por prenda (lámina DTF de 50 × 56 cm): boxy y hoodie usan la lámina completa en la espalda;
  // manga larga y sin mangas, unos 3 cm menos. Pecho grande: 40 × 50 en todas.
  // Se edita en Admin → Mockups → Tamaño máximo de impresión (tienda.json → mockup.topes).
  var TOPES = {
    boxy: { espalda: { w: 50, h: 56 }, pechoGrande: { w: 40, h: 50 } },
    hoodie: { espalda: { w: 50, h: 56 }, pechoGrande: { w: 40, h: 50 } },
    mangalarga: { espalda: { w: 47, h: 53 }, pechoGrande: { w: 40, h: 50 } },
    sinmangas: { espalda: { w: 47, h: 53 }, pechoGrande: { w: 40, h: 50 } }
  };
  function topeCm(prenda, pz) {
    var m = (TOPES[prenda] && TOPES[prenda][pz]) || MAX_CM[pz], c = (PRENDAS[prenda] || {}).cmPx || 0.1;
    return m ? { w: m.w / c, h: m.h / c, cm: m } : null;
  }

  // Colores con foto propia. Los que no estén se tiñen a partir de la foto blanca.
  var PLANTILLAS = {
    boxy: ['Blanco', 'Negro'],
    sinmangas: ['Blanco', 'Negro'],
    mangalarga: ['Blanco', 'Negro'],
    hoodie: ['Negro']
  };

  // Zonas de impresión por prenda y vista, en píxeles de la foto (1080 × 1440).
  // El diseño se encaja dentro del recuadro sin deformarse.
  var ZONAS = {
    boxy: {
      espalda: { x: 420, y: 330, w: 240, h: 345, alinear: 'arriba' },
      frente: { x: 627, y: 350, w: 82, h: 90, alinear: 'centro' },
      lado: { x: 580, y: 613, w: 64, h: 70, alinear: 'centro' },
      costado: { x: 470, y: 900, w: 120, h: 160, alinear: 'centro' },
      pechoGrande: { x: 420, y: 410, w: 240, h: 345, alinear: 'arriba' },
      nuca: { x: 512, y: 300, w: 56, h: 30, alinear: 'centro' }
    },
    sinmangas: {
      espalda: { x: 400, y: 300, w: 280, h: 400, alinear: 'arriba' },
      frente: { x: 610, y: 330, w: 80, h: 85, alinear: 'centro' },
      lado: { x: 505, y: 560, w: 70, h: 80, alinear: 'centro' },
      costado: { x: 430, y: 820, w: 130, h: 180, alinear: 'centro' },
      pechoGrande: { x: 400, y: 380, w: 280, h: 400, alinear: 'arriba' },
      nuca: { x: 512, y: 238, w: 56, h: 30, alinear: 'centro' }
    },
    mangalarga: {
      espalda: { x: 400, y: 290, w: 280, h: 400, alinear: 'arriba' },
      frente: { x: 615, y: 330, w: 80, h: 85, alinear: 'centro' },
      lado: { x: 470, y: 520, w: 70, h: 240, alinear: 'centro' },
      costado: { x: 560, y: 900, w: 100, h: 160, alinear: 'centro' },
      pechoGrande: { x: 400, y: 370, w: 280, h: 400, alinear: 'arriba' },
      nuca: { x: 512, y: 268, w: 56, h: 30, alinear: 'centro' }
    },
    hoodie: {
      espalda: { x: 400, y: 480, w: 280, h: 400, alinear: 'arriba' },
      frente: { x: 600, y: 420, w: 85, h: 90, alinear: 'centro' },
      lado: { x: 500, y: 560, w: 80, h: 200, alinear: 'centro' },
      costado: { x: 600, y: 850, w: 120, h: 160, alinear: 'centro' },
      pechoGrande: { x: 400, y: 520, w: 280, h: 270, alinear: 'arriba' },
      nuca: { x: 512, y: 446, w: 56, h: 30, alinear: 'centro' }
    }
  };

  // Colores que ofrece el proveedor para cada prenda (la boxy se define por producto)
  var COLORES_PRENDA = {
    boxy: ['Blanco', 'Negro', 'Crema', 'Café', 'Gris grafito', 'Azul marino', 'Verde musgo'],
    sinmangas: ['Blanco', 'Negro', 'Gris jaspeado', 'Rojo', 'Azul navy', 'Azul royal'],
    mangalarga: ['Blanco', 'Negro', 'Gris jaspeado', 'Rojo', 'Azul navy', 'Amarillo', 'Verde perico'],
    hoodie: ['Negro']
  };

  var HEX = {
    'Blanco': '#f2f0eb', 'Negro': '#1a1a1a', 'Crema': '#c6a88d', 'Café': '#6b4a35',
    'Gris grafito': '#4a4a4a', 'Azul marino': '#1f2f4f', 'Verde musgo': '#55634a',
    'Gris jaspeado': '#b4b4b1', 'Rojo': '#c62828', 'Azul navy': '#1f2a44',
    'Azul royal': '#1e4fb5', 'Amarillo': '#f2c318', 'Verde perico': '#1f9e3a'
  };

  function slug(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  function lum(r, g, b) { return 0.2126 * r + 0.7152 * g + 0.0722 * b; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hexRGB(h) { h = String(h).replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function esOscuro(color) { var c = hexRGB(HEX[color] || '#888888'); return lum(c[0], c[1], c[2]) < 110; }

  // Aplica configuración guardada en data/tienda.json → mockup
  // Logo de Yuzu en el pecho cuando el diseño no trae pecho propio
  var LOGO = { activo: true, claro: null, oscuro: null };
  function logoPara(color) {
    if (!LOGO.activo) return null;
    return esOscuro(color) ? (LOGO.claro || LOGO.oscuro) : (LOGO.oscuro || LOGO.claro);
  }
  function configurar(cfg) {
    if (!cfg) return;
    if (cfg.logoPecho) Object.keys(cfg.logoPecho).forEach(function (k) { LOGO[k] = cfg.logoPecho[k]; });
    if (cfg.zonas) Object.keys(cfg.zonas).forEach(function (p) {
      ZONAS[p] = ZONAS[p] || {};
      Object.keys(cfg.zonas[p]).forEach(function (v) { ZONAS[p][v] = cfg.zonas[p][v]; });
    });
    if (cfg.maxCm) Object.keys(cfg.maxCm).forEach(function (k) { MAX_CM[k] = cfg.maxCm[k]; });
    if (cfg.topes) Object.keys(cfg.topes).forEach(function (p) {
      TOPES[p] = TOPES[p] || {};
      Object.keys(cfg.topes[p] || {}).forEach(function (pz) { var t = cfg.topes[p][pz]; if (t && t.w > 0 && t.h > 0) TOPES[p][pz] = { w: +t.w, h: +t.h }; });
    });
    if (cfg.plantillas) Object.keys(cfg.plantillas).forEach(function (p) { PLANTILLAS[p] = cfg.plantillas[p]; });
  }

  var cache = {};
  function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (cache[src]) return cache[src];
    cache[src] = new Promise(function (ok, mal) {
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () { ok(im); };
      im.onerror = function () { delete cache[src]; mal(new Error('No pude cargar ' + src)); };
      im.src = src;
    });
    return cache[src];
  }

  // ¿Qué foto usar para esta prenda/color/vista? → { foto, tinte }
  function fuente(prenda, color, vista) {
    var lista = PLANTILLAS[prenda] || [];
    if (lista.indexOf(color) !== -1) return { foto: RUTA + prenda + '-' + slug(color) + '-' + vista + '.jpg', tinte: null };
    if (lista.indexOf('Blanco') !== -1) return { foto: RUTA + prenda + '-blanco-' + vista + '.jpg', tinte: HEX[color] || null };
    return null;
  }
  function disponible(prenda, color) { return !!fuente(prenda, color, 'espalda'); }

  // Recuadro final de la zona aplicando el ajuste fino del producto
  // aj = { escala, px, py, dy }: px/py = corrimiento en fracción de la zona (sirve igual en todas las prendas); dy = px heredado
  function zonaAjustada(z, aj) {
    aj = aj || {};
    var e = aj.escala || 1, dy = aj.dy || 0;
    var w = z.w * e, h = z.h * e;
    return { x: z.x + (z.w - w) / 2 + (aj.px || 0) * z.w, y: z.y + dy + (aj.py || 0) * z.h + (z.alinear === 'arriba' ? 0 : (z.h - h) / 2), w: w, h: h, alinear: z.alinear };
  }
  // Ajuste de una vista: el propio de la prenda si existe, si no el general
  function ajusteDe(ajuste, prenda, vista) {
    if (!ajuste) return null;
    var pp = ajuste.porPrenda && ajuste.porPrenda[prenda];
    return (pp && pp[vista]) || ajuste[vista] || null;
  }
  function disenoDe(versiones, iVersion, vista, color) {
    var src = archivoDe(versiones, iVersion, vista);
    if (!src && vista === 'frente' && versiones && versiones.length && !(versiones[iVersion] || {}).sinLogo) src = logoPara(color);
    return src;
  }
  // ---------- Posición del diseño ----------
  // Formato nuevo (v2): ajuste = { v: 2, boxy: { espalda: {cx, cy, w}, frente: {...}, lado: {...},
  //   colores: { Blanco: { espalda: {cx, cy, w} } } }, hoodie: {...} }
  // cx/cy = centro del diseño y w = ancho, en píxeles de la foto (1080 × 1440). El alto sale de la proporción del PNG.
  function medidas(img) { return [img.naturalWidth || img.width, img.naturalHeight || img.height]; }
  function aRect(img, p) {
    var m = medidas(img), w = Math.max(4, p.w), h = w * m[1] / m[0];
    return { x: Math.round(p.cx - w / 2), y: Math.round(p.cy - h / 2), w: Math.round(w), h: Math.round(h) };
  }
  function deRect(r) { return { cx: r.x + r.w / 2, cy: r.y + r.h / 2, w: r.w }; }
  function posGuardada(ajuste, prenda, color, vista, sinColor) {
    var pp = ajuste && ajuste[prenda]; if (!pp) return null;
    var c = !sinColor && pp.colores && pp.colores[color] && pp.colores[color][vista];
    return c || pp[vista] || null;
  }
  // Lo heredado nunca se sale de la prenda: como máximo, la zona agrandada un 30% a lo ancho y 25% a lo alto
  function limitar(r, z) {
    var L = { x: z.x - z.w * 0.15, y: z.y - z.h * 0.12, w: z.w * 1.3, h: z.h * 1.25 };
    var e = Math.min(1, L.w / r.w, L.h / r.h), cx = r.x + r.w / 2, cy = r.y + r.h / 2, w = r.w * e, h = r.h * e;
    var x = Math.min(Math.max(cx - w / 2, L.x), L.x + L.w - w), y = Math.min(Math.max(cy - h / 2, L.y), L.y + L.h - h);
    return { x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h) };
  }
  // De dónde sale la posición: 'color' | 'prenda' | 'boxy' (heredada) | 'inicial'
  function origenPos(ajuste, prenda, color, vista) {
    if (!ajuste || ajuste.v !== 2) return 'inicial';
    var pp = ajuste[prenda];
    if (pp && pp.colores && pp.colores[color] && pp.colores[color][vista]) return 'color';
    if (pp && pp[vista]) return 'prenda';
    if (prenda !== 'boxy' && ajuste.boxy && ajuste.boxy[vista] && ZONAS.boxy && ZONAS.boxy[vista]) return 'boxy';
    return 'inicial';
  }
  // Rectángulo final del diseño en la foto
  // Diseños del cliente (personalizada): el encaje automático no pasa del tope imprimible, para que
  // el mockup que aprueba y los cm del mensaje se puedan imprimir. El catálogo sigue llenando la zona.
  function rectDiseno(prenda, color, vista, img, ajuste, sinColor) {
    var r = rectDisenoZona(prenda, color, vista, img, ajuste, sinColor);
    return ajuste && ajuste.cliente ? alTope(prenda, vista, r) : r;
  }
  function rectDisenoZona(prenda, color, vista, img, ajuste, sinColor) {
    var z = (ZONAS[prenda] || {})[vista]; if (!z || !img) return null;
    if (ajuste && ajuste.v === 2) {
      var p = posGuardada(ajuste, prenda, color, vista, sinColor);
      if (p) return aRect(img, p);
      if (prenda !== 'boxy' && ajuste.boxy && ajuste.boxy[vista] && ZONAS.boxy[vista]) {
        // Heredar de la boxy, adaptado a la zona de esta prenda
        var zo = ZONAS.boxy[vista], q = ajuste.boxy[vista];
        return limitar(aRect(img, { cx: z.x + (q.cx - zo.x) / zo.w * z.w, cy: z.y + (q.cy - zo.y) / zo.h * z.h, w: q.w / zo.w * z.w }), z);
      }
      return encajar(img, z);
    }
    // La zona de Tienda manda: el encaje automático llena la zona que Andre dibujó (sin recorte a MAX_CM)
    return encajar(img, zonaAjustada(z, ajusteDe(ajuste, prenda, vista)));
  }
  // Achica al tope imprimible, centrado y pegado arriba.
  function alTope(prenda, pz, r) {
    var t = topeCm(prenda, pz); if (!r || !t) return r;
    var k = Math.min(1, t.w / r.w, t.h / r.h); if (k >= 1) return r;
    var w = Math.round(r.w * k), h = Math.round(r.h * k);
    return { x: Math.round(r.x + (r.w - w) / 2), y: r.y, w: w, h: h };
  }

  // Rectángulo que ocupa el diseño dentro de la zona (sin deformar)
  function encajar(diseno, z) {
    var dw = diseno.naturalWidth || diseno.width, dh = diseno.naturalHeight || diseno.height;
    var esc = Math.min(z.w / dw, z.h / dh);
    var w = Math.max(1, Math.round(dw * esc)), h = Math.max(1, Math.round(dh * esc));
    return { x: Math.round(z.x + (z.w - w) / 2), y: Math.round(z.alinear === 'arriba' ? z.y : z.y + (z.h - h) / 2), w: w, h: h };
  }

  // Trama de tela (jersey de algodón): columnas finas verticales + grano irregular. Se calcula una sola vez
  // (128 × 128, se repite) y le quita al mockup el aspecto de plástico: la tela y el estampado dejan ver el tejido.
  var TRAMA = (function () {
    var N = 128, t = new Float32Array(N * N), s = 1234567;
    var azar = function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    var ruido = new Float32Array(N * N); for (var i = 0; i < N * N; i++) ruido[i] = azar();
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
      var col = Math.sin((x + (y % 2) * 0.5) * Math.PI * 2 / 2.6);                      // columnas del punto jersey
      var v = (ruido[y * N + x] + ruido[((y + 1) % N) * N + x] + ruido[y * N + (x + 1) % N]) / 3 - 0.5;   // grano
      var mot = Math.sin(x / N * Math.PI * 6 + Math.sin(y / N * Math.PI * 4) * 1.3) * 0.5; // jaspeado suave
      t[y * N + x] = col * 0.35 + v * 0.9 + mot * 0.25;
    }
    return { N: N, t: t };
  })();
  function trama(X, Y) { return TRAMA.t[(Y & 127) * 128 + (X & 127)]; }
  // Felpa (hoodie): algodón perchado, sin las columnas del jersey; grumitos suaves e irregulares.
  var FELPA = (function () {
    var N = 128, s = 7654321, a = new Float32Array(N * N), b = new Float32Array(N * N), t = new Float32Array(N * N);
    var azar = function () { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
    for (var i = 0; i < N * N; i++) a[i] = azar() - 0.5;
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {          // grumos de ~3 px
      var m = 0; for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) m += a[((y + dy + N) % N) * N + (x + dx + N) % N];
      b[y * N + x] = m / 9;
    }
    for (var k = 0; k < N * N; k++) t[k] = b[k] * 2.2 + a[k] * 0.35;    // grumo + pelusa fina
    return t;
  })();
  function felpa(X, Y) { return FELPA[(Y & 127) * 128 + (X & 127)]; }
  // Grano por píxel sin patrón que se repita (la trama de 128 px se notaba en estampados grandes): −0,5 a 0,5
  function grano(X, Y) { var h = (X * 374761393 + Y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return (((h ^ (h >>> 16)) >>> 0) / 4294967296) - 0.5; }
  // Desenfoque de caja separable (2 pasadas ≈ gaussiano): luz suave de la tela bajo el diseño
  function desenfocar(src, w, h, rad) {
    var tmp = new Float32Array(w * h), out = new Float32Array(w * h), x, y, acc, n;
    for (var pasada = 0; pasada < 2; pasada++) {
      var de = pasada ? out : src;
      for (y = 0; y < h; y++) {
        acc = 0; n = 0;
        for (x = -rad; x <= rad; x++) if (x >= 0 && x < w) { acc += de[y * w + x]; n++; }
        for (x = 0; x < w; x++) {
          tmp[y * w + x] = acc / n;
          var sale = x - rad, entra = x + rad + 1;
          if (sale >= 0) { acc -= de[y * w + sale]; n--; }
          if (entra < w) { acc += de[y * w + entra]; n++; }
        }
      }
      for (x = 0; x < w; x++) {
        acc = 0; n = 0;
        for (y = -rad; y <= rad; y++) if (y >= 0 && y < h) { acc += tmp[y * w + x]; n++; }
        for (y = 0; y < h; y++) {
          out[y * w + x] = acc / n;
          var sale2 = y - rad, entra2 = y + rad + 1;
          if (sale2 >= 0) { acc -= tmp[sale2 * w + x]; n--; }
          if (entra2 < h) { acc += tmp[entra2 * w + x]; n++; }
        }
      }
    }
    return out;
  }

  var cacheTela = new Map(); // últimas 8 fotos teñidas
  // foto: Image; tinte: '#hex' | null; capas: [{ img, zona }]
  function componer(foto, tinte, capas) {
    var W = foto.naturalWidth || foto.width, H = foto.naturalHeight || foto.height;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d');
    // La foto teñida se guarda en memoria: cambiar de versión o mover el diseño no vuelve a teñir
    var clave = foto.src ? foto.src + '|' + (tinte || '') : null, guardada = clave && cacheTela.get(clave);
    var base, bd, orig;
    if (guardada) {
      base = new ImageData(new Uint8ClampedArray(guardada.base), W, H); bd = base.data; orig = guardada.orig;
    } else {
      ctx.drawImage(foto, 0, 0, W, H);
      base = ctx.getImageData(0, 0, W, H); bd = base.data;
      orig = new Uint8ClampedArray(bd); // luz original (para pliegues y máscara)
    }
    var fondo = lum(orig[0], orig[1], orig[2]);
    var esFelpa = /hoodie/i.test(foto.src || '');   // la hoodie es felpa: otro tejido, otra forma de agarrar la tinta
    function tela(k) { return clamp((Math.abs(lum(orig[k], orig[k + 1], orig[k + 2]) - fondo) - 12) / 20, 0, 1); }

    // Teñido desde la foto blanca
    if (tinte && !guardada) {
      var t = hexRGB(tinte);
      for (var k = 0; k < bd.length; k += 4) {
        var m = tela(k); if (!m) continue;
        var L = lum(orig[k], orig[k + 1], orig[k + 2]) / 235;
        for (var c = 0; c < 3; c++) bd[k + c] = orig[k + c] * (1 - m) + clamp(t[c] * L, 0, 255) * m;
      }
    }
    // Textura de tejido sobre toda la prenda (una vez por foto y color; queda en la caché)
    if (!guardada) {
      for (var k3 = 0, px3 = 0; k3 < bd.length; k3 += 4, px3++) {
        var m3 = tela(k3); if (!m3) continue;
        var v3 = 1 + (esFelpa ? felpa(px3 % W, (px3 / W) | 0) * 0.03 : trama(px3 % W, (px3 / W) | 0) * 0.07) * m3;
        bd[k3] = clamp(bd[k3] * v3 + 1.2 * (v3 - 1) * 40, 0, 255); bd[k3 + 1] = clamp(bd[k3 + 1] * v3 + 1.2 * (v3 - 1) * 40, 0, 255); bd[k3 + 2] = clamp(bd[k3 + 2] * v3 + 1.2 * (v3 - 1) * 40, 0, 255);
      }
    }
    if (clave && !guardada) {
      cacheTela.set(clave, { base: new Uint8ClampedArray(bd), orig: orig });
      if (cacheTela.size > 8) cacheTela.delete(cacheTela.keys().next().value);
    }
    var luzTela = function (k) { return lum(orig[k], orig[k + 1], orig[k + 2]); };
    var oscura = tinte ? esOscuroHex(tinte) : null;

    (capas || []).forEach(function (capa) {
      if (!capa || !capa.img) return;
      var r0 = capa.rect || encajar(capa.img, capa.zona);
      if (r0.w < 1 || r0.h < 1) return;
      // Rotación (grados, + = horario). Gira alrededor del centro de la zona (o del diseño si no hay zona)
      var rot = (capa.rot != null ? capa.rot : capa.zona && capa.zona.rot) || 0, ang = rot * Math.PI / 180, r = r0;
      var ccx = r0.x + r0.w / 2, ccy = r0.y + r0.h / 2;
      if (ang) {
        if (capa.zona && !capa.rect) {
          var pcx = capa.zona.x + capa.zona.w / 2, pcy = capa.zona.y + capa.zona.h / 2, ox = ccx - pcx, oy = ccy - pcy;
          ccx = pcx + ox * Math.cos(ang) - oy * Math.sin(ang); ccy = pcy + ox * Math.sin(ang) + oy * Math.cos(ang);
        }
        var cs = Math.abs(Math.cos(ang)), sn = Math.abs(Math.sin(ang));
        var bw = Math.ceil(r0.w * cs + r0.h * sn), bh = Math.ceil(r0.w * sn + r0.h * cs);
        r = { x: Math.round(ccx - bw / 2), y: Math.round(ccy - bh / 2), w: bw, h: bh };
      }
      var tv = document.createElement('canvas'); tv.width = r.w; tv.height = r.h;
      var tctx = tv.getContext('2d'); tctx.imageSmoothingQuality = 'high';
      if (esFelpa) { try { tctx.filter = 'blur(0.55px)'; } catch (eF) {} }   // en felpa la tinta no queda con filo de vinilo
      if (ang || capa.espejo) { tctx.translate(r.w / 2, r.h / 2); tctx.rotate(ang); if (capa.espejo) tctx.scale(-1, 1); tctx.drawImage(capa.img, -r0.w / 2, -r0.h / 2, r0.w, r0.h); }
      else tctx.drawImage(capa.img, 0, 0, r.w, r.h);
      var dd = tctx.getImageData(0, 0, r.w, r.h).data;

      // Luz de referencia = mediana de la tela bajo el diseño
      var muestras = [];
      for (var y = 0; y < r.h; y += 3) for (var x = 0; x < r.w; x += 3) {
        var X = r.x + x, Y = r.y + y; if (X < 0 || Y < 0 || X >= W || Y >= H) continue;
        var i = (Y * W + X) * 4; if (tela(i) > 0.5) muestras.push(luzTela(i));
      }
      muestras.sort(function (a, b) { return a - b; });
      var ref = Math.max(12, muestras.length ? muestras[Math.floor(muestras.length / 2)] : 128);
      var osc = oscura !== null ? oscura : ref < 90;
      var fuerza = osc ? 0.55 : 0.9, lo = osc ? 0.72 : 0.55, hi = osc ? 1.35 : 1.12;
      // Felpa: el estampado copia la textura real de la foto (pelusa y grumos), se dobla con los pliegues
      // y la luz ancha de la prenda lo sombrea más que en una camiseta.
      var Lr = null, B2 = null, B8 = null, B18 = null;
      if (esFelpa) {
        fuerza = osc ? 0.85 : 0.95; lo = osc ? 0.58 : 0.5; hi = osc ? 1.45 : 1.15;
        Lr = new Float32Array(r.w * r.h);
        for (var yy = 0; yy < r.h; yy++) for (var xx = 0; xx < r.w; xx++) {
          var XX = r.x + xx, YY = r.y + yy;
          Lr[yy * r.w + xx] = (XX < 0 || YY < 0 || XX >= W || YY >= H) ? ref : luzTela((YY * W + XX) * 4);
        }
        B2 = desenfocar(Lr, r.w, r.h, 2); B8 = desenfocar(Lr, r.w, r.h, 8); B18 = desenfocar(Lr, r.w, r.h, 18);
        // Bordes sin halo blanco: en los píxeles semitransparentes del recorte el color sale de los vecinos opacos
        // (los PNG exportados sobre fondo blanco traen ese blanco mezclado en el contorno)
        for (var ey = 0; ey < r.h; ey++) for (var ex = 0; ex < r.w; ex++) {
          var e0 = (ey * r.w + ex) * 4, ea = dd[e0 + 3]; if (ea === 0 || ea >= 250) continue;
          var sr = 0, sg = 0, sb = 0, sn = 0;
          for (var ddy = -2; ddy <= 2; ddy++) { var ny = ey + ddy; if (ny < 0 || ny >= r.h) continue;
            for (var ddx = -2; ddx <= 2; ddx++) { var nx = ex + ddx; if (nx < 0 || nx >= r.w) continue; var e1 = (ny * r.w + nx) * 4; if (dd[e1 + 3] >= 250) { sr += dd[e1]; sg += dd[e1 + 1]; sb += dd[e1 + 2]; sn++; } } }
          if (sn) { dd[e0] = sr / sn; dd[e0 + 1] = sg / sn; dd[e0 + 2] = sb / sn; }
        }
      }
      // Muestra del diseño con interpolación (premultiplicada: el borde transparente no ensucia el color)
      var mR = 0, mG = 0, mB = 0, mA = 0;
      function muestra(fx, fy) {
        var x0 = fx | 0, y0 = fy | 0, x1 = Math.min(r.w - 1, x0 + 1), y1 = Math.min(r.h - 1, y0 + 1), tx = fx - x0, ty = fy - y0;
        var p00 = (y0 * r.w + x0) * 4, p10 = (y0 * r.w + x1) * 4, p01 = (y1 * r.w + x0) * 4, p11 = (y1 * r.w + x1) * 4;
        var w00 = (1 - tx) * (1 - ty) * dd[p00 + 3], w10 = tx * (1 - ty) * dd[p10 + 3], w01 = (1 - tx) * ty * dd[p01 + 3], w11 = tx * ty * dd[p11 + 3];
        mA = w00 + w10 + w01 + w11;
        if (mA > 0) { mR = (dd[p00] * w00 + dd[p10] * w10 + dd[p01] * w01 + dd[p11] * w11) / mA; mG = (dd[p00 + 1] * w00 + dd[p10 + 1] * w10 + dd[p01 + 1] * w01 + dd[p11 + 1] * w11) / mA; mB = (dd[p00 + 2] * w00 + dd[p10 + 2] * w10 + dd[p01 + 2] * w01 + dd[p11 + 2] * w11) / mA; }
      }

      for (var y2 = 0; y2 < r.h; y2++) {
        var Y2 = r.y + y2; if (Y2 < 0 || Y2 >= H) continue;
        for (var x2 = 0; x2 < r.w; x2++) {
          var X2 = r.x + x2; if (X2 < 0 || X2 >= W) continue;
          var j = (y2 * r.w + x2) * 4, idx = y2 * r.w + x2, det = 0, a, cR, cG, cB, f, q;
          if (Lr) {
            // Felpa (hoodie). Pliegues: el diseño se dobla con la tela, según la pendiente de la luz ancha
            // relativa a la luz de la prenda (2 a 3 px en los pliegues marcados; antes no llegaba a medio píxel)
            var gx = (B18[x2 < r.w - 1 ? idx + 1 : idx] - B18[x2 > 0 ? idx - 1 : idx]) / ref, gy = (B18[y2 < r.h - 1 ? idx + r.w : idx] - B18[y2 > 0 ? idx - r.w : idx]) / ref;
            muestra(clamp(x2 - gx * 140, 0, r.w - 1.001), clamp(y2 - gy * 140, 0, r.h - 1.001));
            a = mA / 255; if (a <= 0) continue;
            cR = mR; cG = mG; cB = mB;
            det = (Lr[idx] - B2[idx]) / ref;
          } else {
            a = dd[j + 3] / 255; if (a <= 0) continue;
            cR = dd[j]; cG = dd[j + 1]; cB = dd[j + 2];
          }
          // Borde semitransparente: ahí suele quedar el halo blanco del recorte. Se afina el borde.
          if (a < 0.98) { a = clamp((a - 0.2) / 0.78, 0, 1); if (a <= 0) continue; }
          q = (Y2 * W + X2) * 4;
          a *= tela(q) * 0.95; if (a <= 0) continue;
          if (Lr) {
            f = clamp(B8[idx] / ref, lo, hi); f = 1 + (f - 1) * fuerza;                    // luz de los pliegues
            var gr = felpa(X2, Y2) * 0.11 + grano(X2, Y2) * 0.06;                          // pelusa y grano de la felpa
            f *= 1 + clamp(det, -0.5, 0.5) * 1.2 + gr;
            f *= 0.955;                                                                    // acabado mate (algodón, no vinilo)
            // Tinta oscura: multiplicar no alcanza (negro × luz = negro plano, un hueco). Se le suma el brillo mate
            // de la tinta y el relieve de la tela, así el negro del diseño se lee como tinta sobre felpa.
            var oscuro = 1 - lum(cR, cG, cB) / 255; oscuro *= oscuro;
            var suma = oscuro * (ref * 0.42 * (B8[idx] / ref) + (Lr[idx] - B2[idx]) * 1.4 + gr * ref * 0.5);
            bd[q] = bd[q] * (1 - a) + clamp(cR * f + suma, 0, 255) * a;
            bd[q + 1] = bd[q + 1] * (1 - a) + clamp(cG * f + suma, 0, 255) * a;
            bd[q + 2] = bd[q + 2] * (1 - a) + clamp(cB * f + suma, 0, 255) * a;
            continue;
          }
          f = clamp(luzTela(q) / ref, lo, hi); f = 1 + (f - 1) * fuerza;
          f *= 1 + trama(X2, Y2) * 0.09;   // el tejido se ve a través de la tinta (DTF sobre algodón)
          bd[q] = bd[q] * (1 - a) + clamp(cR * f, 0, 255) * a;
          bd[q + 1] = bd[q + 1] * (1 - a) + clamp(cG * f, 0, 255) * a;
          bd[q + 2] = bd[q + 2] * (1 - a) + clamp(cB * f, 0, 255) * a;
        }
      }
    });
    ctx.putImageData(base, 0, 0);
    return cv;
  }
  function esOscuroHex(h) { var c = hexRGB(h); return lum(c[0], c[1], c[2]) < 110; }

  /* ---------- Versiones del diseño ----------
     version = { nombre, espalda, pecho, manga, colores: [telas recomendadas] (vacío = todas) }
     Cada archivo puede ser una ruta (string) o una Image. Si una versión no trae pecho o manga,
     se usa el de la primera versión que lo tenga. */
  function versionesDe(p) {
    if (!p) return [];
    if (p.versiones && p.versiones.length) return p.versiones;
    var d = p.disenos; if (!d) return [];
    var out = [], todos = Object.keys(HEX);
    if (d.espaldaOscura) out.push({ nombre: 'Detalles claros', espalda: d.espaldaOscura, pecho: d.pecho, manga: d.manga, colores: todos.filter(esOscuro) });
    if (d.espaldaClara) out.push({ nombre: 'Detalles oscuros', espalda: d.espaldaClara, pecho: d.pecho, manga: d.manga, colores: todos.filter(function (c) { return !esOscuro(c); }) });
    if (!out.length && (d.pecho || d.manga)) out.push({ nombre: 'Única', pecho: d.pecho, manga: d.manga, colores: [] });
    if (out.length === 1) out[0].colores = [];
    return out;
  }
  function recomendada(versiones, color) {
    for (var i = 0; i < versiones.length; i++) if (versiones[i].colores && versiones[i].colores.indexOf(color) !== -1) return i;
    for (var k = 0; k < versiones.length; k++) if (!versiones[k].colores || !versiones[k].colores.length) return k;
    return 0;
  }
  function recomendadaPara(versiones, i, color) {
    var v = versiones[i]; return !v || !v.colores || !v.colores.length || v.colores.indexOf(color) !== -1;
  }
  function archivoDe(versiones, i, vista) {
    var campo = DISENO_DE_VISTA[vista], v = versiones[i];
    if (v && v[campo]) return v[campo];
    for (var k = 0; k < versiones.length; k++) if (versiones[k][campo] && campo !== 'espalda') return versiones[k][campo];
    return null;
  }

  /* ---------- Opciones del cliente ----------
     opc = { layout: 'espalda' | 'frente', logo: 'pecho' | 'nuca' | 'ninguno', pos: { frente|pechoGrande|nuca: {u, v, k} } }
     - layout 'espalda' (por defecto): diseño grande atrás + detalle pequeño en el pecho.
     - layout 'frente': el diseño grande va adelante (zona "pecho grande"); no hay pecho pequeño ni logo en el pecho.
     - logo: qué pasa con el logo de Yuzu cuando el diseño no trae pecho propio.
     - pos: ajuste del cliente. Centro = (zona.x + u·zona.w, zona.y + v·zona.h) y ancho = k·zona.w, siempre dentro de los límites. */
  function normOpc(o) {
    o = o || {};
    var n = { layout: o.layout === 'frente' ? 'frente' : 'espalda', logo: o.logo === 'nuca' || o.logo === 'ninguno' ? o.logo : 'pecho', pos: o.pos || {} };
    if (o.libre) n.libre = o.libre;
    return n;
  }
  // Piezas que se pintan en una foto: [{ pz, src }]
  function piezasActivas(prenda, color, vista, versiones, iVersion, opc) {
    opc = normOpc(opc);
    var Z = ZONAS[prenda] || {}, out = [];
    PIEZAS.forEach(function (pz) {
      if (FOTO_DE[pz] !== vista || !Z[pz]) return;
      if (opc.layout === 'frente' && (pz === 'espalda' || pz === 'frente')) return;
      var src = archivoDe(versiones, iVersion, pz);
      if (!src && pz === 'frente' && opc.logo === 'pecho' && versiones && versiones.length && !(versiones[iVersion] || {}).sinLogo) src = logoPara(color);
      if (src) out.push({ pz: pz, src: src });
    });
    if (opc.layout === 'frente' && vista === 'frente' && Z.pechoGrande) {
      var g = archivoDe(versiones, iVersion, 'espalda');
      if (g) out.push({ pz: 'pechoGrande', src: g });
    }
    if (opc.logo === 'nuca' && vista === 'espalda' && Z.nuca && versiones && versiones.length) {
      var lg = logoPara(color); if (lg) out.push({ pz: 'nuca', src: lg });
    }
    return out;
  }
  // Límites del cliente para una pieza: región por donde puede moverse y rango de ancho (en píxeles de foto)
  function limitesPieza(prenda, pz) {
    var Z = ZONAS[prenda] || {}, z = Z[pz]; if (!z) return null;
    var reg, kmin, kmax;
    if (pz === 'pechoGrande') {
      reg = { x: z.x - z.w * 0.1, y: z.y - z.h * 0.06, w: z.w * 1.2, h: z.h * 1.12 }; kmin = z.kmin || 0.35; kmax = z.kmax || 1;
    } else if (pz === 'frente') {
      var g = Z.pechoGrande || z, x0 = Math.min(z.x, g.x), y0 = Math.min(z.y, g.y), x1 = Math.max(z.x + z.w, g.x + g.w), y1 = Math.max(z.y + z.h, g.y + g.h * 0.6);
      reg = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }; kmin = z.kmin || 0.4; kmax = z.kmax || 1.5;
    } else if (pz === 'nuca') {
      reg = { x: z.x - z.w * 0.5, y: z.y - 4, w: z.w * 2, h: z.h * 2.3 }; kmin = z.kmin || 0.6; kmax = z.kmax || 1.5;
    } else {
      reg = { x: z.x - z.w * 0.15, y: z.y - z.h * 0.12, w: z.w * 1.3, h: z.h * 1.25 }; kmin = z.kmin || 0.5; kmax = z.kmax || 1.15;
    }
    var tope = topeCm(prenda, pz), wmax = z.w * kmax;
    if (tope) wmax = Math.min(wmax, tope.w);
    return { region: reg, zona: z, kmin: kmin, kmax: kmax, wmin: Math.min(z.w * kmin, wmax), wmax: wmax, hmax: tope ? tope.h : Infinity, maxCm: tope ? tope.cm : null };
  }
  // Rectángulo base de una pieza (el que ya se ve sin ajuste del cliente)
  function rectBase(prenda, color, pz, img, ajuste) { return rectDiseno(prenda, color, pz, img, ajuste); }
  // De un rectángulo a la posición {u, v, k} del cliente
  function posDeRect(prenda, pz, r) {
    var z = (ZONAS[prenda] || {})[pz]; if (!z || !r) return null;
    return { u: (r.x + r.w / 2 - z.x) / z.w, v: (r.y + r.h / 2 - z.y) / z.h, k: r.w / z.w };
  }
  // De la posición del cliente a un rectángulo, respetando proporción y límites
  function rectDePos(prenda, pz, img, pos) {
    var L = limitesPieza(prenda, pz); if (!L || !img || !pos) return null;
    var z = L.zona, m = medidas(img), asp = m[1] / m[0], reg = L.region;
    var w = clamp(pos.k * z.w, L.wmin, L.wmax);
    w = Math.min(w, reg.w, reg.h / asp, L.hmax / asp);
    var h = w * asp, cx = z.x + pos.u * z.w, cy = z.y + pos.v * z.h;
    cx = clamp(cx, reg.x + w / 2, reg.x + reg.w - w / 2); cy = clamp(cy, reg.y + h / 2, reg.y + reg.h - h / 2);
    return { x: Math.round(cx - w / 2), y: Math.round(cy - h / 2), w: Math.round(w), h: Math.round(h) };
  }
  // Rectángulo final de una pieza para este cliente
  function rectPieza(prenda, color, pz, img, ajuste, opc) {
    var pos = opc && opc.pos && opc.pos[pz];
    return (pos && rectDePos(prenda, pz, img, pos)) || rectDiseno(prenda, color, pz, img, ajuste);
  }

  /* ---------- Acomodo libre (17 dic 2026) ----------
     Cada pieza se puede poner en cualquier parte del frente o la espalda (las mangas se ven en las dos), girar, voltear y cambiar de tamaño.
       mapa = { id: { c: 'f' | 'e', x, y, w, r, f, o } }   centro y ancho en píxeles de foto (1080 × 1440); r = grados horarios; f = espejo; o = quitada
     Ids: espalda, frente (pecho), lado (manga), costado, logo (el de Yuzu) y los de version.extras = [{ id, nombre, src }].
     Manda el del cliente (opc.libre); si no, el de la pieza (version.libre[prenda]); si solo hay el de la boxy, se adapta en cm. Sin mapa, todo sigue como siempre. */
  // Puntos de referencia por prenda. «izq» y «der» son las de quien la lleva puesta. rot = inclinación de la manga en la foto.
  var ANCLAS = {
    boxy: { pecho: [540, 560], corazon: [653, 596], nuca: [541, 322], espalda: [540, 700], izq: [893, 640, -23], der: [187, 640, 23] },
    sinmangas: { pecho: [540, 560], corazon: [669, 560], nuca: [541, 252], espalda: [540, 660], izq: [720, 1060, 0], der: [360, 1060, 0] },
    mangalarga: { pecho: [540, 560], corazon: [675, 564], nuca: [541, 290], espalda: [540, 660], izq: [902, 800, -8], der: [178, 800, 8] },
    hoodie: { pecho: [540, 700], corazon: [651, 649], nuca: [541, 470], espalda: [540, 760], izq: [880, 860, -9], der: [200, 860, 9] }
  };
  // Cuello (y capucha): ahí no se imprime. Óvalo [centro y, medio ancho, medio alto] en el frente; en la espalda de la hoodie, todo lo de arriba.
  var CUELLO = { boxy: [262, 122, 116], sinmangas: [150, 146, 104], mangalarga: [150, 146, 104], hoodie: [300, 185, 150] };
  function enCuello(prenda, c, x, y) {
    var q = CUELLO[prenda]; if (!q) return false;
    if (c === 'e') return prenda === 'hoodie' && y < 436 && Math.abs(x - 540) < 190;
    if (y < q[0]) return Math.abs(x - 540) < q[1];
    var u = (x - 540) / q[1], v = (y - q[0]) / q[2]; return u * u + v * v < 1;
  }
  // Lugar listo para usar: 'pecho' | 'corazon' | 'nuca' | 'espalda' | 'izq' | 'der' → { c, x, y, r }
  function lugar(prenda, cual) {
    var A = ANCLAS[prenda] || ANCLAS.boxy, a = A[cual]; if (!a) return null;
    return { c: cual === 'nuca' || cual === 'espalda' ? 'e' : 'f', x: a[0], y: a[1], r: a[2] || 0 };
  }
  function esManga(prenda, p) { var A = ANCLAS[prenda] || ANCLAS.boxy; return Math.abs(p.x - 540) > (Math.abs(A.izq[0] - 540) + Math.abs(A.corazon[0] - 540)) / 2; }
  // Lleva un mapa de la boxy a otra prenda: mismos cm, mismo lugar
  function adaptarLibre(mapa, de, a) {
    if (de === a) return mapa;
    var A = ANCLAS[de], B = ANCLAS[a], k = ((PRENDAS[de] || {}).cmPx || 0.1) / ((PRENDAS[a] || {}).cmPx || 0.1), out = {}; if (!A || !B) return mapa;
    Object.keys(mapa).forEach(function (id) {
      var p = mapa[id], n = { c: p.c, x: 540 + (p.x - 540) * k, y: p.y, w: p.w * k, r: p.r || 0, f: p.f ? 1 : 0 }; if (p.o) n.o = 1;
      var pz = p.c === 'e' ? 'espalda' : 'pechoGrande', za = (ZONAS[de] || {})[pz], zb = (ZONAS[a] || {})[pz];
      if (esManga(de, p)) {
        var lado = p.x > 540 ? 'izq' : 'der', s = B[lado]; n.x = s[0] + (p.x - A[lado][0]) * k * 0.5; n.y = s[1] + (p.y - A[lado][1]) * k; n.r = (p.r || 0) - A[lado][2] + s[2];
        n.w = Math.min(n.w, a === 'hoodie' || a === 'mangalarga' ? 130 : 200);
      } else if (za && zb && p.w > za.w * 0.5) {   // estampado grande: ocupa la misma parte de la zona, como hereda el catálogo
        n.x = zb.x + (p.x - za.x) / za.w * zb.w; n.y = zb.y + (p.y - za.y) / za.h * zb.h; n.w = p.w / za.w * zb.w;
      } else { var cr = p.c === 'e' ? 'nuca' : 'pecho', otro = p.c === 'e' ? 'espalda' : 'pecho', usa = p.c === 'e' && p.y > (A.nuca[1] + A.espalda[1]) / 2 ? otro : cr; n.y = B[usa][1] + (p.y - A[usa][1]) * k; }
      out[id] = n;
    });
    return out;
  }
  function libreDe(prenda, versiones, i, opc) {
    if (opc && opc.libre) return opc.libre;
    var v = (versiones || [])[i || 0], l = v && v.libre; if (!l) return null;
    // Las opciones de siempre («al frente», «logo en la nuca») siguen valiendo si alguien las manda sobre una pieza con acomodo
    return l[prenda] || (l.boxy ? adaptarLibre(l.boxy, 'boxy', prenda) : null);
  }
  function srcLibre(versiones, i, id, color) {
    if (id === 'logo') return logoPara(color);
    var v = (versiones || [])[i || 0] || {}, ex = (v.extras || []).filter(function (x) { return x.id === id; })[0];
    if (ex) return ex.src;
    return DISENO_DE_VISTA[id] ? archivoDe(versiones, i || 0, id) : null;
  }
  function rectLibre(img, p) { var m = medidas(img), h = p.w * m[1] / m[0]; return { x: Math.round(p.x - p.w / 2), y: Math.round(p.y - h / 2), w: Math.round(p.w), h: Math.round(h) }; }
  function abrirSrc(s) { return typeof s === 'string' ? cargar(s) : Promise.resolve(s); }
  // Todo lo que se pinta en una foto, ya resuelto: [{ pz, img, rect, rot, espejo }]. Lo usan las fotos planas y la textura de la 3D.
  function capasDe(prenda, color, vista, versiones, iVersion, ajuste, opc) {
    opc = normOpc(opc);
    var mapa = libreDe(prenda, versiones, iVersion, opc);
    if (mapa) {
      // La foto de lado muestra una sola manga: ahí se ven las piezas que están en esa
      var lado = vista === 'lado', c = vista === 'frente' ? 'f' : 'e', ids = Object.keys(mapa).filter(function (id) {
        var p = mapa[id]; return !p.o && (lado ? prenda !== 'sinmangas' && esManga(prenda, p) && ((p.c === 'f') === (p.x > 540) ? 'izq' : 'der') === mangaDeFoto(prenda, color) : p.c === c) && srcLibre(versiones, iVersion, id, color);
      });
      if (lado) mapa = JSON.parse(JSON.stringify(mapa), function (k, p) {
        if (!p || !p.c) return p;
        var z = (ZONAS[prenda] || {}).lado || { x: 480, y: 500, w: 120, h: 120 }, q = ANCLAS[prenda] || ANCLAS.boxy, A = p.x > 540 ? q.izq : q.der;
        return { c: p.c, x: z.x + z.w / 2, y: z.y + z.h / 2 + (p.y - A[1]), w: p.w, r: (p.r || 0) - A[2] + (z.rot || 0), f: p.f, o: p.o };
      });
      return Promise.all(ids.map(function (id) { return abrirSrc(srcLibre(versiones, iVersion, id, color)); })).then(function (im) {
        return ids.map(function (id, k) { return { pz: id, img: im[k], rect: rectLibre(im[k], mapa[id]), rot: mapa[id].r || 0, espejo: !!mapa[id].f }; });
      });
    }
    var piezas = piezasActivas(prenda, color, vista, versiones, iVersion, opc);
    return Promise.all(piezas.map(function (it) { return abrirSrc(it.src); })).then(function (im) {
      var capas = piezas.map(function (it, k) { return { pz: it.pz, img: im[k], rect: rectPieza(prenda, color, it.pz, im[k], ajuste, opc), rot: ((ZONAS[prenda] || {})[it.pz] || {}).rot || 0 }; });
      // Si el logo va en la nuca y el diseño de la espalda quedaría encima, el diseño baja lo justo (siempre dentro de sus límites)
      var nu = capas.filter(function (c) { return c.pz === 'nuca'; })[0], es = capas.filter(function (c) { return c.pz === 'espalda'; })[0];
      if (nu && nu.rect && es && es.rect) {
        var libre = nu.rect.y + nu.rect.h + 10, falta = libre - es.rect.y, L = limitesPieza(prenda, 'espalda');
        if (falta > 0 && L) es.rect.y = Math.round(Math.min(es.rect.y + falta, L.region.y + L.region.h - es.rect.h));
      }
      return capas.filter(function (c) { return c.rect; });
    });
  }
  // ---- Nombres, medidas y código corto del acomodo (viaja en el pedido; el admin lo vuelve a armar) ----
  var NOMBRE_LIBRE = { espalda: 'Diseño grande', frente: 'Detalle del pecho', lado: 'Detalle de la manga', costado: 'Detalle del costado', logo: 'Logo de Yuzu' };
  function nombreLibre(versiones, i, id) {
    var v = (versiones || [])[i || 0] || {}, ex = (v.extras || []).filter(function (x) { return x.id === id; })[0];
    return (ex && ex.nombre) || (v.nombres || {})[id] || NOMBRE_LIBRE[id] || id;
  }
  // Qué manga se ve en la foto de lado: todas miran a la derecha (manga derecha) menos la hoodie negra
  function mangaDeFoto(prenda, color) { return prenda === 'hoodie' && (PLANTILLAS.hoodie || []).indexOf('Negro') !== -1 && color === 'Negro' ? 'izq' : 'der'; }
  function nombreLugar(prenda, p) {
    var A = ANCLAS[prenda] || ANCLAS.boxy, izq = (p.c === 'f') === (p.x > 540), d = Math.abs(p.x - 540);
    if (esManga(prenda, p)) return (prenda === 'sinmangas' ? 'costado ' : 'manga ') + (izq ? (prenda === 'sinmangas' ? 'izquierdo' : 'izquierda') : (prenda === 'sinmangas' ? 'derecho' : 'derecha'));
    if (p.c === 'e') return p.y < A.nuca[1] + 70 && p.w < 220 ? 'nuca' : d < 40 ? 'centro de la espalda' : 'espalda, lado ' + (izq ? 'izquierdo' : 'derecho');
    return d < 40 ? (p.y > A.pecho[1] + 260 ? 'frente, abajo al centro' : 'centro del pecho') : (p.y > A.pecho[1] + 260 ? 'frente abajo' : 'pecho') + ', lado ' + (izq ? 'izquierdo' : 'derecho');
  }
  // → [{ id, nombre, lugar, w, h (cm), r, f }]
  function describirLibre(prenda, color, versiones, i, opc) {
    var mapa = libreDe(prenda, versiones, i, opc), cm = (PRENDAS[prenda] || {}).cmPx || 0.1; if (!mapa) return Promise.resolve([]);
    var ids = Object.keys(mapa).filter(function (id) { return !mapa[id].o && srcLibre(versiones, i, id, color); });
    return Promise.all(ids.map(function (id) { return abrirSrc(srcLibre(versiones, i, id, color)); })).then(function (im) {
      return ids.map(function (id, k) { var p = mapa[id], r = rectLibre(im[k], p); return { id: id, nombre: nombreLibre(versiones, i, id), lugar: nombreLugar(prenda, p), w: r.w * cm, h: r.h * cm, r: p.r || 0, f: !!p.f }; });
    });
  }
  function textoLibre(l) {
    var n = function (x) { return x.toFixed(1).replace('.0', ''); };
    return l.map(function (x) { return x.nombre + ': ' + x.lugar + ' ≈ ' + n(x.w) + ' × ' + n(x.h) + ' cm' + (x.f ? ', espejado' : ''); }).join(' · ');
  }
  // Solo minúsculas, números y guiones, para que WhatsApp no lo cambie: A1-espalda-e540x700w300r0-logo-o (o = quitada, v al final = espejado)
  var RE_LIBRE = /\bA1(?:-[a-z][a-z0-9]{0,11}-(?:o|[fe]\d{1,4}x\d{1,4}w\d{1,4}r\d{1,3}v?)){1,12}(?![a-z0-9-])/;
  function libreATexto(m) {
    var g = function (r) { return ((Math.round(r || 0) % 360) + 360) % 360; }, n = function (x, a) { return Math.max(0, Math.min(a, Math.round(x))); };
    return 'A1' + Object.keys(m).map(function (id) { var p = m[id]; return '-' + id + '-' + (p.o ? 'o' : p.c + n(p.x, 1080) + 'x' + n(p.y, 1440) + 'w' + n(p.w, 1080) + 'r' + g(p.r) + (p.f ? 'v' : '')); }).join('');
  }
  function libreDeTexto(t) {
    var m = RE_LIBRE.exec(String(t || '')); if (!m) return null;
    var p = m[0].split('-').slice(1), out = {};
    for (var i = 0; i < p.length; i += 2) {
      if (p[i + 1] === 'o') { out[p[i]] = { c: 'f', x: 540, y: 560, w: 90, r: 0, f: 0, o: 1 }; continue; }
      var q = /^([fe])(\d+)x(\d+)w(\d+)r(\d+)(v?)$/.exec(p[i + 1]); if (!q || +q[2] > 1080 || +q[3] > 1440 || +q[4] < 8 || +q[4] > 1080 || +q[5] > 359) return null;
      out[p[i]] = { c: q[1], x: +q[2], y: +q[3], w: +q[4], r: +q[5], f: q[6] ? 1 : 0 };
    }
    return out;
  }
  // Lo que se ve hoy, pasado a mapa libre: punto de partida del editor (lo de la foto de lado pasa a la manga que se ve en ella)
  function aLibre(prenda, color, versiones, iVersion, ajuste, opc) {
    var ya = libreDe(prenda, versiones, iVersion, opc); if (ya) return Promise.resolve(JSON.parse(JSON.stringify(ya)));
    return Promise.all(['espalda', 'frente', 'lado'].map(function (v) { return capasDe(prenda, color, v, versiones, iVersion, ajuste, opc); })).then(function (l) {
      var out = {};
      l.forEach(function (capas, k) {
        capas.forEach(function (c) {
          var id = c.pz === 'pechoGrande' ? 'espalda' : c.pz === 'nuca' || (c.pz === 'frente' && !archivoDe(versiones, iVersion, 'frente')) ? 'logo' : c.pz;
          var q = { c: k === 0 ? 'e' : 'f', x: c.rect.x + c.rect.w / 2, y: c.rect.y + c.rect.h / 2, w: c.rect.w, r: c.rot || 0, f: 0 };
          if (k === 2) { var L = lugar(prenda, mangaDeFoto(prenda, color)); q.x = L.x; q.y = L.y + (c.pz === 'costado' ? 120 : 0); q.r = L.r; }
          out[id] = q;
        });
      });
      return out;
    });
  }

  // Genera una vista → canvas (o null si no hay diseño para esa vista)
  // tr (opcional): función (rect, pieza, vista) → rect para mostrar otra talla; la arma YuzuPrenda3D.ajusteTalla
  function generar(prenda, color, vista, versiones, iVersion, ajuste, opc, tr) {
    var f = fuente(prenda, color, vista);
    if (!f) return Promise.resolve(null);
    return capasDe(prenda, color, vista, versiones, iVersion, ajuste, opc).then(function (capas) {
      if (!capas.length) return null;
      return cargar(f.foto).then(function (foto) {
        if (tr) capas.forEach(function (c) { c.rect = tr(c.rect, c.pz, vista) || c.rect; });
        return componer(foto, f.tinte, capas);
      });
    });
  }
  // Solo la prenda (sin diseño), para el editor de posición
  function base(prenda, color, vista) {
    var f = fuente(prenda, color, FOTO_DE[vista] || vista); if (!f) return Promise.resolve(null);
    return cargar(f.foto).then(function (foto) { return componer(foto, f.tinte, []); });
  }
  // Todas las vistas con diseño, en orden espalda → frente → lado
  function generarTodas(prenda, color, versiones, iVersion, ajuste, opc, tr) {
    return Promise.all(VISTAS.map(function (v) { return generar(prenda, color, v, versiones, iVersion, ajuste, opc, tr).catch(function () { return null; }); }))
      .then(function (cvs) { return cvs.filter(Boolean); });
  }
  // Mismas vistas pero con su nombre: [{ vista, canvas }]
  function generarVistas(prenda, color, versiones, iVersion, ajuste, opc, tr) {
    return Promise.all(VISTAS.map(function (v) { return generar(prenda, color, v, versiones, iVersion, ajuste, opc, tr).then(function (cv) { return cv ? { vista: v, canvas: cv } : null; }).catch(function () { return null; }); }))
      .then(function (l) { return l.filter(Boolean); });
  }

  return {
    TOPES: TOPES,
    RUTA: RUTA, VISTAS: VISTAS, NOMBRE_VISTA: NOMBRE_VISTA, PIEZAS: PIEZAS, NOMBRE_PIEZA: NOMBRE_PIEZA, FOTO_DE: FOTO_DE, PRENDAS: PRENDAS, PLANTILLAS: PLANTILLAS, ZONAS: ZONAS, HEX: HEX, topeCm: topeCm,
    ANCLAS: ANCLAS, lugar: lugar, CUELLO: CUELLO, enCuello: enCuello, adaptarLibre: adaptarLibre, libreDe: libreDe, srcLibre: srcLibre, rectLibre: rectLibre, capasDe: capasDe, aLibre: aLibre, esManga: esManga, nombreLibre: nombreLibre, nombreLugar: nombreLugar, describirLibre: describirLibre, textoLibre: textoLibre, libreATexto: libreATexto, libreDeTexto: libreDeTexto,
    slug: slug, configurar: configurar, cargar: cargar, fuente: fuente, disponible: disponible, esOscuro: esOscuro,
    zonaAjustada: zonaAjustada, encajar: encajar, componer: componer, generar: generar, generarTodas: generarTodas, generarVistas: generarVistas,
    PIEZAS_ZONA: PIEZAS_ZONA, normOpc: normOpc, piezasActivas: piezasActivas, limitesPieza: limitesPieza, rectBase: rectBase, rectPieza: rectPieza, rectDePos: rectDePos, posDeRect: posDeRect, medidas: medidas,
    COLORES_PRENDA: COLORES_PRENDA, versionesDe: versionesDe, recomendada: recomendada, recomendadaPara: recomendadaPara, archivoDe: archivoDe, LOGO: LOGO, logoPara: logoPara, ajusteDe: ajusteDe, disenoDe: disenoDe, rectDiseno: rectDiseno, aRect: aRect, deRect: deRect, posGuardada: posGuardada, origenPos: origenPos, base: base, DISENO_DE_VISTA: DISENO_DE_VISTA
  };
})();
