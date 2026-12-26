// AS CONTAS DO PAINEL DE VENDAS.
// Valores em centavos. CSV com ";": data;produto;quantidade;valor unitário
(() => {
  const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  const iso = t => new Date(t).toISOString().slice(0, 10);

  // "12,50", "1.234,56" e "6.50": o último ponto ou vírgula seguido de 1 ou 2 algarismos separa os centavos.
  function centavos(texto) {
    const t = texto.replace(/[R$\s]/g, '');
    const [, inteiro, resto = ''] = t.match(/^(.*?)(?:[.,](\d{1,2}))?$/);
    const n = inteiro.replace(/[.,]/g, '');
    return /^\d+$/.test(n) ? Number(n + resto.padEnd(2, '0')) : NaN;
  }

  // Lê a planilha linha por linha; linha com erro é contada e ignorada.
  function lerCSV(texto) {
    const linhas = texto.replace(/^\uFEFF/, '').split(/\r?\n/).filter(l => l.trim());
    const cabecalho = (linhas.shift() || '').toLowerCase().split(';').map(c => c.trim());
    const col = ['data', 'produto', 'quantidade', 'valor'].map(n => cabecalho.findIndex(c => c.startsWith(n)));
    if (col.includes(-1)) throw new Error('Faltam colunas: data;produto;quantidade;valor unitário');
    const vendas = [];
    let ignoradas = 0;
    for (const linha of linhas) {
      const campos = linha.split(';').map(c => c.trim());
      const [data, produto, qtdTexto, valorTexto] = col.map(i => campos[i] || '');
      const m = data.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
      const dia = m && `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
      const real = m && +m[2] <= 12 && iso(Date.UTC(+m[3], m[2] - 1, +m[1])) === dia;
      const qtd = Number(qtdTexto);
      const valor = centavos(valorTexto);
      if (real && produto && Number.isInteger(qtd) && qtd > 0 && valor > 0) vendas.push({data: dia, produto, qtd, total: qtd * valor});
      else ignoradas++;
    }
    return {vendas, ignoradas};
  }

  // Dia da semana e soma por produto ou por data.
  const semana = data => new Date(data + 'T00:00:00Z').getUTCDay();
  function somar(vendas, chave) {
    const t = new Map();
    for (const v of vendas) t.set(v[chave], (t.get(v[chave]) || 0) + v.total);
    return [...t];
  }
  // Os números do painel: total, vendas, itens e média.
  function resumo(vendas) {
    const total = vendas.reduce((s, v) => s + v.total, 0);
    const porSemana = Array(7).fill(0);
    for (const v of vendas) porSemana[semana(v.data)] += v.total;
    return {total, porSemana, pedidos: vendas.length, unidades: vendas.reduce((s, v) => s + v.qtd, 0),
      media: vendas.length ? Math.round(total / vendas.length) : 0,
      porProduto: somar(vendas, 'produto').sort((a, b) => b[1] - a[1]),
      porDia: somar(vendas, 'data').sort((a, b) => a[0].localeCompare(b[0]))};
  }
  // Separa o período escolhido do período anterior, para comparar.
  function periodo(vendas, dias) {
    if (!dias || !vendas.length) return {atual: vendas, anterior: []};
    const fim = Date.parse(vendas.reduce((m, v) => v.data > m ? v.data : m, ''));
    const corte = iso(fim - dias * 864e5), antes = iso(fim - 2 * dias * 864e5);
    return {atual: vendas.filter(v => v.data > corte), anterior: vendas.filter(v => v.data > antes && v.data <= corte)};
  }
  const variacao = (atual, anterior) => anterior ? Math.round((atual - anterior) / anterior * 100) : null;

  // Frases curtas com o que mais importa, calculadas a partir das vendas.
  function destaques(vendas) {
    if (!vendas.length) return [];
    const r = resumo(vendas), [campeao, valor] = r.porProduto[0];
    const forte = r.porSemana.indexOf(Math.max(...r.porSemana));
    const abertos = r.porSemana.map((v, i) => [v, i]).filter(x => x[0]);
    const fraco = abertos.reduce((a, b) => b[0] < a[0] ? b : a)[1];
    const frases = [`${campeao} é o campeão: ${Math.round(valor / r.total * 100)}% de tudo que foi vendido.`,
      `O dia mais forte é ${DIAS[forte]}.`];
    if (abertos.length > 1) frases.push(`O dia mais fraco é ${DIAS[fraco]}: vale testar uma promoção.`);
    return frases;
  }

  // Deixa estas contas disponíveis para a página e para os testes.
  const L = {lerCSV, resumo, periodo, variacao, destaques, semana};
  if (typeof module !== 'undefined') module.exports = L; else window.Vendas = L;
})();
