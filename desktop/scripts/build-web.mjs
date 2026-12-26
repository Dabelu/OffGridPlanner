// Exporta la app Expo a web y la empaqueta en un único index.html autocontenido
// (JS en línea), que usan la app de escritorio (Electron) y la vista previa.
// Uso (desde la raíz del proyecto): node desktop/scripts/build-web.mjs
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const desktop = join(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(desktop, '..');
const out = join(root, 'dist-web');

execSync(`npx expo export --platform web --output-dir "${out}"`, { cwd: root, stdio: 'inherit' });

const jsDir = join(out, '_expo', 'static', 'js', 'web');
const jsFile = readdirSync(jsDir).find((f) => f.endsWith('.js'));
const js = readFileSync(join(jsDir, jsFile), 'utf8').replace(/<\/script/gi, '<\\/script');
const icon = readFileSync(join(desktop, 'build', 'icon.png')).toString('base64');

// Barlow (OFL) incrustada para que se vea igual sin conexión.
const fontDir = join(root, 'node_modules', '@fontsource', 'barlow', 'files');
const fonts = [400, 500, 600, 700]
  .map((w) => {
    const data = readFileSync(join(fontDir, `barlow-latin-${w}-normal.woff2`)).toString('base64');
    return `@font-face{font-family:Barlow;font-weight:${w};font-display:block;src:url(data:font/woff2;base64,${data}) format("woff2")}`;
  })
  .join('\n');

const html = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Off-Grid Planner</title>
<meta name="claude:search" content="Planner for off-grid solar installations, in Spanish and English. Enter appliances, province or PVGIS data, inverter, battery and panels, and get the energy balance for the worst month, string voltages in the cold, cable sizes, fuses, a shopping list and safety checks. It draws the single-line diagram, wiring diagram, panel strings, roof layout, equipment wall and battery connection, with zoom and PDF or SVG export. Yellow side bar, white pages, black type.">
<link rel="icon" href="data:image/png;base64,${icon}">
<style>
${fonts}
:root{color-scheme:light}
html,body{height:100%;margin:0;background:#fff}
body{overflow:hidden;font-family:Barlow,system-ui,sans-serif}
#root{display:flex;height:100%;flex:1}
input{outline:none}
:focus-visible{outline:3px solid #1F4E79;outline-offset:2px}
input:focus-visible{outline:none}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<div id="root"></div>
<script>
${js}
</script>
</body>
</html>`;

mkdirSync(join(desktop, 'app'), { recursive: true });
writeFileSync(join(desktop, 'app', 'index.html'), html);
console.log(`desktop/app/index.html (${(html.length / 1024).toFixed(0)} KB)`);
