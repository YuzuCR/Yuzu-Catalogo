"""Rotación diaria de piezas: cada día quedan a la vista «por_dia» piezas de la lista de data/rotacion.json
y el resto de esa lista queda oculto. No toca ninguna otra pieza ni ningún otro campo.

- El turno sale de la fecha de Costa Rica: el mismo día siempre da el mismo resultado (correrlo dos veces no
  cambia nada) y las piezas descansan por turnos; la vuelta completa dura tantos días como piezas tiene la lista.
- Para pausar: "activa": false en data/rotacion.json (las piezas quedan como estén).
- Para sacar una pieza de la rotación: quitar su id de "piezas" (queda como esté y se maneja desde el admin).

Lo corre .github/workflows/rotacion.yml todos los días a las 6:00 a. m. de Costa Rica; después rehace el índice.

Uso:  python scripts/rotar.py
      ROTAR_FECHA=2026-12-25 python scripts/rotar.py     (para ver qué tocaría otro día)
"""
import json, os, sys
from datetime import date, datetime, timedelta, timezone

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PRODUCTOS = os.path.join(RAIZ, 'data/products.json')
REGLAS = os.path.join(RAIZ, 'data/rotacion.json')


def hoy_cr():
    f = os.getenv('ROTAR_FECHA')
    if f:
        return date.fromisoformat(f)
    return (datetime.now(timezone.utc) - timedelta(hours=6)).date()  # Costa Rica: UTC-6 todo el año


def turno(ids, por_dia, dia):
    """→ (a_la_vista, descansan) de ese día. Descansan len(ids) - por_dia piezas seguidas de la lista,
    y esa ventana avanza un lugar por día."""
    n = len(ids)
    try:
        por_dia = int(por_dia)
    except (TypeError, ValueError):
        por_dia = n
    k = max(0, min(n, n - por_dia))
    if n == 0 or k == 0:
        return list(ids), []
    ini = dia.toordinal() % n
    descansan = [ids[(ini + i) % n] for i in range(k)]
    return [i for i in ids if i not in descansan], descansan


def main():
    with open(REGLAS, encoding='utf-8') as f:
        reglas = json.load(f)
    if reglas.get('activa') is not True:
        print('Rotación pausada ("activa" no está en true). No se cambió nada.')
        return 0
    with open(PRODUCTOS, encoding='utf-8') as f:
        productos = json.load(f)
    por_id = {p.get('id'): p for p in productos if isinstance(p, dict)}
    lista = []
    for i in reglas.get('piezas') or []:
        if i in por_id and i not in lista:
            lista.append(i)
        elif i not in por_id:
            print('Aviso: la pieza %r de la lista ya no está en la tienda; se salta.' % (i,))
    dia = hoy_cr()
    vista, descansan = turno(lista, reglas.get('por_dia', len(lista)), dia)
    cambios = 0
    for i in lista:
        oculta = i in descansan
        if por_id[i].get('oculto') is not oculta:
            por_id[i]['oculto'] = oculta
            cambios += 1

    def nombres(ids):
        return ', '.join(str(por_id[i].get('nombre')) for i in ids) or 'ninguna'

    resumen = 'Rotación del %s: descansa %s; a la vista %d de %d' % (dia.strftime('%d/%m'), nombres(descansan), len(vista), len(lista))
    resumen = ' '.join(resumen.split())[:200]
    print(resumen + ('' if cambios else ' (ya estaba así)'))
    if cambios:
        with open(PRODUCTOS, 'w', encoding='utf-8') as f:
            f.write(json.dumps(productos, ensure_ascii=False, indent=2))  # el mismo formato que escribe el admin
    salida = os.getenv('GITHUB_OUTPUT')
    if salida:
        with open(salida, 'a', encoding='utf-8') as f:
            f.write('resumen=%s\n' % resumen)
    return 0


if __name__ == '__main__':
    sys.exit(main())
