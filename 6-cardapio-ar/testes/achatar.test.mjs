import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';

// A bisteca não aparecia no iPhone com escalas empilhadas nos nós. Os pontos vão direto em metros.
test('bisteca: pontos já em metros, sem escala ou giro nos nós', () => {
  const glb = lerGlb(readFileSync(new URL('../modelos/ancho.glb', import.meta.url)));
  for (const no of glb.json.nodes) assert.deepEqual(Object.keys(no).filter(k => ['matrix', 'rotation', 'scale', 'translation'].includes(k)), []);
  const m = medidas(glb);
  assert.ok(Math.abs(Math.max(m.largura, m.profundidade) - .32) < .005);
  for (const malha of glb.json.meshes) for (const p of malha.primitives) assert.ok(Math.max(...glb.json.accessors[p.attributes.POSITION].max.map(Math.abs)) < .4);
});
