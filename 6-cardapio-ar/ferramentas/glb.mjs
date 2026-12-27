// Leitura, escrita e medida de arquivos GLB (modelo 3D em um arquivo só).
const MAGIA = 0x46546C67, JSON_ = 0x4E4F534A, BIN = 0x004E4942;

export function lerGlb(buffer) {
  if (buffer.length < 20 || buffer.readUInt32LE(0) !== MAGIA) throw new Error('O arquivo não é um GLB.');
  let json, bin = Buffer.alloc(0);
  for (let p = 12; p < buffer.length;) {
    const tamanho = buffer.readUInt32LE(p), tipo = buffer.readUInt32LE(p + 4), dados = buffer.subarray(p + 8, p + 8 + tamanho);
    if (tipo === JSON_) try { json = JSON.parse(dados.toString('utf8')); } catch { throw new Error('O arquivo GLB está estragado.'); }
    else if (tipo === BIN) bin = dados;
    p += 8 + tamanho;
  }
  if (!json) throw new Error('O arquivo GLB está estragado.');
  return {json, bin};
}

export function escreverGlb(json, bin) {
  const bloco = (dados, tipo, enche) => {
    const sobra = (4 - dados.length % 4) % 4, cabeca = Buffer.alloc(8);
    cabeca.writeUInt32LE(dados.length + sobra, 0); cabeca.writeUInt32LE(tipo, 4);
    return Buffer.concat([cabeca, dados, Buffer.alloc(sobra, enche)]);
  };
  const corpo = Buffer.concat([bloco(Buffer.from(JSON.stringify(json)), JSON_, 0x20), bloco(bin, BIN, 0)]);
  const topo = Buffer.alloc(12);
  topo.writeUInt32LE(MAGIA, 0); topo.writeUInt32LE(2, 4); topo.writeUInt32LE(12 + corpo.length, 8);
  return Buffer.concat([topo, corpo]);
}

// Matrizes 4x4 em colunas, como no formato glTF.
const vezes = (a, b) => Array.from({length: 16}, (_, i) =>
  [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + i % 4] * b[(i - i % 4) + k], 0));
function matriz(no) {
  if (no.matrix) return no.matrix;
  const [x, y, z, w] = no.rotation || [0, 0, 0, 1], [a, b, c] = no.scale || [1, 1, 1], [tx, ty, tz] = no.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0,
    2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0,
    2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0,
    tx, ty, tz, 1];
}

// Os pontos de uma parte: os vértices do arquivo ou, se vierem comprimidos, os cantos da caixa em volta.
const TIPOS = {5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767],
  5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1]};
function pontos({json, bin}, indice) {
  const ac = json.accessors[indice], [ler, bytes, maximo] = TIPOS[ac.componentType] || TIPOS[5126];
  // Inteiros "normalizados" (modelos quantizados) valem uma fração do maior número do tipo.
  const real = v => ac.normalized ? Math.max(v / maximo, -1) : v;
  if (ac.bufferView === undefined) return Array.from({length: 8}, (_, canto) =>
    [0, 1, 2].map(e => real((canto >> e & 1 ? ac.max : ac.min)[e])));
  const vista = json.bufferViews[ac.bufferView], passo = vista.byteStride || bytes * 3;
  const inicio = (vista.byteOffset || 0) + (ac.byteOffset || 0);
  return Array.from({length: ac.count}, (_, i) => [0, 1, 2].map(e => real(bin[ler](inicio + i * passo + e * bytes))));
}

// Tamanho do modelo em metros, contando as transformações de cada parte.
export function medidas(glb) {
  try { return medir(glb); } catch (e) { throw new Error('O modelo está estragado: ' + e.message); }
}
function medir(modelo) {
  const {json} = modelo;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const visitar = (indice, pai) => {
    const no = json.nodes[indice], m = vezes(pai, matriz(no));
    if (no.mesh !== undefined) for (const parte of json.meshes[no.mesh].primitives) {
      for (const v of pontos(modelo, parte.attributes.POSITION)) {
        for (let e = 0; e < 3; e++) {
          const p = m[e] * v[0] + m[4 + e] * v[1] + m[8 + e] * v[2] + m[12 + e];
          min[e] = Math.min(min[e], p); max[e] = Math.max(max[e], p);
        }
      }
    }
    (no.children || []).forEach(filho => visitar(filho, m));
  };
  json.scenes[json.scene || 0].nodes.forEach(n => visitar(n, matriz({})));
  return {largura: max[0] - min[0], altura: max[1] - min[1], profundidade: max[2] - min[2], minY: min[1],
    centroX: (min[0] + max[0]) / 2, centroZ: (min[2] + max[2]) / 2};
}
