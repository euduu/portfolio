// Desenha o copo e a jarra de suco: um contorno girado em volta do eixo, mais a alça da jarra.
// Uso: node ferramentas/gerar-copos.mjs
import {writeFileSync} from 'node:fs';
import {escreverGlb} from './glb.mjs';

const LADOS = 64;
// Curva suave que passa por todos os pontos (Catmull-Rom).
const curva = (pontos, passos = 5) => pontos.flatMap((p1, i) => {
  if (i === pontos.length - 1) return [p1];
  const p0 = pontos[i - 1] || p1, p2 = pontos[i + 1], p3 = pontos[i + 2] || p2;
  return Array.from({length: passos}, (_, k) => { const t = k / passos; return [0, 1].map(e =>
    Math.max(0, .5 * (2 * p1[e] + (p2[e] - p0[e]) * t + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * t * t + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * t ** 3))); });
});
// Contornos em metros: [raio, altura]. O vidro tem parede: sobe por fora e desce por dentro.
const COPOS = {
  suco: {
    vidro: [[0, 0], [.027, 0], ...curva([[.0282, .0012], [.0287, .006], [.035, .15]]), [.0338, .15], [.0277, .012], [.0262, .0102], [0, .01]],
    liquido: {cor: '#f39a1f', contorno: [[0, .0104], [.026, .0106], [.0274, .0122], [.0328, .13], [0, .13]]}
  },
  // A jarra: corpo de 12 cm, 24 cm de altura e a alça do lado.
  jarra: {
    vidro: [[0, 0], [.044, 0], ...curva([[.052, .003], [.06, .05], [.058, .12], [.046, .185], [.047, .215], [.054, .24]]), [.0522, .24],
      ...curva([[.0448, .215], [.0438, .185], [.0556, .12], [.0576, .05], [.0496, .008]]), [0, .007]],
    liquido: {cor: '#f39a1f', contorno: [[0, .0076], [.049, .0085], [.057, .05], [.0552, .12], [.0465, .17], [0, .17]]},
    alca: {de: .2, ate: .06, raio: .053, saida: .044, grossura: .0065}
  }
};
const linear = hex => [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

function girar(contorno) {
  const posicoes = [], normais = [], indices = [];
  const normal = t => { const [a, b] = [contorno[t], contorno[t + 1]], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / n, -(b[0] - a[0]) / n]; };
  // Entre trechos quase alinhados a luz passa suave; nas quinas de verdade ela quebra.
  const ponta = (t, vizinho) => {
    const a = normal(t); if (vizinho < 0 || vizinho > contorno.length - 2) return a;
    const b = normal(vizinho); if (a[0] * b[0] + a[1] * b[1] < .7) return a;
    const n = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / n, (a[1] + b[1]) / n];
  };
  for (let t = 0; t + 1 < contorno.length; t++) {
    const [[r0, y0], [r1, y1]] = [contorno[t], contorno[t + 1]];
    const base = posicoes.length / 3, n0 = ponta(t, t - 1), n1 = ponta(t, t + 1);
    for (let i = 0; i <= LADOS; i++) {
      const a = i / LADOS * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a);
      for (const [r, y, [nr, ny]] of [[r0, y0, n0], [r1, y1, n1]]) { posicoes.push(r * c, y, r * s); normais.push(nr * c, ny, nr * s); }
    }
    for (let i = 0; i < LADOS; i++) {
      const k = base + i * 2;
      indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
  }
  return {posicoes, normais, indices};
}

// Alça: um tubo em meia volta, do alto ao baixo da jarra, para o lado +x.
function tubo({de, ate, raio, saida, grossura}) {
  const posicoes = [], normais = [], indices = [], N = 32, M = 16;
  for (let j = 0; j <= N; j++) {
    const a = j / N * Math.PI, centro = [raio - .004 + saida * Math.sin(a), (de + ate) / 2 + (de - ate) / 2 * Math.cos(a)];
    const tx = saida * Math.cos(a), ty = -(de - ate) / 2 * Math.sin(a), n = Math.hypot(tx, ty), fora = [-ty / n, tx / n];
    for (let i = 0; i <= M; i++) {
      const b = i / M * 2 * Math.PI, normal = [fora[0] * Math.cos(b), fora[1] * Math.cos(b), Math.sin(b)];
      posicoes.push(centro[0] + grossura * normal[0], centro[1] + grossura * normal[1], grossura * normal[2]); normais.push(...normal);
    }
  }
  for (let j = 0; j < N; j++) for (let i = 0; i < M; i++) { const k = j * (M + 1) + i; indices.push(k, k + M + 1, k + 1, k + 1, k + M + 1, k + M + 2); }
  return {posicoes, normais, indices};
}

function montar({vidro, liquido, alca}) {
  const json = {asset: {version: '2.0'}, scene: 0, scenes: [{nodes: [0]}], nodes: [{mesh: 0}], meshes: [{primitives: []}],
    extensionsUsed: ['KHR_materials_specular'], materials: [
      {name: 'liquido', pbrMetallicRoughness: {baseColorFactor: [...linear(liquido.cor), 1], metallicFactor: 0, roughnessFactor: .25}, doubleSided: true, extensions: {KHR_materials_specular: {specularFactor: .5}}},
      {name: 'vidro', pbrMetallicRoughness: {baseColorFactor: [.36, .42, .42, .1], metallicFactor: 0, roughnessFactor: .05}, alphaMode: 'BLEND', doubleSided: true}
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
  [[girar(liquido.contorno), 0], [girar(vidro), 1], ...(alca ? [[tubo(alca), 1]] : [])].forEach(([g, material]) => {
    const pos = new Float32Array(g.posicoes);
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
