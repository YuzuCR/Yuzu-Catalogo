# Yuzu · tienda (repo público)

Ropa a pedido. Este repo es PÚBLICO: nada privado, ni llaves, ni datos de clientes. Ventas y pedidos viven en `YuzuCR/Yuzu-Privado`.

- Archivos: `index.html` (tienda), `admin.html`, `estudio.html` (portafolio), `estudio.js` (Estudio de diseño), `mockup.js`, `vitrina.js`, `motion.js`, `data/*.json`.
- Publicar: `git fetch origin`, `git rebase origin/main`, `git push origin HEAD:main` (el admin también hace commits). Solo lo que Andre pidió; textos legales y condiciones de venta con su sí.
- Subir el `?v=` de cada script que cambie.
- Probar antes con servidor local y Playwright en 1440 y 390 px, sin errores de consola.
- Seguridad: la tienda y el admin comparten origen; todo texto de afuera pasa por `esc()`.
- Precios: oferta del día y descuento manual se suman. Los pagos por SINPE Móvil (pagos del Banco Central) los confirma Andre en la app del banco.
- El repo pesa cerca de 1 GB: no subir lotes grandes de imágenes.
- Diseño: la vara es el rediseño de diciembre de 2026. Nada que haya que adivinar. Mockups nunca ofrecen el diseño crudo. Temas `onix` y `hueso`.
- Español con voseo, directo, sin halagos; siglas explicadas entre paréntesis.
