// Desenha o copo de suco e a taça de vinho: um contorno girado em volta do eixo.
// Uso: node ferramentas/gerar-copos.mjs
import {writeFileSync} from 'node:fs';
import {escreverGlb} from './glb.mjs';

const LADOS = 64;
// Contornos em metros: [raio, altura], de baixo para cima.
const COPOS = {
  suco: {
    vidro: [[0, 0], [.028, 0], [.029, .006], [.035, .15]],
    liquido: {cor: '#f59a1b', contorno: [[0, .009], [.028, .009], [.0328, .128], [0, .128]]}
  },
  vinho: {
    vidro: [[0, 0], [.036, 0], [.036, .002], [.006, .006], [.004, .012], [.004, .095], [.014, .104], [.035, .12],
      [.045, .145], [.043, .175], [.034, .22]],
    liquido: {cor: '#2a0309', contorno: [[0, .105], [.013, .106], [.033, .121], [.0428, .145], [.042, .157], [0, .157]]}
  }
};
const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

function girar(contorno) {
  const posicoes = [], normais = [], indices = [];
  // Cada trecho tem seus próprios vértices, para as quinas ficarem marcadas.
  for (let t = 0; t + 1 < contorno.length; t++) {
    const [[r0, y0], [r1, y1]] = [contorno[t], contorno[t + 1]];
    const n = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / n, ny = -(r1 - r0) / n, base = posicoes.length / 3;
    for (let i = 0; i <= LADOS; i++) {
      const a = i / LADOS * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      for (const [r, y] of [[r0, y0], [r1, y1]]) { posicoes.push(r * c, y, r * s); normais.push(nr * c, ny, nr * s); }
    }
    for (let i = 0; i < LADOS; i++) {
      const k = base + i * 2;
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  return {posicoes, normais, indices};
}

function montar({vidro, liquido}) {
  const json = {asset: {version: '2.0'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0}], meshes: [{primitives: []}],
    extensionsUsed: ['KHR_materials_specular'], materials: [
      {name: 'liquido', pbrMetallicRoughness: {baseColorFactor: [...linear(liquido.cor), 1], metallicFactor: 0, roughnessFactor: .6}, doubleSided: true, extensions: {KHR_materials_specular: {specularFactor: .15}}},
      {name: 'vidro', pbrMetallicRoughness: {baseColorFactor: [.75, .82, .85, .1], metallicFactor: 0, roughnessFactor: .05}, alphaMode: 'BLEND', doubleSided: true}
    ], accessors: [], bufferViews: []};
  const pedacos = [];
  let posicao = 0;
  const guardar = (dados, alvo, tipo, componente, extra = {}) => {
    const b = Buffer.from(dados.buffer);
    json.bufferViews.push({buffer: 0, byteOffset: posicao, byteLength: b.length, target: alvo});
    pedacos.push(b, Buffer.alloc((4 - b.length % 4) % 4)); posicao += b.length + (4 - b.length % 4) % 4;
    json.accessors.push({bufferView: json.bufferViews.length - 1, componentType: componente, type: tipo,
      count: dados.length / (tipo === 'VEC3' ? 3 : 1), ...extra});
    return json.accessors.length - 1;
  };
  [liquido.contorno, vidro].forEach((contorno, material) => {
    const g = girar(contorno), pos = new Float32Array(g.posicoes);
    const limite = f => [0, 1, 2].map(e => f(...Array.from({length: pos.length / 3}, (_, i) => pos[i * 3 + e])));
    json.meshes[0].primitives.push({material, attributes: {
      POSITION: guardar(pos, 34962, 'VEC3', 5126, {min: limite(Math.min), max: limite(Math.max)}),
      NORMAL: guardar(new Float32Array(g.normais), 34962, 'VEC3', 5126)},
      indices: guardar(new Uint16Array(g.indices), 34963, 'SCALAR', 5123)});
  });
  json.buffers = [{byteLength: posicao}];
  return escreverGlb(json, Buffer.concat(pedacos));
}

for (const [nome, copo] of Object.entries(COPOS)) {
  writeFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url), montar(copo));
}
