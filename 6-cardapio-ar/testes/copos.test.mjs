import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';

for (const [nome, largura, altura] of [['suco', .07, .15], ['vinho', .09, .22]]) {
  test(`${nome} tem o tamanho real e apoia na mesa`, () => {
    const m = medidas(lerGlb(readFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url))));
    assert.ok(Math.abs(m.largura - largura) < .002, `largura ${m.largura}`);
    assert.ok(Math.abs(m.profundidade - largura) < .002, `profundidade ${m.profundidade}`);
    assert.ok(Math.abs(m.altura - altura) < .002, `altura ${m.altura}`);
    assert.ok(Math.abs(m.minY) < .001, `minY ${m.minY}`);
  });
}
