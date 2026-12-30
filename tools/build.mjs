// Rebuilds everything in vendor/ from the pinned npm packages.
// Only needed after changing a dependency: the result is kept in git.
import {build} from 'esbuild';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const nm = (...p) => join(root, 'node_modules', ...p), out = (...p) => join(root, 'vendor', ...p);
await mkdir(out('fonts'), {recursive: true});
await mkdir(out('licenses'), {recursive: true});

const bundle = (contents, file) => build({
  stdin: {contents, resolveDir: root}, outfile: out(file),
  bundle: true, minify: true, format: 'iife', target: 'es2020', logLevel: 'warning',
  external: ['module', 'fs', 'path', 'url'], // only touched by Manifold's Node branch
  loader: {'.wasm': 'binary', '.woff': 'binary'},
});

// solid modelling, with the WebAssembly file inside so the page also works from a folder
await bundle(`import M from 'manifold-3d';
import wasm from './node_modules/manifold-3d/manifold.wasm';
globalThis.loadManifold = async () => { const m = await M({wasmBinary: wasm, locateFile: () => ''}); m.setup(); return m };`, 'manifold.bundle.js');

// SVG import, and the three fonts for text on coins
await bundle(`import {SVGLoader} from 'three/examples/jsm/loaders/SVGLoader.js';
import opentype from 'opentype.js';
import Cinzel from './node_modules/@fontsource/cinzel/files/cinzel-latin-900-normal.woff';
import Grotesk from './node_modules/@fontsource/familjen-grotesk/files/familjen-grotesk-latin-700-normal.woff';
import Pirata from './node_modules/@fontsource/pirata-one/files/pirata-one-latin-400-normal.woff';
globalThis.SvgLoader = SVGLoader;
const files = {Cinzel, Grotesk, Pirata}, ready = {};
globalThis.coinFont = n => ready[n] || (ready[n] = opentype.parse(files[n].slice().buffer));`, 'shapes.bundle.js');

// the same tracer's settings, presets and slider ranges, so the Trace tab shows exactly what it understands
await bundle(`import {BUILTIN_PRESETS, DEFAULT_PRESET_ID} from './apps/vectoria/presets';
import {GROUPS, DEFAULT_SETTINGS, sanitizeSettings} from './apps/vectoria/settingsSchema';
globalThis.Vectoria = {BUILTIN_PRESETS, DEFAULT_PRESET_ID, GROUPS, DEFAULT_SETTINGS, sanitizeSettings};`, 'vectoria.settings.js');
await copyFile(nm('three/build/three.min.js'), out('three.min.js'));

// picture to SVG tracing: the engine of Idar's SVGVectoria (apps/vectoria), with ImageTracer and Potrace, as one worker script
await build({entryPoints: [join(root, 'apps/vectoria/worker/trace.worker.ts')], outfile: out('vectoria.worker.js'), bundle: true, minify: true, format: 'iife', target: 'es2020', logLevel: 'warning', external: ['node:fs']});

// the font of the page itself
let css = '';
for (const w of [400, 500, 600, 700]) for (const set of ['latin', 'latin-ext']) {
  const f = `familjen-grotesk-${set}-${w}-normal.woff2`;
  await copyFile(nm('@fontsource/familjen-grotesk/files', f), out('fonts', f));
  const range = set === 'latin' ? 'U+0000-00FF,U+2000-206F,U+20AC,U+2122,U+2212' : 'U+0100-02BA,U+1E00-1E9F,U+1EF2-1EFF,U+20A0-20AB,U+20AD-20C0';
  css += `@font-face{font-family:"Familjen Grotesk";font-weight:${w};font-display:swap;src:url(${f}) format("woff2");unicode-range:${range}}\n`;
}
await writeFile(out('fonts', 'fonts.css'), css);

for (const p of ['three', 'manifold-3d', 'opentype.js', 'tiny-inflate', '@fontsource/cinzel', '@fontsource/familjen-grotesk', '@fontsource/pirata-one', 'imagetracerjs', 'esm-potrace-wasm'])
  await writeFile(out('licenses', p.split('/').pop() + '.txt'), await readFile(nm(p, 'LICENSE')));
console.log('vendor/ is up to date');
