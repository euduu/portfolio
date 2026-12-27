// A PÁGINA: monta o cardápio, abre o 3D e envia a reserva. Os pratos ficam em dados.js.
(() => {
const $ = id => document.getElementById(id);
const el = (tag, texto, classe) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };
const arquivo = p => `modelos/${p.id}.glb?v=4`, capa = p => p.foto || `modelos/${p.id}.webp`;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

// O aparelho: a página já abre na versão certa
const meu = aparelho(navigator.userAgent, navigator.maxTouchPoints, document.createElement('a').relList.supports('ar'));
$('aparelho').querySelector('p').textContent = meu.aviso;
const copiar = $('aparelho').querySelector('button');
copiar.hidden = meu.camera || meu.sistema === 'outro';
copiar.onclick = async () => {
  const link = location.origin + location.pathname;
  try { await navigator.clipboard.writeText(link); copiar.textContent = 'Link copiado'; }
  catch { copiar.textContent = link; }
};

// O 3D
const mv = $('mv'), ver = $('ver');
let aberto = null;      // o prato na janela
let pedido = null;      // o endereço que o visualizador está buscando
let carregado = null;   // o endereço que ele terminou de mostrar
let lenta = false, demora, visualizador = null, quedas = 0;
const falhas = {};      // quantas vezes cada prato falhou: muda só o endereço dele, para baixar de novo
if (calmo) mv.removeAttribute('auto-rotate');
const avisar = texto => { if ($('aviso').textContent !== texto) $('aviso').textContent = texto; };
let tem3d = () => {
  const tela = document.createElement('canvas').getContext('webgl2'), tem = !!tela;
  if (tela) tela.getExtension('WEBGL_lose_context')?.loseContext();
  tem3d = () => tem; return tem;
};
// Sem botão de câmera, diz o motivo.
const contar = (nome, dados) => document.dispatchEvent(new CustomEvent(nome, {detail: dados}));   // para as animações
const semCamera = () => (meu.camera ? 'A câmera não abriu neste aparelho.' : meu.aviso);

// O visualizador pesa cerca de 1 MB: só é baixado quando a página já abriu, ou no primeiro toque num prato.
function carregarVisualizador() {
  if (visualizador) return;
  const s = visualizador = el('script'); s.type = 'module'; s.crossOrigin = 'anonymous';
  s.src = 'https://cdn.jsdelivr.net/npm/@google/model-viewer@4.4.0/dist/model-viewer.min.js' + (quedas ? '?t=' + quedas : '');
  // Falhou (internet caiu): na próxima vez tenta de novo, com outro endereço.
  s.onerror = () => { s.remove(); visualizador = null; quedas++; erro(); };
  document.head.append(s);
}
// Internet fraca, economia de dados ou página dentro da vitrine: não baixa nada antes da pessoa pedir.
// O iPhone não informa a rede; lá, uma página que demorou mais de 3 segundos para abrir já conta como lenta.
const rede = navigator.connection || {}, fraca = () => rede.saveData || /2g|3g/.test(rede.effectiveType) || performance.now() > 3000;
addEventListener('load', () => { if (window.top === window && !fraca() && tem3d()) setTimeout(carregarVisualizador, 2000); });

function erro(texto = 'Não foi possível carregar o 3D. Confira a internet e abra de novo.') {
  clearTimeout(demora); ver.hidden = true; avisar(texto);
}
function pronto() {
  clearTimeout(demora);
  // A medida vem do próprio modelo, em metros.
  const m = mv.getDimensions(), cm = v => Math.round(v * 100);
  ver.hidden = !mv.canActivateAR;
  if ($('janela').classList.contains('espera')) { $('janela').classList.remove('espera'); contar('prato-pronto', aberto); }
  avisar(`Tamanho real: ${cm(Math.max(m.x, m.z))} cm de largura e ${cm(m.y)} cm de altura.` + (mv.canActivateAR ? '' : ' ' + semCamera()));
}
function abrir(p, origem) {
  aberto = p;
  $('titulo').textContent = p.nome;
  $('valor').textContent = 'R$ ' + p.preco;
  $('texto').textContent = p.descricao;
  mv.setAttribute('alt', p.nome + ' em 3D');
  // Enquanto o 3D não chega, a imagem do prato fica no lugar dele.
  $('capa').src = `modelos/${p.id}.webp`; $('calor').style.transform = 'scaleX(.04)'; $('janela').classList.add('espera');
  $('janela').showModal();
  contar('prato-abre', {prato: p, origem});
  if (!tem3d()) return erro('Este aparelho não consegue mostrar o prato em 3D.');
  clearTimeout(demora); lenta = false; ver.hidden = true;
  avisar('Carregando o 3D...');
  mv.setAttribute('src', arquivo(p) + (falhas[p.id] ? '&t=' + falhas[p.id] : ''));
  carregarVisualizador();
  // O visualizador junta trocas rápidas numa só. Depois que ele assume o endereço, vemos se é o que já está na tela.
  Promise.resolve(mv.updateComplete).then(() => {
    const atual = mv.getAttribute('src');
    if (atual !== pedido) { pedido = atual; carregado = null; } else if (carregado === atual) pronto();
  });
  // Em internet lenta, avisa que ainda está baixando em vez de parecer travado.
  demora = setTimeout(() => { lenta = true; avisar('A internet está lenta. O 3D ainda está carregando...'); }, 10000);
}
mv.addEventListener('progress', e => {
  // De 25 em 25%, para o leitor de tela não falar sem parar.
  if (pedido && carregado !== pedido) $('calor').style.transform = `scaleX(${Math.max(.04, e.detail.totalProgress)})`;
  const parte = Math.floor(e.detail.totalProgress * 4) * 25;
  if (pedido && carregado !== pedido && parte > 0 && parte < 100) avisar(`${lenta ? 'A internet está lenta. ' : ''}Carregando o 3D... ${parte}%`);
});
mv.addEventListener('load', e => {
  const m = mv.getDimensions();
  // Um download cancelado também avisa "pronto": só vale o do prato aberto, e com o modelo na tela.
  if (e.detail.url !== mv.getAttribute('src') || !(m.x > 0)) return;
  carregado = pedido = e.detail.url;
  // Copo se olha de frente; prato se olha mais de cima.
  mv.cameraOrbit = `20deg ${m.y > Math.max(m.x, m.z) ? 78 : 56}deg 105%`; mv.jumpCameraToGoal();
  pronto();
});
mv.addEventListener('error', e => {
  const tipo = e.detail && e.detail.type;
  if (tipo !== 'loadfailure' && tipo !== 'webglcontextlost') return;
  if (aberto) falhas[aberto.id] = (falhas[aberto.id] || 0) + 1;
  carregado = null;
  if (tipo === 'loadfailure') erro(); else erro('O aparelho ficou sem memória para o 3D. Feche e abra de novo.');
});

// A câmera
ver.onclick = async () => {
  if (ver.disabled) return;
  // No iPhone o prato é convertido na hora, e isso pode levar alguns segundos.
  const src = carregado; ver.disabled = true; avisar('Preparando a câmera...');
  let abriu = true;
  try { await mv.activateAR(); } catch { abriu = false; }
  ver.disabled = false;
  if (carregado && carregado === src) { pronto(); if (!abriu) avisar('A câmera não abriu. Tente de novo.'); }
};
// O Android só avisa depois que não conseguiu abrir.
mv.addEventListener('ar-status', e => { if (e.detail.status === 'failed') setTimeout(() => { if (carregado) pronto(); }); });
$('janela').addEventListener('click', e => { if (e.target === $('janela')) $('janela').close(); });
// O aviso de "fechou" pode chegar depois que o prato seguinte já abriu: aí o aviso de lentidão continua valendo.
$('janela').addEventListener('close', () => { if (!$('janela').open) clearTimeout(demora); });

window.CASA = {calmo, fraca, abrir};

// O cardápio
const id = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\W+/g, '-');
const imagem = p => { const i = el('img'); i.loading = 'lazy'; i.decoding = 'async'; i.width = 650; i.height = 650; i.alt = ''; i.src = capa(p); if (p.secao === 'Bebidas') i.className = 'copo'; if (p.foto) i.className = 'real'; return i; };
const botaoVer = p => { const b = el('button', 'Ver na sua mesa ↗', 'botao'); b.type = 'button'; b.onclick = () => abrir(p, b.closest('article').querySelector('img')); return b; };
// Os cartões grandes que levam a cada parte: título, nome do botão e o prato da foto.
const PORTAS = {'Da brasa': ['À brasa', 'Ver as carnes', 'picanha'], 'Pratos da casa': ['No prato', 'Ver os pratos', 'salmao'], 'Lanches': ['No pão', 'Ver os lanches', 'burger'], 'Bebidas': ['Na jarra', 'Ver as bebidas', 'jarra']};
for (const [secao, [titulo, rotulo, prato]] of Object.entries(PORTAS)) {
  const porta = el('a', '', 'porta'), texto = el('div');
  porta.href = '#' + id(secao);
  texto.append(el('h2', titulo), el('span', rotulo + ' ↗', 'botao'));
  porta.append(imagem(ITENS.find(p => p.id === prato)), texto); $('portas').append(porta);
}
for (const nome of ['picanha', 'burger', 'frango', 'ancho']) {
  const p = ITENS.find(x => x.id === nome), cartao = el('button', '', 'querido'); cartao.type = 'button'; cartao.onclick = () => abrir(p, cartao.querySelector('img'));
  cartao.append(imagem(p), el('span', p.nome)); $('queridos').append(cartao);
}
let caixa;
for (const p of ITENS) {
  if (!caixa || caixa.id !== id(p.secao)) {
    caixa = el('section', '', 'bloco'); caixa.id = id(p.secao); caixa.append(el('p', 'Cardápio', 'olho'), el('h2', p.secao)); $('cardapio').append(caixa);
  }
  const item = el('article'), foto = el(p.semAR ? 'div' : 'button', '', 'foto'), linha = el('div', '', 'linha');
  if (!p.semAR) { foto.type = 'button'; foto.tabIndex = -1; foto.setAttribute('aria-hidden', 'true'); foto.onclick = () => abrir(p, foto.querySelector('img')); }
  foto.append(imagem(p));
  linha.append(el('h3', p.nome), el('span', 'R$ ' + p.preco, 'preco'));
  item.append(foto, linha, el('p', p.descricao));
  if (p.harmonizacao) item.append(el('p', 'Harmoniza com ' + p.harmonizacao, 'harmonia'));
  item.append(p.semAR ? el('p', 'Só foto, ainda sem 3D', 'sofoto') : botaoVer(p)); caixa.append(item);
  if (p.credito) {
    // A licença CC BY pede obra, autor, link da licença e o que foi mudado.
    const credito = el('p', p.nome + ': '), obra = el('a', p.credito.obra), licenca = el('a', 'CC BY 4.0');
    obra.href = p.credito.link; licenca.href = 'https://creativecommons.org/licenses/by/4.0/';
    credito.append(obra, `, de ${p.credito.autor}, `, licenca, `. Modificado: ${p.credito.mudancas}.`); $('creditos').append(credito);
  }
}

