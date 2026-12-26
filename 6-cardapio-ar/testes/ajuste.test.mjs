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

// Um losango de verdade (4 vértices), para medir pelos pontos e não só pela caixa em volta.
function losango({tipo = 5126, normalizado = false, giro} = {}) {
  const pontos = [1, 0, 0, -1, 0, 0, 0, 0, 1, 0, 0, -1];
  const dados = tipo === 5126 ? new Float32Array(pontos) : new Int16Array(pontos.map(v => v * 32767));
  const bin = Buffer.from(dados.buffer), limite = v => (tipo === 5126 ? [v, 0, v] : [v * 32767, 0, v * 32767]);
  return escreverGlb({asset: {version: '2.0'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0, ...(giro && {rotation: giro})}],
    meshes: [{primitives: [{attributes: {POSITION: 0}}]}], buffers: [{byteLength: bin.length}],
    bufferViews: [{buffer: 0, byteOffset: 0, byteLength: bin.length}],
    accessors: [{bufferView: 0, componentType: tipo, normalized: normalizado, count: 4, type: 'VEC3', min: limite(-1), max: limite(1)}]}, bin);
}

test('modelo quantizado (inteiros normalizados) é medido na escala certa', () => {
  const m = medidas(lerGlb(losango({tipo: 5122, normalizado: true})));
  assert.ok(Math.abs(m.largura - 2) < 1e-4, `largura ${m.largura}`);
});

test('parte girada é medida pelos vértices', () => {
  const meio = Math.PI / 8; // 45 graus em volta do eixo vertical
  const m = medidas(lerGlb(losango({giro: [0, Math.sin(meio), 0, Math.cos(meio)]})));
  assert.ok(Math.abs(m.largura - Math.SQRT2) < 1e-4, `largura ${m.largura}`);
});

test('modelo comprimido com meshopt é recusado, porque a página não abre', () => {
  const glb = escreverGlb({asset: {version: '2.0'}, extensionsRequired: ['EXT_meshopt_compression'], scenes: [{nodes: []}], nodes: []}, Buffer.alloc(0));
  assert.throws(() => ajustar(glb, .2), /meshopt/);
});
