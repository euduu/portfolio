// Peças para desenhar comida em 3D: ruído, texturas em PNG, formas e o arquivo GLB final.
import {deflateSync, crc32} from 'node:zlib';
import {escreverGlb, lerGlb, medidas} from './glb.mjs';
import {ajustar} from './ajustar-modelo.mjs';

// Ruído sempre igual para o mesmo ponto, de 0 a 1.
const sorte = (x, y, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647);
  h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967295; };
const suave = t => t * t * (3 - 2 * t);
export const mistura = (a, b, t) => a + (b - a) * t;
export function ruido(x, y, z) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = suave(x - i), v = suave(y - j), w = suave(z - k);
  const c = (a, b, d) => sorte(i + a, j + b, k + d);
  return mistura(mistura(mistura(c(0, 0, 0), c(1, 0, 0), u), mistura(c(0, 1, 0), c(1, 1, 0), u), v),
    mistura(mistura(c(0, 0, 1), c(1, 0, 1), u), mistura(c(0, 1, 1), c(1, 1, 1), u), v), w);
}
// Ruído em camadas; "escala" é quantos grãos cabem em um metro.
export const granulado = (p, escala, camadas = 4) => {
  let s = 0, peso = .5, f = escala;
  for (let i = 0; i < camadas; i++, f *= 2.1, peso /= 2) s += peso * ruido(p[0] * f, p[1] * f, p[2] * f);
  return s / (1 - 2 ** -camadas);
};
export const faixa = (a, b, x) => suave(Math.min(1, Math.max(0, (x - a) / (b - a))));
export const cor = (a, b, t) => a.map((v, i) => mistura(v, b[i], Math.min(1, Math.max(0, t))));

function png(largura, altura, rgb) {
  const pedaco = (nome, dados) => { const b = Buffer.alloc(12 + dados.length); b.writeUInt32BE(dados.length, 0); b.write(nome, 4);
    dados.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + dados.length)), 8 + dados.length); return b; };
  const linhas = Buffer.alloc((largura * 3 + 1) * altura);
  for (let y = 0; y < altura; y++) rgb.copy(linhas, y * (largura * 3 + 1) + 1, y * largura * 3, (y + 1) * largura * 3);
  const topo = Buffer.alloc(13); topo.writeUInt32BE(largura, 0); topo.writeUInt32BE(altura, 4); topo[8] = 8; topo[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), pedaco('IHDR', topo), pedaco('IDAT', deflateSync(linhas, {level: 9})), pedaco('IEND', Buffer.alloc(0))]);
}

// Uma forma é uma folha f(u, v) -> [x, y, z] fechada sobre si mesma; "pintar(ponto, u, v)" dá a cor [r,g,b].
export function forma(f, pintar, {nu = 96, nv = 48, textura = 256, brilho = .7} = {}) {
  const pos = [], uv = [], indices = [], normais = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { pos.push(f(i % nu / nu, j / nv)); uv.push(i / nu, j / nv); normais.push([0, 0, 0]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
    indices.push(a, c, b, b, c, d);
  }
  const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let volume = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = indices.slice(t, t + 3).map(i => pos[i]), n = cruz(menos(b, a), menos(c, a)), x = cruz(b, c);
    volume += a[0] * x[0] + a[1] * x[1] + a[2] * x[2];
    for (const i of indices.slice(t, t + 3)) n.forEach((v, e) => normais[i][e] += v);
  }
  if (volume < 0) for (let t = 0; t < indices.length; t += 3) [indices[t + 1], indices[t + 2]] = [indices[t + 2], indices[t + 1]];
  // A emenda (u = 0 e u = 1) divide a mesma normal.
  for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, soma = normais[a].map((v, e) => v + normais[b][e]); normais[a] = normais[b] = soma; }
  const lisas = normais.map(n => { const t = Math.hypot(...n), s = volume < 0 ? -1 : 1; return t ? n.map(v => s * v / t) : [0, 1, 0]; });
  const rgb = Buffer.alloc(textura * textura * 3);
  for (let y = 0; y < textura; y++) for (let x = 0; x < textura; x++) {
    const u = (x + .5) / textura, v = (y + .5) / textura;
    pintar(f(u, v), u, v).forEach((c, e) => rgb[(y * textura + x) * 3 + e] = Math.max(0, Math.min(255, Math.round(c))));
  }
  return {pos, uv, indices, normais: lisas, imagem: png(textura, textura, rgb), brilho};
}

