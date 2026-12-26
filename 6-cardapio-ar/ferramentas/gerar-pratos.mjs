// Desenha a linguiça, o único prato sem um bom escaneamento livre. Uso: node ferramentas/gerar-pratos.mjs
import {writeFileSync} from 'node:fs';
import {forma, bloco, tubo, giro, exportar, granulado, faixa, cor} from './cena.mjs';

const elipse = (rx, rz, torto = 0, semente = 0) => t => {
  const d = 1 + torto * (granulado([Math.cos(t) + semente, Math.sin(t), semente], 1.6, 3) - .5);
  return [rx * d, rz * d];
};
// Tábua de madeira com veios. O topo fica em y = .022.
const tabua = (rx, rz) => ({forma: forma(bloco(t => { const c = Math.cos(t), s = Math.sin(t), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -.2; return [rx * k, rz * k]; }, .022, {redondo: .2, quina: .12}),
  p => { const veio = granulado([p[0] * .08, p[1], p[2] + .004 * granulado(p, 18)], 300, 3);
    return cor(cor([74, 42, 22], [146, 94, 52], faixa(.3, .72, veio)), [48, 26, 14], faixa(.64, .8, granulado([p[0] * .1, p[1], p[2]], 620, 2))); }, {textura: 512, brilho: .5})});

const salpicar = (n, rx, rz, y, peca) => Array.from({length: n}, (_, i) => {
  const a = i * 2.39996, r = Math.sqrt((i + .5) / n);
  return {forma: peca, em: [Math.cos(a) * r * rx, y, Math.sin(a) * r * rz], giro: giro(i * 37 % 40, i * 71, i * 53 % 30)};
});

function linguica() {
  const gomo = fase => forma(tubo(v => { const a = (v - .5) * 1.5; return [Math.sin(a) * .11, 0, Math.cos(a) * .11 - .1]; },
    v => .017 * Math.max(.12, Math.min(1, Math.min(v, 1 - v) * 9) ** .5) * (1 + .04 * (granulado([v * 9, fase, 0], 2) - .5))),
    p => { let c = cor([124, 46, 22], [184, 90, 38], faixa(.3, .72, granulado(p, 110)));
      c = cor(c, [232, 176, 130], faixa(.72, .82, granulado(p, 420, 2)) * .55);
      c = cor(c, [44, 17, 9], faixa(.6, .95, Math.sin((p[0] + p[2] * .9) * 290 + fase)) * .85);
      return cor(c, [66, 26, 12], faixa(.58, .75, granulado(p, 230))); }, {nu: 64, nv: 96, textura: 512, brilho: .22});
  const salsa = forma(bloco(elipse(.0035, .0025, .5), .0008, {redondo: .8}), p => cor([52, 96, 32], [120, 160, 60], granulado(p, 700)), {nu: 10, nv: 6, textura: 16});
  return exportar([tabua(.125, .085), ...[-.038, 0, .038].map((z, i) => ({forma: gomo(i * 2), em: [(i - 1) * .006, .039, z + .006], giro: giro(0, (i - 1) * 3)})),
    ...salpicar(40, .1, .065, .0228, salsa)], .24);
}

const PRATOS = {linguica};
for (const [nome, fazer] of Object.entries(PRATOS)) writeFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url), fazer());
