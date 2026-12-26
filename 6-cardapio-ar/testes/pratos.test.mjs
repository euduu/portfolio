import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';

// Maior lado, em metros, do prato montado (com louça ou tábua).
const PRATOS = {tabua: .30, linguica: .24, ancho: .27, picanha: .28, costela: .30, bolo: .20};
for (const [nome, lado] of Object.entries(PRATOS)) {
  test(`${nome}: tamanho real, apoiado, com textura e leve`, () => {
    const arquivo = readFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url)), glb = lerGlb(arquivo), m = medidas(glb);
    assert.ok(Math.abs(Math.max(m.largura, m.profundidade) - lado) < .005, `lado ${Math.max(m.largura, m.profundidade)}`);
    assert.ok(Math.abs(m.minY) < .001, `minY ${m.minY}`);
    assert.ok(glb.json.images.length > 0);
    assert.ok(arquivo.length < 5 * 1024 * 1024, `${arquivo.length} bytes`);
  });
}
