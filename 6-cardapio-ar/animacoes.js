// AS ANIMAÇÕES. Cada parte se mexe como a comida dela: a brasa solta fagulha, o prato quente solta vapor,
// o lanche cai na tábua e o suco balança. A página funciona inteira sem este arquivo.
(() => {
const {calmo, fraca, abrir} = window.CASA, raiz = document.documentElement;
const $ = s => document.querySelector(s), todos = s => [...document.querySelectorAll(s)];
const el = (tag, classe, texto) => { const e = document.createElement(tag); if (classe) e.className = classe; if (texto) e.textContent = texto; return e; };
const entre = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), sorte = (a, b) => a + Math.random() * (b - a);
const trecho = (v, a, b) => { const t = entre((v - a) / (b - a)); return t * t * (3 - 2 * t); };   // 0 antes de a, 1 depois de b, suave no meio
const janela = $('#janela');

// ---------- A mesa da reserva: um lugar para cada pessoa e o relógio no horário escolhido ----------
const mesa = el('div', 'mesa'), NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg'), dizer = el('p');
svg.setAttribute('viewBox', '0 0 240 240'); svg.setAttribute('aria-hidden', 'true');
svg.innerHTML = '<circle class="tampo" cx="120" cy="120" r="112"/>' + Array.from({length: 8}, () => '<g class="lugar"><circle r="20"/><circle r="13"/><path d="M-29-13v26M29-13v26"/></g>').join('')
  + '<circle class="relogio" cx="120" cy="120" r="30"/><path class="hora" d="M120 120v-15"/><path class="minuto" d="M120 120v-23"/>';
mesa.append(svg, dizer); $('#horas').closest('fieldset').after(mesa);
let volta = 0;
function arrumar() {
  const f = $('#form').elements, n = +f.pessoas.value, hora = f.hora.value;
  [...svg.querySelectorAll('.lugar')].forEach((g, i) => { g.style.transform = `translate(120px,120px) rotate(${i < n ? i * 360 / n : 360}deg) translateY(-76px) scale(${i < n ? 1 : 0})`; });
  mesa.classList.toggle('marcada', !!hora);
  if (hora) { const [h, m] = hora.split(':').map(Number); volta = h * 60 + m; }
  svg.querySelector('.hora').style.transform = `rotate(${volta / 2}deg)`; svg.querySelector('.minuto').style.transform = `rotate(${volta * 6}deg)`;
  dizer.textContent = `Mesa para ${n}${hora ? ', às ' + hora : '. Escolha o horário.'}`;
}
$('#form').addEventListener('change', arrumar); arrumar();

// ---------- O marcador da barra de baixo escorrega de um botão para o outro ----------
const barra = $('.pilula'), marca = el('span', 'marca');
barra.prepend(marca); barra.classList.add('viva');
const marcar = () => { const a = barra.querySelector('.aqui'); if (a) marca.style.cssText = `width:${a.offsetWidth}px;transform:translateX(${a.offsetLeft}px)`; };
new MutationObserver(marcar).observe(barra, {subtree: true, attributes: true, attributeFilter: ['class']});
addEventListener('resize', marcar); document.fonts?.ready.then(marcar); marcar();

// ---------- A abertura: o prato gira com a rolagem e a régua mostra o tamanho ----------
const cena = $('#cena'), giro = $('#giro'), G = window.GIRO, tela = giro.querySelector('canvas'), regua = giro.querySelector('.regua'), numero = regua.querySelector('b');
const capa = new Image(), folha = new Image();
const botaoCena = giro.querySelector('button'); botaoCena.onclick = () => abrir(ITENS.find(p => p.id === G.prato));
regua.style.left = G.regua[0] * 100 + '%'; regua.style.right = (1 - G.regua[1]) * 100 + '%'; numero.textContent = G.cm + ' cm';
let puxao = 0, embalo = 0, segurando = null, ultima = '';
// Uma vista do prato. Parado, usa a capa nítida; girando, usa a folha com as 24 vistas.
function pintar(graus) {
  const c = tela.getContext('2d'), i = ((Math.round(graus / 360 * G.vistas) % G.vistas) + G.vistas) % G.vistas, girando = i !== 0 && folha.complete && folha.naturalWidth;
  const chave = [girando ? i : 'capa', tela.width, capa.complete].join(); if (chave === ultima) return; ultima = chave;
  c.clearRect(0, 0, tela.width, tela.height);
  if (girando) c.drawImage(folha, i % G.colunas * G.largura, Math.floor(i / G.colunas) * G.altura, G.largura, G.altura, 0, 0, tela.width, tela.height);
  else if (capa.naturalWidth) c.drawImage(capa, ...G.recorte, 0, 0, tela.width, tela.height);
}
function medirCena() {
  const w = Math.round(tela.clientWidth * Math.min(devicePixelRatio, 2));
  if (w && w !== tela.width) { tela.width = w; tela.height = Math.round(w * G.altura / G.largura); }
  pintar(calmo ? 0 : puxao);
}
capa.onload = medirCena; capa.src = `modelos/${G.prato}.webp`; new ResizeObserver(medirCena).observe(tela);
if (calmo) return;   // Quem pediu menos movimento no aparelho para por aqui: tudo aparece, nada se mexe.

raiz.classList.add('anima');
// ---------- O motor: um relógio só, que roda apenas para o que está na tela ----------
const vivas = new Set(); let ligado = false, antes = 0, nivel = 1, lentos = 0, quadros = 0;
function bater(agora) {
  const dt = Math.min(.05, (agora - antes) / 1000 || .016); antes = agora;
  // Celular que não dá conta: corta as partículas pela metade e, se ainda assim engasgar, desliga.
  if (++quadros > 20) { lentos += dt > .034 ? 1 : 0; if (quadros > 80) { if (lentos > 30 && nivel) { nivel = nivel === 1 ? .5 : 0; raiz.classList.toggle('leve', !nivel); } quadros = 20; lentos = 0; } }
  for (const v of vivas) if (v.naJanela === janela.open && v.passo(dt, agora / 1000) === false) vivas.delete(v);
  velocidade *= Math.exp(-dt * 6);
  ligado = vivas.size > 0 && !document.hidden && [...vivas].some(v => v.naJanela === janela.open);
  if (ligado) requestAnimationFrame(bater);
}
const acordar = () => { if (!ligado && vivas.size && !document.hidden) { ligado = true; quadros = 0; lentos = 0; antes = performance.now(); requestAnimationFrame(bater); } };
document.addEventListener('visibilitychange', acordar); janela.addEventListener('close', acordar);
const vista = new IntersectionObserver(l => { for (const e of l) { const v = e.target.cenaViva; if (e.isIntersecting) { vivas.add(v); v.entrou?.(); } else { vivas.delete(v); v.saiu?.(); } } acordar(); });
const observar = (alvo, v) => { v.naJanela = false; alvo.cenaViva = v; vista.observe(alvo); };
function quadro(dono, antesDe) {
  const c = el('canvas', 'efeito'); c.setAttribute('aria-hidden', 'true'); dono.insertBefore(c, antesDe || null);
  const x = c.getContext('2d'); let w = 0, h = 0;
  new ResizeObserver(() => { const d = Math.min(devicePixelRatio, 1.5); w = c.clientWidth; h = c.clientHeight; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); }).observe(c);
  return {x, limpar() { x.clearRect(0, 0, w, h); return [w, h]; }};
}
const luz = (cores, r = 32) => { const c = el('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'), g = x.createRadialGradient(r, r, 0, r, r, r); cores.forEach(([p, cor]) => g.addColorStop(p, cor)); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c; };
const FAGULHA = luz([[0, '#fff3cf'], [.14, '#ffb84d'], [.4, '#ff6a1a66'], [1, '#ff3c0000']]), FUMACA = luz([[0, '#fff6ea30'], [.5, '#fff6ea14'], [1, '#fff6ea00']]);

