import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {lerGlb} from '../ferramentas/glb.mjs';

// O arquivo do iPhone é gerado só com material "standard". Material sem luz (unlit) some, e a câmera abre vazia.
for (const nome of ['ancho', 'picanha', 'costela', 'burger', 'frango', 'suco', 'jarra']) {
  test(`${nome}: nenhum material que o iPhone descarta`, () => {
    const {json} = lerGlb(readFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url)));
    for (const m of json.materials) assert.ok(!m.extensions?.KHR_materials_unlit, m.name);
  });
}
test('o 3D da página gira, mas não dá zoom', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /<model-viewer[^>]*camera-controls[^>]*disable-zoom/);
});
