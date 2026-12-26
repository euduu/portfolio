// REGRAS DO AGENDAMENTO: o que pode e o que não pode ser marcado.
// Mesmas regras da versão com servidor (app.py).
(() => {
  // Serviços oferecidos e preços.
  const SERVICOS = {corte: ['Corte', 40], barba: ['Barba', 30], combo: ['Corte e barba', 60], infantil: ['Corte infantil', 35]};
  const ITENS = {corte: ['Corte', 40], barba: ['Barba', 30], infantil: ['Corte infantil', 35], sobrancelha: ['Sobrancelha', 15]};
  // Serviço pronto ('combo') ou o pedido montado na página da barbearia ('corte+barba+infantil').
  function servico(id) {
    if (Object.hasOwn(SERVICOS, id)) return SERVICOS[id];
    const itens = String(id).split('+');
    if (!itens.every(i => Object.hasOwn(ITENS, i)) || new Set(itens).size !== itens.length) return null;
    const desconto = itens.includes('corte') && itens.includes('barba') ? 10 : 0;
    return [itens.map(i => ITENS[i][0]).join(' + '), itens.reduce((s, i) => s + ITENS[i][1], 0) - desconto];
  }
  // Horários de atendimento (12h é almoço) e formato da data.
  const HORAS = [9, 10, 11, 13, 14, 15, 16, 17, 18].map(h => String(h).padStart(2, '0') + ':00');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  // Diz quais horários estão livres: sem domingo, sem passado, no máximo 60 dias à frente.
  function livres(data, agora, lista) {
    const dia = new Date(data + 'T00:00');
    const limite = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 60);
    if (isNaN(dia) || dia.getDay() === 0 || data < iso(agora) || data > iso(limite)) return [];
    return HORAS.filter(h => new Date(`${data}T${h}`) > agora && !lista.some(a => a.data === data && a.hora === h));
  }
  // Confere os dados e marca; se faltar algo, devolve o aviso.
  function marcar(lista, p, agora) {
    const erro = !servico(p.servico) ? 'Escolha um serviço.'
      : !p.hora ? 'Escolha um horário.'
      : !p.nome.trim() ? 'Escreva seu nome.'
      : p.telefone.replace(/\D/g, '').length < 8 ? 'Confira o telefone.'
      : lista.some(a => a.data === p.data && a.hora === p.hora) ? 'Esse horário acabou de ser ocupado.'
      : !livres(p.data, agora, lista).includes(p.hora) ? 'Horário indisponível.' : '';
    return {erro, lista: erro ? lista : [...lista, {...p, nome: p.nome.trim().slice(0, 60), id: agora.getTime() + lista.length}]};
  }
  // Deixa estas regras disponíveis para a página e para os testes.
  const L = {SERVICOS, HORAS, iso, servico, livres, marcar};
  if (typeof module !== 'undefined') module.exports = L; else window.Agenda = L;
})();
