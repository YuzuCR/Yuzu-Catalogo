"""Genera el índice liviano del catálogo a partir de data/products.json (la fuente de verdad).

- data/indice.json      → una entrada corta por pieza visible (lo que necesitan tarjetas, menú, búsqueda y filtros)
- data/series/<x>.json  → el detalle completo de cada serie (la ficha lo pide solo cuando hace falta)
- images/mini/*.webp    → miniatura de la foto de portada de cada pieza (para las tarjetas)

No modifica products.json: el admin y Somnia siguen escribiendo ahí igual que antes.
Lo corre GitHub Actions (.github/workflows/indice.yml) cada vez que cambia products.json.
"""
import json, os, re, sys, unicodedata

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MINI_ANCHO, MINI_CALIDAD = 480, 72

def slug(s):
    s = unicodedata.normalize('NFD', str(s or '')).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-') or 'otros'

def fotos_de(p, color):
    m = (p.get('mockups') or {}).get(color)
    if not m: return None
    return [m] if isinstance(m, str) else (list(m) or None)

def foto_base(p):
    pf = p.get('portada') and fotos_de(p, p['portada'])
    if pf: return pf[0], p['portada']
    for c, l in (p.get('mockups') or {}).items():
        l = [l] if isinstance(l, str) else l
        if l: return l[0], c
    im = p.get('imagenes') or []
    return (im[0] if im else ''), None

def miniatura(ruta):
    """images/x/y.jpg → images/mini/y.webp (la crea si falta). Devuelve la ruta o None."""
    if not ruta or ruta.startswith('http'): return None
    origen = os.path.join(RAIZ, ruta)
    if not os.path.isfile(origen): return None
    nombre = os.path.splitext(os.path.basename(ruta))[0] + '.webp'
    destino_rel = 'images/mini/' + nombre
    destino = os.path.join(RAIZ, destino_rel)
    if os.path.isfile(destino) and os.path.getmtime(destino) >= os.path.getmtime(origen):
        return destino_rel
    try:
        from PIL import Image
        im = Image.open(origen)
        im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
        if im.width > MINI_ANCHO:
            im = im.resize((MINI_ANCHO, round(im.height * MINI_ANCHO / im.width)), Image.LANCZOS)
        os.makedirs(os.path.dirname(destino), exist_ok=True)
        im.save(destino, 'WEBP', quality=MINI_CALIDAD, method=6)
        return destino_rel
    except Exception as e:  # una imagen rota no frena el índice
        print('miniatura falló:', ruta, e, file=sys.stderr)
        return None

# Campos que viajan en el índice (lo demás queda en data/series/)
CAMPOS = ['id', 'nombre', 'categoria', 'subcategoria', 'colores', 'precio', 'enDescuento', 'precioDescuento',
          'impresion', 'destacado', 'hasta', 'colecciones', 'prendas', 'vivo']

def refs_unicas(productos):
    """Referencia de cada pieza. Los ids son fechas y sus últimas 4 cifras se repiten: la pieza más vieja conserva
    «YZ-0149» y las siguientes llevan letra («YZ-0149B», «YZ-0149C»). Misma regla en index.html y admin.html."""
    n, out = {}, {}
    for p in sorted((p for p in productos if isinstance(p, dict) and 'id' in p), key=lambda p: p['id']):
        b = 'YZ-' + str(p['id'])[-4:]
        n[b] = n.get(b, 0) + 1
        out[p['id']] = b if n[b] == 1 else b + chr(64 + n[b])
    return out

TITULOS = {'Bluelock': 'Blue Lock', 'Pokemon': 'Pokémon', 'Akame Ga Kill!': 'Akame ga Kill!'}  # igual que alias.js

