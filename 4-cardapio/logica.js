// AS CONTAS E REGRAS DO PEDIDO.
// Regras do pedido. Preços em centavos.
(() => {
  // Taxa de entrega (600 centavos = R$ 6,00).
  const TAXA = 600;
  // Mostra em reais, soma o preço de cada item e o total.
  const reais = c => 'R$ ' + (c / 100).toFixed(2).replace('.', ',');
  const unitario = i => i.base + i.extras.reduce((s, e) => s + e[1], 0);
  const chave = i => [i.id, i.ponto || '', ...i.extras.map(e => e[0]).sort()].join('|');
  const subtotal = c => c.reduce((s, i) => s + unitario(i) * i.qtd, 0);
  const total = (c, modo) => subtotal(c) + (modo === 'entrega' && c.length ? TAXA : 0);
  // Adicionar um item (se já tem um igual, só aumenta a quantidade) e mudar quantidade.
  const adicionar = (c, item) => c.some(i => chave(i) === chave(item))
    ? c.map(i => chave(i) === chave(item) ? {...i, qtd: i.qtd + 1} : i)
    : [...c, {...item, qtd: 1}];
  const mudar = (c, indice, passo) => c.map((i, n) => n === indice ? {...i, qtd: i.qtd + passo} : i).filter(i => i.qtd > 0);
  // O que ainda falta preencher antes de enviar.
  function falta(p) {
    if (!p.carrinho.length) return 'Escolha pelo menos um item.';
    if (!p.nome.trim()) return 'Escreva seu nome.';
    if (p.modo === 'entrega' && p.cep && p.cep.replace(/\D/g, '').length !== 8) return 'Complete o CEP ou deixe o campo vazio.';
    if (p.modo === 'entrega' && !p.endereco.trim()) return 'Escreva o endereço de entrega.';
    if (p.modo === 'entrega' && !p.numero.trim()) return 'Escreva o número da casa.';
    if (p.pagamento === 'Dinheiro' && p.troco.trim() && !/^\d+([.,]\d{1,2})?$/.test(p.troco.trim())) return 'Escreva o troco só com números.';
    return '';
  }
  // Coloca o traço no CEP.
  const mascaraCEP = texto => texto.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
  // Resposta do ViaCEP -> "Rua, Bairro, Cidade - UF"; null quando o CEP não existe.
  const rua = d => d.erro ? null : [d.logradouro, d.bairro, `${d.localidade} - ${d.uf}`].filter(Boolean).join(', ');
  // O que a pessoa escreve ("Av. Paulista, 1000") -> o nome da rua que o ViaCEP entende ("Avenida Paulista").
  const TIPOS = {r: 'Rua', av: 'Avenida', pç: 'Praça', pça: 'Praça', pc: 'Praça', tv: 'Travessa', trav: 'Travessa', al: 'Alameda', rod: 'Rodovia', estr: 'Estrada'};
  const limparRua = texto => texto.split(/,|\s[-–]\s/)[0].trim()
    .replace(/^(r|av|pça|pç|pc|trav|tv|al|rod|estr)(\.\s*|\s+)/i, (_, tipo) => TIPOS[tipo.toLowerCase()] + ' ')
    .replace(/^(\S+\s+.*?\D.*?)\s+(n[º°o.]*\s*)?\d+$/i, '$1') // número da casa no fim; "Rua 25" continua
    .replace(/[./\\?#]/g, ' ').replace(/\s+/g, ' ').trim();
  // Busca de CEP pelo endereço: o ViaCEP pede estado, cidade e rua (3 letras ou mais). null = falta preencher.
  function urlBusca(uf, cidade, nomeRua) {
    const c = cidade.replace(/[/\\?#]/g, ' ').trim(), r = limparRua(nomeRua);
    return uf && c.length >= 3 && r.length >= 3 ? `https://viacep.com.br/ws/${uf}/${encodeURIComponent(c)}/${encodeURIComponent(r)}/json/` : null;
  }
  // p.cidade: preenchida quando a cidade tem um CEP só e a pessoa escreve a rua à mão
  function entrega(p) {
    const via = p.endereco.trim(), cidade = p.cidade && !via.includes(p.cidade) ? p.cidade : '';
    return [via, cidade, `nº ${p.numero.trim()}`, (p.complemento || '').trim(), p.cep ? `CEP ${p.cep}` : ''].filter(Boolean).join(', ');
  }
  // Escreve o texto do pedido que vai para o WhatsApp.
  function mensagem(p) {
    if (falta(p)) return '';
    const linhas = p.carrinho.flatMap(i => [
      `${i.qtd}x ${i.nome}${i.ponto ? ` (${i.ponto})` : ''}: ${reais(unitario(i) * i.qtd)}`,
      ...i.extras.map(e => `   + ${e[0]}`)]);
    const troco = p.pagamento === 'Dinheiro' && p.troco.trim() ? ` (troco para R$ ${p.troco.trim()})` : '';
    return ['Olá! Quero fazer um pedido:', ...linhas,
      p.modo === 'entrega' ? `Entrega: ${entrega(p)} (taxa ${reais(TAXA)})` : 'Retirada no balcão',
      `Pagamento: ${p.pagamento}${troco}`, `Total: ${reais(total(p.carrinho, p.modo))}`, `Nome: ${p.nome.trim()}`].join('\n');
  }
  // Ordem do desenho, de baixo para cima; o pão de cima é sempre o último e fica por conta do desenho.
  function montar(base, extras) {
    const todas = [...base, ...extras], de = nome => todas.filter(c => c === nome);
    const carnes = todas.filter(c => c === 'carne' || c === 'veg'), queijos = de('queijo');
    const miolo = carnes.flatMap((c, i) => i < queijos.length ? [c, 'queijo'] : [c]);
    return ['paoBaixo', ...miolo, ...queijos.slice(carnes.length), ...['bacon', 'ovo', 'cebola', 'tomate', 'alface'].flatMap(de)];
  }
  // Deixa estas regras disponíveis para a página e para os testes.
  const L = {TAXA, reais, unitario, subtotal, total, adicionar, mudar, falta, mensagem, montar, mascaraCEP, rua, limparRua, urlBusca};
  if (typeof module !== 'undefined') module.exports = L; else window.Pedido = L;
})();
