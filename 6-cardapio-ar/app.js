// A PÁGINA: monta o cardápio, abre o 3D e envia a reserva. Os pratos ficam em dados.js.
(() => {
const $ = id => document.getElementById(id);
const el = (tag, texto, classe) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };
const arquivo = p => `modelos/${p.id}.glb`, capa = p => `modelos/${p.id}.webp`;
// A ordem da mesa na abertura: primeiro o que mais vende a casa.
const DESTAQUE = ['ancho', 'picanha', 'costela', 'burger', 'frango', 'jarra', 'suco'];
const calmo = matchMedia('(prefers-reduced-motion:reduce)').matches;

// O 3D
const mv = $('mv');
let aberto = null, falhou = false, tentativa = 0;
if (calmo) mv.removeAttribute('auto-rotate');
function pronto() {
  // A medida vem do próprio modelo, em metros.
  const m = mv.getDimensions(), cm = v => Math.round(v * 100);
  const tamanho = `Tamanho real: ${cm(Math.max(m.x, m.z))} cm de largura e ${cm(m.y)} cm de altura.`;
  $('ver').hidden = !mv.canActivateAR;
  $('aviso').textContent = tamanho + (mv.canActivateAR ? '' : ' Abra no celular para ver na mesa.');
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
  mv.setAttribute('src', arquivo(p) + (tentativa ? '?t=' + tentativa : ''));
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

const botaoVer = p => { const b = el('button', 'Ver na sua mesa', 'botao'); b.type = 'button'; b.onclick = () => abrir(p); return b; };
const imagem = p => { const i = el('img'); i.src = capa(p); i.alt = ''; i.width = 700; i.height = 900; return i; };

// O cardápio
const itens = {}, id = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\W+/g, '-');
let caixa;
for (const p of ITENS) {
  if (!caixa || caixa.id !== id(p.secao)) {
    caixa = el('section'); caixa.id = id(p.secao); caixa.append(el('h2', p.secao)); $('cardapio').append(caixa);
    const a = el('a', p.secao); a.href = '#' + caixa.id; $('secoes').append(a);
  }
  const item = itens[p.id] = el('article');
  item.append(el('h3', p.nome), el('span', 'R$ ' + p.preco, 'preco'), el('p', p.descricao));
  if (p.harmonizacao) item.append(el('p', 'Harmoniza com ' + p.harmonizacao, 'harmonia'));
  caixa.append(item);
  if (p.credito) {
    const linha = el('p', `${p.nome}: modelo de ${p.credito.autor}, ${p.credito.licenca}. `), a = el('a', 'Original');
    a.href = p.credito.link; linha.append(a); $('creditos').append(linha);
  }
}

// O botão só aparece quando o arquivo 3D do prato existe. A capa (.webp) é opcional.
const existe = url => fetch(url, {method: 'HEAD'}).then(r => r.ok, () => false);
Promise.all(ITENS.map(async p => { const tem = await existe(arquivo(p)); return {p, tem, foto: tem && await existe(capa(p))}; })).then(lista => {
  for (const {p, tem, foto} of lista) {
    if (!tem) continue;
    const item = itens[p.id];
    item.append(botaoVer(p));
    if (!foto) continue;
    const mini = el('button', '', 'capa'); mini.type = 'button'; mini.tabIndex = -1; mini.setAttribute('aria-hidden', 'true');
    mini.onclick = () => abrir(p); mini.append(imagem(p)); item.classList.add('em3d'); item.append(mini);
  }
  const mesa = lista.filter(x => x.tem && x.foto).map(x => x.p).sort((a, b) => DESTAQUE.indexOf(a.id) - DESTAQUE.indexOf(b.id));
  for (const p of mesa) {
    const lugar = el('div', '', 'lugar'), linha = el('div', '', 'linha'), foto = imagem(p);
    foto.onclick = () => abrir(p);
    linha.append(el('h2', p.nome), el('span', 'R$ ' + p.preco, 'preco'));
    lugar.append(foto, linha, botaoVer(p)); $('toalha').append(lugar);
    $('marcas').append(el('i'));
  }
  $('marcas').hidden = mesa.length < 2;
  document.querySelector('.nota').hidden = !mesa.length;
  const marcar = () => [...$('marcas').children].forEach((m, i) => m.classList.toggle('aqui', i === Math.round($('toalha').scrollLeft / $('toalha').clientWidth)));
  $('toalha').addEventListener('scroll', marcar, {passive: true}); marcar();
});

// Marca onde a pessoa está, no topo e na barra de baixo
const largo = matchMedia('(min-width:900px)');
function situar() {
  const linha = innerHeight * .4, passou = e => e.getBoundingClientRect().top <= linha;
  const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
  const reserva = passou($('reserva')) || fim, noCardapio = passou($('cardapio'));
  const atual = [...$('cardapio').children].filter(passou).pop();
  for (const a of $('secoes').children) a.classList.toggle('aqui', !reserva && !!atual && a.hash === '#' + atual.id);
  const onde = reserva ? '#reserva' : noCardapio && !largo.matches ? '#cardapio' : '#mesa';
  for (const a of document.querySelectorAll('.barra a')) {
    a.classList.toggle('aqui', a.hash === onde);
    if (a.hash === onde) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }
}
addEventListener('scroll', situar, {passive: true}); addEventListener('resize', situar); situar();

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
