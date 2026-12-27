// Testes da página num navegador de verdade. Precisa do Playwright; sem ele, são pulados.
// O visualizador 3D vem da internet ou, sem internet, de um arquivo: MODEL_VIEWER=caminho node --test testes/*.mjs
import {test, before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {execSync} from 'node:child_process';

let playwright;
try { playwright = createRequire(execSync('npm root -g').toString().trim() + '/')('playwright'); } catch {}
const raiz = new URL('../../', import.meta.url), visualizador = process.env.MODEL_VIEWER && readFileSync(process.env.MODEL_VIEWER);
const TIPOS = {html: 'text/html', js: 'text/javascript', css: 'text/css', webp: 'image/webp', woff2: 'font/woff2', glb: 'model/gltf-binary'};
const servidor = createServer((q, r) => {
  try { const c = new URL(q.url, 'http://x').pathname.slice(1); const d = readFileSync(new URL(c, raiz)); r.writeHead(200, {'content-type': TIPOS[c.split('.').pop()] || 'application/octet-stream'}); r.end(d); }
  catch { r.writeHead(404); r.end(); }
});
let navegador, base;
before(async () => {
  if (!playwright) return;
  await new Promise(ok => servidor.listen(0, ok)); base = `http://localhost:${servidor.address().port}/6-cardapio-ar/index.html`;
  navegador = await playwright.chromium.launch({args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader']});
});
after(async () => { await navegador?.close(); servidor.close(); });

const espera = ms => new Promise(r => setTimeout(r, ms));
const caso = (nome, corpo) => test(nome, {skip: !playwright && 'sem Playwright', timeout: 90000}, async () => {
  const abertos = [];
  // jeito: {aparelho, contexto, inicio (script antes da página), ver3d (rota do visualizador), rotas}
  const abrir = async ({aparelho = 'Pixel 7', contexto = {}, inicio, ver3d, rotas = {}, endereco = base} = {}) => {
    const c = await navegador.newContext({...playwright.devices[aparelho], ...contexto}), p = await c.newPage(); abertos.push(c);
    p.erros = []; p.pedidos3d = 0; p.on('pageerror', e => p.erros.push(e.message));
    if (inicio) await p.addInitScript(inicio);
    await p.route('**/cdn.jsdelivr.net/**', r => { p.pedidos3d++; return ver3d ? ver3d(r, p.pedidos3d) : visualizador ? r.fulfill({body: visualizador, contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}}) : r.continue(); });
    for (const [q, f] of Object.entries(rotas)) await p.route(q, f);
    await p.goto(endereco); return p;
  };
  try { await corpo(abrir); } finally { await Promise.all(abertos.map(c => c.close())); }
});
const aviso = p => p.textContent('#aviso');
const tocar = (p, ...nomes) => p.evaluate(nomes => { const j = document.getElementById('janela'); for (const n of nomes) { if (j.open) j.close(); [...document.querySelectorAll('article')].find(a => a.querySelector('h3').textContent.startsWith(n)).querySelector('.botao').click(); } }, nomes);
const pronto = p => p.waitForFunction(() => document.getElementById('aviso').textContent.startsWith('Tamanho'), null, {timeout: 40000});
const atraso = ms => async r => { await espera(ms); await r.continue().catch(() => {}); };
const gravar = p => p.evaluate(() => { window.vistos = []; const a = document.getElementById('aviso'), v = document.getElementById('ver'); new MutationObserver(() => vistos.push([a.textContent, v.hidden])).observe(document.querySelector('.ficha'), {childList: true, subtree: true, attributes: true}); });

caso('a página monta os 12 itens sem erro e sem passar da largura', async abrir => {
  for (const largura of [320, 360, 375, 1366]) {
    const p = await abrir({contexto: {viewport: {width: largura, height: 740}}});
    const v = await p.evaluate(() => ({itens: document.querySelectorAll('article').length, sobra: document.documentElement.scrollWidth - innerWidth, menu: document.querySelector('.pilula').offsetHeight, h1: document.querySelector('h1').offsetHeight, larguraH1: document.querySelector('h1').scrollWidth - document.querySelector('h1').clientWidth}));
    assert.ok(v.h1 < 75 && v.larguraH1 <= 0, `título quebrado em ${largura}`); assert.equal(v.itens, 12); assert.ok(v.sobra <= 0, `sobra ${v.sobra} em ${largura}`); assert.ok(v.menu <= 66, `menu com ${v.menu} px em ${largura}`); assert.deepEqual(p.erros, []);
  }
});
caso('trocar de prato durante o download nunca mostra medida errada nem libera a câmera', async abrir => {
  const p = await abrir({rotas: {'**/burger.glb*': atraso(1500), '**/costela.glb*': atraso(3000)}});
  await tocar(p, 'Picanha'); await pronto(p); await gravar(p);
  await tocar(p, 'Hambúrguer'); await espera(700); await tocar(p, 'Costela'); await pronto(p); await espera(300);
  const medidas = (await p.evaluate(() => vistos)).filter(([t]) => t.startsWith('Tamanho'));
  assert.deepEqual([...new Set(medidas.map(([t]) => t.slice(0, 36)))], ['Tamanho real: 27 cm de largura e 8 c']);
  assert.ok(!(await p.isHidden('#ver')));
  assert.ok((await p.evaluate(() => vistos)).every(([t, oculto]) => oculto || t.startsWith('Tamanho')), 'câmera liberada antes da hora');
});
caso('trocar muito rápido e voltar ao mesmo prato não trava', async abrir => {
  const p = await abrir(); await tocar(p, 'Suco'); await pronto(p);
  for (const l of [['Bisteca', 'Hambúrguer', 'Suco'], ['Jarra', 'Suco'], ['Suco']]) { await tocar(p, ...l); await pronto(p); assert.match(await aviso(p), /: 7 cm de largura e 15/); }
  await tocar(p, 'Jarra'); await espera(120); await tocar(p, 'Suco'); await pronto(p); assert.match(await aviso(p), /: 7 cm de largura e 15/);
});
caso('Android: câmera que não abre esconde o botão e explica', async abrir => {
  const p = await abrir({inicio: () => { const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.href.startsWith('intent:')) location.hash = '#model-viewer-no-ar-fallback'; else c.call(this); }; }});
  await tocar(p, 'Suco'); await pronto(p); await p.click('#ver');
  await p.waitForFunction(() => /não abriu/.test(document.getElementById('aviso').textContent), null, {timeout: 5000});
  assert.ok(await p.isHidden('#ver')); assert.ok(await p.evaluate(() => document.getElementById('janela').open));
});
const iphone = {aparelho: 'iPhone 13', contexto: {userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1'},
  inicio: () => { window.webkit = {messageHandlers: {}}; window.abriu = []; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.rel === 'ar') abriu.push(this.href); else c.call(this); }; }};
