// Valores em centavos. CSV com ";" no formato: data;produto;quantidade;valor unitário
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
    const m = data.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    const real = m && new Date(Date.UTC(+m[3], m[2] - 1, +m[1])).toISOString().slice(0, 10) === `${m[3]}-${m[2]}-${m[1]}`;
    const qtd = Number(qtdTexto);
    const valor = Math.round(Number(valorTexto.replace(/[R$\s.]/g, '').replace(',', '.')) * 100);
    if (real && produto && Number.isInteger(qtd) && qtd > 0 && valor > 0) vendas.push({mes: `${m[3]}-${m[2]}`, produto, total: qtd * valor});
    else ignoradas++;
  }
  return {vendas, ignoradas};
}

function resumo(vendas) {
  const somar = chave => Object.entries(vendas.reduce((t, v) => (t[v[chave]] = (t[v[chave]] || 0) + v.total, t), {}));
  const total = vendas.reduce((s, v) => s + v.total, 0);
  return {total, pedidos: vendas.length, media: vendas.length ? Math.round(total / vendas.length) : 0,
    porMes: somar('mes').sort((a, b) => a[0].localeCompare(b[0])),
    porProduto: somar('produto').sort((a, b) => b[1] - a[1])};
}

if (typeof module !== 'undefined') module.exports = {lerCSV, resumo};