// Bloco arredondado: contorno(θ) dá o raio [x, z] no chão; "redondo" perto de 0 = quinas vivas, 1 = bola.
export function bloco(contorno, altura, {redondo = .35, quina = redondo, relevo = null} = {}) {
  const pot = (x, e) => Math.sign(x) * Math.abs(x) ** e;
  return (u, v) => {
    const t = u * 2 * Math.PI, fi = (v - .5) * Math.PI, raio = pot(Math.cos(fi), quina), [rx, rz] = contorno(t);
    const p = [rx * raio * Math.cos(t), altura / 2 * (1 + pot(Math.sin(fi), redondo)), rz * raio * Math.sin(t)];
    if (!relevo || v === 0 || v === 1) return p;
    const d = relevo(p) * Math.sin(v * Math.PI) ** 2;
    return [p[0] * (1 + d), p[1] + d * altura * .5, p[2] * (1 + d)];
  };
}
// Peça redonda torneada (prato, potinho): perfil [[raio, altura], ...] do centro de baixo ao centro de cima.
export const torno = perfil => (u, v) => {
  const s = v * (perfil.length - 1), i = Math.min(perfil.length - 2, Math.floor(s)), k = s - i, t = u * 2 * Math.PI;
  const r = mistura(perfil[i][0], perfil[i + 1][0], k);
  return [r * Math.cos(t), mistura(perfil[i][1], perfil[i + 1][1], k), r * Math.sin(t)];
};
// Tubo ao longo de um caminho c(v) -> ponto, com grossura r(v).
export const tubo = (c, r) => (u, v) => {
  const p = c(v), q = c(Math.min(1, v + .001)), o = c(Math.max(0, v - .001));
  const d = q.map((x, e) => x - o[e]), n = Math.hypot(...d), [tx, ty, tz] = d.map(x => x / n);
  const m = Math.hypot(tz, tx) || 1, lado = [-tz / m, 0, tx / m];
  const cima = [ty * lado[2] - tz * lado[1], tz * lado[0] - tx * lado[2], tx * lado[1] - ty * lado[0]];
  const a = u * 2 * Math.PI, g = r(v);
  return p.map((x, e) => x + g * (Math.cos(a) * lado[e] + Math.sin(a) * cima[e]));
};

// Giro em graus (primeiro em x, depois z, depois y) como quatérnio.
export function giro(x = 0, y = 0, z = 0) {
  const q = (eixo, g) => { const a = g * Math.PI / 360, r = [0, 0, 0, Math.cos(a)]; r[eixo] = Math.sin(a); return r; };
  const v = ([ax, ay, az, aw], [bx, by, bz, bw]) => [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx,
    aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
  return v(q(1, y), v(q(2, z), q(0, x)));
}

// pecas: [{forma, em: [x,y,z], giro, escala}]. Formas repetidas são guardadas uma vez só.
export function exportar(pecas, lado) {
  const json = {asset: {version: '2.0'}, scene: 0, scenes: [{nodes: []}], nodes: [], meshes: [], materials: [], textures: [], images: [],
    samplers: [{wrapS: 33071, wrapT: 33071}], extensionsUsed: ['KHR_materials_specular'], accessors: [], bufferViews: []};
  const partes = []; let fim = 0;
  const vista = (b, alvo) => { const sobra = (4 - b.length % 4) % 4;
    json.bufferViews.push({buffer: 0, byteOffset: fim, byteLength: b.length, ...(alvo && {target: alvo})});
    partes.push(b, Buffer.alloc(sobra)); fim += b.length + sobra; return json.bufferViews.length - 1; };
  const acesso = (dados, tipo, comp, n, alvo, extra) => {
    json.accessors.push({bufferView: vista(Buffer.from(dados.buffer), alvo), componentType: comp, type: tipo, count: dados.length / n, ...extra});
    return json.accessors.length - 1; };
  const malhas = new Map();
  for (const {forma: f, em = [0, 0, 0], giro: rotation, escala} of pecas) {
    if (!malhas.has(f)) {
      const pos = new Float32Array(f.pos.flat());
      const lim = fn => [0, 1, 2].map(e => f.pos.reduce((m, p) => fn(m, Math.fround(p[e])), Math.fround(f.pos[0][e])));
      json.images.push({mimeType: 'image/png', bufferView: vista(f.imagem)});
      json.textures.push({source: json.images.length - 1, sampler: 0});
      json.materials.push({pbrMetallicRoughness: {baseColorTexture: {index: json.textures.length - 1}, metallicFactor: 0, roughnessFactor: Math.min(1, .35 + f.brilho * .75)},
        extensions: {KHR_materials_specular: {specularFactor: .35}}});
      json.meshes.push({primitives: [{material: json.materials.length - 1, attributes: {
        POSITION: acesso(pos, 'VEC3', 5126, 3, 34962, {min: lim(Math.min), max: lim(Math.max)}),
        NORMAL: acesso(new Float32Array(f.normais.flat()), 'VEC3', 5126, 3, 34962),
        TEXCOORD_0: acesso(new Float32Array(f.uv), 'VEC2', 5126, 2, 34962)},
        indices: acesso(new Uint16Array(f.indices), 'SCALAR', 5123, 1, 34963)}]});
      malhas.set(f, json.meshes.length - 1);
    }
    json.scenes[0].nodes.push(json.nodes.length);
    json.nodes.push({mesh: malhas.get(f), translation: em, ...(rotation && {rotation}), ...(escala && {scale: escala})});
  }
  json.buffers = [{byteLength: fim}];
  return ajustar(escreverGlb(json, Buffer.concat(partes)), lado);
}
