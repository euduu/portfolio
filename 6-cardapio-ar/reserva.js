// A RESERVA: confere o que foi preenchido e escreve a mensagem do WhatsApp.
(() => {
  // p: {nome, data: 'AAAA-MM-DD', hora: 'HH:MM', pessoas}; hoje: 'AAAA-MM-DD'; agora: 'HH:MM'
  function mensagemReserva({nome, data, hora, pessoas}, hoje, agora = '') {
    // Quebra de linha no nome viraria uma linha falsa na mensagem.
    nome = nome.replace(/\s+/g, ' ').trim();
    if (!nome) return {falta: 'Escreva seu nome.'};
    if (!data) return {falta: 'Escolha a data.'};
    if (data < hoje) return {falta: 'Escolha uma data a partir de hoje.'};
    if (!hora) return {falta: 'Escolha o horário.'};
    if (data === hoje && hora <= agora) return {falta: 'Esse horário de hoje já passou. Escolha outro.'};
    const dia = data.split('-').reverse().join('/');
    return {texto: `Olá! Quero reservar uma mesa na Casa Norte.\nNome: ${nome}\nData: ${dia} às ${hora}\nMesa para ${pessoas} ${pessoas === '1' ? 'pessoa' : 'pessoas'}`};
  }
  if (typeof module !== 'undefined') module.exports = mensagemReserva; else window.mensagemReserva = mensagemReserva;
})();
