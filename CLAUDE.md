# Yuzu · tienda (repo público)

Ropa a pedido. Este repo es PÚBLICO: nada privado, ni llaves, ni datos de clientes. Ventas y pedidos viven en `YuzuCR/Yuzu-Privado`.

- Archivos: `index.html` (tienda), `admin.html`, `estudio.html` (portafolio), `estudio.js` (Estudio de diseño), `mockup.js`, `vitrina.js`, `motion.js`, `data/*.json`.
- Publicar: `git fetch origin`, `git rebase origin/main`, `git push origin HEAD:main` (el admin también hace commits). Solo lo que Andre pidió; textos legales y condiciones de venta con su sí.
- Subir el `?v=` de cada script que cambie.
- Probar antes con servidor local y Playwright en 1440 y 390 px, sin errores de consola.
- Seguridad: la tienda y el admin comparten origen; todo texto de afuera pasa por `esc()`.
- Precios: oferta del día y descuento manual se suman. Los pagos por SINPE Móvil (pagos del Banco Central) los confirma Andre en la app del banco.
- Pedidos: la bolsa lleva un código de 4 caracteres (`codigoBolsa`, guardado en `yuzu-codigo`) que el cliente escribe en el detalle del SINPE. Va al final del mensaje de WhatsApp y el admin lo muestra como «SINPE XXXX». Ese renglón del mensaje no se cambia sin cambiar también `leerPedido` en `admin.html`.
- La bolsa se pone al día al abrirla (`ponerBolsaAlDia`, `precioDe`): un descuento de otro día no se arrastra.
- El repo pesa cerca de 1 GB: no subir lotes grandes de imágenes.
- Diseño: la vara es el rediseño de diciembre de 2026. Nada que haya que adivinar. Mockups nunca ofrecen el diseño crudo. Temas `onix` y `hueso`.
- Las tarjetas usan miniaturas de 480 px (`images/mini/`): nunca se estira una. «Oferta de hoy» va en tarjeta de tamaño normal con su panel (`ofertaPanelHTML`); el zoom del estampado (`.acerca`) cambia la miniatura por el original al acercar.
- Portafolio (`estudio.html`, datos en `data/estudio.json`): muestra trabajo de diseño para marcas y de autor. El bloque de herramientas propias hechas con IA se retiró el 10 dic 2026 y volvió el 13 dic, con el sí de Andre, como «Vibe coding», debajo del trabajo hecho sin IA (casos, «metodo» y «servicio» en el bloque `casos` de `data/estudio.json`). Ahí no van Araña, @ojo.el.dato, el trading, chats de clientes ni llaves. Cambiar ese texto o sus proyectos, con su sí.
- Español con voseo, directo, sin halagos; siglas explicadas entre paréntesis.
