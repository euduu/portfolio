// Gráficos interativos feitos em SVG, sem biblioteca nem internet.
// Todo texto entra por textContent: o que foi digitado nunca vira HTML.
// A caixinha que aparece ao passar o mouse em um gráfico.
const dica = document.getElementById('dica');

function esconderDica() { dica.hidden = true; }

function mostrarDica(titulo, linhas, x, y) {
  const t = document.createElement('div');
  t.className = 'titulo'; t.textContent = titulo;
  dica.replaceChildren(t, ...linhas.map(([valor, nome, classe]) => {
    const l = document.createElement('div'), v = document.createElement('b'), n = document.createElement('span');
    l.className = 'lin';
    if (classe) { const k = document.createElement('i'); k.className = 'traco ' + classe; l.append(k); }
    v.textContent = valor; n.textContent = nome;
    l.append(v, n);
    return l;
  }));
  dica.hidden = false;
  // Mantém a dica dentro da janela.
  const {offsetWidth: w, offsetHeight: h} = dica;
  dica.style.left = Math.max(8, x + 14 + w > innerWidth ? x - w - 14 : x + 14) + 'px';
  dica.style.top = Math.max(8, y - h - 12) + 'px';
}

// Mesma dica no mouse e no teclado.
function comDica(alvo, titulo, linhas) {
  alvo.addEventListener('pointermove', e => mostrarDica(titulo, linhas, e.clientX, e.clientY));
  alvo.addEventListener('pointerleave', esconderDica);
  alvo.addEventListener('focus', () => {
    const r = alvo.getBoundingClientRect();
    mostrarDica(titulo, linhas, r.x + r.width / 2, r.y + 40);
  });
  alvo.addEventListener('blur', esconderDica);
}
addEventListener('scroll', esconderDica, {passive: true});

// Redesenha quando a largura muda (inclusive ao abrir uma aba escondida).
const observador = new ResizeObserver(itens => itens.forEach(({target, contentRect}) => {
  const w = Math.round(contentRect.width);
  if (w && w !== target.largura) {
    if (target.largura) target.classList.remove('anima');
    target.largura = w; target.desenho(w);
  }
}));
function responsivo(alvo, desenho) {
  alvo.desenho = desenho;
  alvo.classList.add('anima');
  alvo.largura = alvo.clientWidth;
  if (alvo.largura) desenho(alvo.largura);
  observador.observe(alvo);
}

// Cria uma peça de desenho (linha, círculo, texto).
function svg(tag, atributos = {}, texto) {
  const e = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(atributos)) e.setAttribute(k, v);
  if (texto != null) e.textContent = texto;
  return e;
}

// Valores em centavos.
const curto = c => 'R$ ' + (c / 100).toLocaleString('pt-BR', {notation: 'compact', maximumFractionDigits: 1});

// Escolhe números redondos para a régua do gráfico.
function escala(maximo) {
  const bruto = (maximo || 10000) / 4, base = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].find(m => m * base >= bruto) * base;
  const topo = Math.ceil((maximo || 10000) / passo) * passo;
  return {topo, marcas: Array.from({length: Math.round(topo / passo) + 1}, (_, i) => i * passo)};
}

// Desenha as linhas de fundo com os valores.
function grade(raiz, marcas, y, esquerda, direita) {
  marcas.forEach(v => raiz.append(
    svg('line', {x1: esquerda, x2: direita, y1: y(v), y2: y(v), class: v ? 'linha-grade' : 'eixo'}),
    svg('text', {x: esquerda - 8, y: y(v) + 4, 'text-anchor': 'end'}, curto(v))));
}

// Coluna com ponta arredondada e base reta.
function coluna(x, y, w, base, classe) {
  const h = base - y, r = Math.min(4, h, w / 2);
  return svg('path', {class: classe, 'pointer-events': 'none',
    d: `M${x},${base}v${r - h}q0,${-r} ${r},${-r}h${w - 2 * r}q${r},0 ${r},${r}v${h - r}z`});
}

