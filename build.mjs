// Assemble src/ en un seul fichier index.html, autonome (polices et code inclus).
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const src = f => new URL('./src/' + f, import.meta.url);
const text = f => readFile(src(f), 'utf8');

const { outputFiles } = await build({
  entryPoints: [src('js/main.js').pathname], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, charset: 'utf8'
});
// « </script » dans une chaîne fermerait la balise
const js = outputFiles[0].text.replaceAll('</script', '<\\/script');

let css = await text('style.css') + await text('ecrans.css');
for (const [, file] of css.matchAll(/url\("(fonts\/[^"]+)"\)/g))
  css = css.replace(file, 'data:font/woff2;base64,' + (await readFile(src(file))).toString('base64'));

const page = (await text('index.html'))
  .replace('<!-- build:css -->', () => `<style>\n${css}</style>`)
  .replace('<!-- build:js -->', () => `<script type="module">${js}</script>`);
await writeFile(new URL('./index.html', import.meta.url), page);
console.log(`index.html : ${(Buffer.byteLength(page) / 1e6).toFixed(2)} Mo`);
