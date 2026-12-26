import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';

// Maior lado, em metros, do prato montado (com louça ou tábua).
const PRATOS = {tabua: .34, linguica: .24, ancho: .32, picanha: .32, costela: .27, bolo: .24};
for (const [nome, lado] of Object.entries(PRATOS)) {
  test(`${nome}: tamanho real, apoiado, com textura e leve`, () => {
    const arquivo = readFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url)), glb = lerGlb(arquivo), m = medidas(glb);
    assert.ok(Math.abs(Math.max(m.largura, m.profundidade) - lado) < .005, `lado ${Math.max(m.largura, m.profundidade)}`);
    assert.ok(Math.abs(m.minY) < .001, `minY ${m.minY}`);
    assert.ok(glb.json.images.length > 0);
    assert.ok(arquivo.length < 5 * 1024 * 1024, `${arquivo.length} bytes`);
  });
}

test('modelo baixado tem autor, licença e link; os nossos não', async () => {
  const {createRequire} = await import('node:module');
  for (const item of createRequire(import.meta.url)('../dados.js')) {
    if (['linguica', 'suco', 'vinho'].includes(item.id)) assert.equal(item.credito, null);
    else assert.ok(item.credito.autor && item.credito.licenca && item.credito.link.startsWith('https://'), item.id);
  }
});
