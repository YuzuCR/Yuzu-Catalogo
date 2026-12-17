/* quitafondo.js · Quitafondo del admin de Yuzu (en el navegador, sin IA) · v1, 13 dic 2026.
   Lo usa solo admin.html (la tienda no lo carga).
   - Quita el fondo que toca los bordes y, si se lo pedís, los huecos encerrados del mismo color
     (el blanco entre un brazo y el cuerpo), sin tocar los blancos que son parte del diseño.
   - Bordes limpios: en la franja del borde separa el color del diseño del color del fondo
     (como «Descontaminar colores» de Photoshop), así no queda halo blanco ni negro sobre la camiseta.
   - Pincel para borrar o recuperar zonas a mano.
   Todo se guarda como una receta (q) con coordenadas relativas, así sale igual en la vista previa
   (1600 px) y en el archivo de impresión (3600 px):
   q = { modo: 'fondo', tol, color: null | [r,g,b], huecos: 'no' | 'si', islas: [[x, y, 1 = quitar | 0 = dejar], …],
         trazos: [{ m: 'b' borrar | 'r' recuperar, r: radio relativo, p: [[x, y], …] }, …], borde: 0-3, limpio: true } */
(function () {
  if (document.getElementById('qf-css')) return;
  var st = document.createElement('style'); st.id = 'qf-css';
  st.textContent = [
    '.qf-fondo{position:fixed;inset:0;z-index:100001;background:rgba(5,5,4,.9);display:flex;align-items:center;justify-content:center;padding:8px;font-family:inherit}',
    '.qf-caja{background:#151412;color:#ece7db;border:1px solid #2c2923;border-radius:20px;width:100%;max-width:1320px;height:min(96vh,940px);display:flex;flex-direction:column;overflow:hidden;font-size:13px;box-shadow:0 30px 80px rgba(0,0,0,.6)}',
    '.qf-cab{display:flex;align-items:center;gap:10px 16px;flex-wrap:wrap;padding:12px 16px;border-bottom:1px solid #2c2923}',
    '.qf-tit{display:flex;flex-direction:column;gap:2px;min-width:0}',
    '.qf-tit b{font-family:"Big Shoulders Display","Archivo",sans-serif;font-weight:800;font-size:22px;letter-spacing:.04em;text-transform:uppercase;line-height:1}',
    '.qf-tit span{font-size:11px;color:#8a8478;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:46vw}',
    '.qf-info{flex:1;min-width:180px;font-size:12px;color:#b8b2a5}',
    '.qf-info em{font-style:normal;color:#e6c06a}',
    '.qf-acc{display:flex;gap:8px;margin-left:auto}',
    '.qf-b{background:#211f1b;color:#ece7db;border:1px solid #39352d;border-radius:999px;padding:9px 16px;font:inherit;font-size:13px;cursor:pointer;min-height:38px;white-space:nowrap}',
    '.qf-b:hover{border-color:#c3c24d}.qf-b:disabled{opacity:.4;cursor:default}',
    '.qf-pri{background:#c3c24d;color:#12120a;border-color:#c3c24d;font-weight:600}',
    '.qf-cuerpo{flex:1;min-height:0;display:grid;grid-template-columns:1fr 330px}',
    '.qf-lienzo{position:relative;min-width:0;min-height:0;display:flex;flex-direction:column;background:#0b0a09}',
    '.qf-area{flex:1;min-height:0;overflow:auto;padding:14px;text-align:center;-webkit-overflow-scrolling:touch}',
    '.qf-capas{position:relative;display:inline-block;vertical-align:top;line-height:0;touch-action:manipulation}',
    '.qf-capas.pinta{touch-action:none}',
    '.qf-capas canvas{display:block;max-width:none}',
    '#qfOv{position:absolute;left:0;top:0;pointer-events:none}',
    '.qf-cur{position:absolute;left:0;top:0;border:1.5px solid #fff;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.75);pointer-events:none;display:none;transform:translate(-50%,-50%)}',
    '.qf-vista{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap;padding:10px 14px;border-top:1px solid #2c2923;background:#121110}',
    '.qf-vista>span{font-size:11px;color:#8a8478}',
    '.qf-fondos{display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
    '.qf-fondos button{width:26px;height:26px;border-radius:50%;border:2px solid #39352d;cursor:pointer;padding:0;transition:transform .15s}',
    '.qf-fondos button:hover{transform:scale(1.12)}',
    '.qf-fondos button.on{border-color:#c3c24d;box-shadow:0 0 0 2px #151412 inset}',
    '.qf-cuadros{background:repeating-conic-gradient(#3a352c 0 25%,#26231e 0 50%) 0 0/16px 16px}',
    '.qf-zoom{display:flex;align-items:center;gap:4px;margin-left:auto}',
    '.qf-zoom button{width:34px;height:32px;border-radius:9px;background:#211f1b;color:#ece7db;border:1px solid #39352d;cursor:pointer;font:inherit}',
    '.qf-zoom .qf-aj{width:auto;padding:0 10px}',
    '.qf-zoom b{min-width:46px;text-align:center;font-weight:500;font-size:12px;color:#b8b2a5}',
    '.qf-panel{border-left:1px solid #2c2923;overflow-y:auto;padding:4px 16px 16px;background:#141311}',
    '.qf-sec{padding:14px 0;border-bottom:1px solid #24221d}',
    '.qf-sec h4{margin:0 0 8px;font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:#8a8478;font-weight:600;display:flex;gap:8px;align-items:center}',
    '.qf-sec h4 span{color:#c3c24d;letter-spacing:.04em}',
    '.qf-fila{display:flex;align-items:center;gap:8px;flex-wrap:wrap}',
    '.qf-sw{width:26px;height:26px;border-radius:8px;border:1px solid #39352d;display:inline-block;flex:none}',
    '.qf-hex{font-family:"Space Mono",ui-monospace,monospace;font-size:12px;color:#ece7db}',
    '.qf-panel label.qf-r{display:flex;align-items:center;gap:8px;margin:10px 0 0;font-size:12px;color:#b8b2a5}',
    '.qf-panel label.qf-r b{color:#c3c24d;min-width:28px;text-align:right;font-weight:600}',
    '.qf-panel input[type=range]{flex:1;accent-color:#c3c24d;min-width:80px;padding:0;background:none!important;border:0!important}',
    '.qf-chk{display:flex;gap:8px;align-items:flex-start;font-size:12px;color:#cfc9bc;margin:10px 0 0;cursor:pointer}',
    '.qf-chk input{accent-color:#c3c24d;margin-top:1px}',
    '.qf-ayuda{font-size:11.5px;line-height:1.5;color:#8a8478;margin:8px 0 0}',
    '.qf-ayuda b{color:#cfc9bc;font-weight:600}',
    '.qf-btns{display:flex;gap:6px;flex-wrap:wrap;margin-top:10px}',
    '.qf-btns button,.qf-fila button{background:#1d1b18;color:#ece7db;border:1px solid #39352d;border-radius:999px;padding:7px 12px;font:inherit;font-size:12px;cursor:pointer}',
    '.qf-btns button:hover,.qf-fila button:hover{border-color:#c3c24d}',
    '.qf-btns button:disabled{opacity:.4;cursor:default}',
    '.qf-fila button.on{border-color:#c3c24d;color:#c3c24d}',
    '.qf-modos{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;background:#1d1b18;border-radius:12px;padding:4px}',
    '.qf-modos button{background:none;border:0;border-radius:9px;color:#b8b2a5;padding:9px 4px;font:inherit;font-size:12px;cursor:pointer}',
    '.qf-modos button.on{background:#c3c24d;color:#12120a;font-weight:600}',
    '.qf-ley{display:flex;gap:12px;flex-wrap:wrap;margin-top:8px;font-size:11px;color:#b8b2a5}',
    '.qf-ley i{display:inline-block;width:14px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}',
    '.qf-ley .k{background:repeating-linear-gradient(135deg,#c3d63c 0 2px,transparent 2px 5px);border:1px solid #c3d63c}',
    '.qf-ley .q{border:1.5px dashed #ff4fa3}',
    '@media (max-width:900px){.qf-fondo{padding:0}.qf-caja{height:100%;max-height:none;border-radius:0;border:0}.qf-cab{padding:8px 12px;gap:4px 10px}.qf-tit b{font-size:18px}.qf-tit span{display:none}.qf-acc .qf-b{padding:7px 14px;min-height:36px}.qf-info{order:3;flex-basis:100%;min-width:0;font-size:11.5px;line-height:1.35}' +
    '.qf-cuerpo{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto}.qf-lienzo{min-height:0}.qf-area{padding:8px}.qf-panel{border-left:0;border-top:1px solid #2c2923;max-height:41vh;padding:0 14px 14px}' +
    '.qf-vista{padding:6px 10px;gap:6px 8px}.qf-vista>span{display:none}.qf-fondos{flex:1 1 100%;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;padding:2px 0}.qf-fondos::-webkit-scrollbar{display:none}.qf-fondos button{flex:none;width:28px;height:28px}.qf-zoom{margin-left:auto}#qfAntes{padding:7px 12px;min-height:34px}}'
  ].join('\n');
  document.head.appendChild(st);
})();

