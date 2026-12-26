// Mesmas regras da versão com servidor (app.py).
(() => {
  const SERVICOS = {corte: ['Corte', 40], barba: ['Barba', 30], combo: ['Corte e barba', 60], infantil: ['Corte infantil', 35]};
  const HORAS = [9, 10, 11, 13, 14, 15, 16, 17, 18].map(h => String(h).padStart(2, '0') + ':00');
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function livres(data, agora, lista) {
    const dia = new Date(data + 'T00:00');
    const limite = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 60);
    if (isNaN(dia) || dia.getDay() === 0 || data < iso(agora) || data > iso(limite)) return [];
    return HORAS.filter(h => new Date(`${data}T${h}`) > agora && !lista.some(a => a.data === data && a.hora === h));
  }
  function marcar(lista, p, agora) {
    const erro = !SERVICOS[p.servico] ? 'Escolha um serviço.'
      : !p.hora ? 'Escolha um horário.'
      : !p.nome.trim() ? 'Escreva seu nome.'
      : p.telefone.replace(/\D/g, '').length < 8 ? 'Confira o telefone.'
      : lista.some(a => a.data === p.data && a.hora === p.hora) ? 'Esse horário acabou de ser ocupado.'
      : !livres(p.data, agora, lista).includes(p.hora) ? 'Horário indisponível.' : '';
    return {erro, lista: erro ? lista : [...lista, {...p, nome: p.nome.trim().slice(0, 60), id: agora.getTime() + lista.length}]};
  }
  const L = {SERVICOS, HORAS, iso, livres, marcar};
  if (typeof module !== 'undefined') module.exports = L; else window.Agenda = L;
})();
