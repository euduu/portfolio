// Deixa um modelo escaneado mais leve: junta pontos repetidos e corta triângulos que não se notam.
// Para modelos com "luz própria" (veja comLuz em ajustar-modelo.mjs), em que a direção da superfície quase não muda o visual.
// Precisa de: npm i @gltf-transform/core @gltf-transform/extensions @gltf-transform/functions meshoptimizer
// Uso: node deixar-leve.mjs entrada.glb saida.glb 0.25 0.02   (parte que fica, erro máximo)
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld, simplify, prune} from '@gltf-transform/functions';
import {MeshoptSimplifier} from 'meshoptimizer';

const [entrada, saida, parte, erro] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), doc = await io.read(entrada);
const partes = () => doc.getRoot().listMeshes().flatMap(m => m.listPrimitives());
// As direções originais são por triângulo e impedem juntar os pontos: saem agora e voltam no fim, suavizadas.
for (const p of partes()) p.setAttribute('NORMAL', null);
await doc.transform(prune({keepAttributes: true}), weld(), simplify({simplifier: MeshoptSimplifier, ratio: +parte, error: +erro}));
for (const p of partes()) {
  const pos = p.getAttribute('POSITION').getArray(), idx = p.getIndices().getArray(), n = new Float32Array(pos.length);
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i] * 3, idx[i + 1] * 3, idx[i + 2] * 3], u = [0, 1, 2].map(e => pos[b + e] - pos[a + e]), v = [0, 1, 2].map(e => pos[c + e] - pos[a + e]);
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const k of [a, b, c]) for (let e = 0; e < 3; e++) n[k + e] += f[e];
  }
  for (let i = 0; i < n.length; i += 3) { const t = Math.hypot(n[i], n[i + 1], n[i + 2]); if (t) { n[i] /= t; n[i + 1] /= t; n[i + 2] /= t; } else n[i + 1] = 1; }
  p.setAttribute('NORMAL', doc.createAccessor().setType('VEC3').setArray(n).setBuffer(doc.getRoot().listBuffers()[0]));
}
await doc.transform(prune({keepAttributes: true}));
await io.write(saida, doc);
