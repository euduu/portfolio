// A PÁGINA: monta o cardápio, abre o 3D e envia a reserva. Os pratos ficam em dados.js.
(() => {
const $ = id => document.getElementById(id);
const el = (tag, texto, classe) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };
const arquivo = p => `modelos/${p.id}.glb?v=3`, capa = p => p.foto || `modelos/${p.id}.webp`;
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

// O aparelho: a página já abre na versão certa
const meu = aparelho(navigator.userAgent, navigator.maxTouchPoints, document.createElement('a').relList.supports('ar'));
$('aparelho').querySelector('p').textContent = meu.aviso;
const copiar = $('aparelho').querySelector('button');
copiar.hidden = !(meu.sistema === 'iphone' && !meu.camera);
copiar.onclick = async () => {
  const link = location.origin + location.pathname;
  try { await navigator.clipboard.writeText(link); copiar.textContent = 'Link copiado'; }
  catch { copiar.textContent = link; }
};

// O 3D
const mv = $('mv');
let aberto = null, falhou = false, tentativa = 0;
if (calmo) mv.removeAttribute('auto-rotate');
function pronto() {
  // A medida vem do próprio modelo, em metros.
  const m = mv.getDimensions(), cm = v => Math.round(v * 100);
  const tamanho = `Tamanho real: ${cm(Math.max(m.x, m.z))} cm de largura e ${cm(m.y)} cm de altura.`;
  $('ver').hidden = !mv.canActivateAR;
  $('aviso').textContent = tamanho + (mv.canActivateAR ? '' : ' ' + meu.aviso);
}
function erro() { falhou = true; $('aviso').textContent = 'Não foi possível carregar o 3D. Confira a internet e abra de novo.'; }
function abrir(p) {
  $('titulo').textContent = p.nome;
  $('valor').textContent = 'R$ ' + p.preco;
  $('texto').textContent = p.descricao;
  mv.setAttribute('alt', p.nome + ' em 3D');
  $('janela').showModal();
  // Mesmo item já carregado: o modelo não avisa de novo, então mostramos o estado na hora.
  if (aberto === p.id && mv.loaded && !falhou) return pronto();
  $('ver').hidden = true;
  $('aviso').textContent = 'Carregando o 3D...';
  // Depois de uma falha, um endereço diferente obriga a baixar de novo.
  if (falhou) tentativa++;
  falhou = false; aberto = p.id;
  mv.setAttribute('src', arquivo(p) + (tentativa ? '&t=' + tentativa : ''));
  // O visualizador vem da internet. Se ele não chegou, diz isso em vez de esperar para sempre.
  setTimeout(() => { if (!customElements.get('model-viewer')) erro(); }, 8000);
}
mv.addEventListener('load', () => {
  // Copo se olha de frente; prato se olha mais de cima.
  const m = mv.getDimensions();
  mv.cameraOrbit = `20deg ${m.y > Math.max(m.x, m.z) ? 78 : 56}deg 105%`; mv.jumpCameraToGoal();
  pronto();
});
$('ver').onclick = () => mv.activateAR();
mv.addEventListener('error', e => { if (e.detail && e.detail.type === 'loadfailure') erro(); });
$('janela').addEventListener('click', e => { if (e.target === $('janela')) $('janela').close(); });


// O cardápio
const id = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\W+/g, '-');
const imagem = p => { const i = el('img'); i.src = capa(p); i.alt = ''; i.loading = 'lazy'; if (p.secao === 'Bebidas') i.className = 'copo'; if (p.foto) i.className = 'real'; return i; };
const botaoVer = p => { const b = el('button', 'Ver na sua mesa ↗', 'botao'); b.type = 'button'; b.onclick = () => abrir(p); return b; };
// Os cartões grandes que levam a cada parte: título, nome do botão e o prato da foto.
const PORTAS = {'Da brasa': ['À brasa', 'Ver as carnes', 'ancho'], 'Pratos da casa': ['No prato', 'Ver os pratos', 'salmao'], 'Lanches': ['No pão', 'Ver os lanches', 'burger'], 'Bebidas': ['Na jarra', 'Ver as bebidas', 'jarra']};
for (const [secao, [titulo, rotulo, prato]] of Object.entries(PORTAS)) {
  const porta = el('a', '', 'porta'), texto = el('div');
  porta.href = '#' + id(secao);
  texto.append(el('h2', titulo), el('span', rotulo + ' ↗', 'botao'));
  porta.append(imagem(ITENS.find(p => p.id === prato)), texto); $('portas').append(porta);
}
for (const nome of ['picanha', 'burger', 'frango', 'ancho']) {
  const p = ITENS.find(x => x.id === nome), cartao = el('button', '', 'querido'); cartao.type = 'button'; cartao.onclick = () => abrir(p);
  cartao.append(imagem(p), el('span', p.nome)); $('queridos').append(cartao);
}
let caixa;
for (const p of ITENS) {
  if (!caixa || caixa.id !== id(p.secao)) {
    caixa = el('section', '', 'bloco'); caixa.id = id(p.secao); caixa.append(el('p', 'Cardápio', 'olho'), el('h2', p.secao)); $('cardapio').append(caixa);
  }
  const item = el('article'), foto = el('button', '', 'foto'), linha = el('div', '', 'linha');
  foto.type = 'button'; foto.tabIndex = -1; foto.setAttribute('aria-hidden', 'true'); if (!p.semAR) foto.onclick = () => abrir(p); foto.append(imagem(p));
  linha.append(el('h3', p.nome), el('span', 'R$ ' + p.preco, 'preco'));
  item.append(foto, linha, el('p', p.descricao));
  if (p.harmonizacao) item.append(el('p', 'Harmoniza com ' + p.harmonizacao, 'harmonia'));
  if (!p.semAR) item.append(botaoVer(p)); caixa.append(item);
  if (p.credito) {
    const credito = el('p', `${p.nome}: modelo de ${p.credito.autor}, ${p.credito.licenca}. `), a = el('a', 'Original');
    a.href = p.credito.link; credito.append(a); $('creditos').append(credito);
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
const agora = new Date(), hoje = new Date(agora - agora.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
$('form').elements.data.min = hoje;
$('form').addEventListener('input', () => { $('falta').textContent = ''; });
$('form').onsubmit = e => {
  e.preventDefault();
  const r = mensagemReserva(Object.fromEntries(new FormData(e.target)), hoje);
  $('falta').textContent = r.falta || '';
  if (r.texto) window.open('https://wa.me/?text=' + encodeURIComponent(r.texto), '_blank', 'noopener');
};
})();