// Marca na barra onde a pessoa está
function situar() {
  const passou = s => $(s).getBoundingClientRect().top <= innerHeight * .5;
  const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const onde = fim || passou('chegar') ? '#chegar' : passou('reserva') ? '#reserva' : '#portas';
  for (const a of document.querySelectorAll('.pilula a')) a.classList.toggle('aqui', a.hash === onde);
}
addEventListener('scroll', situar, {passive: true}); situar();

// A reserva
const opcoes = (alvo, nome, valores, marcado) => valores.forEach(v => {
  const l = el('label'), i = el('input'); i.type = 'radio'; i.name = nome; i.value = v; i.checked = v === marcado; l.append(i, el('span', v)); $(alvo).append(l);
});
opcoes('pessoas', 'pessoas', ['1', '2', '3', '4', '5', '6', '7', '8'], '2');
opcoes('horas', 'hora', ['19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00']);
// A data e a hora do aparelho da pessoa: 'AAAA-MM-DDTHH:MM'. Vista na hora do envio, porque a página pode ficar aberta de um dia para o outro.
const agoraLocal = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16); };
$('form').elements.data.min = agoraLocal().slice(0, 10);
$('form').addEventListener('input', () => { $('falta').textContent = ''; });
$('form').onsubmit = e => {
  e.preventDefault();
  const r = mensagemReserva(Object.fromEntries(new FormData(e.target)), ...agoraLocal().split('T'));
  $('falta').textContent = r.falta || '';
  if (r.texto) window.open('https://wa.me/?text=' + encodeURIComponent(r.texto), '_blank', 'noopener');
};
})();
