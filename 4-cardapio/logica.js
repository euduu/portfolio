// Regras do pedido. Preços em centavos.
(() => {
  const TAXA = 600;
  const reais = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
  const unitario = i => i.base + i.extras.reduce((s, e) => s + e[1], 0);
  const chave = i => [i.id, i.ponto || '', ...i.extras.map(e => e[0]).sort()].join('|');
  const subtotal = c => c.reduce((s, i) => s + unitario(i) * i.qtd, 0);
  const total = (c, modo) => subtotal(c) + (modo === 'entrega' && c.length ? TAXA : 0);
  const adicionar = (c, item) => c.some(i => chave(i) === chave(item))
    ? c.map(i => chave(i) === chave(item) ? {...i, qtd: i.qtd + 1} : i)
    : [...c, {...item, qtd: 1}];
  const mudar = (c, indice, passo) => c.map((i, n) => n === indice ? {...i, qtd: i.qtd + passo} : i).filter(i => i.qtd > 0);
  function falta(p) {
    if (!p.carrinho.length) return 'Escolha pelo menos um item.';
    if (!p.nome.trim()) return 'Escreva seu nome.';
    if (p.modo === 'entrega' && !p.endereco.trim()) return 'Escreva o endereço de entrega.';
    return '';
  }
  function mensagem(p) {
    if (falta(p)) return '';
    const linhas = p.carrinho.flatMap(i => [
      `${i.qtd}x ${i.nome}${i.ponto ? ` (${i.ponto})` : ''}: ${reais(unitario(i) * i.qtd)}`,
      ...i.extras.map(e => `   + ${e[0]}`)]);
    const troco = p.pagamento === 'Dinheiro' && p.troco.trim() ? ` (troco para R$ ${p.troco.trim()})` : '';
    return ['Olá! Quero fazer um pedido:', ...linhas,
      p.modo === 'entrega' ? `Entrega: ${p.endereco.trim()} (taxa ${reais(TAXA)})` : 'Retirada no balcão',
      `Pagamento: ${p.pagamento}${troco}`, `Total: ${reais(total(p.carrinho, p.modo))}`, `Nome: ${p.nome.trim()}`].join('\n');
  }
  const L = {TAXA, reais, unitario, subtotal, total, adicionar, mudar, falta, mensagem};
  if (typeof module !== 'undefined') module.exports = L; else window.Pedido = L;
})();