// Fagulhas que sobem. O dedo passando perto espalha.
let dedo = null; const soltar = () => { dedo = null; };
addEventListener('pointermove', e => { dedo = {x: e.clientX, y: e.clientY}; }, {passive: true}); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
let velocidade = 0, ultimoY = scrollY;
addEventListener('scroll', () => { velocidade = entre(scrollY - ultimoY, -90, 90); ultimoY = scrollY; }, {passive: true});
function brasa(dono, antesDe, quantas) {
  const q = quadro(dono, antesDe), nova = inicio => ({x: Math.random(), y: inicio ? Math.random() : 1.05, v: sorte(.09, .28), r: sorte(3, 11), f: sorte(0, 9), dx: 0});
  const lista = Array.from({length: quantas}, () => nova(true));
  return {calor: 1, passo(dt, t) {
    const [w, h] = q.limpar(); if (!w || !nivel) return;
    const area = dedo && q.x.canvas.getBoundingClientRect(); q.x.globalCompositeOperation = 'lighter';
    lista.slice(0, quantas * nivel).forEach((p, i) => {
      p.y -= p.v * dt * this.calor + velocidade * dt * .02; p.x += Math.sin(t * 1.7 + p.f) * dt * .03 + p.dx * dt; p.dx *= .94;
      if (area) { const ax = p.x * w - (dedo.x - area.left), ay = p.y * h - (dedo.y - area.top), d = Math.hypot(ax, ay); if (d < 90) { p.dx += ax / 90 * .12; p.y += ay / 90 * dt * .8; } }
      if (p.y < -.05 || p.y > 1.2) Object.assign(p, nova());
      const r = p.r * (.75 + .25 * Math.sin(t * 9 + p.f)); q.x.globalAlpha = entre(p.y * 1.5) * (.75 + .25 * Math.sin(t * 5 + p.f * 3));
      q.x.drawImage(FAGULHA, p.x * w - r, p.y * h - r, r * 2, r * 2);
    });
    q.x.globalAlpha = 1;
  }};
}
// Vapor que sai do prato quente.
function vapor(dono) {
  const q = quadro(dono), nova = y => ({x: sorte(.25, .75), y, v: sorte(.1, .18), r: sorte(26, 60), f: sorte(0, 9)}), lista = Array.from({length: 14}, () => nova(Math.random()));
  return {passo(dt, t) {
    const [w, h] = q.limpar(); if (!w || !nivel) return;
    lista.slice(0, 14 * nivel).forEach(p => {
      p.y -= p.v * dt; if (p.y < -.25) Object.assign(p, nova(.75));
      const r = p.r * (1.9 - p.y); q.x.globalAlpha = entre((.8 - p.y) * 4) * entre((p.y + .25) * 2.2);
      q.x.drawImage(FUMACA, p.x * w + Math.sin(t * .9 + p.f + p.y * 5) * 26 - r, p.y * h - r, r * 2, r * 2);
    });
    q.x.globalAlpha = 1;
  }};
}
// Suco que enche o fundo e balança com a rolagem.
function suco(dono, antesDe) {
  const q = quadro(dono, antesDe), bolhas = Array.from({length: 12}, () => ({x: Math.random(), y: Math.random(), r: sorte(1.5, 5), v: sorte(.1, .25)}));
  let nivelSuco = 0, onda = 0, forca = 0;
  return {entrou() { nivelSuco = 0; forca = 26; }, passo(dt, t) {
    const [w, h] = q.limpar(); if (!w) return; const x = q.x;
    nivelSuco += (.56 - nivelSuco) * dt * 1.6; forca += (4 + Math.abs(velocidade) * .5 - forca) * dt * 2.2; onda += dt * (2 + forca * .08);
    const fundo = x.createLinearGradient(0, h * .35, 0, h); fundo.addColorStop(0, '#d9700c'); fundo.addColorStop(1, '#5c2503');
    [['#7a3305', 1.25, 12], [fundo, 1, 0]].forEach(([cor, k, sobe]) => {
      x.fillStyle = cor; x.beginPath(); x.moveTo(0, h);
      for (let i = 0; i <= w + 12; i += 12) x.lineTo(i, h * (1 - nivelSuco) - sobe + Math.sin(i / w * 5 * k + onda * k) * forca * .55 + Math.sin(i / w * 9 - onda * 1.4) * forca * .22);
      x.lineTo(w + 12, h); x.fill();
    });
    x.fillStyle = '#ffd07a99';
    if (nivel) for (const b of bolhas) { b.y -= b.v * dt; if (b.y < 0) b.y = 1; x.beginPath(); x.arc(b.x * w + Math.sin(t * 2 + b.r) * 4, h - (1 - b.y) * h * (nivelSuco - .06), b.r, 0, 7); x.fill(); }
  }};
}
// Lanche que cai na tábua e quica.
const MOLA = 'cubic-bezier(.3,0,.8,.5)', cair = img => ({entrou() {
  const base = getComputedStyle(img).transform, b = base === 'none' ? '' : base;
  img.animate([
    {transform: `translateY(-115%) rotate(-14deg) ${b}`, easing: MOLA}, {transform: `translateY(0) scale(1.07,.9) ${b}`, offset: .45, easing: 'ease-out'},
    {transform: `translateY(-13%) rotate(3deg) ${b}`, offset: .66, easing: 'ease-in'}, {transform: `translateY(0) scale(1.03,.96) ${b}`, offset: .84, easing: 'ease-out'}, {transform: b || 'none'}], {duration: 950});
}, passo: () => false});

