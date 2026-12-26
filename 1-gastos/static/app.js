// CONTROLE FINANCEIRO: o que a tela faz. Primeiro, atalhos usados no arquivo todo. Os valores são guardados em centavos.
const $ = s => document.querySelector(s);
const form = $('#form'), janela = $('#janela');
let estado, editando = null, tipoCarro = null, filtro = 'todos';

const brl = c => (c / 100).toLocaleString('pt-BR', {style: 'currency', currency: 'BRL'});
const hoje = () => new Date().toLocaleDateString('sv-SE');
const dataBR = d => d.split('-').reverse().join('/');
const parado = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Transforma o que a pessoa digitou ("1.234,50") em centavos.
function centavos(t) {
  t = String(t).replace(/[R$\s]/g, '');
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  const n = Number(t);
  return t && Number.isFinite(n) ? Math.round(n * 100) : null;
}

// Cria elementos usando textContent (o texto digitado nunca vira HTML).
function el(tag, texto, classe) {
  const e = document.createElement(tag);
  if (texto != null) e.textContent = texto;
  if (classe) e.className = classe;
  return e;
}
function botao(texto, acao, classe) {
  const b = el('button', texto, classe); b.type = 'button'; b.onclick = acao; return b;
}
// O desenhinho de cada categoria.
const ICONES = {'Moradia': '🏠', 'Água/Luz/Internet': '💡', 'Mercado': '🛒', 'Carro': '🚗', 'Transporte': '🚌',
  'Saúde': '💊', 'Educação': '📚', 'Lazer': '🎮', 'Dívidas': '💳', 'Salário/Renda': '💰', 'Outros': '📦'};

// Monta uma linha de lista: ícone, nome, detalhe e botões.
function linha(categoria, titulo, detalhe, ...extras) {
  const i = el('div', null, 'item'), d = el('div', null, 'd'), icone = el('span', ICONES[categoria] || '📦', 'icone');
  icone.setAttribute('aria-hidden', 'true');
  d.append(el('div', titulo), el('small', detalhe));
  i.append(icone, d, ...extras);
  return i;
}
// Monta a barrinha de quanto do limite já foi usado.
function medidor(rotulo, valores, parte, total, situacao = '') {
  const d = el('div', null, 'medidor ' + situacao), topo = el('div', null, 'topo-medidor'), t = el('div', null, 'trilho'), i = el('i');
  i.style.width = Math.min(100, total ? parte / total * 100 : 0) + '%';
  topo.append(el('span', rotulo), el('small', valores));
  t.append(i); d.append(topo, t);
  return d;
}
function preencher(seletor, itens, vazio = 'Nada por aqui ainda.') {
  $(seletor).replaceChildren(...(itens.length ? itens : [el('small', vazio)]));
}
function nota(seletor, texto, classe = '') { const e = $(seletor); e.textContent = texto; e.className = classe; }

// Números que sobem ou descem até o valor novo.
function contar(seletor, valor) {
  const e = $(seletor), de = Number(e.dataset.valor || 0);
  e.dataset.valor = valor;
  e.classList.toggle('neg', valor < 0);
  cancelAnimationFrame(e.quadro); clearTimeout(e.fim);
  const terminar = () => { cancelAnimationFrame(e.quadro); e.textContent = brl(valor); };
  if (parado || document.hidden || de === valor) return terminar();
  const t0 = performance.now();
  const passo = t => {
    const p = Math.min(1, Math.max(0, (t - t0) / 700));
    e.textContent = brl(Math.round(de + (valor - de) * (1 - (1 - p) ** 3)));
    if (p < 1) e.quadro = requestAnimationFrame(passo);
  };
  e.quadro = requestAnimationFrame(passo);
  e.fim = setTimeout(terminar, 900);  // garante o valor certo mesmo com a janela em segundo plano
}

// Mostra o aviso rápido na tela.
function aviso(texto, classe = '') {
  if (janela.open) { $('#erroForm').textContent = texto; return; }
  const a = el('div', texto, classe);
  $('#avisos').append(a);
  setTimeout(() => a.remove(), 2800);
}

