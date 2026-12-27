import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require = createRequire(import.meta.url);
const ITENS = require('../dados.js');
const mensagemReserva = require('../reserva.js');

const cheia = {nome: 'Ana', data: '2027-01-10', hora: '20:00', pessoas: '2'};

test('o cardápio tem os 12 itens', () => {
  assert.deepEqual(ITENS.map(i => i.id), ['ancho', 'picanha', 'costela', 'burger', 'frango', 'salmao', 'bife', 'peixe', 'ragu', 'iscas', 'suco', 'jarra']);
});
test('reserva sem nome, data ou horário diz o que falta', () => {
  assert.equal(mensagemReserva({...cheia, nome: '  '}, '2026-12-26').falta, 'Escreva seu nome.');
  assert.equal(mensagemReserva({...cheia, data: ''}, '2026-12-26').falta, 'Escolha a data.');
  assert.equal(mensagemReserva({...cheia, hora: ''}, '2026-12-26').falta, 'Escolha o horário.');
});
test('data passada é recusada e hoje vale', () => {
  assert.equal(mensagemReserva({...cheia, data: '2026-12-25'}, '2026-12-26').falta, 'Escolha uma data a partir de hoje.');
  assert.ok(mensagemReserva({...cheia, data: '2026-12-26'}, '2026-12-26').texto);
});
test('horário de hoje que já passou é recusado; mais tarde ou outro dia vale', () => {
  const hoje = {...cheia, data: '2026-12-26', hora: '19:30'};
  assert.match(mensagemReserva(hoje, '2026-12-26', '19:30').falta, /já passou/);
  assert.match(mensagemReserva(hoje, '2026-12-26', '23:10').falta, /já passou/);
  assert.ok(mensagemReserva(hoje, '2026-12-26', '19:29').texto);
  assert.ok(mensagemReserva({...hoje, data: '2026-12-27'}, '2026-12-26', '23:10').texto);
});
test('reserva completa vai com nome, data, hora e pessoas', () => {
  const {texto} = mensagemReserva(cheia, '2026-12-26');
  for (const parte of ['Ana', '10/01/2027', '20:00', '2 pessoas']) assert.ok(texto.includes(parte), parte);
});
