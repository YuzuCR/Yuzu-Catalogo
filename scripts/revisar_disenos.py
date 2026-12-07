"""Revisión automática de los diseños de la tienda (para Somnia o a mano).

Busca diseños con fondo que no se quitó (blanco o de color en el borde) y escribe
data/revision.json, que el admin muestra en «Revisión del día» con tres botones:
Dejar, Corregir u Ocultar. Las decisiones que ya tomaste se respetan: lo marcado
como «ok», «corregir» u «oculta» no se vuelve a preguntar.

Uso (desde la carpeta del repo):  python scripts/revisar_disenos.py
"""
import json, os, sys
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = os.path.join(RAIZ, 'images', 'disenos')
SALIDA = os.path.join(RAIZ, 'data', 'revision.json')

def revisar(ruta):
    im = Image.open(ruta); im.load()
    w, h = im.size
    alfa = im.mode in ('RGBA', 'LA', 'PA') or (im.mode == 'P' and 'transparency' in im.info)
    im = im.convert('RGBA' if alfa else 'RGB')
    m = max(2, int(min(w, h) * 0.02)); px = im.load(); n = opaco = blanco = 0
    paso = max(1, min(w, h) // 200)
    puntos = [(x, y) for x in range(0, w, paso) for y in list(range(0, m)) + list(range(h - m, h))]
    puntos += [(x, y) for y in range(0, h, paso) for x in list(range(0, m)) + list(range(w - m, w))]
    for x, y in puntos:
        p = px[x, y]; n += 1
        if (p[3] if alfa else 255) > 200:
            opaco += 1
            if p[0] > 235 and p[1] > 235 and p[2] > 235: blanco += 1
    if blanco / n > 0.5: return 'Blanco en el borde: puede ser fondo sin quitar'
    if opaco / n > 0.6: return 'Fondo de color en el borde: revisá si es a propósito'
    return None

def main():
    productos = json.load(open(os.path.join(RAIZ, 'data', 'products.json'), encoding='utf-8'))
    if isinstance(productos, dict): productos = productos.get('productos') or []
    previo = {}
    if os.path.exists(SALIDA):
        for x in json.load(open(SALIDA, encoding='utf-8')).get('items', []): previo[x['archivo']] = x
    items = []
    for f in sorted(os.listdir(D)):
        ruta = os.path.join(D, f)
        if not os.path.isfile(ruta): continue
        try: motivo = revisar(ruta)
        except Exception: motivo = 'No se pudo abrir el archivo'
        if not motivo: continue
        p = next((q for q in productos if f in json.dumps(q, ensure_ascii=False)), None)
        x = previo.get(f) or {'archivo': f, 'estado': 'pendiente'}
        x.update({'motivo': motivo, 'id': p and p.get('id'), 'nombre': p and p.get('nombre'), 'serie': p and p.get('subcategoria')})
        items.append(x)
    json.dump({'actualizado': __import__('datetime').date.today().isoformat(), 'items': items}, open(SALIDA, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(items), 'diseños para revisar;', sum(1 for x in items if x['estado'] == 'pendiente'), 'pendientes')

if __name__ == '__main__':
    main()
