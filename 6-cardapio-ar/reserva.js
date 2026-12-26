// A RESERVA: confere o que foi preenchido e escreve a mensagem do WhatsApp.
(() => {
  // p: {nome, data: 'AAAA-MM-DD', hora, pessoas}; hoje: 'AAAA-MM-DD'
  function mensagemReserva({nome, data, hora, pessoas}, hoje) {
    if (!nome.trim()) return {falta: 'Escreva seu nome.'};
    if (!data) return {falta: 'Escolha a data.'};
    if (data < hoje) return {falta: 'Escolha uma data a partir de hoje.'};
    if (!hora) return {falta: 'Escolha o horário.'};
    const dia = data.split('-').reverse().join('/');
    return {texto: `Olá! Quero reservar uma mesa na Casa Norte.\nNome: ${nome.trim()}\nData: ${dia} às ${hora}\nMesa para ${pessoas} ${pessoas === '1' ? 'pessoa' : 'pessoas'}`};
  }
  if (typeof module !== 'undefined') module.exports = mensagemReserva; else window.mensagemReserva = mensagemReserva;
})();