// Conversa com o servidor. Se der errado, avisa.
async function api(url, metodo = 'GET', corpo) {
  const r = await fetch(url, {method: metodo, headers: {'X-App': 'gastos', 'Content-Type': 'application/json'},
    body: corpo && JSON.stringify(corpo)});
  if (!r.ok) { aviso('Não deu certo. Confira os dados.', 'erro'); throw new Error(r.status); }
  return metodo === 'GET' ? r.json() : null;
}
// Busca os dados do mês escolhido e redesenha a tela.
async function carregar() {
  estado = await api('/api/mes/' + $('#mes').value);
  desenhar();
}
async function enviar(url, metodo, corpo, mensagem) {
  await api(url, metodo, corpo);
  if (mensagem) aviso(mensagem);
  await carregar();
}
// Excluir (perguntando antes) e marcar uma conta como paga.
const excluir = (tipo, id, nome) => confirm(`Excluir "${nome}"?`) && enviar(`/api/${tipo}/${id}`, 'DELETE', undefined, 'Excluído.');
const pagar = x => enviar('/api/lancamentos/' + x.id, 'PUT', {...x, pago: !x.pago}, x.pago ? 'Marcado como não pago.' : '✓ Conta paga!');

// Soma os valores por categoria, pessoa ou tipo.
function agrupar(lista, chave) {
  const t = {};
  lista.forEach(x => t[x[chave] || 'Sem nome'] = (t[x[chave] || 'Sem nome'] || 0) + x.valor);
  return Object.entries(t).sort((a, b) => b[1] - a[1]);
}

// Atalhos para trocar de aba, filtrar a lista e abrir outro mês.
function irPara(aba) { document.querySelector(`nav button[data-aba="${aba}"]`).click(); }
function marcarFiltro(nome) {
  filtro = nome;
  document.querySelectorAll('#filtros button').forEach(b => b.classList.toggle('on', b.dataset.filtro === nome));
}
function filtrar(termo) { $('#busca').value = termo; marcarFiltro('gasto'); desenharLista(); irPara('lanc'); }
function abrirMes(mes) { $('#mes').value = mes; $('#mes').onchange(); }

