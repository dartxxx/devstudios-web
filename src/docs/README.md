# 07 · B2B

Material comercial y producto para empresas.

| Archivo | Para qué |
|---|---|
| `landing_b2b.html` | Landing de una página, lista para publicar en devstudios.ar. |
| `CATALOGO_B2B.md` | Ofertas productizadas, precios de referencia y condiciones. |
| `TENDENCIAS_B2B_2026.md` | Investigación de tendencias 2026 y cómo impacta en la propuesta. |
| `cotizador_b2b/` | Micro app offline: cotizador multi ítem con IVA, descuentos, CSV e impresión. |
| `web/index.html` | Web comercial animada, armada con el contenido de la propuesta (un solo archivo, sin dependencias). |
| `propuesta_general.html` | Fuente editable de la propuesta comercial para clientes (todos los sectores, sin precios). |
| `propuesta_energy_ai.html` | Fuente de la versión interna con precios (no enviar). |

La propuesta para enviar está en la carpeta principal: `DEV_STUDIOS_Propuesta_Comercial.pdf`.

Para regenerar el PDF después de editar el HTML:

```
& "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --no-pdf-header-footer --print-to-pdf="ruta\salida.pdf" "file:///ruta/al/propuesta_energy_ai.html"
```

## Cómo abrir la landing

Doble clic en `landing_b2b.html`. Funciona offline; si hay internet carga la tipografía Manrope
desde Google Fonts (si no, usa la tipografía del sistema).

## Cómo verificar el cotizador

```
cd cotizador_b2b
node test.js
```

## Relación con la propuesta existente

`DEV_STUDIOS_Propuesta_Energy_AI.pdf` (en la carpeta principal) ya plantea el diagnóstico y el
piloto de 30 días. `TENDENCIAS_B2B_2026.md` reúne lo que el mercado está publicando para actualizar
ese discurso, y `CATALOGO_B2B.md` lo convierte en ofertas con precio.