// Gráfico de colunas: entradas e gastos dos últimos 6 meses.
function graficoMeses(alvo, historico, selecionado, aoClicar) {
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  responsivo(alvo, largura => {
    const A = 230, E = 60, B = A - 24, T = 8;
    const {topo, marcas} = escala(Math.max(...historico.map(h => Math.max(h.gastos, h.entradas))));
    const y = v => B - v / topo * (B - T);
    const faixa = (largura - E) / historico.length, w = Math.max(4, Math.min(24, (faixa * .7 - 2) / 2));
    const raiz = svg('svg', {width: largura, height: A, role: 'group', 'aria-label': 'Entradas e gastos por mês'});
    grade(raiz, marcas, y, E, largura);
    historico.forEach((h, i) => {
      const x = E + faixa * i, meio = x + faixa / 2, atual = h.mes === selecionado;
      const [ano, m] = h.mes.split('-'), nome = `${nomes[m - 1]}/${ano.slice(2)}`;
      if (atual) raiz.append(svg('rect', {x: x + 2, y: T, width: faixa - 4, height: B - T, rx: 8, class: 'selecionado'}));
      const alvoMes = svg('rect', {x, y: T, width: faixa, height: A - T, rx: 8, class: 'alvo', tabindex: 0, role: 'button',
        'aria-label': `${nome}: entradas ${brl(h.entradas)}, gastos ${brl(h.gastos)}`});
      comDica(alvoMes, nome, [[brl(h.entradas), 'entradas', 's2'], [brl(h.gastos), 'gastos', 's1'], [brl(h.entradas - h.gastos), 'sobra']]);
      alvoMes.onclick = () => aoClicar(h.mes);
      alvoMes.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aoClicar(h.mes); } };
      raiz.append(alvoMes);
      if (h.entradas) raiz.append(coluna(meio - w - 1, y(h.entradas), w, B, 'f2'));
      if (h.gastos) raiz.append(coluna(meio + 1, y(h.gastos), w, B, 'f1'));
      raiz.append(svg('text', {x: meio, y: A - 6, 'text-anchor': 'middle', class: atual ? 'forte' : '', 'pointer-events': 'none'}, nome));
    });
    alvo.replaceChildren(raiz);
  });
}

// Gráfico de linha: quanto já foi gasto no mês, dia após dia.
function graficoAcumulado(alvo, gastos, mes) {
  const [ano, m] = mes.split('-').map(Number);
  const dias = Array(new Date(ano, m, 0).getDate()).fill(0);
  gastos.forEach(g => dias[Number(g.data.slice(8)) - 1] += g.valor);
  let soma = 0;
  const acumulado = dias.map(v => soma += v);

  responsivo(alvo, largura => {
    if (!soma) {
      const v = document.createElement('div');
      v.className = 'vazio'; v.textContent = 'Nenhum gasto neste mês.';
      return alvo.replaceChildren(v);
    }
    const A = 240, E = 60, D = largura - 8, B = A - 24, T = 26;
    const {topo, marcas} = escala(soma);
    const x = i => E + (D - E) * i / (dias.length - 1), y = v => B - v / topo * (B - T);
    const raiz = svg('svg', {width: largura, height: A, tabindex: 0, role: 'group',
      'aria-label': `Gastos acumulados no mês, total ${brl(soma)}. Use as setas para ver cada dia.`});
    grade(raiz, marcas, y, E, D);
    const caminho = acumulado.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join('');
    raiz.append(svg('path', {d: `${caminho}V${B}H${E}z`, class: 'area'}), svg('path', {d: caminho, class: 'curva', pathLength: 1}));
    [1, 8, 15, 22, dias.length].forEach(d => raiz.append(svg('text', {x: x(d - 1), y: A - 6, 'text-anchor': d === dias.length ? 'end' : 'middle'}, `${d}/${m}`)));
    raiz.append(svg('text', {x: D, y: y(soma) - 10, 'text-anchor': 'end', class: 'forte'}, brl(soma)));

    const mira = svg('line', {y1: T, y2: B, class: 'eixo', visibility: 'hidden'});
    const ponto = svg('circle', {r: 5, class: 'ponto', visibility: 'hidden'});
    raiz.append(mira, ponto);
    let atual = dias.length - 1;
    const focar = i => {
      atual = Math.max(0, Math.min(dias.length - 1, i));
      mira.setAttribute('x1', x(atual)); mira.setAttribute('x2', x(atual));
      ponto.setAttribute('cx', x(atual)); ponto.setAttribute('cy', y(acumulado[atual]));
      mira.setAttribute('visibility', 'visible'); ponto.setAttribute('visibility', 'visible');
      const r = raiz.getBoundingClientRect();
      mostrarDica(`Dia ${atual + 1}/${m}`, [[brl(acumulado[atual]), 'acumulado', 's1'], [brl(dias[atual]), 'no dia']],
        r.x + x(atual), r.y + y(acumulado[atual]));
    };
    const sair = () => { mira.setAttribute('visibility', 'hidden'); ponto.setAttribute('visibility', 'hidden'); esconderDica(); };
    raiz.onpointermove = raiz.onpointerdown = e =>
      focar(Math.round((e.clientX - raiz.getBoundingClientRect().x - E) / (D - E) * (dias.length - 1)));
    raiz.onpointerleave = raiz.onblur = sair;
    raiz.onfocus = () => focar(atual);
    raiz.onkeydown = e => {
      const passo = {ArrowLeft: -1, ArrowRight: 1}[e.key];
      if (passo) { e.preventDefault(); focar(atual + passo); }
    };
    alvo.replaceChildren(raiz);
  });
}

