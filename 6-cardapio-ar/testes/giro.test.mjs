import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';
const ler = c => readFileSync(new URL('../' + c, import.meta.url), 'utf8'), G = JSON.parse(ler('giro.js').match(/GIRO = (.*);/)[1]);

test('a régua da abertura mostra a medida do modelo', () => {
  const m = medidas(lerGlb(readFileSync(new URL(`../modelos/${G.prato}.glb`, import.meta.url))));
  assert.equal(G.cm, Math.round(Math.max(m.largura, m.profundidade) * 100)); assert.ok(ler('index.html').includes(`${G.cm} cm de largura`));
});
test('o giro pesa menos de 420 KB e as animações menos de 25 KB', () => {
  assert.ok(statSync(new URL('../modelos/giro.webp', import.meta.url)).size < 420e3); assert.ok(statSync(new URL('../animacoes.js', import.meta.url)).size < 25e3);
});
