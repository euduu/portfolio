// Passa a escala, o giro e a posição dos nós para dentro dos pontos do modelo.
// Uso: node achatar.mjs modelo.glb   (grava por cima)
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {lerGlb, escreverGlb} from './glb.mjs';

const vezes = (a, b) => Array.from({length: 16}, (_, i) => [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + i % 4] * b[i - i % 4 + k], 0));
function matriz(no) {
  if (no.matrix) return no.matrix;
  const [x, y, z, w] = no.rotation || [0, 0, 0, 1], [a, b, c] = no.scale || [1, 1, 1], [tx, ty, tz] = no.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
    2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0, tx, ty, tz, 1];
}

export function achatar(buffer) {
  const {json, bin} = lerGlb(buffer), dados = Buffer.from(bin), feitos = new Set();
  const andar = (n, pai) => {
    const no = json.nodes[n], m = vezes(pai, matriz(no));
    for (const p of json.meshes[no.mesh]?.primitives || []) {
      for (const nome of ['POSITION', 'NORMAL', 'TANGENT']) {
        const i = p.attributes[nome];
        if (i === undefined) continue;
        if (feitos.has(i)) throw new Error('Parte usada em dois lugares: não dá para achatar.');
        feitos.add(i);
        const a = json.accessors[i], v = json.bufferViews[a.bufferView];
        if (a.componentType !== 5126) throw new Error('Modelo comprimido: baixe sem compressão.');
        const passo = v.byteStride || (a.type === 'VEC4' ? 16 : 12), inicio = (v.byteOffset || 0) + (a.byteOffset || 0);
        const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
        for (let k = 0; k < a.count; k++) {
          const o = inicio + k * passo, x = dados.readFloatLE(o), y = dados.readFloatLE(o + 4), z = dados.readFloatLE(o + 8);
          let r = [0, 1, 2].map(e => m[e] * x + m[4 + e] * y + m[8 + e] * z + (nome === 'POSITION' ? m[12 + e] : 0));
          // Direções (normal e tangente) voltam a ter tamanho 1. Vale para escala igual nos três eixos, como aqui.
          if (nome !== 'POSITION') { const t = Math.hypot(...r) || 1; r = r.map(c => c / t); }
          r.forEach((c, e) => { dados.writeFloatLE(c, o + 4 * e); const f = Math.fround(c); min[e] = Math.min(min[e], f); max[e] = Math.max(max[e], f); });
        }
        if (nome === 'POSITION') { a.min = min; a.max = max; }
      }
    }
    for (const f of no.children || []) andar(f, m);
  };
  for (const n of json.scenes[json.scene || 0].nodes) andar(n, matriz({}));
  for (const no of json.nodes) for (const k of ['matrix', 'rotation', 'scale', 'translation']) delete no[k];
  return escreverGlb(json, dados);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) writeFileSync(process.argv[2], achatar(readFileSync(process.argv[2])));
