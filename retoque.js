/* retoque.js · el cliente retoca un diseño del catálogo y el retoque viaja en el pedido como receta, no como imagen.
   La usan la tienda (vista previa sobre la prenda) y el admin (la repite sobre el archivo de impresión).
   Necesita estudio.js (aplicarVarita). Formato: R1-<ancho en que se hizo>-<borde>-<toques…>, solo letras minúsculas, números y guiones,
   para que WhatsApp no lo convierta en negrita ni en enlace. */
(function () {
  'use strict';
  var LARGO_MAX = 900, RE = /^R1-\d{2,4}-[mp]\d{1,2}(-(b[0-9a-f]{2}|n[0-9a-f]{2}|i|[as][0-9a-f]{14}[0-3]|p[0-3]([0-9a-f]{6}){3,60}))+$/;
  function hex(n, l) { n = Math.max(0, Math.min(Math.pow(16, l) - 1, Math.round(n) || 0)).toString(16); while (n.length < l) n = '0' + n; return n; }
  function h(s, i, l) { return parseInt(s.substr(i, l), 16); }
  var BLANCO = [255, 255, 255], NEGRO = [0, 0, 0];
  function esCol(c, k) { return c && c[0] === k[0] && c[1] === k[1] && c[2] === k[2]; }

  // q (receta de la varita) → texto. '' si no hay nada; null si no entra en un mensaje.
  function aTexto(q, ancho) {
    if (!q || q.modo !== 'varita' || !q.ops || !q.ops.length) return '';
    var b = Math.max(-20, Math.min(20, Math.round(q.borde || 0)));
    var out = ['R1', Math.max(10, Math.min(9999, Math.round(ancho))), (b < 0 ? 'm' : 'p') + Math.abs(b)];
    q.ops.forEach(function (o) {
      if (o.t === 'inv') { out.push('i'); return; }
      if (o.t === 'pol') { out.push('p' + ((o.fuera ? 1 : 0) + (o.sub ? 2 : 0)) + o.pts.slice(0, 60).map(function (p) { return hex(p[0] * 4095, 3) + hex(p[1] * 4095, 3); }).join('')); return; }
      if (o.t !== 'add' && o.t !== 'sub') return;
      if (o.t === 'add' && !o.cont && o.suave !== false && esCol(o.c, BLANCO)) { out.push('b' + hex(o.tol, 2)); return; }
      if (o.t === 'add' && !o.cont && o.suave !== false && esCol(o.c, NEGRO)) { out.push('n' + hex(o.tol, 2)); return; }
      out.push((o.t === 'add' ? 'a' : 's') + hex(o.x * 4095, 3) + hex(o.y * 4095, 3) + hex(o.c[0], 2) + hex(o.c[1], 2) + hex(o.c[2], 2) + hex(o.tol, 2) + ((o.cont ? 1 : 0) + (o.suave === false ? 0 : 2)));
    });
    var t = out.join('-');
    return t.length > LARGO_MAX ? null : t;
  }
  // texto → receta. null si no es una receta válida (el texto viene de un mensaje: nunca se confía en él).
  function deTexto(t) {
    t = String(t || '').trim();
    if (t.length > LARGO_MAX || !RE.test(t)) return null;
    var p = t.split('-'), q = { modo: 'varita', tol: 32, global: false, ops: [], borde: (p[2].charAt(0) === 'm' ? -1 : 1) * parseInt(p[2].slice(1), 10), ancho: parseInt(p[1], 10) };
    if (Math.abs(q.borde) > 20 || q.ancho < 10) return null;
    p.slice(3).forEach(function (s) {
      var k = s.charAt(0), f;
      if (k === 'i') q.ops.push({ t: 'inv' });
      else if (k === 'b' || k === 'n') q.ops.push({ t: 'add', x: 0, y: 0, c: (k === 'b' ? BLANCO : NEGRO).slice(), tol: h(s, 1, 2), cont: false, suave: true });
      else if (k === 'p') { f = +s.charAt(1); var pts = []; for (var i = 2; i < s.length; i += 6) pts.push([h(s, i, 3) / 4095, h(s, i + 3, 3) / 4095]); q.ops.push({ t: 'pol', pts: pts, fuera: !!(f & 1), sub: !!(f & 2) }); }
      else { f = +s.charAt(15); q.ops.push({ t: k === 'a' ? 'add' : 'sub', x: h(s, 1, 3) / 4095, y: h(s, 4, 3) / 4095, c: [h(s, 7, 2), h(s, 9, 2), h(s, 11, 2)], tol: h(s, 13, 2), cont: !!(f & 1), suave: !!(f & 2) }); }
    });
    return q;
  }
  // Aplica la receta a una imagen de cualquier tamaño y devuelve un canvas nuevo
  function aplicar(im, texto) {
    var q = typeof texto === 'string' ? deTexto(texto) : texto; if (!q) return null;
    var W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, c = document.createElement('canvas'); c.width = W; c.height = H;
    var x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    var d = x.getImageData(0, 0, W, H), b = q.borde ? Math.round(q.borde * W / (q.ancho || W)) || (q.borde < 0 ? -1 : 1) : 0;
    aplicarVarita(d.data, W, H, { ops: q.ops, borde: b });
    x.putImageData(d, 0, 0); return c;
  }
  // Cuánto queda del diseño (0 a 1): para avisar si el retoque lo borró casi entero
  function queda(antes, despues) {
    function tinta(im) {
      var c = document.createElement('canvas'), W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, e = Math.min(1, 200 / Math.max(W, H)); c.width = Math.max(1, Math.round(W * e)); c.height = Math.max(1, Math.round(H * e));
      var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, c.width, c.height);
      var d = g.getImageData(0, 0, c.width, c.height).data, s = 0; for (var i = 3; i < d.length; i += 4) s += d[i]; return s;
    }
    var a = tinta(antes); return a ? tinta(despues) / a : 1;
  }
  function buscar(det) { var m = /Retoque:\s*(R1-[0-9a-z-]+)/.exec(String(det || '')); return m && deTexto(m[1]) ? m[1] : ''; }
  function rapido(color, tol) { return 'R1-1000-p0-' + (color === 'blanco' ? 'b' : 'n') + hex(tol, 2); }
  function nombre(texto) {
    var m = /^R1-\d+-p0-([bn])[0-9a-f]{2}$/.exec(texto || ''); if (m) return m[1] === 'b' ? 'sin blancos' : 'sin negros';
    var n = String(texto || '').split('-').length - 3; return n > 0 ? 'varita, ' + n + (n === 1 ? ' toque' : ' toques') : '';
  }
  window.YuzuRetoque = { aTexto: aTexto, deTexto: deTexto, aplicar: aplicar, queda: queda, buscar: buscar, rapido: rapido, nombre: nombre };
})();