// O CORAÇÃO DA TELA: calcula os totais e preenche o painel, os gráficos e as listas.
function desenhar() {
  const {lancamentos: l, fixas, orcamentos, metas, historico} = estado;
  const mes = $('#mes').value;
  const gastos = l.filter(x => x.tipo === 'gasto');
  const soma = a => a.reduce((s, x) => s + x.valor, 0);
  const entradas = soma(l.filter(x => x.tipo === 'entrada')), total = soma(gastos), sobra = entradas - total;
  const aPagar = gastos.filter(x => !x.pago), atrasadas = aPagar.filter(x => x.data < hoje()).length;
  const anterior = historico.at(-2).gastos, dif = total - anterior;
  // Média: no mês atual conta só o que já venceu; nos outros, o mês inteiro.
  const atual = hoje().startsWith(mes), [ano, m] = mes.split('-').map(Number);
  const dias = atual ? Number(hoje().slice(8)) : new Date(ano, m, 0).getDate();
  const gasto = atual ? soma(gastos.filter(x => x.data <= hoje())) : total;
  esconderDica();

  // Preenche os quadros do topo.
  contar('#vSobra', sobra);
  nota('#nSobra', entradas ? (sobra < 0 ? '⚠ Você gastou mais do que entrou' : `${brl(entradas)} entraram, ${brl(total)} saíram`) : 'Sem entradas lançadas neste mês');
  const uso = entradas ? total / entradas : 0;
  $('#anelGasto').replaceChildren(anel(uso, entradas ? Math.round(uso * 100) + '%' : '—',
    uso > 1 ? '⚠ estourou' : uso >= .8 ? '⚠ atenção' : 'já gasto', uso > 1 ? 'estouro grande' : uso >= .8 ? 'aviso grande' : 'grande'));
  contar('#vEntradas', entradas);
  nota('#nEntradas', `${l.length - gastos.length} lançamento(s)`);
  contar('#vGastos', total);
  nota('#nGastos', anterior ? `${dif > 0 ? '▲' : '▼'} ${brl(Math.abs(dif))} vs mês anterior` : 'sem mês anterior para comparar',
    anterior ? (dif > 0 ? 'neg' : 'pos') : '');
  contar('#vFalta', soma(aPagar));
  nota('#nFalta', atrasadas ? `⚠ ${atrasadas} atrasada(s)` : `${aPagar.length} conta(s) em aberto`, atrasadas ? 'neg' : '');
  contar('#vMedia', Math.round(gasto / dias));
  nota('#nMedia', atual ? `nos ${dias} dias até hoje` : `nos ${dias} dias do mês`);
  $('#sEntradas').replaceChildren(faisca(historico.map(h => h.entradas), 'var(--s2)'));
  $('#sGastos').replaceChildren(faisca(historico.map(h => h.gastos), 'var(--s1)'));

  // Desenha os gráficos e a tabela.
  graficoMeses($('#historico'), historico, mes, abrirMes);
  graficoAcumulado($('#acumulado'), gastos, mes);
  const cabecalho = el('tr');
  cabecalho.append(...['Mês', 'Entradas', 'Gastos', 'Sobra'].map(t => el('th', t)));
  $('#tabelaHistorico').replaceChildren(cabecalho, ...historico.map(h => {
    const tr = el('tr');
    tr.append(...[h.mes.split('-').reverse().join('/'), brl(h.entradas), brl(h.gastos), brl(h.entradas - h.gastos)].map(t => el('td', t)));
    return tr;
  }));
  // Rosca por categoria, próximas contas, gastos por pessoa e maiores gastos.
  preencher('#porCategoria', total ? rosca(agrupar(gastos, 'categoria'), total, filtrar) : [], 'Nenhum gasto neste mês.');
  preencher('#proximas', [...aPagar].sort((a, b) => a.data.localeCompare(b.data)).slice(0, 5).map(x =>
    linha(x.categoria, x.descricao, (x.data < hoje() ? '⚠ venceu ' : 'vence ') + dataBR(x.data),
      el('b', brl(x.valor)), botao('Pagar', () => pagar(x), 'p'))), '🎉 Tudo pago neste mês.');
  preencher('#porPessoa', barras(agrupar(gastos, 'pessoa'), total, filtrar));
  preencher('#maiores', [...gastos].sort((a, b) => b.valor - a.valor).slice(0, 5).map(x =>
    linha(x.categoria, x.descricao, `${dataBR(x.data)} · ${x.categoria}`, el('b', brl(x.valor)))), 'Nenhum gasto neste mês.');

  desenharLista();
  desenharCarro();

  // Aba Orçamentos.
  preencher('#orcamentos', orcamentos.map(o => {
    const usado = soma(gastos.filter(x => x.categoria === o.categoria)), u = usado / o.limite;
    return medidor(`${ICONES[o.categoria]} ${o.categoria}${u > 1 ? ' · ⚠ Estourou' : u >= .8 ? ' · ⚠ Perto do limite' : ''}`,
      `${brl(usado)} de ${brl(o.limite)}`, usado, o.limite, u > 1 ? 'estouro' : u >= .8 ? 'aviso' : '');
  }), 'Nenhum limite definido.');

  // Aba Metas.
  preencher('#listaMetas', metas.map(meta => {
    const c = el('div', null, 'card'), feito = meta.guardado / meta.alvo, acoes = el('div', null, 'acoes');
    acoes.append(botao('Guardar/retirar', () => {
      const v = centavos(prompt('Quanto guardar? (use - para retirar)') || '');
      if (v) enviar(`/api/metas/${meta.id}/guardar`, 'POST', {valor: v}, 'Meta atualizada.');
    }), botao('Excluir', () => excluir('metas', meta.id, meta.nome)));
    c.append(el('h3', meta.nome), anel(feito, Math.floor(feito * 100) + '%', feito >= 1 ? '✓ alcançada' : 'guardado', 'grande'),
      el('small', `${brl(meta.guardado)} de ${brl(meta.alvo)}`), acoes);
    return c;
  }), 'Nenhuma meta criada.');

  // Aba Contas fixas.
  preencher('#listaFixas', fixas.map(f => linha(f.categoria, f.descricao, `Todo dia ${f.dia} · ${f.categoria}`,
    el('b', brl(f.valor)), botao('Parar de repetir', () => excluir('fixas', f.id, f.descricao)))), 'Nenhuma conta fixa.');
}

