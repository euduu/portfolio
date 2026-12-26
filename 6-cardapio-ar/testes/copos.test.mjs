import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';

// [largura, profundidade, altura]; a largura da jarra inclui a alça.
for (const [nome, largura, fundo, altura] of [['suco', .07, .07, .15], ['jarra', .162, .12, .24]]) {
  test(`${nome} tem o tamanho real e apoia na mesa`, () => {
    const m = medidas(lerGlb(readFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url))));
    assert.ok(Math.abs(m.largura - largura) < .006, `largura ${m.largura}`);
    assert.ok(Math.abs(m.profundidade - fundo) < .002, `profundidade ${m.profundidade}`);
    assert.ok(Math.abs(m.altura - altura) < .002, `altura ${m.altura}`);
    assert.ok(Math.abs(m.minY) < .001, `minY ${m.minY}`);
  });
}