caso('iPhone: avisa que está preparando e o toque duplo abre uma vez só', async abrir => {
  const p = await abrir(iphone); await tocar(p, 'Suco'); await pronto(p); await gravar(p);
  await p.evaluate(() => { document.getElementById('ver').click(); document.getElementById('ver').click(); });
  await p.waitForFunction(() => abriu.length > 0, null, {timeout: 20000}); await espera(1200);
  assert.equal((await p.evaluate(() => abriu)).length, 1); assert.match((await p.evaluate(() => abriu))[0], /^blob:.*allowsContentScaling=0/);
  assert.ok((await p.evaluate(() => vistos)).some(([t]) => /Preparando/.test(t))); assert.ok(await p.isEnabled('#ver')); assert.match(await aviso(p), /^Tamanho/);
});
caso('navegador de celular sem câmera: avisa e oferece copiar o link', async abrir => {
  const p = await abrir({contexto: {userAgent: 'Mozilla/5.0 (Android 14; Mobile; rv:130.0) Gecko/130.0 Firefox/130.0'}});
  assert.match(await p.textContent('#aparelho p'), /Chrome/); assert.ok(await p.isVisible('#aparelho button'));
  await tocar(p, 'Suco'); await pronto(p); assert.ok(await p.isHidden('#ver')); assert.match(await aviso(p), /Chrome/);
});
caso('o dedo vira o prato em todas as direções e o fundo não rola', async abrir => {
  const p = await abrir(); await p.evaluate(() => scrollTo({top: 1500, behavior: 'instant'})); await tocar(p, 'Picanha'); await pronto(p); await espera(500);
  const angulo = () => p.evaluate(() => { const o = document.getElementById('mv').getCameraOrbit(); return [o.theta, o.phi]; }), antes = await angulo(), y = await p.evaluate(() => scrollY);
  const c = await p.context().newCDPSession(p), toque = (type, x, y) => c.send('Input.dispatchTouchEvent', {type, touchPoints: type === 'touchEnd' ? [] : [{x, y}]});
  await toque('touchStart', 200, 400); for (let i = 1; i <= 12; i++) { await toque('touchMove', 200, 400 - i * 12); await espera(16); } await toque('touchEnd'); await espera(700);
  const depois = await angulo(); assert.ok(Math.abs(depois[1] - antes[1]) > .1, `não inclinou: ${antes[1]} ${depois[1]}`); assert.equal(await p.evaluate(() => scrollY), y);
  await p.keyboard.press('Escape'); await p.evaluate(() => scrollBy({top: 300, behavior: 'instant'})); assert.ok(await p.evaluate(() => scrollY) > y, 'o fundo ficou preso depois de fechar');
});
caso('dentro da vitrine, o visualizador só é baixado quando a pessoa pede', async abrir => {
  const p = await abrir({rotas: {'**/moldura.html': r => r.fulfill({contentType: 'text/html', body: '<iframe src="6-cardapio-ar/index.html" width=390 height=760></iframe>'})}, endereco: base.replace('6-cardapio-ar/index.html', 'moldura.html')});
  await espera(4000); assert.equal(p.pedidos3d, 0);
  await p.frames()[1].evaluate(() => document.querySelector('article .botao').click()); await espera(500); assert.equal(p.pedidos3d, 1);
});
caso('visualizador ou modelo que falha: avisa e se recupera, sem baixar os outros de novo', async abrir => {
  const p = await abrir({ver3d: visualizador && ((r, vez) => vez === 1 ? r.abort() : r.fulfill({body: visualizador, contentType: 'text/javascript', headers: {'access-control-allow-origin': '*'}}))});
  if (visualizador) { await tocar(p, 'Suco'); await p.waitForFunction(() => /Não foi possível/.test(document.getElementById('aviso').textContent)); }
  await tocar(p, 'Suco'); await pronto(p);
  let vez = 0; await p.route('**/jarra.glb*', r => vez++ ? r.continue() : r.abort());
  await tocar(p, 'Jarra'); await p.waitForFunction(() => /Não foi possível/.test(document.getElementById('aviso').textContent)); await tocar(p, 'Jarra'); await pronto(p); assert.match(await aviso(p), /16 cm/);
  const pedidos = []; p.on('request', q => pedidos.push(q.url())); await tocar(p, 'Suco'); await pronto(p); assert.ok(!pedidos.some(u => /suco\.glb.*t=/.test(u)), pedidos.join());
});
caso('aparelho sem 3D: explica e não baixa nada à toa', async abrir => {
  const p = await abrir({inicio: () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/.test(t) ? null : g.call(this, t, ...r); }; }});
  await tocar(p, 'Suco'); await espera(3000); assert.match(await aviso(p), /não consegue mostrar/); assert.equal(p.pedidos3d, 0);
});
caso('download lento: avisa a lentidão, sem falar demais no leitor de tela', async abrir => {
  const p = await abrir(); await tocar(p, 'Suco'); await pronto(p); await gravar(p);
  const c = await p.context().newCDPSession(p); await c.send('Network.emulateNetworkConditions', {offline: false, latency: 200, downloadThroughput: 32000, uploadThroughput: 32000});
  await tocar(p, 'Costela'); await pronto(p); const textos = (await p.evaluate(() => vistos)).map(([t]) => t).filter((t, i, l) => t !== l[i - 1]);
  assert.ok(textos.some(t => /lenta/.test(t)), 'sem aviso de lentidão: ' + textos.join(' | ')); assert.ok(textos.length <= 9, `${textos.length} avisos`);
});
caso('prato só com foto não parece botão, e os créditos levam à obra e à licença', async abrir => {
  const p = await abrir(); const v = await p.evaluate(() => { const a = [...document.querySelectorAll('article')].filter(a => !a.querySelector('.botao')); return {n: a.length, botoes: a.filter(x => x.querySelector('button')).length, rotulo: a.every(x => /Só foto/.test(x.textContent)), creditos: [...document.querySelectorAll('#creditos p')].map(c => [...c.querySelectorAll('a')].map(l => l.href))}; });
  assert.deepEqual([v.n, v.botoes, v.rotulo], [5, 0, true]); assert.equal(v.creditos.length, 5);
  for (const [obra, licenca] of v.creditos) { assert.match(obra, /sketchfab\.com\/3d-models\/(?!none)/); assert.equal(licenca, 'https://creativecommons.org/licenses/by/4.0/'); }
});

