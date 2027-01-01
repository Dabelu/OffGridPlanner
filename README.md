<p align="center"><img src="desktop/build/icon.png" width="96" alt=""></p>

# Off-Grid Planner

**ES** · Planificador de instalaciones solares aisladas. Metes tus aparatos, la provincia y los equipos, y te dice qué batería y paneles necesitas en el peor mes, qué cable y fusible lleva cada tramo y si tus equipos encajan entre sí. Dibuja los planos y esquemas eléctricos, con zoom y salida a PDF y SVG.

**EN** · Off-grid solar planner. Enter your appliances, location and equipment: it sizes battery and panels for the worst month, picks cables and fuses, checks that the equipment works together, and draws the plans and wiring diagrams, with zoom and PDF or SVG export.

Android · iOS · Windows · Linux. Español, English.

> **Los planos son un borrador.** Un instalador autorizado tiene que revisarlos, firmar y tramitar la instalación.
> **The drawings are drafts.** A licensed installer must review, sign and register the installation.

## Descargar / Download

En [Releases](https://github.com/Dabelu/OffGridPlanner/releases/latest):

- **Windows:** `OffGridPlanner-Windows.zip`. Descomprime y abre el `.exe`, no se instala. No está firmado: si SmartScreen avisa, «Más información» y «Ejecutar de todas formas».
- **Linux:** el `.AppImage`. Dale permiso de ejecución y ábrelo.

Windows: unzip and run the `.exe`, no install. It is unsigned, so SmartScreen may warn: "More info", "Run anyway". Linux: make the `.AppImage` executable and run it.

## Planos / Drawings

Unifilar, conexiones, series de paneles, cubierta o suelo a escala, pared de equipos y batería (módulos o celdas LiFePO4 16S). Se generan de los mismos números que ves en pantalla.

## Cómo calcula / How it calculates

- **Consumo:** aparatos / rendimiento + consumo del inversor en vacío durante 24 h.
- **Sol:** radiación horizontal mensual por provincia, pasada al plano de los paneles con Collares-Pereira y Rabl, Liu y Jordan, y la correlación de Erbs (Duffie y Beckman). Manda el peor mes.
- **Series:** tensión en vacío con la mínima histórica, tensión a 70 °C de celda, corriente máxima del regulador.
- **Cables:** 125 % de la corriente máxima, caída con cobre a 70 °C. Fusible siempre entre la corriente de cálculo y lo que aguanta el cable.

| Dato | Fuente |
|---|---|
| Radiación, latitud y mínima histórica de 52 provincias | IDAE, Pliego de Condiciones Técnicas de Instalaciones de Baja Temperatura (2009), anexo X, datos de CENSOLAR |
| Cable de paneles H1Z2Z2-K | EN 50618, dos cables juntos sobre superficie, 60 °C |
| Resto de cables | ITC-BT-19, tabla 1, 40 °C |
| 125 % y 1,5 % de caída | ITC-BT-40 |
| Separación entre filas | IDAE, `d = h / tan(61° − latitud)` |
| Fusible y cable de batería de Victron | Manual del MultiPlus-II |
| Dos cables de batería por polo por encima de 95 mm² | Cada uno al 80 %, por ir juntos (UNE-HD 60364-5-52) |

**Límites:** monofásica, sin venta de excedentes, sin cálculo de la estructura ni de cortocircuito. Los paneles de la lista llevan valores típicos: copia los de tu etiqueta.

## Inversores / Inverters

Todos de 48 V y monofásicos; con «Otro inversor» metes cualquiera, también de 24 o 12 V. Los datos salen de catálogos, manuales y fichas de venta de cada marca. **Compáralos con la etiqueta del tuyo:** algunas marcas cambian el equipo sin cambiarle el nombre.

| Modelo | kW | Paneles | Entradas | Carga | En vacío | Sin confirmar |
|---|---|---|---|---|---|---|
| ANENJI ANJ-6200W-48V | 6,2 | 60–500 V, 6500 W | 1 × 27 A | 120 A | 55 W (estimado) | — |
| ANENJI ANJ-11KW-48V-P | 11 | 60–500 V, 11000 W | 2 × 18 A | 160 A | 80 W (estimado) | arranque |
| Anern AN-SCI-EVO-6200 | 6,2 | 60–500 V, 6500 W | 1 × 27 A | 120 A | 55 W (estimado) | — |
| Deye SUN-3.6K-SG03LP1-EU | 3,6 | 150–500 V, 4680 W | 2 × 17 A | 90 A | 80 W (estimado) | — |
| Deye SUN-5K-SG03LP1-EU | 5 | 150–500 V, 6500 W | 2 × 17 A | 120 A | 80 W (medido por usuarios) | — |
| Deye SUN-6K-SG03LP1-EU | 6 | 150–500 V, 7800 W | 2 × 17 A | 135 A | 80 W (estimado) | — |
| EASUN SMG II 6.2KP | 6,2 | 60–500 V, 6500 W | 1 × 27 A | 120 A | 55 W (estimado) | arranque |
| EASUN SMG III 6.2KW | 6,2 | 60–500 V, 6500 W | 1 × 15 A | 100 A | 55 W (estimado) | arranque |
| EASUN SMG II 11KP | 11 | 60–500 V, 11000 W | 2 × 18 A | 160 A | 80 W (estimado) | arranque |
| Growatt SPF 5000 ES | 5 | 120–450 V, 6000 W | 1 × 18 A | 100 A | 60 W | — |
| MUST PV18-5248 PRO | 5,2 | 150–450 V, 5000 W | 1 × 18 A | 80 A | 55 W (estimado) | arranque |
| PowMr POW-HVM6200W-48V | 6,2 | 60–500 V, 6500 W | 1 × 27 A | 120 A | 55 W | arranque, medidas |
| PowMr POW-HVM6.2M-48V-N | 6,2 | 90–500 V, 6500 W | 1 × 18 A | 120 A | 35 W | corriente de paneles, medidas |
| SRNE HF4850S80-H | 5 | 120–500 V, 5500 W | 1 × 22 A | 80 A | 50 W | arranque |
| Victron MultiPlus-II 48/3000 | 2,4 | 60–245 V, 3440 W | regulador aparte | 60 A | 11 W | — |
| Victron MultiPlus-II 48/5000 | 4 | 60–245 V, 3440 W | regulador aparte | 60 A | 18 W | — |
| Voltronic Axpert VM III TWIN 6K | 6 | 60–500 V, 6000 W | 1 × 27 A | 120 A | 55 W (estimado) | arranque |

- **En vacío:** los 55 W estimados salen de un modelo casi igual que sí lo publica (PowMr POW-HVM6200W-48V). Los 80 W de los Deye de 3,6 y 6 kW, de las medidas del de 5 kW. Los 80 W de los de 11 kW son una suposición: mídelo o pregunta al vendedor.
- **Sin confirmar:** la app usa un valor prudente y lo avisa en pantalla.
- **Rendimiento:** 92 % salvo Growatt (93 %) y Victron (94 y 95 %). Pocas marcas publican el rendimiento real a media carga.
- **Dos entradas:** las series se reparten por igual. Cada entrada lleva su seccionador, su protector de sobretensiones y su cable.

## Desarrollo / Development

```bash
npm install
npx expo start          # Expo Go (Android / iOS)
npx expo start --web
npm test                # cálculo, planos legibles y PDF
npm run typecheck
cd desktop && npm install && npm run dist   # .exe portable y AppImage en dist-desktop/
```

Cálculo en `src/calc/`, planos en `src/draw/`, textos en `src/i18n/` (`es.ts` define las claves), pantallas en `src/ui/`.

## Licencia / License

© 2026 Dabelu. [Todos los derechos reservados](LICENSE). Puedes descargar la app y usarla gratis para uso personal.

© 2026 Dabelu. [All rights reserved](LICENSE). You may download the app and use it for free for personal use.
