import { readFile } from 'node:fs/promises';
const names = {
  'index.html':'text/html; charset=utf-8',
  'style.css':'text/css; charset=utf-8',
  'app.mjs':'text/javascript; charset=utf-8',
  'math.mjs':'text/javascript; charset=utf-8',
  'sw.js':'text/javascript; charset=utf-8',
  'manifest.webmanifest':'application/manifest+json; charset=utf-8',
  'icon.svg':'image/svg+xml',
  'icon.png':'image/png'
};
const assets = Object.fromEntries(await Promise.all(Object.entries(names).map(async ([name,type]) => [
  '/' + name, [type,await readFile(new URL('../public/' + name,import.meta.url),name.endsWith('.png') ? 'base64' : 'utf8')]
])));
const worker = await readFile(new URL('./worker.mjs',import.meta.url),'utf8');
process.stdout.write('const assets = ' + JSON.stringify(assets) + ';\n' + worker);