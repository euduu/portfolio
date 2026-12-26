// Gera modelos/<id>.webp a partir de cada modelos/<id>.glb: a imagem parada que aparece no cardápio.
// Precisa do Playwright. Uso: node ferramentas/gerar-capas.mjs caminho/do/model-viewer.min.js
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
const {chromium} = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const pasta = new URL('../modelos/', import.meta.url), visualizador = readFileSync(process.argv[2]);
const navegador = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const pagina = await navegador.newPage({viewport: {width: 700, height: 900}});
await pagina.route('http://capas.local/**', r => {
  const nome = new URL(r.request().url()).pathname.slice(1);
  if (nome === 'mv.js') return r.fulfill({body: visualizador, contentType: 'text/javascript'});
  if (nome) return r.fulfill({body: readFileSync(new URL(nome, pasta)), contentType: 'model/gltf-binary'});
  return r.fulfill({contentType: 'text/html', body: '<body style="margin:0"><script type="module" src="mv.js"></script><model-viewer style="width:700px;height:900px" field-of-view="24deg" environment-image="neutral" shadow-intensity="1.1" shadow-softness=".7" interaction-prompt="none" loading="eager"></model-viewer>'});
});
await pagina.goto('http://capas.local/');
for (const arquivo of readdirSync(pasta).filter(a => a.endsWith('.glb'))) {
  const imagem = await pagina.evaluate(async src => {
    await customElements.whenDefined('model-viewer');
    const m = document.querySelector('model-viewer');
    await new Promise((ok, falha) => { m.addEventListener('load', ok, {once: true}); m.addEventListener('error', falha, {once: true}); m.src = src; });
    const d = m.getDimensions();
    m.cameraOrbit = `20deg ${d.y > Math.max(d.x, d.z) ? 78 : 56}deg 105%`; m.jumpCameraToGoal();
    await new Promise(r => setTimeout(r, 1500));
    return m.toDataURL('image/webp', .88);
  }, arquivo);
  writeFileSync(new URL(arquivo.replace('.glb', '.webp'), pasta), Buffer.from(imagem.split(',')[1], 'base64'));
  console.log(arquivo);
}
await navegador.close();
