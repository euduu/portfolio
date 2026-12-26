// Preços em centavos.
const reais = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
const total = carrinho => carrinho.reduce((s, i) => s + i.preco * i.qtd, 0);

function mensagem(carrinho, nome, endereco) {
  if (!carrinho.length) return '';
  return ['Olá! Quero fazer um pedido:',
    ...carrinho.map(i => `${i.qtd}x ${i.nome} (${reais(i.preco * i.qtd)})`),
    `Total: ${reais(total(carrinho))}`,
    `Nome: ${nome.trim()}`,
    endereco.trim() ? `Entrega: ${endereco.trim()}` : 'Retirada no balcão'].join('\n');
}

if (typeof module !== 'undefined') module.exports = {total, mensagem};