// ---------- As animações ----------
const irPara = (p, f) => p.evaluate(f => scrollTo({top: (document.getElementById('cena').offsetHeight - innerHeight) * f, behavior: 'instant'}), f);
caso('abertura: o prato gira com a rolagem, a régua chega ao tamanho real e o botão abre o 3D', async abrir => {
  const p = await abrir({contexto: {viewport: {width: 390, height: 664}}}); await p.waitForResponse(/giro\.webp/); await espera(600);
  const retrato = () => p.evaluate(() => document.querySelector('#giro canvas').toDataURL().slice(-4000)), parado = await retrato();
  assert.ok(await p.isHidden('#giro .botao')); await irPara(p, .3); await espera(1200); assert.notEqual(await retrato(), parado, 'não girou');
  await irPara(p, 1); await espera(1500); assert.equal(await p.textContent('.regua b'), '32 cm'); assert.equal(await retrato(), parado, 'não terminou de frente');
  const regua = await p.evaluate(() => { const r = document.querySelector('.regua').getBoundingClientRect(), b = document.querySelector('#giro .botao').getBoundingClientRect(), n = document.querySelector('.pilula').getBoundingClientRect(); return [r.left >= 0, r.right <= innerWidth, b.bottom < n.top]; }); assert.deepEqual(regua, [true, true, true]);
  await p.click('#giro .botao'); await pronto(p); assert.match(await aviso(p), /: 32 cm/); assert.deepEqual(p.erros, []);
});
caso('quem pediu menos movimento vê tudo parado e completo', async abrir => {
  const p = await abrir({contexto: {reducedMotion: 'reduce'}}); await espera(2500);
  const v = await p.evaluate(() => ({anima: document.documentElement.classList.contains('anima'), efeitos: document.querySelectorAll('.efeito').length, cm: document.querySelector('.regua b').textContent, mexendo: document.getAnimations().length, h1: document.querySelector('h1').innerText}));
  assert.deepEqual(v, {anima: false, efeitos: 0, cm: '32 cm', mexendo: 0, h1: 'Casa Norte.'}); assert.ok(await p.isVisible('#giro .botao'));
});
caso('sem o arquivo das animações o cardápio funciona inteiro', async abrir => {
  const p = await abrir({rotas: {'**/animacoes.js': r => r.abort()}}); await tocar(p, 'Suco'); await pronto(p); assert.match(await aviso(p), /7 cm de largura/); assert.ok(await p.isVisible('.pilula'));
});
caso('internet fraca não baixa as vistas do giro', async abrir => {
  const p = await abrir({inicio: () => Object.defineProperty(navigator, 'connection', {value: {effectiveType: '3g'}})}), pedidos = []; p.on('request', q => pedidos.push(q.url()));
  await irPara(p, .5); await espera(1500); assert.ok(!pedidos.some(u => u.includes('giro.webp'))); assert.deepEqual(p.erros, []);
});
caso('a mesa da reserva acompanha as pessoas e o horário', async abrir => {
  const p = await abrir(), lugares = () => p.evaluate(() => [...document.querySelectorAll('.lugar')].filter(g => /scale\(1\)/.test(g.style.transform)).length);
  assert.equal(await lugares(), 2); for (const n of [8, 1, 5]) { await p.evaluate(n => document.querySelector(`#pessoas input[value="${n}"]`).click(), n); assert.equal(await lugares(), n); }
  await p.evaluate(() => document.querySelector('#horas input[value="20:30"]').click()); assert.equal(await p.textContent('.mesa p'), 'Mesa para 5, às 20:30');
  assert.equal(await p.evaluate(() => document.querySelector('.hora').style.transform), 'rotate(615deg)');
});
caso('com a janela aberta o fundo para de gastar o aparelho, e depois volta', async abrir => {
  const p = await abrir({inicio: () => { window.desenhos = 0; const d = CanvasRenderingContext2D.prototype.clearRect; CanvasRenderingContext2D.prototype.clearRect = function (...a) { if (this.canvas.closest?.('main')) desenhos++; return d.apply(this, a); }; }});
  const conta = async () => { await p.evaluate(() => { desenhos = 0; }); await espera(700); return p.evaluate(() => desenhos); };
  assert.ok(await conta() > 0); await tocar(p, 'Suco'); await pronto(p); await espera(300); assert.equal(await conta(), 0); await p.keyboard.press('Escape'); await espera(200); assert.ok(await conta() > 0);
});
caso('arrastar os queridinhos com o mouse não abre prato; clicar abre', async abrir => {
  const p = await abrir({aparelho: 'Desktop Chrome'}); await p.evaluate(() => document.querySelector('#queridos').scrollIntoView({block: 'center', behavior: 'instant'})); await espera(400);
  const c = await p.locator('.querido').first().boundingBox(), x = c.x + 250, y = c.y + 200; await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x - 200, y, {steps: 8}); await p.mouse.up(); await espera(300);
  assert.ok(!await p.evaluate(() => document.getElementById('janela').open)); assert.ok(await p.evaluate(() => document.getElementById('queridos').scrollLeft) > 50);
  await p.mouse.move(700, y); await p.mouse.down(); await p.mouse.up(); assert.ok(await p.evaluate(() => document.getElementById('janela').open));
});
