import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {lerGlb, escreverGlb, medidas} from '../ferramentas/glb.mjs';
const require = createRequire(import.meta.url), mensagemReserva = require('../reserva.js'), aparelho = require('../aparelho.js');

// Sorteio com semente fixa: se um caso falhar, ele se repete igual na próxima vez.
let s = 20261226;
const sorte = () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9 | 0, (s >>> 0) / 4294967296));
const um = lista => lista[Math.floor(sorte() * lista.length)], inteiro = (a, b) => a + Math.floor(sorte() * (b - a + 1));
const dois = n => String(n).padStart(2, '0');

const NOMES = ['Ana', 'José da Silva', '', ' ', '\t\n', 'Ana\nData: 01/01/2030', '<img src=x onerror=alert(1)>', '😀 Dudu', 'a'.repeat(60), "D'Ávila & Cia", '%0A&text=oi', '李雷', '\u202Eoãçatser', 'null'];
const HORAS = ['', '19:00', '19:30', '20:00', '20:30', '21:00', '21:30', '22:00'];
test('reserva: 3.000 preenchimentos sorteados', () => {
  for (let i = 0; i < 3000; i++) {
    const hoje = `2026-${dois(inteiro(1, 12))}-${dois(inteiro(1, 28))}`;
    const p = {nome: um(NOMES), data: um(['', `202${inteiro(5, 8)}-${dois(inteiro(1, 12))}-${dois(inteiro(1, 28))}`]), hora: um(HORAS), pessoas: String(inteiro(1, 8))};
    const r = mensagemReserva(p, hoje), caso = JSON.stringify([p, hoje, r]);
    const deveFaltar = !p.nome.trim() || !p.data || p.data < hoje || !p.hora;
    assert.equal(Boolean(r.falta), deveFaltar, caso);
    assert.notEqual(Boolean(r.falta), Boolean(r.texto), caso);
    if (r.texto) {
      assert.equal(r.texto.split('\n').length, 4, 'linha a mais na mensagem: ' + caso);
      assert.equal(new URL('https://wa.me/?text=' + encodeURIComponent(r.texto)).searchParams.get('text'), r.texto, caso);
    }
  }
});

test('aparelho: 1.500 navegadores sorteados', () => {
  const bases = {iphone: ['iPhone; CPU iPhone OS 18_1 like Mac OS X', 'iPad; CPU OS 17_0 like Mac OS X', 'iPod touch; CPU iPhone OS 15_0 like Mac OS X'],
    android: ['Linux; Android 14; SM-S911B', 'Linux; Android 10; K', 'Linux; U; Android 8.1; pt-br'], outro: ['Windows NT 10.0; Win64; x64', 'X11; Linux x86_64', 'X11; CrOS x86_64 14541']};
  const extras = ['', ' CriOS/130', ' FxiOS/130', ' EdgiOS/130', ' Instagram 300.0', ' FBAN/FBIOS', ' SamsungBrowser/25', ' OPR/80', ' WhatsApp/2.24'];
  for (let i = 0; i < 1500; i++) {
    const sistema = um(Object.keys(bases)), extra = um(extras), quick = sorte() < .5, toques = inteiro(0, 5);
    const a = aparelho(`Mozilla/5.0 (${um(bases[sistema])}) AppleWebKit/605.1.15${extra}`, toques, quick), caso = JSON.stringify([sistema, extra, quick, a]);
    assert.equal(a.sistema, sistema, caso);
    assert.ok(a.aviso.length > 10, caso);
    if (sistema === 'iphone') assert.equal(a.camera, quick || /CriOS|FxiOS|EdgiOS/.test(extra), caso);
    if (!a.camera && sistema === 'iphone') assert.match(a.aviso, /Safari/, caso);
  }
});

test('modelo estragado: 600 arquivos cortados ou trocados dão erro claro ou medida válida', () => {
  const bom = readFileSync(new URL('../modelos/suco.glb', import.meta.url));
  for (let i = 0; i < 600; i++) {
    let ruim = Buffer.from(bom);
    if (sorte() < .5) ruim = ruim.subarray(0, inteiro(0, ruim.length - 1));
    else for (let k = inteiro(1, 6); k--;) ruim[inteiro(0, 3000)] = inteiro(0, 255);
    let m, erro;
    try { m = medidas(lerGlb(ruim)); } catch (e) { erro = e; }
    // Fora do try: aqui uma verificação que falha derruba o teste.
    if (erro) assert.match(erro.message, /GLB|modelo/i, 'erro que não explica: ' + erro.message);
    else assert.equal(typeof m.largura, 'number');
  }
});

test('escrever e ler de novo devolve o mesmo modelo: 300 casos', () => {
  for (let i = 0; i < 300; i++) {
    const json = {asset: {version: '2.0'}, extras: {t: um(NOMES), n: inteiro(0, 9e6)}}, bin = Buffer.from(Array.from({length: inteiro(0, 50)}, () => inteiro(0, 255)));
    const {json: j, bin: b} = lerGlb(escreverGlb(json, bin));
    assert.deepEqual(j, json); assert.ok(b.subarray(0, bin.length).equals(bin));
  }
});