def pagina(p, ref, nombres):
    """p/YZ-xxxx.html: vista previa al compartir. Antes solo la escribía el admin, y las piezas subidas de otra forma
    quedaban con el enlace del pedido roto (17 dic: 25 de 58). Misma plantilla que escribirPaginaProducto() del admin."""
    from html import escape
    BASE = 'https://yuzucr.github.io/Yuzu-Catalogo/'
    serie = p.get('subcategoria') or ''
    t = (nombres.get(serie) or {}).get('titulo') or TITULOS.get(serie) or serie
    m = re.match(r'^\s*[A-Za-zÁ-ú]{1,6}\s*[-_ ]?\s*\(?(\d{1,4})\)?\s*$', str(p.get('nombre') or ''))
    nom = f'{t} · {m.group(1)}' if m and serie else str(p.get('nombre') or '')
    precio = p['precioDescuento'] if p.get('enDescuento') and p.get('precioDescuento') else p.get('precio') or 0
    desc = (t + ' · ' if t else '') + '₡' + f'{int(precio):,}'.replace(',', '\u00a0') + ' · Envío incluido a todo Costa Rica'
    mk, c = p.get('mockups') or {}, p.get('portada') or (p.get('colores') or [''])[0]
    l = mk.get(c) or (next(iter(mk.values())) if mk else []) or p.get('imagenes') or ['images/portada.jpg']
    foto, dest, tit = (l if isinstance(l, str) else l[0]), '../index.html#/p/' + ref, nom + ' — Yuzu'
    e = lambda x: escape(str(x), quote=True)
    h = ('<!DOCTYPE html><html lang="es"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">'
         f'<title>{e(tit)}</title><meta name="description" content="{e(desc)}"><meta property="og:type" content="product"><meta property="og:site_name" content="Yuzu">'
         f'<meta property="og:title" content="{e(tit)}"><meta property="og:description" content="{e(desc)}"><meta property="og:image" content="{e(BASE + foto)}">'
         f'<meta property="og:url" content="{e(BASE)}p/{e(ref)}.html"><meta name="twitter:card" content="summary_large_image"><meta http-equiv="refresh" content="0; url={e(dest)}">'
         f'<script>location.replace({json.dumps(dest)});</script></head><body style="background:#0b0b0a;color:#ece7db;font-family:sans-serif;text-align:center;padding:40px">'
         f'<a style="color:#c3c24d" href="{e(dest)}">Ver {e(nom)} en Yuzu</a></body></html>')
    ruta = os.path.join(RAIZ, 'p', ref + '.html')
    os.makedirs(os.path.dirname(ruta), exist_ok=True)
    if os.path.exists(ruta) and open(ruta, encoding='utf-8').read() == h: return 0
    with open(ruta, 'w', encoding='utf-8', newline='') as f: f.write(h)
    return 1

def main():
    with open(os.path.join(RAIZ, 'data/products.json'), encoding='utf-8') as f:
        productos = json.load(f)
    visibles = [p for p in productos if isinstance(p, dict) and not p.get('oculto')]
    indice, series = [], {}
    refs = refs_unicas(productos)
    for p in visibles:
        sx = slug(p.get('subcategoria') or p.get('categoria') or 'otros')
        series.setdefault(sx, []).append(p)
        e = {k: p[k] for k in CAMPOS if k in p and p[k] not in (None, False, '', [])}
        base, color = foto_base(p)
        mini = miniatura(base)
        if color: e['portada'] = color
        if base: e['mockups'] = {color or '_': [mini or base]}
        if not base and p.get('imagenes'): e['imagenes'] = p['imagenes'][:1]
        if refs.get(p['id'], '') != 'YZ-' + str(p['id'])[-4:]: e['ref'] = refs[p['id']]  # solo las que llevan letra
        e['_ix'] = sx
        indice.append(e)
    destino = os.path.join(RAIZ, 'data/series')
    os.makedirs(destino, exist_ok=True)
    vigentes = set()
    for sx, lista in series.items():
        vigentes.add(sx + '.json')
        with open(os.path.join(destino, sx + '.json'), 'w', encoding='utf-8') as f:
            json.dump(lista, f, ensure_ascii=False, separators=(',', ':'))
    for viejo in os.listdir(destino):  # series que ya no tienen piezas visibles
        if viejo.endswith('.json') and viejo not in vigentes: os.remove(os.path.join(destino, viejo))
    with open(os.path.join(RAIZ, 'data/indice.json'), 'w', encoding='utf-8') as f:
        json.dump({'v': 1, 'origen': len(productos), 'productos': indice}, f, ensure_ascii=False, separators=(',', ':'))
    try: nombres = json.load(open(os.path.join(RAIZ, 'data/tienda.json'), encoding='utf-8')).get('nombres') or {}
    except Exception: nombres = {}
    print(sum(pagina(p, refs[p['id']], nombres) for p in visibles), 'páginas para compartir escritas')
    print(f'{len(indice)} piezas en el índice, {len(series)} series')

if __name__ == '__main__':
    main()
