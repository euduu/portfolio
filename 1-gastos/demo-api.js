// Este arquivo faz o papel do servidor: guarda os lançamentos na memória. Ao recarregar a página, volta ao começo.
// Versão de demonstração no navegador: responde às mesmas rotas do servidor, com dados fictícios em memória.
(() => {
  // [tipo, descrição, reais, categoria, pessoa, dia, carro, fixa]
  // Os lançamentos de exemplo de um mês.
  const MES = [
    ['entrada', 'Salário Ana', 4200, 'Salário/Renda', 'Ana', 5], ['entrada', 'Salário Bruno', 3100, 'Salário/Renda', 'Bruno', 5],
    ['gasto', 'Aluguel', 1800, 'Moradia', 'Ana', 10, '', 1], ['gasto', 'Conta de luz', 210, 'Água/Luz/Internet', 'Bruno', 12],
    ['gasto', 'Internet', 110, 'Água/Luz/Internet', 'Bruno', 15, '', 1], ['gasto', 'Compra do mês', 980, 'Mercado', 'Ana', 7],
    ['gasto', 'Feira', 160, 'Mercado', 'Bruno', 18], ['gasto', 'Combustível', 320, 'Carro', 'Bruno', 9, 'Combustível'],
    ['gasto', 'Seguro do carro', 190, 'Carro', 'Ana', 20, 'Seguro', 1], ['gasto', 'Farmácia', 95, 'Saúde', 'Ana', 14],
    ['gasto', 'Curso de inglês', 250, 'Educação', 'Bruno', 8], ['gasto', 'Cinema e lanche', 130, 'Lazer', 'Ana', 22],
    ['gasto', 'Cartão de crédito', 640, 'Dívidas', 'Ana', 28]];

  // Cria o "banco de dados" de mentira, com seis meses de exemplo.
  function criarBanco(hoje) {
    let id = 1;
    const mesDe = n => { const d = new Date(hoje.getFullYear(), hoje.getMonth() - n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
    const lanc = [], fixas = [];
    // Repete o mês de exemplo seis vezes, variando um pouco os valores.
    [0.92, 1.08, 0.97, 1.12, 0.95, 1].forEach((fator, i) => {
      const mes = mesDe(5 - i), atual = i === 5;
      for (const [tipo, descricao, reais, categoria, pessoa, dia, carro = '', fixa] of MES) {
        const valor = fixa || tipo === 'entrada' ? reais * 100 : Math.round(reais * 100 * fator);
        let fixa_id = null;
        if (fixa && atual) { fixa_id = id++; fixas.push({id: fixa_id, tipo, descricao, valor, categoria, pessoa, dia, inicio: mes, carro}); }
        lanc.push({id: id++, tipo, descricao, valor, categoria, pessoa, carro, km: '', fixa_id,
          data: `${mes}-${String(dia).padStart(2, '0')}`, pago: atual && dia > hoje.getDate() ? 0 : 1});
      }
    });
    // Limites e metas de exemplo.
    let orcamentos = [{categoria: 'Mercado', limite: 130000}, {categoria: 'Lazer', limite: 30000}, {categoria: 'Carro', limite: 70000}];
    let metas = [{id: id++, nome: 'Reserva de emergência', alvo: 1500000, guardado: 620000}, {id: id++, nome: 'Viagem de férias', alvo: 400000, guardado: 310000}];

    // Como no servidor: cada conta fixa vira um lançamento uma vez por mês, até o mês que vem.
    const geradas = new Set(fixas.map(f => `${f.id}/${f.inicio}`));
    function gerarFixas(mes) {
      if (mes > mesDe(-1)) return;
      const [a, m] = mes.split('-').map(Number), ultimo = new Date(a, m, 0).getDate();
      for (const f of fixas) {
        if (f.inicio > mes || geradas.has(`${f.id}/${mes}`)) continue;
        geradas.add(`${f.id}/${mes}`);
        lanc.push({id: id++, tipo: f.tipo, descricao: f.descricao, valor: f.valor, categoria: f.categoria, pessoa: f.pessoa,
          carro: f.carro || '', km: '', fixa_id: f.id, data: `${mes}-${String(Math.min(f.dia, ultimo)).padStart(2, '0')}`, pago: 0});
      }
    }

    // Funções de apoio: somar e conferir se o lançamento foi preenchido certo.
    const soma = (l, tipo) => l.filter(x => x.tipo === tipo).reduce((s, x) => s + x.valor, 0);
    const valido = d => ['gasto', 'entrada'].includes(d.tipo) && String(d.descricao || '').trim() && Number.isInteger(d.valor) && d.valor > 0 && /^\d{4}-\d\d-\d\d$/.test(d.data);
    const campos = d => ({tipo: d.tipo, descricao: String(d.descricao).trim().slice(0, 60), valor: d.valor, categoria: d.categoria,
      pessoa: String(d.pessoa || '').trim().slice(0, 30), data: d.data, pago: d.pago ? 1 : 0});

    // Junta tudo o que a tela precisa mostrar de um mês.
    function ver(mes) {
      gerarFixas(mes);
      const [a, m] = mes.split('-').map(Number);
      const historico = [5, 4, 3, 2, 1, 0].map(i => {
        const d = new Date(a, m - 1 - i, 1), ref = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        const l = lanc.filter(x => x.data.startsWith(ref));
        return {mes: ref, entradas: soma(l, 'entrada'), gastos: soma(l, 'gasto')};
      });
      return {historico, metas, orcamentos, fixas,
        lancamentos: lanc.filter(x => x.data.startsWith(mes)).sort((x, y) => x.data.localeCompare(y.data) || x.id - y.id),
        carro_ano: soma(lanc.filter(x => x.categoria === 'Carro' && x.data.startsWith(String(a))), 'gasto')};
    }

    // Recebe os pedidos da tela: ver, criar, editar e excluir.
    function pedir(metodo, url, d) {
      const partes = url.split('/').filter(Boolean).slice(1), [recurso, alvo, acao] = partes, n = Number(alvo);
      const ok = (status, corpo) => ({status, corpo: corpo && JSON.parse(JSON.stringify(corpo))});
      if (recurso === 'mes') return ok(200, ver(alvo));
      if (metodo === 'DELETE') {
        const lista = {lancamentos: lanc, fixas, metas}[recurso], i = lista ? lista.findIndex(x => x.id === n) : -1;
        if (i >= 0) lista.splice(i, 1);
        return ok(204);
      }
      if (recurso === 'lancamentos') {
        if (!valido(d)) return ok(400);
        if (metodo === 'PUT') { Object.assign(lanc.find(x => x.id === n), campos(d)); return ok(204); }
        let fixa_id = null;
        if (d.fixa) { fixa_id = id++; fixas.push({id: fixa_id, ...campos(d), carro: d.carro || '', dia: Number(d.data.slice(8)), inicio: d.data.slice(0, 7)}); geradas.add(`${fixa_id}/${d.data.slice(0, 7)}`); }
        lanc.push({id: id++, ...campos(d), carro: d.carro || '', km: d.km || '', fixa_id});
        return ok(201);
      }
      if (recurso === 'orcamentos') {
        orcamentos = orcamentos.filter(o => o.categoria !== d.categoria);
        if (d.limite > 0) orcamentos.push({categoria: d.categoria, limite: d.limite});
        return ok(204);
      }
      if (recurso === 'metas' && acao === 'guardar') { const meta = metas.find(x => x.id === n); meta.guardado = Math.max(0, meta.guardado + d.valor); return ok(204); }
      if (recurso === 'metas') {
        if (!String(d.nome || '').trim() || !(d.alvo > 0)) return ok(400);
        metas.push({id: id++, nome: String(d.nome).trim().slice(0, 60), alvo: d.alvo, guardado: 0});
        return ok(201);
      }
      return ok(404);
    }

    // Monta a planilha para baixar, separada por ponto e vírgula.
    const csv = () => {
      const limpo = t => /^[=+\-@]/.test(t) ? "'" + t : t;
      const celula = t => /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
      return '\ufeffData;Tipo;Descrição;Categoria;Pessoa;Valor;Pago\n' + [...lanc].sort((a, b) => a.data.localeCompare(b.data)).map(x =>
        [x.data, x.tipo, celula(limpo(x.descricao)), celula(x.categoria), celula(limpo(x.pessoa)), (x.valor / 100).toFixed(2).replace('.', ','), x.pago ? 'sim' : 'não'].join(';')).join('\n');
    };
    return {pedir, csv};
  }

  // Usado só pelos testes automáticos.
  if (typeof module !== 'undefined') return module.exports = {criarBanco};
  const banco = criarBanco(new Date()), original = window.fetch.bind(window);
  // Quando a tela pede algo ao servidor, responde daqui mesmo.
  window.fetch = async (url, op = {}) => {
    if (!String(url).startsWith('/api/')) return original(url, op);
    const r = banco.pedir(op.method || 'GET', String(url), op.body && JSON.parse(op.body));
    return new Response(r.corpo ? JSON.stringify(r.corpo) : null, {status: r.status, headers: {'Content-Type': 'application/json'}});
  };
  // Clique em "Exportar CSV": gera o arquivo e baixa.
  addEventListener('click', e => {
    if (!e.target.closest?.('a[href="#exportar"]')) return;
    e.preventDefault();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([banco.csv()], {type: 'text/csv'}));
    a.download = 'gastos-exemplo.csv'; a.click(); URL.revokeObjectURL(a.href);
  });
})();