// Aba Carro.
function desenharCarro() {
  const lista = estado.lancamentos.filter(x => x.tipo === 'gasto' && x.categoria === 'Carro');
  const total = lista.reduce((s, x) => s + x.valor, 0), ano = $('#mes').value.slice(0, 4);
  const porTipo = agrupar(lista.map(x => ({...x, carro: x.carro || 'Outros'})), 'carro');
  if (!porTipo.some(([t]) => t === tipoCarro)) tipoCarro = null;
  contar('#vCarroMes', total);
  nota('#nCarroMes', `${lista.length} lançamento(s)`);
  $('#rCarroAno').textContent = 'Carro em ' + ano;
  contar('#vCarroAno', estado.carro_ano);
  preencher('#porTipoCarro', barras(porTipo, total, t => { tipoCarro = tipoCarro === t ? null : t; desenharCarro(); }, tipoCarro));
  $('#tituloListaCarro').textContent = tipoCarro ? `Gastos do carro no mês · ${tipoCarro}` : 'Gastos do carro no mês';
  const visiveis = lista.filter(x => !tipoCarro || (x.carro || 'Outros') === tipoCarro);
  preencher('#listaCarro', visiveis.map(x => linha('Carro', x.descricao, [dataBR(x.data), x.km ? x.km + ' km' : '', x.pago ? 'Pago' : 'A pagar'].filter(Boolean).join(' · '),
    el('b', brl(x.valor), 'neg'), botao('Excluir', () => excluir('lancamentos', x.id, x.descricao)))));
}
const formCarro = $('#formCarro');
function limparCarro() {
  formCarro.reset();
  const mes = $('#mes').value;
  formCarro.data.value = hoje().startsWith(mes) ? hoje() : mes + '-01';
}
// Salvar um gasto do carro.
formCarro.onsubmit = async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(formCarro));
  d.valor = centavos(d.valor);
  if (!(d.valor > 0)) return aviso('Valor inválido.', 'erro');
  Object.assign(d, {tipo: 'gasto', categoria: 'Carro', pago: formCarro.pago.checked, fixa: formCarro.fixa.checked,
    descricao: d.carro + (d.nota.trim() ? ' - ' + d.nota.trim() : ''), km: d.km.replace(/\D/g, '')});
  await api('/api/lancamentos', 'POST', d);
  aviso('✓ Gasto do carro salvo.');
  $('#mes').value = d.data.slice(0, 7);
  limparCarro(); await carregar();
};

// Lista agrupada por dia, com os filtros em botões.
function desenharLista() {
  const q = $('#busca').value.toLowerCase();
  const visiveis = estado.lancamentos.filter(x =>
    `${x.descricao} ${x.categoria} ${x.pessoa}`.toLowerCase().includes(q) &&
    (filtro === 'todos' || x.tipo === filtro || (filtro === 'apagar' && x.tipo === 'gasto' && !x.pago)));
  const itens = [];
  let dia = null;
  [...visiveis].reverse().forEach(x => {
    if (x.data !== dia) {
      dia = x.data;
      const saldo = visiveis.filter(y => y.data === dia).reduce((s, y) => s + (y.tipo === 'gasto' ? -y.valor : y.valor), 0);
      const cabeca = el('div', null, 'dia');
      cabeca.append(el('span', dia === hoje() ? 'Hoje' : dataBR(dia)), el('span', brl(saldo)));
      itens.push(cabeca);
    }
    const atrasado = x.tipo === 'gasto' && !x.pago && x.data < hoje();
    itens.push(linha(x.categoria, x.descricao + (x.fixa_id ? ' ↻' : ''),
      [x.categoria, x.pessoa, atrasado ? '⚠ ATRASADO' : ''].filter(Boolean).join(' · '),
      el('b', (x.tipo === 'gasto' ? '− ' : '+ ') + brl(x.valor), x.tipo === 'gasto' ? 'neg' : 'pos'),
      botao(x.pago ? '✓ Pago' : 'Marcar pago', () => pagar(x)),
      botao('Editar', () => editar(x)),
      botao('Excluir', () => excluir('lancamentos', x.id, x.descricao))));
  });
  preencher('#lista', itens, 'Nenhum lançamento.');
}

