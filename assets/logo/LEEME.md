# Logotipo de Eric Montiel · Propuesta 0.11

Reconstrucción vectorial del símbolo del manual de identidad digital v0.1 (24 oct 2026).
El manual contiene **un solo símbolo** (PNG con fondo transparente, trazo negro). Todo lo demás se deriva de las reglas del manual.

## Vectorizado
- `simbolo-*.svg`: calco del PNG del manual (1670×942 px, canal alfa) con potrace; 37 curvas Bézier, relleno `evenodd`. Coincidencia con el original: IoU 0.97.
- Texto del nombre convertido a trazos con Big Shoulders Stencil Display 800 (la fuente del encabezado del sitio, no la «Barlow Condensed» candidata del manual).
- Colores del manual: #111111 (tinta), #F0EDE5 (marfil). El violeta #A78BFA y el gris #858585 no se usan en el logotipo.

## Variantes
| Archivo | Origen en el manual |
|---|---|
| simbolo-negro.svg / .png | «Versión principal: símbolo negro sobre blanco o marfil» |
| simbolo-marfil.svg / .png | «Preparar versión blanca» (en marfil de la paleta) para fondos oscuros |
| nombre-linea-*.svg, nombre-apilado-*.svg | «El nombre ERIC MONTIEL se compone como texto separado»; el apilado replica el encabezado del sitio |
| lockup-vertical-*.svg, lockup-horizontal-*.svg | «Mantener el nombre legible junto al símbolo». **Provisional**: el manual pide validar el lockup antes de usarlo como firma oficial |
| icono-negro/marfil.svg, favicon.svg | Símbolo completo, SIN simplificar, centrado en un cuadrado. Una versión simplificada para favicon requiere aprobación del artista |

Reglas del manual que se respetan: área de protección del 10 % de la altura, ancho mínimo 120 px (por debajo se usa el nombre en texto, como en el menú), sin estirar ni añadir efectos.
`png/` contiene las exportaciones (símbolo y lockups a 2048 px de ancho, nombres a 1600 px, iconos a 192/512 px y favicon a 16/32/180/192/512 px).
