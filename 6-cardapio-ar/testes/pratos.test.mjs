import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb, medidas} from '../ferramentas/glb.mjs';

// Maior lado, em metros, do prato montado (com louça ou tábua).
const PRATOS = {ancho: .32, picanha: .32, costela: .27, burger: .36, frango: .30};
for (const [nome, lado] of Object.entries(PRATOS)) {
  test(`${nome}: tamanho real, apoiado, com textura e leve`, () => {
    const arquivo = readFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url)), glb = lerGlb(arquivo), m = medidas(glb);
    assert.ok(Math.abs(Math.max(m.largura, m.profundidade) - lado) < .005, `lado ${Math.max(m.largura, m.profundidade)}`);
    assert.ok(Math.abs(m.minY) < .001, `minY ${m.minY}`);
    assert.ok(glb.json.images.length > 0);
    assert.ok(arquivo.length < 1.6 * 1024 * 1024, `${arquivo.length} bytes`);
  });
}

test('modelo baixado tem autor, licença e link; os nossos não', async () => {
  const {createRequire} = await import('node:module');
  for (const item of createRequire(import.meta.url)('../dados.js')) {
    if (item.semAR || ['suco', 'jarra'].includes(item.id)) assert.equal(item.credito, null);
    else assert.ok(item.credito.obra && item.credito.autor && item.credito.mudancas && item.credito.link.startsWith('https://'), item.id);
  }
});

test('toda foto existe, é WebP e leve; item sem 3D tem foto', async () => {
  const {createRequire} = await import('node:module');
  for (const item of createRequire(import.meta.url)('../dados.js')) {
    if (item.semAR) assert.ok(item.foto, item.id);
    if (!item.foto) continue;
    const foto = readFileSync(new URL('../' + item.foto, import.meta.url));
    assert.equal(foto.toString('latin1', 8, 12), 'WEBP', item.id);
    assert.ok(foto.length < 120 * 1024, `${item.id} ${foto.length} bytes`);
  }
});
