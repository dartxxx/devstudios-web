# Cotizador B2B

Micro app offline para armar cotizaciones comerciales con varios ítems.

## Qué hace

- Varios ítems con descripción, cantidad, precio unitario y descuento por línea.
- Descuento global e IVA configurable.
- Resumen en vivo con subtotal, descuentos, neto, IVA y total.
- Impresión / PDF con formato de cotización (encabezado, cliente, tabla y totales).
- Exportación CSV y copia del resumen al portapapeles.
- Historial de cotizaciones guardado en el navegador (`localStorage`).
- Datos de tu empresa persistentes entre sesiones.

## Cómo usarla

1. Abrí `index.html` con doble clic (Chrome, Edge o Firefox).
2. Cargá tus datos y los del cliente.
3. Agregá ítems y ajustá IVA o descuentos.
4. Guardá, imprimí o exportá.

No necesita servidor, internet, cuenta ni API keys.

## Verificación

```
node test.js
```

7 casos con 34 aserciones sobre `calc.js` (descuentos, topes, redondeo, strings numéricos, descuento global e IVA).