const JEITOS = {'da-brasa': img => brasa(img.parentElement, img, 22), 'pratos-da-casa': img => vapor(img.parentElement), 'bebidas': img => suco(img.parentElement, img), 'lanches': cair};
for (const [secao, jeito] of Object.entries(JEITOS)) for (const img of todos(`.porta[href="#${secao}"] img, #${secao} .foto img`)) observar(img.parentElement, jeito(img));

// ---------- A abertura, passo a passo ----------
const h1 = $('h1'); h1.setAttribute('aria-label', h1.textContent); let letra = 0;
for (const no of [...h1.childNodes]) {
  const alvo = no.nodeType === 3 ? h1 : no, letras = [...no.textContent].map(l => { const s = el('span', 'letra', l); s.setAttribute('aria-hidden', 'true'); s.style.animationDelay = .15 + letra++ * .07 + 's'; return s; });
  if (no.nodeType === 3) no.replaceWith(...letras); else no.replaceChildren(...letras);
}
const fogo = brasa($('#topo'), $('#topo').firstChild, 46), textos = todos('#topo>:not(canvas):not(#giro)');
const quantoAndou = () => { const c = cena.getBoundingClientRect(), sobra = c.height - innerHeight; return sobra > 80 ? entre(-c.top / sobra) : null; };
let suave = 0;
observar(cena, {passo(dt, t) {
  fogo.passo(dt, t);
  // Tela baixa demais para prender a cena: o prato só gira enquanto passa.
  const p = quantoAndou(), solto = p === null, alvo = solto ? -giro.getBoundingClientRect().top / innerHeight * 200 : trecho(p, .04, .6) * 360;
  suave += (alvo - suave) * Math.min(1, dt * 10);
  if (segurando === null) { puxao += embalo * dt; embalo *= Math.exp(-dt * 2.5); if (Math.abs(embalo) < 30) puxao += (Math.round(puxao / 360) * 360 - puxao) * Math.min(1, dt * 3); }
  pintar(suave + puxao);
  const some = solto ? 0 : trecho(p, .06, .32), mede = solto ? 1 : trecho(p, .58, .78), chama = solto ? 1 : trecho(p, .78, .9);
  fogo.calor = 1 + some * 1.6; giro.style.setProperty('--calor', .35 + some * .65);
  textos.forEach((e, i) => { e.style.opacity = 1 - some; e.style.transform = `translateY(${-some * (50 + i * 14)}px)`; e.style.pointerEvents = some > .6 ? 'none' : ''; });
  if (solto) giro.style.transform = ''; else { const sobra = (giro.offsetTop + giro.offsetHeight / 2) - innerHeight * .46; giro.style.transform = `translateY(${-some * sobra}px) scale(${1 + some * .06})`; }
  regua.style.setProperty('--p', mede); regua.style.opacity = mede > .01 ? 1 : 0; numero.textContent = Math.round(G.cm * mede) + ' cm';
  botaoCena.style.opacity = chama; botaoCena.style.transform = `translate(-50%,${(1 - chama) * 24}px)`; botaoCena.style.visibility = chama > .05 ? '' : 'hidden';
}});
// O dedo também gira: de lado roda o prato, para cima e para baixo rola a página.
tela.addEventListener('pointerdown', e => { segurando = {x: e.clientX, t: e.timeStamp}; embalo = 0; tela.setPointerCapture(e.pointerId); });
tela.addEventListener('pointermove', e => { if (!segurando) return; const dx = segurando.x - e.clientX, dt = Math.max(1, e.timeStamp - segurando.t); puxao += dx * .9; embalo = entre(dx * .9 / dt * 1000, -900, 900); segurando = {x: e.clientX, t: e.timeStamp}; });
for (const n of ['pointerup', 'pointercancel']) tela.addEventListener(n, () => { segurando = null; });
// As 24 vistas só são baixadas depois que a página abriu; em internet fraca, o prato fica parado. Na vitrine, espera a pessoa mexer.
const buscarGiro = () => { if (!folha.src && !fraca()) folha.src = 'modelos/giro.webp'; };
if (window.top === window) { if (document.readyState === 'complete') buscarGiro(); else addEventListener('load', buscarGiro); }
else for (const n of ['scroll', 'pointerdown']) addEventListener(n, buscarGiro, {once: true, passive: true});