var YuzuQF = (function () {
  'use strict';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function num(v, a, b, def) { v = +v; return isFinite(v) ? clamp(v, a, b) : def; }
  function r5(v) { return Math.round(v * 1e5) / 1e5; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- Receta ----------
  // Una receta nueva; si viene otra (negro, blanco…), se aprovecha su tolerancia y su color.
  function nuevo(base) {
    var q = { modo: 'fondo', tol: 40, color: null, huecos: 'no', islas: [], trazos: [], borde: 0, limpio: true };
    if (base && typeof base === 'object') {
      if (base.modo === 'fondo') return limpiar(base);
      if (+base.tol > 0) q.tol = num(base.tol, 2, 160, 40);
      if (base.modo === 'negro') q.color = [0, 0, 0]; else if (base.modo === 'blanco') q.color = [255, 255, 255];
    }
    return q;
  }
  // Deja la receta en límites seguros (puede venir de otro lado, por ejemplo de Somnia)
  function limpiar(q) {
    q = q || {};
    var c = Array.isArray(q.color) && q.color.length >= 3 ? q.color.slice(0, 3).map(function (v) { return Math.round(num(v, 0, 255, 0)); }) : null;
    var islas = (Array.isArray(q.islas) ? q.islas : []).filter(function (s) { return Array.isArray(s) && s.length >= 3; }).slice(0, 600)
      .map(function (s) { return [r5(num(s[0], 0, 1, 0)), r5(num(s[1], 0, 1, 0)), s[2] ? 1 : 0]; });
    var trazos = (Array.isArray(q.trazos) ? q.trazos : []).filter(function (t) { return t && Array.isArray(t.p) && t.p.length; }).slice(0, 300).map(function (t) {
      return { m: t.m === 'r' ? 'r' : 'b', r: num(t.r, 0.0005, 0.25, 0.02), p: t.p.slice(0, 3000).filter(function (pt) { return Array.isArray(pt) && pt.length >= 2; }).map(function (pt) { return [r5(num(pt[0], -0.1, 1.1, 0)), r5(num(pt[1], -0.1, 1.1, 0))]; }) };
    }).filter(function (t) { return t.p.length; });
    return { modo: 'fondo', tol: num(q.tol, 2, 160, 40), color: c, huecos: q.huecos === 'si' ? 'si' : 'no', islas: islas, trazos: trazos, borde: Math.round(num(q.borde, 0, 3, 0)), limpio: q.limpio !== false };
  }
  function cambiosAMano(q) { return !!(q && ((q.islas && q.islas.length) || (q.trazos && q.trazos.length) || q.color || q.borde)); }
  function resumen(q) {
    if (!q) return '';
    var a = [];
    if (q.huecos === 'si') a.push('con huecos');
    if (q.islas && q.islas.length) a.push('huecos elegidos a mano');
    if (q.trazos && q.trazos.length) a.push(q.trazos.length + (q.trazos.length === 1 ? ' trazo' : ' trazos'));
    if (q.color) a.push('fondo elegido');
    if (q.borde) a.push('borde −' + q.borde);
    return a.join(' · ');
  }

  // ---------- 1. Color del fondo: el que más se repite en el borde de la imagen ----------
  function detectarFondo(d, W, H) {
    var hist = new Uint32Array(4096), sr = new Float64Array(4096), sg = new Float64Array(4096), sb = new Float64Array(4096), n = 0, op = 0;
    var paso = Math.max(1, Math.round(Math.max(W, H) / 500));
    function mira(x, y) {
      var i = (y * W + x) * 4; n++;
      if (d[i + 3] < 200) return; op++;
      var k = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4);
      hist[k]++; sr[k] += d[i]; sg[k] += d[i + 1]; sb[k] += d[i + 2];
    }
    var x, y;
    for (x = 0; x < W; x += paso) { mira(x, 0); mira(x, H - 1); if (H > 3) { mira(x, 1); mira(x, H - 2); } }
    for (y = 0; y < H; y += paso) { mira(0, y); mira(W - 1, y); if (W > 3) { mira(1, y); mira(W - 2, y); } }
    if (!n || op / n < 0.5) return null;   // el borde ya es transparente: no hay fondo que quitar
    var best = 0, k;
    for (k = 1; k < 4096; k++) if (hist[k] > hist[best]) best = k;
    // Se suman los casilleros vecinos para no partir un color que cae justo en el límite
    var R = best >> 8, G = (best >> 4) & 15, Bq = best & 15, cnt = 0, ar = 0, ag = 0, ab = 0;
    for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) for (var c = -1; c <= 1; c++) {
      var r2 = R + a, g2 = G + b, b2 = Bq + c; if (r2 < 0 || g2 < 0 || b2 < 0 || r2 > 15 || g2 > 15 || b2 > 15) continue;
      var kk = (r2 << 8) | (g2 << 4) | b2; cnt += hist[kk]; ar += sr[kk]; ag += sg[kk]; ab += sb[kk];
    }
    return { c: [Math.round(ar / cnt), Math.round(ag / cnt), Math.round(ab / cnt)], cobertura: cnt / op };
  }

  // ---------- 2. Análisis: qué se parece al fondo y cómo está conectado ----------
  // dist = distancia de color al fondo (0-255; transparente = 0). Las zonas parecidas se agrupan (4 vecinos):
  // las que tocan el borde de la imagen son el fondo; las demás son «huecos encerrados».
  function analizar(d, W, H, q) {
    var det = q.color ? { c: q.color.slice(0, 3), cobertura: 1 } : detectarFondo(d, W, H);
    var A = { W: W, H: H, sinFondo: !det };
    if (!det) return A;
    var B = det.c, n = W * H, t0 = q.tol, t1 = q.tol * 1.6 + 4;
    var dist = new Uint8Array(n), i, p, dr, dg, db, v;
    for (p = 0, i = 0; p < n; p++, i += 4) {
      if (d[i + 3] <= 8) { dist[p] = 0; continue; }
      dr = d[i] - B[0]; dg = d[i + 1] - B[1]; db = d[i + 2] - B[2];
      v = Math.sqrt((dr * dr + dg * dg + db * db) / 3); dist[p] = v > 255 ? 255 : v;
    }
    // Se avanza solo por lo que es del color del fondo (dist ≤ t0); lo «casi fondo» (t0 < dist < t1) que toca
    // ese grupo se le pega como primera fila del borde, pero no sigue avanzando: así una zona clara del diseño
    // que toca el fondo no se pierde entera.
    var lab = new Int32Array(n), pila = new Int32Array(n), comps = [null], id = 0;
    function pegar(c2, k) { if (lab[c2]) return 0; if (dist[c2] <= t0) { lab[c2] = k; return 2; } if (dist[c2] < t1) { lab[c2] = k; return 1; } return 0; }
    for (p = 0; p < n; p++) {
      if (lab[p] || dist[p] > t0) continue;
      id++;
      var area = 0, borde = false, x0 = W, y0 = H, x1 = -1, y1 = -1, top = 0, c, x, y, r;
      lab[p] = id; pila[top++] = p;
      while (top) {
        c = pila[--top]; x = c % W; y = (c - x) / W; area++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        if (x === 0 || y === 0 || x === W - 1 || y === H - 1) borde = true;
        if (dist[c] > t0) continue;   // fila pegada: no avanza
        if (x > 0 && (r = pegar(c - 1, id))) pila[top++] = c - 1;
        if (x < W - 1 && (r = pegar(c + 1, id))) pila[top++] = c + 1;
        if (y > 0 && (r = pegar(c - W, id))) pila[top++] = c - W;
        if (y < H - 1 && (r = pegar(c + W, id))) pila[top++] = c + W;
      }
      comps.push({ area: area, borde: borde, x0: x0, y0: y0, x1: x1, y1: y1 });
    }
    A.B = B; A.t0 = t0; A.t1 = t1; A.dist = dist; A.lab = lab; A.comps = comps; A.pila = pila; A.cobertura = det.cobertura;
    A.minIsla = Math.max(4, Math.round(n * 0.000006));   // más chico que esto es un brillo o ruido: no se ofrece
    return A;
  }
  function esIsla(A, k) { var c = A.comps[k]; return !!c && !c.borde && c.area >= A.minIsla; }
  // El hueco que está en (x, y) relativos; si cae justo en un borde, se busca alrededor
  function compEn(A, x, y) {
    var W = A.W, H = A.H, px = clamp(Math.floor(x * W), 0, W - 1), py = clamp(Math.floor(y * H), 0, H - 1);
    var rmax = Math.max(2, Math.round(Math.max(W, H) / 700)), r, dx, dy, xx, yy, k;
    for (r = 0; r <= rmax; r++) for (dy = -r; dy <= r; dy++) for (dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      xx = px + dx; yy = py + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
      k = A.lab[yy * W + xx]; if (k && !A.comps[k].borde) return k;
    }
    return 0;
  }
  // Qué grupos se quitan: el fondo siempre; los huecos, según la regla y lo que elegiste a mano
  function decidir(A, q) {
    var C = A.comps, quitar = new Uint8Array(C.length), k;
    for (k = 1; k < C.length; k++) quitar[k] = C[k].borde ? 1 : (q.huecos === 'si' && C[k].area >= A.minIsla) ? 1 : 0;
    (q.islas || []).forEach(function (s) { var c = compEn(A, s[0], s[1]); if (c) quitar[c] = s[2] ? 1 : 0; });
    return quitar;
  }
  // Puntos bien adentro de un hueco (para reconocerlo igual en otra resolución)
  function semillas(A, k) {
    var c = A.comps[k], W = A.W, lab = A.lab, w = c.x1 - c.x0 + 1, h = c.y1 - c.y0 + 1, dt = new Uint16Array(w * h), x, y, p, v;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) dt[y * w + x] = lab[(c.y0 + y) * W + c.x0 + x] === k ? 60000 : 0;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) { p = y * w + x; if (!dt[p]) continue; v = dt[p];
      if (x > 0) v = Math.min(v, dt[p - 1] + 3); else v = Math.min(v, 3); if (y > 0) v = Math.min(v, dt[p - w] + 3); else v = Math.min(v, 3);
      if (x > 0 && y > 0) v = Math.min(v, dt[p - w - 1] + 4); if (x < w - 1 && y > 0) v = Math.min(v, dt[p - w + 1] + 4); dt[p] = v; }
    for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) { p = y * w + x; if (!dt[p]) continue; v = dt[p];
      if (x < w - 1) v = Math.min(v, dt[p + 1] + 3); else v = Math.min(v, 3); if (y < h - 1) v = Math.min(v, dt[p + w] + 3); else v = Math.min(v, 3);
      if (x < w - 1 && y < h - 1) v = Math.min(v, dt[p + w + 1] + 4); if (x > 0 && y < h - 1) v = Math.min(v, dt[p + w - 1] + 4); dt[p] = v; }
    // El punto más adentro de todo el hueco y el más adentro de cada cuarto
    var mejores = [[-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0]], mx = w / 2, my = h / 2;
    for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
      v = dt[y * w + x]; if (!v) continue;
      if (v > mejores[0][0]) mejores[0] = [v, x, y];
      var cu = 1 + (x >= mx ? 1 : 0) + (y >= my ? 2 : 0);
      if (v > mejores[cu][0]) mejores[cu] = [v, x, y];
    }
    var out = [], vistos = {};
    mejores.forEach(function (m, j) {
      if (m[0] < 0 || (j && m[0] < 6)) return;
      var key = m[1] + ',' + m[2]; if (vistos[key]) return; vistos[key] = 1;
      out.push([r5((c.x0 + m[1] + 0.5) / A.W), r5((c.y0 + m[2] + 0.5) / A.H)]);
    });
    return out;
  }

  // ---------- 3. Quitar y limpiar el borde ----------
  // src = original (no cambia), dst = resultado
  function componer(src, dst, A, quitar, q) {
    var W = A.W, H = A.H, n = W * H, lab = A.lab, dist = A.dist, t0 = A.t0, t1 = A.t1, p, i;
    var fuera = new Uint8Array(n);
    for (p = 0; p < n; p++) if (lab[p] && quitar[lab[p]]) fuera[p] = 1;
    // «Comer borde»: lo que queda a menos de k píxeles de lo quitado, también se va
    var k = Math.round((q.borde || 0) * Math.max(W, H) / 1000);
    if (k > 0) comerBorde(fuera, W, H, k, A.pila);
    dst.set(src);
    var limpio = q.limpio !== false;
    for (p = 0, i = 3; p < n; p++, i += 4) {
      if (!fuera[p]) continue;
      // Sin limpieza de halo, el borde se desvanece según la tolerancia (como antes); con limpieza, lo decide la franja del borde
      dst[i] = (!limpio && fuera[p] === 1 && dist[p] > t0) ? Math.round(src[i] * (dist[p] >= t1 ? 1 : (dist[p] - t0) / (t1 - t0))) : 0;
    }
    if (limpio) limpiarBorde(src, dst, A, fuera);
  }
  function comerBorde(fuera, W, H, k, cola) {
    var n = W * H, nivel = new Uint8Array(n), fin = 0, ini = 0, p, x, y;
    for (p = 0; p < n; p++) {
      if (fuera[p]) continue; x = p % W; y = (p - x) / W;
      if ((x > 0 && fuera[p - 1]) || (x < W - 1 && fuera[p + 1]) || (y > 0 && fuera[p - W]) || (y < H - 1 && fuera[p + W])) { nivel[p] = 1; cola[fin++] = p; }
    }
    while (ini < fin) {
      p = cola[ini++]; fuera[p] = 2; if (nivel[p] >= k) continue; x = p % W;
      if (x > 0 && !fuera[p - 1] && !nivel[p - 1]) { nivel[p - 1] = nivel[p] + 1; cola[fin++] = p - 1; }
      if (x < W - 1 && !fuera[p + 1] && !nivel[p + 1]) { nivel[p + 1] = nivel[p] + 1; cola[fin++] = p + 1; }
      if (p >= W && !fuera[p - W] && !nivel[p - W]) { nivel[p - W] = nivel[p] + 1; cola[fin++] = p - W; }
      if (p < n - W && !fuera[p + W] && !nivel[p + W]) { nivel[p + W] = nivel[p] + 1; cola[fin++] = p + W; }
    }
  }
  // Franja del borde: cada píxel se ve como mezcla del color del diseño (F, el más distinto del fondo que tiene cerca)
  // y del fondo (B). Se calcula cuánto tiene de cada uno (alfa) y se le saca el fondo al color: adiós halo.
  function limpiarBorde(src, dst, A, fuera) {
    var W = A.W, H = A.H, n = W * H, B = A.B, dist = A.dist, t0 = A.t0, t1 = A.t1;
    var R = 2 + Math.round(Math.max(W, H) / 1500), Rw = R + 2, cola = A.pila, bd = new Uint8Array(n), fin = 0, ini = 0, p, x, y, f;
    bd.fill(255);
    for (p = 0; p < n; p++) {
      f = fuera[p] ? 1 : 0; x = p % W; y = (p - x) / W;
      if ((x > 0 && (fuera[p - 1] ? 1 : 0) !== f) || (x < W - 1 && (fuera[p + 1] ? 1 : 0) !== f) || (y > 0 && (fuera[p - W] ? 1 : 0) !== f) || (y < H - 1 && (fuera[p + W] ? 1 : 0) !== f)) { bd[p] = 1; cola[fin++] = p; }
    }
    while (ini < fin) {
      p = cola[ini++]; var nv = bd[p] + 1; if (nv > R) continue;
      f = fuera[p] ? 1 : 0; x = p % W;
      if (x > 0 && bd[p - 1] === 255 && (fuera[p - 1] ? 1 : 0) === f) { bd[p - 1] = nv; cola[fin++] = p - 1; }
      if (x < W - 1 && bd[p + 1] === 255 && (fuera[p + 1] ? 1 : 0) === f) { bd[p + 1] = nv; cola[fin++] = p + 1; }
      if (p >= W && bd[p - W] === 255 && (fuera[p - W] ? 1 : 0) === f) { bd[p - W] = nv; cola[fin++] = p - W; }
      if (p < n - W && bd[p + W] === 255 && (fuera[p + W] ? 1 : 0) === f) { bd[p + W] = nv; cola[fin++] = p + W; }
    }
    var B0 = B[0], B1 = B[1], B2 = B[2];
    for (var j = 0; j < fin; j++) {
      p = cola[j]; var i = p * 4, a0 = src[i + 3], esFuera = fuera[p];
      if (a0 <= 8 || esFuera === 2) continue;
      if (esFuera && dist[p] <= t0 * 0.5) continue;   // fondo puro: ya quedó transparente
      x = p % W; y = (p - x) / W;
      // F: lo más distinto del fondo que hay cerca (prefiere lo más cercano)
      var xa = x - Rw < 0 ? 0 : x - Rw, xb = x + Rw >= W ? W - 1 : x + Rw, ya = y - Rw < 0 ? 0 : y - Rw, yb = y + Rw >= H ? H - 1 : y + Rw, xx, yy, q2, s, mejor = -1e9;
      for (yy = ya; yy <= yb; yy++) for (xx = xa; xx <= xb; xx++) {
        q2 = yy * W + xx; if (fuera[q2] || src[q2 * 4 + 3] < 200) continue;
        s = dist[q2] - 3 * Math.max(xx > x ? xx - x : x - xx, yy > y ? yy - y : y - yy);
        if (s > mejor) mejor = s;
      }
      if (mejor < t1 * 0.75) { if (esFuera) dst[i + 3] = rampa(dist[p], a0, t0, t1); continue; }
      var Fr = 0, Fg = 0, Fb = 0, cn = 0;
      for (yy = ya; yy <= yb; yy++) for (xx = xa; xx <= xb; xx++) {
        q2 = yy * W + xx; if (fuera[q2] || src[q2 * 4 + 3] < 200) continue;
        s = dist[q2] - 3 * Math.max(xx > x ? xx - x : x - xx, yy > y ? yy - y : y - yy);
        if (s >= mejor - 10) { var k4 = q2 * 4; Fr += src[k4]; Fg += src[k4 + 1]; Fb += src[k4 + 2]; cn++; }
      }
      Fr /= cn; Fg /= cn; Fb /= cn;
      var vr = Fr - B0, vg = Fg - B1, vb = Fb - B2, L2 = vr * vr + vg * vg + vb * vb;
      if (L2 < 1600) { if (esFuera) dst[i + 3] = rampa(dist[p], a0, t0, t1); continue; }   // diseño casi del color del fondo: no se puede separar
      var cr = src[i] - B0, cg = src[i + 1] - B1, cb = src[i + 2] - B2, a = (cr * vr + cg * vg + cb * vb) / L2;
      a = a < 0 ? 0 : a > 1 ? 1 : a;
      var er = cr - a * vr, eg = cg - a * vg, eb = cb - a * vb, lim = Math.max(34, 0.32 * Math.sqrt(L2));
      if (er * er + eg * eg + eb * eb > lim * lim) { if (esFuera) dst[i + 3] = rampa(dist[p], a0, t0, t1); continue; }   // no es mezcla de diseño y fondo
      if (!esFuera && a > 0.94) continue;   // diseño sólido
      var al = Math.round(a0 * a);
      dst[i + 3] = esFuera ? al : Math.min(dst[i + 3], al);
      if (a >= 0.4) { dst[i] = B0 + cr / a; dst[i + 1] = B1 + cg / a; dst[i + 2] = B2 + cb / a; }   // Uint8Clamped recorta solo
      else { dst[i] = Fr; dst[i + 1] = Fg; dst[i + 2] = Fb; }
    }
  }
  function rampa(dv, a0, t0, t1) { return dv <= t0 ? 0 : dv >= t1 ? a0 : Math.round(a0 * (dv - t0) / (t1 - t0)); }

  // ---------- 4. Pincel ----------
  var CV_T = null;
  function aplicarTrazos(dst, src, W, H, trazos) {
    var L = Math.max(W, H);
    if (!CV_T) CV_T = document.createElement('canvas');
    trazos.forEach(function (t) {
      var r = Math.max(0.6, t.r * L), pts = t.p, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      pts.forEach(function (pt) { var X = pt[0] * W, Y = pt[1] * H; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; });
      x0 = Math.max(0, Math.floor(x0 - r - 2)); y0 = Math.max(0, Math.floor(y0 - r - 2)); x1 = Math.min(W, Math.ceil(x1 + r + 2)); y1 = Math.min(H, Math.ceil(y1 + r + 2));
      var w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
      CV_T.width = w; CV_T.height = h;
      var g = CV_T.getContext('2d', { willReadFrequently: true });
      g.clearRect(0, 0, w, h); g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#000'; g.fillStyle = '#000'; g.lineWidth = r * 2;
      g.beginPath();
      pts.forEach(function (pt, k) { var X = pt[0] * W - x0, Y = pt[1] * H - y0; if (k) g.lineTo(X, Y); else g.moveTo(X, Y); });
      if (pts.length > 1) g.stroke();
      [pts[0], pts[pts.length - 1]].forEach(function (pt) { g.beginPath(); g.arc(pt[0] * W - x0, pt[1] * H - y0, r, 0, Math.PI * 2); g.fill(); });
      var m = g.getImageData(0, 0, w, h).data, xx, yy, cov, pi, k2;
      for (yy = 0; yy < h; yy++) for (xx = 0; xx < w; xx++) {
        cov = m[(yy * w + xx) * 4 + 3]; if (!cov) continue; cov /= 255;
        pi = ((y0 + yy) * W + x0 + xx) * 4;
        if (t.m === 'b') dst[pi + 3] = Math.round(dst[pi + 3] * (1 - cov));
        else for (k2 = 0; k2 < 4; k2++) dst[pi + k2] = Math.round(dst[pi + k2] + (src[pi + k2] - dst[pi + k2]) * cov);
      }
    });
  }

  // ---------- 5. Aplicar una receta (lo usa quitarColor del admin, a cualquier tamaño) ----------
  function aplicar(d, W, H, qIn) {
    var q = limpiar(qIn), src = new Uint8ClampedArray(d), A = analizar(src, W, H, q), info = { sinFondo: !!A.sinFondo, huecos: 0, quitados: 0, fondo: A.B || null };
    if (!A.sinFondo) {
      var quitar = decidir(A, q);
      for (var k = 1; k < A.comps.length; k++) if (esIsla(A, k)) { info.huecos++; if (quitar[k]) info.quitados++; }
      componer(src, d, A, quitar, q);
    }
    if (q.trazos.length) aplicarTrazos(d, src, W, H, q.trazos);
    return info;
  }

  // ---------- 6. Editor ----------
  var ABIERTO = null;
  function cargarFuente(x) {
    if (typeof cargarOriginalVarita === 'function') return cargarOriginalVarita(x);   // estudio.js: PNG, PDF, lienzo o dirección
    if (x instanceof HTMLCanvasElement) return Promise.resolve(x);
    return new Promise(function (ok, mal) {
      var u = typeof x === 'string' ? x : URL.createObjectURL(x), im = new Image();
      im.onload = function () { ok(im); }; im.onerror = function () { mal(new Error('No pude leer la imagen.')); }; im.src = u;
    });
  }
  function hex(c) { return '#' + c.map(function (v) { return (v < 16 ? '0' : '') + v.toString(16); }).join('').toUpperCase(); }
  function luz(c) { return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }

  function abrir(fuente, qIni, alAplicar, op) {
    if (ABIERTO) return;
    ABIERTO = { cargando: true }; op = op || {};
    cargarFuente(fuente).then(function (img) { montar(img, qIni, alAplicar, op); })
      .catch(function (e) { ABIERTO = null; alert('No pude abrir el quitafondo: ' + e.message); });
  }

  function montar(img, qIni, alAplicar, op) {
    var SW = img.naturalWidth || img.width, SH = img.naturalHeight || img.height;
    var LADO = window.innerWidth < 700 ? 1200 : 1600, e0 = Math.min(1, LADO / Math.max(SW, SH)), W = Math.max(1, Math.round(SW * e0)), H = Math.max(1, Math.round(SH * e0));
    var oc = document.createElement('canvas'); oc.width = W; oc.height = H;
    var octx = oc.getContext('2d', { willReadFrequently: true }); octx.imageSmoothingQuality = 'high'; octx.drawImage(img, 0, 0, W, H);
    var od = octx.getImageData(0, 0, W, H), out = octx.createImageData(W, H), base = null;
    var V = ABIERTO = { q: nuevo(qIni), A: null, quitar: null, modo: 'huecos', pincel: 0.02, fondo: 'cuadros', zoom: 1, verH: true, hist: [], redo: [], trazo: null, raf: 0 };

    var TELAS = (op.telas || ['Negro', 'Blanco', 'Crema', 'Café', 'Gris grafito', 'Azul marino', 'Verde musgo', 'Rojo']).filter(function (t) { return op.hex ? op.hex[t] : true; });
    var HEXT = op.hex || { 'Negro': '#1a1a1a', 'Blanco': '#f2f0eb', 'Crema': '#c6a88d', 'Café': '#6b4a35', 'Gris grafito': '#4a4a4a', 'Azul marino': '#1f2f4f', 'Verde musgo': '#55634a', 'Rojo': '#c62828' };
    var el = document.createElement('div'); el.className = 'qf-fondo'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Quitar fondo');
    el.innerHTML = '<div class="qf-caja">' +
      '<div class="qf-cab"><div class="qf-tit"><b>Quitar fondo</b><span id="qfNombre"></span></div><div class="qf-info" id="qfInfo" role="status"></div>' +
      '<div class="qf-acc"><button type="button" class="qf-b" id="qfCancel">Cancelar</button><button type="button" class="qf-b qf-pri" id="qfOk">Aplicar</button></div></div>' +
      '<div class="qf-cuerpo"><div class="qf-lienzo"><div class="qf-area" id="qfArea"><div class="qf-capas" id="qfCapas"><canvas id="qfCv" role="img" aria-label="Diseño con el fondo quitado"></canvas><canvas id="qfOv" aria-hidden="true"></canvas><div class="qf-cur" id="qfCur"></div></div></div>' +
      '<div class="qf-vista"><span>Ver sobre</span><div class="qf-fondos" id="qfFondos" role="group" aria-label="Ver sobre cuadros o sobre el color de la camiseta">' +
      '<button type="button" class="qf-cuadros" data-qf-fondo="cuadros" title="Cuadros (transparente)" aria-label="Cuadros"></button>' +
      TELAS.map(function (t) { return '<button type="button" data-qf-fondo="' + esc(t) + '" title="Camiseta ' + esc(t) + '" aria-label="Camiseta ' + esc(t) + '" style="background:' + String(HEXT[t] || '#888').replace(/[^#0-9a-fA-F]/g, '') + '"></button>'; }).join('') +
      '</div><button type="button" class="qf-b" id="qfAntes" title="Mantené apretado para ver el original">Ver original</button>' +
      '<div class="qf-zoom"><button type="button" id="qfZm" aria-label="Alejar">−</button><b id="qfZv"></b><button type="button" id="qfZp" aria-label="Acercar">+</button><button type="button" class="qf-aj" id="qfAj">Ajustar</button></div></div></div>' +
      '<div class="qf-panel">' +
      '<div class="qf-sec"><h4>1 · Fondo</h4><div class="qf-fila"><i class="qf-sw" id="qfSw"></i><span class="qf-hex" id="qfHex">—</span><button type="button" id="qfGotero" title="Tocá el fondo en la imagen">Cuentagotas</button><button type="button" id="qfAuto">Automático</button></div>' +
      '<label class="qf-r">Tolerancia <b id="qfTolV"></b><input type="range" id="qfTol" min="4" max="120" step="1"></label>' +
      '<p class="qf-ayuda">Subila si queda fondo; bajala si se come partes claras del diseño.</p></div>' +
      '<div class="qf-sec"><h4>2 · Huecos encerrados <span id="qfNH"></span></h4>' +
      '<p class="qf-ayuda">Zonas del color del fondo rodeadas por el diseño, como el blanco entre un brazo y el cuerpo. <b>Tocá un hueco para quitarlo</b>; tocalo otra vez para devolverlo. Los blancos del diseño (ojos, piel, letras) se quedan si no los tocás.</p>' +
      '<div class="qf-ley"><span><i class="k"></i>Se queda</span><span><i class="q"></i>Se quita</span></div>' +
      '<div class="qf-btns"><button type="button" id="qfTodos">Quitar todos</button><button type="button" id="qfNinguno">Conservar todos</button></div>' +
      '<label class="qf-chk"><input type="checkbox" id="qfVerH" checked><span>Marcar los huecos en la imagen</span></label></div>' +
      '<div class="qf-sec"><h4>3 · Pincel</h4><div class="qf-modos" role="group" aria-label="Qué hace el toque"><button type="button" data-qf-modo="huecos" class="on">Huecos</button><button type="button" data-qf-modo="b">Borrar</button><button type="button" data-qf-modo="r">Recuperar</button></div>' +
      '<label class="qf-r">Tamaño <b id="qfPV"></b><input type="range" id="qfP" min="2" max="120" step="1"></label>' +
      '<p class="qf-ayuda"><b>Borrar</b> quita lo que pintás; <b>Recuperar</b> devuelve el diseño original. Teclas [ y ] para el tamaño.</p></div>' +
      '<div class="qf-sec"><h4>4 · Bordes</h4><label class="qf-chk"><input type="checkbox" id="qfLimpio"><span>Limpiar el halo del borde (recomendado)</span></label>' +
      '<label class="qf-r">Comer borde <b id="qfBV"></b><input type="range" id="qfBorde" min="0" max="3" step="1"></label>' +
      '<p class="qf-ayuda">Mirá el borde sobre una camiseta negra y una blanca. Si todavía queda una línea, subí «Comer borde» a 1.</p></div>' +
      '<div class="qf-btns"><button type="button" id="qfUndo">↶ Deshacer</button><button type="button" id="qfRedo">↷ Rehacer</button></div>' +
      '</div></div></div>';
    document.body.appendChild(el);
    var $q = function (id) { return el.querySelector('#' + id); };
    var cv = $q('qfCv'), ov = $q('qfOv'), ctx = cv.getContext('2d'), octxOv = ov.getContext('2d'), capas = $q('qfCapas'), area = $q('qfArea'), cur = $q('qfCur');
    cv.width = ov.width = W; cv.height = ov.height = H;
    $q('qfNombre').textContent = op.nombre || '';

    function snap() { V.hist.push(JSON.stringify(V.q)); if (V.hist.length > 80) V.hist.shift(); V.redo = []; }
    function analizarYa() { V.A = analizar(od.data, W, H, V.q); }
    function recomponer() {
      var A = V.A;
      if (A.sinFondo) out.data.set(od.data);
      else { V.quitar = decidir(A, V.q); componer(od.data, out.data, A, V.quitar, V.q); }
      if (V.q.trazos.length) aplicarTrazos(out.data, od.data, W, H, V.q.trazos);
      ctx.putImageData(out, 0, 0); pintarHuecos(); contar();
    }
    function todo() { analizarYa(); recomponer(); }
    // Huecos marcados: rayado lima = se queda; borde rosa punteado = se quita
    function pintarHuecos() {
      var A = V.A; octxOv.clearRect(0, 0, W, H);
      if (!V.verH || A.sinFondo) return;
      var im = octxOv.createImageData(W, H), o = im.data, lab = A.lab, k, c, x, y, p, i, qt, borde;
      for (k = 1; k < A.comps.length; k++) {
        if (!esIsla(A, k)) continue;
        c = A.comps[k]; qt = V.quitar[k];
        for (y = c.y0; y <= c.y1; y++) for (x = c.x0; x <= c.x1; x++) {
          p = y * W + x; if (lab[p] !== k) continue; i = p * 4;
          borde = x === 0 || y === 0 || x === W - 1 || y === H - 1 || lab[p - 1] !== k || lab[p + 1] !== k || lab[p - W] !== k || lab[p + W] !== k;
          if (qt) { if (borde && ((x + y) >> 2) & 1) { o[i] = 255; o[i + 1] = 79; o[i + 2] = 163; o[i + 3] = 255; } }
          else if (borde) { o[i] = 195; o[i + 1] = 214; o[i + 2] = 60; o[i + 3] = 255; }
          else if (((x + y) & 7) < 2) { o[i] = 195; o[i + 1] = 214; o[i + 2] = 60; o[i + 3] = 170; }
          else { o[i] = 195; o[i + 1] = 214; o[i + 2] = 60; o[i + 3] = 26; }
        }
      }
      octxOv.putImageData(im, 0, 0);
    }
    function contar() {
      var A = V.A, n = 0, qn = 0;
      if (!A.sinFondo) for (var k = 1; k < A.comps.length; k++) if (esIsla(A, k)) { n++; if (V.quitar[k]) qn++; }
      $q('qfNH').textContent = A.sinFondo ? '' : n ? qn + ' de ' + n + ' quitados' : 'ninguno';
      $q('qfTodos').disabled = $q('qfNinguno').disabled = !n;
      var t = '';
      if (A.sinFondo) t = 'El borde de la imagen ya es transparente: no hay fondo que quitar. Podés usar el pincel.';
      else {
        t = 'Fondo ' + hex(A.B) + (V.q.color ? ' (elegido)' : ' (detectado en el borde)') + ' · ' + (n ? n + (n === 1 ? ' hueco encerrado' : ' huecos encerrados') + ', ' + qn + ' quitado' + (qn === 1 ? '' : 's') : 'sin huecos encerrados');
        if (!V.q.color && A.cobertura < 0.45) t += ' · <em>El borde tiene varios colores: elegí el fondo con el cuentagotas.</em>';
      }
      if (V.q.trazos.length) t += ' · ' + V.q.trazos.length + (V.q.trazos.length === 1 ? ' trazo' : ' trazos');
      $q('qfInfo').innerHTML = t;   // solo números y textos fijos
      $q('qfSw').style.background = A.sinFondo ? 'transparent' : hex(A.B);
      $q('qfHex').textContent = A.sinFondo ? 'transparente' : hex(A.B);
      $q('qfUndo').disabled = !V.hist.length; $q('qfRedo').disabled = !V.redo.length;
      $q('qfGotero').classList.toggle('on', V.modo === 'gotero'); $q('qfAuto').classList.toggle('on', !V.q.color);
    }
    function controles() {
      $q('qfTol').value = V.q.tol; $q('qfTolV').textContent = V.q.tol;
      $q('qfBorde').value = V.q.borde; $q('qfBV').textContent = V.q.borde;
      $q('qfLimpio').checked = V.q.limpio !== false;
      var pp = Math.round(V.pincel * Math.max(W, H)); $q('qfP').value = pp; $q('qfPV').textContent = pp;
    }
    function ponerFondo(f) {
      V.fondo = f;
      cv.style.background = f === 'cuadros' ? '' : (HEXT[f] || '#888');
      cv.classList.toggle('qf-cuadros', f === 'cuadros');
      Array.prototype.forEach.call(el.querySelectorAll('[data-qf-fondo]'), function (b) { b.classList.toggle('on', b.getAttribute('data-qf-fondo') === f); });
    }
    function aplicarZoom() {
      var w = Math.round(W * V.zoom) + 'px', h = Math.round(H * V.zoom) + 'px';
      cv.style.width = ov.style.width = w; cv.style.height = ov.style.height = h;
      cv.style.imageRendering = V.zoom >= 2 ? 'pixelated' : 'auto';
      $q('qfZv').textContent = Math.round(V.zoom * 100) + '%';
      ponerCursor();
    }
    function ajustar() {
      var r = area.getBoundingClientRect();
      V.zoom = Math.max(0.05, Math.min(2, (r.width - 30) / W, (r.height - 30) / H)); aplicarZoom();
    }
    function ponerModo(m) {
      V.modo = m;
      Array.prototype.forEach.call(el.querySelectorAll('[data-qf-modo]'), function (b) { b.classList.toggle('on', b.getAttribute('data-qf-modo') === m); });
      capas.classList.toggle('pinta', m === 'b' || m === 'r');
      cv.style.cursor = m === 'b' || m === 'r' ? 'none' : m === 'gotero' ? 'crosshair' : 'pointer';
      if (!(m === 'b' || m === 'r')) cur.style.display = 'none';
      contar();
    }
    function ponerCursor(ev) {
      var r = V.pincel * Math.max(W, H) * V.zoom * 2;
      cur.style.width = cur.style.height = Math.max(4, r) + 'px';
      if (ev) { var b = capas.getBoundingClientRect(); cur.style.left = (ev.clientX - b.left) + 'px'; cur.style.top = (ev.clientY - b.top) + 'px'; }
    }
    function punto(ev) {
      var r = cv.getBoundingClientRect();
      return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height];
    }

    // Tocar un hueco: lo quita o lo devuelve
    function tocarHueco(pt) {
      var A = V.A; if (A.sinFondo) return;
      var k = compEn(A, pt[0], pt[1]);
      if (!k || !esIsla(A, k)) { $q('qfInfo').textContent = 'Ahí no hay un hueco encerrado. Para quitar algo a mano usá Borrar.'; return; }
      snap();
      var nuevoValor = V.quitar[k] ? 0 : 1, porDefecto = V.q.huecos === 'si' ? 1 : 0;
      V.q.islas = V.q.islas.filter(function (s) { return compEn(A, s[0], s[1]) !== k; });
      if (nuevoValor !== porDefecto) semillas(A, k).forEach(function (s) { V.q.islas.push([s[0], s[1], nuevoValor]); });
      recomponer();
    }
    function gotero(pt) {
      var x = clamp(Math.floor(pt[0] * W), 0, W - 1), y = clamp(Math.floor(pt[1] * H), 0, H - 1), i = (y * W + x) * 4, s = od.data;
      if (s[i + 3] <= 8) { $q('qfInfo').textContent = 'Ahí ya es transparente: tocá el fondo.'; return; }
      snap(); V.q.color = [s[i], s[i + 1], s[i + 2]]; V.q.islas = []; ponerModo(V.anterior || 'huecos'); todo();
    }
    // Pincel: se pinta en vivo sobre una copia y al soltar queda en la receta
    function bboxTrazo(t) {
      var L = Math.max(W, H), r = t.r * L + 3, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      t.p.forEach(function (pt) { var X = pt[0] * W, Y = pt[1] * H; if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; });
      x0 = clamp(Math.floor(x0 - r), 0, W); y0 = clamp(Math.floor(y0 - r), 0, H); x1 = clamp(Math.ceil(x1 + r), 0, W); y1 = clamp(Math.ceil(y1 + r), 0, H);
      return [x0, y0, x1 - x0, y1 - y0];
    }
    function pintarParcial() {
      V.raf = 0; var t = V.trazo; if (!t) return;
      var bb = bboxTrazo(t); if (bb[2] <= 0 || bb[3] <= 0) return;
      var o = out.data, b = base, y, a, z;
      for (y = bb[1]; y < bb[1] + bb[3]; y++) { a = (y * W + bb[0]) * 4; z = a + bb[2] * 4; o.set(b.subarray(a, z), a); }
      aplicarTrazos(o, od.data, W, H, [t]);
      ctx.putImageData(out, 0, 0, bb[0], bb[1], bb[2], bb[3]);
    }
    var pid = null;
    capas.addEventListener('click', function (ev) {
      if (V.modo === 'gotero') gotero(punto(ev));
      else if (V.modo === 'huecos') tocarHueco(punto(ev));
    });
    capas.addEventListener('pointerdown', function (ev) {
      if ((ev.button && ev.button !== 0) || !(V.modo === 'b' || V.modo === 'r')) return;
      var pt = punto(ev);
      ev.preventDefault(); pid = ev.pointerId; try { capas.setPointerCapture(pid); } catch (e) {}
      base = new Uint8ClampedArray(out.data);
      V.trazo = { m: V.modo, r: r5(V.pincel), p: [[r5(pt[0]), r5(pt[1])]] };
      pintarParcial();
    });
    capas.addEventListener('pointermove', function (ev) {
      if (V.modo === 'b' || V.modo === 'r') { cur.style.display = 'block'; ponerCursor(ev); }
      var t = V.trazo; if (!t || ev.pointerId !== pid) return;
      var pt = punto(ev), u = t.p[t.p.length - 1], L = Math.max(W, H), dx = (pt[0] - u[0]) * W, dy = (pt[1] - u[1]) * H;
      if (Math.sqrt(dx * dx + dy * dy) < Math.max(1, t.r * L * 0.3)) return;
      if (t.p.length < 2900) t.p.push([r5(pt[0]), r5(pt[1])]);
      if (!V.raf) V.raf = requestAnimationFrame(pintarParcial);
    });
    function soltar(ev) {
      if (!V.trazo || (ev && ev.pointerId !== pid)) return;
      if (V.raf) { cancelAnimationFrame(V.raf); pintarParcial(); }
      snap(); V.q.trazos.push(V.trazo); V.trazo = null; base = null; pid = null; contar();
    }
    capas.addEventListener('pointerup', soltar);
    capas.addEventListener('pointercancel', soltar);
    capas.addEventListener('pointerleave', function () { if (!V.trazo) cur.style.display = 'none'; });
    capas.addEventListener('contextmenu', function (ev) { ev.preventDefault(); });
    area.addEventListener('wheel', function (ev) {
      if (!ev.ctrlKey) return; ev.preventDefault();
      V.zoom = Math.max(0.05, Math.min(8, V.zoom * (ev.deltaY < 0 ? 1.15 : 1 / 1.15))); aplicarZoom();
    }, { passive: false });

    function cerrar() { document.removeEventListener('keydown', tecla, true); el.remove(); ABIERTO = null; }
    function deshacer() { if (!V.hist.length) return; V.redo.push(JSON.stringify(V.q)); var prev = JSON.parse(V.hist.pop()); var re = prev.tol !== V.q.tol || String(prev.color) !== String(V.q.color); V.q = prev; controles(); if (re) todo(); else recomponer(); }
    function rehacer() { if (!V.redo.length) return; V.hist.push(JSON.stringify(V.q)); var sig = JSON.parse(V.redo.pop()); var re = sig.tol !== V.q.tol || String(sig.color) !== String(V.q.color); V.q = sig; controles(); if (re) todo(); else recomponer(); }
    function tamPincel(f) { V.pincel = clamp(V.pincel * f, 2 / Math.max(W, H), 120 / Math.max(W, H)); controles(); ponerCursor(); }
    function tecla(ev) {
      if ((ev.ctrlKey || ev.metaKey) && /^z$/i.test(ev.key)) { ev.preventDefault(); ev.stopPropagation(); if (ev.shiftKey) rehacer(); else deshacer(); }
      else if ((ev.ctrlKey || ev.metaKey) && /^y$/i.test(ev.key)) { ev.preventDefault(); ev.stopPropagation(); rehacer(); }
      else if (ev.key === 'Escape') { ev.stopPropagation(); if (V.modo === 'gotero') ponerModo(V.anterior || 'huecos'); else if (!V.hist.length || confirm('¿Salir sin aplicar los cambios del quitafondo?')) cerrar(); }
      else if (ev.key === '[' || ev.key === ']') { ev.preventDefault(); tamPincel(ev.key === ']' ? 1.2 : 1 / 1.2); }
    }
    document.addEventListener('keydown', tecla, true);

    el.addEventListener('click', function (ev) {
      var b = ev.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-qf-fondo')) { ponerFondo(b.getAttribute('data-qf-fondo')); return; }
      if (b.hasAttribute('data-qf-modo')) { ponerModo(b.getAttribute('data-qf-modo')); return; }
      switch (b.id) {
        case 'qfCancel': cerrar(); break;
        case 'qfOk': var q = limpiar(V.q); cerrar(); alAplicar(q); break;
        case 'qfGotero': if (V.modo !== 'gotero') { V.anterior = V.modo; ponerModo('gotero'); $q('qfInfo').textContent = 'Tocá el fondo en la imagen.'; } else ponerModo(V.anterior || 'huecos'); break;
        case 'qfAuto': if (V.q.color) { snap(); V.q.color = null; V.q.islas = []; todo(); } break;
        case 'qfTodos': snap(); V.q.huecos = 'si'; V.q.islas = []; recomponer(); break;
        case 'qfNinguno': snap(); V.q.huecos = 'no'; V.q.islas = []; recomponer(); break;
        case 'qfUndo': deshacer(); break;
        case 'qfRedo': rehacer(); break;
        case 'qfZm': V.zoom = Math.max(0.05, V.zoom / 1.25); aplicarZoom(); break;
        case 'qfZp': V.zoom = Math.min(8, V.zoom * 1.25); aplicarZoom(); break;
        case 'qfAj': ajustar(); break;
      }
    });
    var tT = null;
    el.addEventListener('input', function (ev) {
      var t = ev.target;
      if (t.id === 'qfTol') {
        if (!V.tolSnap) { snap(); V.tolSnap = true; }
        V.q.tol = +t.value; $q('qfTolV').textContent = t.value;
        clearTimeout(tT); tT = setTimeout(function () { V.tolSnap = false; todo(); }, 90);
      } else if (t.id === 'qfBorde') { snap(); V.q.borde = +t.value; $q('qfBV').textContent = t.value; recomponer(); }
      else if (t.id === 'qfP') { V.pincel = (+t.value) / Math.max(W, H); $q('qfPV').textContent = t.value; ponerCursor(); }
    });
    el.addEventListener('change', function (ev) {
      var t = ev.target;
      if (t.id === 'qfLimpio') { snap(); V.q.limpio = t.checked; recomponer(); }
      else if (t.id === 'qfVerH') { V.verH = t.checked; pintarHuecos(); }
    });
    // Ver el original mientras se mantiene apretado
    var antes = $q('qfAntes');
    function verOriginal(si) { if (si) { ctx.putImageData(od, 0, 0); ov.style.visibility = 'hidden'; } else { ctx.putImageData(out, 0, 0); ov.style.visibility = ''; } antes.classList.toggle('qf-pri', !!si); }
    antes.addEventListener('pointerdown', function (ev) { ev.preventDefault(); verOriginal(true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (n) { antes.addEventListener(n, function () { verOriginal(false); }); });
    antes.addEventListener('keydown', function (ev) { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); verOriginal(true); } });
    antes.addEventListener('keyup', function () { verOriginal(false); });

    // Arranque: analizar, elegir la tela que más contrasta con el fondo y encuadrar
    controles(); todo();
    var A0 = V.A;
    ponerFondo(A0.sinFondo ? 'cuadros' : (luz(A0.B) > 140 ? (TELAS.indexOf('Negro') !== -1 ? 'Negro' : 'cuadros') : (TELAS.indexOf('Blanco') !== -1 ? 'Blanco' : 'cuadros')));
    ponerModo('huecos');
    requestAnimationFrame(ajustar);
    YuzuQF._editor = V;   // para las pruebas automáticas
  }

  return { nuevo: nuevo, limpiar: limpiar, aplicar: aplicar, abrir: abrir, resumen: resumen, cambiosAMano: cambiosAMano, detectarFondo: detectarFondo, _analizar: analizar };
})();