// Janela de lançamento: serve para criar e para editar.
function limpar() {
  editando = null; form.reset(); $('#erroForm').textContent = '';
  const mes = $('#mes').value;
  form.data.value = hoje().startsWith(mes) ? hoje() : mes + '-01';
  $('#tituloForm').textContent = 'Novo lançamento';
  $('#rotuloFixa').hidden = false;
}
function novo() { limpar(); janela.showModal(); }
function editar(x) {
  limpar();
  editando = x.id;
  for (const k of ['tipo', 'descricao', 'categoria', 'pessoa', 'data']) form[k].value = x[k];
  form.valor.value = (x.valor / 100).toFixed(2).replace('.', ',');
  form.pago.checked = !!x.pago;
  $('#rotuloFixa').hidden = true;
  $('#tituloForm').textContent = 'Editando lançamento';
  janela.showModal();
}
// Salvar o que foi preenchido na janela.
form.onsubmit = async e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(form));
  d.valor = centavos(d.valor); d.pago = form.pago.checked; d.fixa = form.fixa.checked;
  if (!(d.valor > 0)) return aviso('Valor inválido.', 'erro');
  await api('/api/lancamentos' + (editando ? '/' + editando : ''), editando ? 'PUT' : 'POST', d);
  janela.close();
  aviso(editando ? '✓ Alteração salva.' : '✓ Lançamento salvo.');
  $('#mes').value = d.data.slice(0, 7);
  limparCarro(); await carregar();
};
// Salvar um limite ou criar uma meta.
$('#formOrc').onsubmit = async e => {
  e.preventDefault(); const f = e.target;
  const v = centavos(f.limite.value);
  if (v === null || v < 0) return aviso('Valor inválido.', 'erro');
  await enviar('/api/orcamentos', 'POST', {categoria: f.categoria.value, limite: v}, '✓ Limite atualizado.'); f.reset();
};
$('#formMeta').onsubmit = async e => {
  e.preventDefault(); const f = e.target;
  await enviar('/api/metas', 'POST', {nome: f.nome.value, alvo: centavos(f.alvo.value)}, '✓ Meta criada.'); f.reset();
};

// Ligações dos botões: abas, filtros, novo lançamento, atalho da tecla N.
document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
  document.querySelectorAll('nav button, .aba').forEach(x => x.classList.remove('on'));
  b.classList.add('on'); $('#' + b.dataset.aba).classList.add('on');
  $('#tituloPagina').textContent = b.textContent.trim();
  esconderDica(); scrollTo(0, 0);
});
document.querySelectorAll('#filtros button').forEach(b => b.onclick = () => { marcarFiltro(b.dataset.filtro); desenharLista(); });
$('#novo').onclick = $('#fab').onclick = novo;
$('#cancelar').onclick = () => janela.close();
addEventListener('keydown', e => {
  if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey || janela.open || e.target.closest('input, select, textarea')) return;
  e.preventDefault(); novo();
});
// Efeito do brilho que segue o mouse nos cartões.
addEventListener('pointermove', e => {
  const c = e.target.closest?.('.card');
  if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty('--mx', e.clientX - r.x + 'px');
  c.style.setProperty('--my', e.clientY - r.y + 'px');
}, {passive: true});
// Setas para mudar de mês, tema claro ou escuro e busca.
function andarMes(passo) {
  const [a, m] = $('#mes').value.split('-').map(Number);
  abrirMes(new Date(a, m - 1 + passo, 1).toLocaleDateString('sv-SE').slice(0, 7));
}
$('#mesAnterior').onclick = () => andarMes(-1);
$('#mesProximo').onclick = () => andarMes(1);
$('#tema').onclick = () => {
  const tema = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = tema;
  localStorage.setItem('tema', tema);
};
$('#busca').oninput = desenharLista;
$('#mes').onchange = () => { if (!$('#mes').value) $('#mes').value = hoje().slice(0, 7); limparCarro(); carregar(); };

// Aba "Celular": só existe quando aberto no próprio PC.
const ligarAcesso = $('#ligarAcesso');
async function verAcesso() {
  const a = await api('/api/acesso');
  $('#estadoAcesso').textContent = a.ativo ? '✓ Acesso pelo celular ligado.' : 'Desligado.';
  $('#comoEntrar').hidden = !a.ativo;
  ligarAcesso.hidden = a.ativo;
  preencher('#enderecos', a.enderecos.map(e => el('li', e)), 'PC sem rede no momento.');
}
if (ligarAcesso) {
  ligarAcesso.onclick = async () => { await api('/api/acesso', 'POST'); await verAcesso(); };
  $('#desligarAcesso').onclick = async () => { await api('/api/acesso', 'DELETE'); await verAcesso(); };
  verAcesso();
}

// Começa aqui: abre no mês de hoje.
$('#mes').value = hoje().slice(0, 7);
limparCarro(); carregar();
