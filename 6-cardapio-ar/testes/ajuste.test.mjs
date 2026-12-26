import {test} from 'node:test';
import assert from 'node:assert/strict';
import {lerGlb, escreverGlb, medidas} from '../ferramentas/glb.mjs';
import {ajustar} from '../ferramentas/ajustar-modelo.mjs';

// Uma caixa longe do centro; só os limites importam para medir.
const caixa = (min, max) => escreverGlb({asset: {version: '2.0'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0}],
  meshes: [{primitives: [{attributes: {POSITION: 0}}]}], accessors: [{min, max}]}, Buffer.alloc(0));

test('o maior lado horizontal fica na medida, centrado e apoiado', () => {
  const m = medidas(lerGlb(ajustar(caixa([10, 3, -7], [15, 5, -4]), .22)));
  assert.ok(Math.abs(m.largura - .22) < 1e-6, `largura ${m.largura}`);
  assert.ok(Math.abs(m.altura - .088) < 1e-6, `altura ${m.altura}`);
  assert.ok(Math.abs(m.minY) < 1e-6 && Math.abs(m.centroX) < 1e-6 && Math.abs(m.centroZ) < 1e-6);
});

test('vale o lado mais comprido, mesmo que seja a profundidade', () => {
  const m = medidas(lerGlb(ajustar(caixa([0, 0, 0], [1, 1, 4]), .28)));
  assert.ok(Math.abs(m.profundidade - .28) < 1e-6, `profundidade ${m.profundidade}`);
});

test('arquivo que não é GLB é recusado', () => {
  assert.throws(() => ajustar(Buffer.from('<html>página de login</html>'), .2), /não é um GLB/);
});