// ---------- Títulos que acendem ----------
const acende = new IntersectionObserver(l => { for (const e of l) if (e.isIntersecting) { e.target.classList.add('aceso'); acende.unobserve(e.target); } }, {rootMargin: '0px 0px -12% 0px'});
for (const h of todos('.bloco>h2,.porta h2')) { h.classList.add('acende'); acende.observe(h); }

// ---------- Queridinhos: roda de cartões, com arrasto no mouse ----------
const trilho = $('#queridos'), cartoes = [...trilho.children]; let pega = null, arrastou = false, marcado = false;
const rodar = () => { marcado = false; const meio = trilho.scrollLeft + trilho.clientWidth / 2; for (const c of cartoes) { const d = entre((c.offsetLeft - trilho.offsetLeft + c.offsetWidth / 2 - meio) / c.offsetWidth, -1.5, 1.5); c.style.transform = `perspective(900px) rotateY(${-d * 26}deg) scale(${1 - Math.abs(d) * .1})`; c.firstChild.style.transform = `translateX(${d * -12}%) scale(${1.06 - Math.abs(d) * .04})`; } };
const pedirRoda = () => { if (!marcado) { marcado = true; requestAnimationFrame(rodar); } };
trilho.addEventListener('scroll', pedirRoda, {passive: true}); addEventListener('resize', pedirRoda); rodar();
trilho.addEventListener('pointerdown', e => { arrastou = false; if (e.pointerType === 'mouse') pega = {x: e.clientX, de: trilho.scrollLeft}; });
addEventListener('pointermove', e => { if (!pega) return; const d = e.clientX - pega.x; if (Math.abs(d) > 6) { arrastou = true; trilho.classList.add('arrasta'); } trilho.scrollLeft = pega.de - d; });
// Soltou: segue para o próximo cartão na direção do arrasto, em vez de voltar.
addEventListener('pointerup', e => {
  if (!pega) return; const foi = pega.x - e.clientX; pega = null; if (!arrastou) return;
  const folga = cartoes[0].offsetLeft, onde = cartoes.map(c => c.offsetLeft - folga), alvo = foi > 0 ? onde.find(x => x >= trilho.scrollLeft - 4) ?? onde.at(-1) : onde.findLast(x => x <= trilho.scrollLeft + 4) ?? 0;
  trilho.scrollTo({left: alvo, behavior: 'smooth'}); setTimeout(() => { if (!pega) trilho.classList.remove('arrasta'); }, 600);
});
trilho.addEventListener('dragstart', e => e.preventDefault());
trilho.addEventListener('click', e => { if (arrastou) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);

// ---------- Fagulhas que saltam do toque ----------
function faiscas(dono, naJanela) {
  const q = quadro(dono), lista = [], v = {naJanela, passo(dt) {
    q.limpar(); q.x.globalCompositeOperation = 'lighter';
    for (let i = lista.length; i--;) { const p = lista[i]; p.vida -= dt; if (p.vida <= 0) { lista.splice(i, 1); continue; } p.vy += 620 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const r = p.r * entre(p.vida * 2.4); q.x.drawImage(FAGULHA, p.x - r, p.y - r, r * 2, r * 2); }
    return lista.length > 0;
  }};
  return (x, y, n = 16, forca = 260) => { if (!nivel) return; for (let i = 0; i < n * nivel; i++) { const a = sorte(-Math.PI, 0), f = sorte(.35, 1) * forca; lista.push({x, y, vx: Math.cos(a) * f, vy: Math.sin(a) * f, r: sorte(4, 11), vida: sorte(.35, .9)}); } vivas.add(v); acordar(); };
}
const naPagina = faiscas(document.body, false), palco = $('.palco'), noPalco = faiscas(palco, true);
document.body.lastElementChild.classList.add('geral');
document.addEventListener('click', e => { const b = e.target.closest?.('.botao,.pilula a,.opcoes label'); if (b && !janela.contains(b) && e.clientX) naPagina(e.clientX, e.clientY); });

// ---------- O prato voa do cardápio para a janela, e o 3D nasce no lugar dele ----------
document.addEventListener('prato-abre', e => {
  const {origem} = e.detail, foto = $('#capa'); if (!origem) return;
  const de = origem.getBoundingClientRect(), para = foto.getBoundingClientRect(); if (!de.width || !para.height) return;
  foto.animate([{transform: `translate(${de.left + de.width / 2 - para.left - para.width / 2}px,${de.top + de.height / 2 - para.top - para.height / 2}px) scale(${Math.max(de.width / para.width, .3)}) rotate(-6deg)`}, {transform: 'none'}], {duration: 520, easing: 'cubic-bezier(.2,.9,.25,1.06)'});
});
document.addEventListener('prato-pronto', () => noPalco(palco.clientWidth / 2, palco.clientHeight * .62, 34, 420));
})();
