// Gera modelos/giro.webp (o prato da abertura visto de todos os lados, numa imagem só) e giro.js (onde está cada vista e a medida real).
// Precisa do Playwright. Uso: node ferramentas/gerar-giro.mjs caminho/do/model-viewer.min.js [prato]
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';
import {lerGlb, medidas} from './glb.mjs';
const {chromium} = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright');
const prato = process.argv[3] || 'ancho', VISTAS = 24, COLUNAS = 4, LARGURA = 400;
const modelos = new URL('../modelos/', import.meta.url), visualizador = readFileSync(process.argv[2]), glb = readFileSync(new URL(prato + '.glb', modelos));
const navegador = await chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']});
const pagina = await navegador.newPage({viewport: {width: 700, height: 900}});
await pagina.route('http://giro.local/**', r => {
  const nome = new URL(r.request().url()).pathname.slice(1);
  if (nome === 'mv.js') return r.fulfill({body: visualizador, contentType: 'text/javascript'});
  if (nome) return r.fulfill({body: glb, contentType: 'model/gltf-binary'});
  // Mesma câmera de gerar-capas.mjs: a capa do prato e a primeira vista do giro são a mesma imagem.
  return r.fulfill({contentType: 'text/html', body: '<body style="margin:0"><script type="module" src="mv.js"></script><model-viewer src="p.glb" style="width:700px;height:900px" camera-orbit="20deg 56deg 105%" field-of-view="24deg" environment-image="neutral" shadow-intensity="1.1" shadow-softness=".7" interaction-prompt="none" loading="eager"></model-viewer>'});
});
await pagina.goto('http://giro.local/');
const r = await pagina.evaluate(async ({VISTAS, COLUNAS, LARGURA}) => {
  await customElements.whenDefined('model-viewer');
  const m = document.querySelector('model-viewer');
  if (!m.loaded) await new Promise(ok => m.addEventListener('load', ok, {once: true}));
  await new Promise(ok => setTimeout(ok, 1200));
  const vistas = [], caixas = [], c = Object.assign(document.createElement('canvas'), {width: 700, height: 900}), x = c.getContext('2d', {willReadFrequently: true});
  for (let i = 0; i < VISTAS; i++) {
    m.cameraOrbit = `${20 + i * 360 / VISTAS}deg 56deg 105%`; m.jumpCameraToGoal();
    await new Promise(ok => setTimeout(ok, 250));
    const img = new Image(); img.src = m.toDataURL('image/png'); await img.decode(); vistas.push(img);
    x.clearRect(0, 0, 700, 900); x.drawImage(img, 0, 0, 700, 900);
    const d = x.getImageData(0, 0, 700, 900).data, medir = corte => { let a = 700, b = 0, t = 900, f = 0; for (let y = 0; y < 900; y++) for (let k = 0; k < 700; k++) if (d[(y * 700 + k) * 4 + 3] > corte) { if (k < a) a = k; if (k > b) b = k; if (y < t) t = y; if (y > f) f = y; } return [a, t, b + 1, f + 1]; };
    caixas.push([medir(4), medir(250)]);   // com a sombra; só o prato
  }
  const l = Math.min(...caixas.map(k => k[0][0])), t = Math.min(...caixas.map(k => k[0][1])), w = Math.max(...caixas.map(k => k[0][2])) - l, h = Math.max(...caixas.map(k => k[0][3])) - t;
  const altura = Math.round(LARGURA * h / w), folha = Object.assign(document.createElement('canvas'), {width: LARGURA * COLUNAS, height: altura * Math.ceil(VISTAS / COLUNAS)}), f = folha.getContext('2d');
  vistas.forEach((v, i) => f.drawImage(v, l, t, w, h, i % COLUNAS * LARGURA, Math.floor(i / COLUNAS) * altura, LARGURA, altura));
  const largo = caixas.map(k => k[1][2] - k[1][0]), final = largo.indexOf(Math.max(...largo)), p = caixas[final][1];
  return {imagem: folha.toDataURL('image/webp', .45), giro: {vistas: VISTAS, colunas: COLUNAS, largura: LARGURA, altura, recorte: [l, t, w, h], final, regua: [(p[0] - l) / w, (p[2] - l) / w].map(n => +n.toFixed(4))}};
}, {VISTAS, COLUNAS, LARGURA});
await navegador.close();
const m = medidas(lerGlb(glb));
writeFileSync(new URL('giro.webp', modelos), Buffer.from(r.imagem.split(',')[1], 'base64'));
writeFileSync(new URL('../giro.js', import.meta.url), `// Gerado por ferramentas/gerar-giro.mjs: não mexer à mão.\nwindow.GIRO = ${JSON.stringify({prato, cm: Math.round(Math.max(m.largura, m.profundidade ?? m.comprimento ?? 0) * 100), ...r.giro})};\n`);
console.log(r.giro);