// Barras horizontais (HTML). aoClicar é opcional.
function barras(pares, total, aoClicar, ativa) {
  const maior = Math.max(1, ...pares.map(p => p[1]));
  return pares.map(([nome, valor]) => {
    const clicavel = aoClicar && nome !== 'Sem nome';
    const f = document.createElement(clicavel ? 'button' : 'div');
    const n = document.createElement('span'), pista = document.createElement('span'), i = document.createElement('i'), v = document.createElement('span');
    f.className = 'fila' + (nome === ativa ? ' ativa' : '');
    n.className = 'nome'; n.textContent = nome;
    pista.className = 'pista'; i.style.width = valor / maior * 100 + '%'; pista.append(i);
    v.className = 'valor'; v.textContent = brl(valor);
    f.append(n, pista, v);
    comDica(f, nome, [[brl(valor), `· ${Math.round(valor / (total || 1) * 100)}% do total`, 's1']]);
    if (clicavel) { f.type = 'button'; f.onclick = () => { esconderDica(); aoClicar(nome); }; }
    return f;
  });
}

// Anel de progresso. fracao vai de 0 a 1 (acima disso fica cheio).
function anel(fracao, texto, legenda, estado = '') {
  const d = document.createElement('div'), meio = document.createElement('div');
  const b = document.createElement('b'), n = document.createElement('small');
  const raiz = svg('svg', {viewBox: '0 0 100 100', 'aria-hidden': 'true'});
  const parte = Math.max(0, Math.min(1, fracao)) * 100;
  raiz.append(svg('circle', {cx: 50, cy: 50, r: 44, class: 'trilha'}));
  if (parte) raiz.append(svg('circle', {cx: 50, cy: 50, r: 44, class: 'arco', pathLength: 100, 'stroke-dasharray': `${parte} 100`}));
  b.textContent = texto; n.textContent = legenda;
  meio.append(b, n);
  d.className = 'anel ' + estado;
  d.append(raiz, meio);
  return d;
}

// Linha pequena com os últimos meses, só para mostrar a tendência.
function faisca(valores, cor) {
  const maior = Math.max(1, ...valores), menor = Math.min(...valores), faixa = maior - menor || 1;
  const raiz = svg('svg', {viewBox: '0 0 100 30', preserveAspectRatio: 'none', 'aria-hidden': 'true'});
  raiz.append(svg('polyline', {stroke: cor, points: valores.map((v, i) => `${i * 100 / (valores.length - 1)},${28 - (v - menor) / faixa * 26}`).join(' ')}));
  return raiz;
}

// Rosca: as 5 maiores categorias e o resto junto em "Outras".
function rosca(pares, total, aoClicar) {
  const fatias = pares.length > 6 ? [...pares.slice(0, 5), ['Outras', pares.slice(5).reduce((s, p) => s + p[1], 0)]] : pares;
  const centro = document.createElement('div'), meio = document.createElement('div'), lista = document.createElement('div');
  const valor = document.createElement('b'), nome = document.createElement('small');
  centro.className = 'centro'; meio.className = 'meio'; lista.className = 'fatias';
  const repouso = () => { valor.textContent = brl(total); nome.textContent = 'total do mês'; };
  repouso();
  meio.append(valor, nome);
  const raiz = svg('svg', {viewBox: '0 0 180 180'});
  const volta = svg('g', {transform: 'rotate(-90 90 90)'});
  let inicio = 0;
  fatias.forEach(([rotulo, v], i) => {
    const pct = v / total * 100, cor = `var(--o${i + 1})`, clicavel = rotulo !== 'Outras';
    const arco = svg('circle', {cx: 90, cy: 90, r: 72, pathLength: 100, stroke: cor,
      'stroke-dasharray': `${Math.max(.3, pct - (fatias.length > 1 ? .7 : 0))} 100`, 'stroke-dashoffset': -inicio});
    inicio += pct;
    const item = document.createElement(clicavel ? 'button' : 'div');
    const marca = document.createElement('i'), t = document.createElement('span'), q = document.createElement('small');
    marca.style.background = cor; t.textContent = rotulo; q.textContent = `${brl(v)} · ${Math.round(pct)}%`;
    item.append(marca, t, q);
    const destacar = () => { arco.classList.add('alto'); valor.textContent = brl(v); nome.textContent = `${rotulo} · ${Math.round(pct)}%`; };
    const soltar = () => { arco.classList.remove('alto'); repouso(); };
    for (const alvo of [arco, item]) {
      alvo.addEventListener('pointerenter', destacar);
      alvo.addEventListener('pointerleave', soltar);
      if (clicavel) alvo.addEventListener('click', () => aoClicar(rotulo));
    }
    if (clicavel) { item.type = 'button'; item.addEventListener('focus', destacar); item.addEventListener('blur', soltar); }
    volta.append(arco);
    lista.append(item);
  });
  raiz.append(volta);
  centro.append(raiz, meio);
  return [centro, lista];
}
