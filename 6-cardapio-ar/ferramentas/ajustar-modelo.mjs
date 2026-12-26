// Deixa um modelo baixado no tamanho real, centrado e apoiado na mesa.
// Uso: node ajustar-modelo.mjs entrada.glb saida.glb 0.22   (maior lado horizontal, em metros)
import {readFileSync, writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {lerGlb, escreverGlb, medidas} from './glb.mjs';

// O iPhone descarta material sem luz (unlit). A cor passa a ser "luz própria": o visual continua o mesmo.
export function comLuz(json) {
  for (const m of json.materials || []) {
    if (!m.extensions?.KHR_materials_unlit) continue;
    const pbr = m.pbrMetallicRoughness || {}, cor = pbr.baseColorFactor || [1, 1, 1, 1];
    m.emissiveFactor = cor.slice(0, 3);
    if (pbr.baseColorTexture) m.emissiveTexture = pbr.baseColorTexture;
    m.pbrMetallicRoughness = {baseColorFactor: [0, 0, 0, cor[3]], metallicFactor: 0, roughnessFactor: 1};
    delete m.extensions.KHR_materials_unlit;
    if (!Object.keys(m.extensions).length) delete m.extensions;
  }
  for (const lista of ['extensionsUsed', 'extensionsRequired']) {
    if (!json[lista]) continue;
    json[lista] = json[lista].filter(e => e !== 'KHR_materials_unlit');
    if (!json[lista].length) delete json[lista];
  }
}

export function ajustar(glb, larguraM) {
  const modelo = lerGlb(glb), {json, bin} = modelo;
  if (json.extensionsRequired?.includes('EXT_meshopt_compression'))
    throw new Error('Modelo comprimido com meshopt: a página não abre. Baixe de novo sem compressão.');
  comLuz(json);
  const m = medidas(modelo);
  const k = larguraM / Math.max(m.largura, m.profundidade);
  // Um nó novo por fora de tudo: os vértices não são alterados.
  const cena = json.scenes[json.scene || 0];
  json.nodes.push({children: cena.nodes, scale: [k, k, k], translation: [-m.centroX * k, -m.minY * k, -m.centroZ * k]});
  cena.nodes = [json.nodes.length - 1];
  return escreverGlb(json, bin);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [entrada, saida, medida] = process.argv.slice(2);
  if (!(Number(medida) > 0)) { console.error('Uso: node ajustar-modelo.mjs entrada.glb saida.glb 0.22'); process.exit(1); }
  const novo = ajustar(readFileSync(entrada), Number(medida));
  writeFileSync(saida, novo);
  const m = medidas(lerGlb(novo)), cm = v => (v * 100).toFixed(1);
  console.log(`${saida}: ${cm(m.largura)} x ${cm(m.altura)} x ${cm(m.profundidade)} cm`);
  if (m.altura > Math.max(m.largura, m.profundidade)) console.warn('Atenção: mais alto que largo. Confira se o modelo não está deitado em outro eixo.');
}
