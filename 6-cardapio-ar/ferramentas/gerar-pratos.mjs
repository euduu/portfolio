// Desenha os seis pratos. Uso: node ferramentas/gerar-pratos.mjs
import {writeFileSync} from 'node:fs';
import {forma, bloco, torno, tubo, giro, exportar, granulado, faixa, cor, mistura} from './cena.mjs';

const elipse = (rx, rz, torto = 0, semente = 0) => t => {
  const d = 1 + torto * (granulado([Math.cos(t) + semente, Math.sin(t), semente], 1.6, 3) - .5);
  return [rx * d, rz * d];
};
// Prato de cerâmica escura, com a borda levantada. O fundo por dentro fica em y = .008.
const prato = r => ({forma: forma(torno([[0, 0], [r * .62, 0], [r * .7, .004], [r * .99, .016], [r, .019], [r * .96, .02], [r * .72, .0085], [r * .6, .008], [0, .008]]),
  p => cor([28, 26, 25], [44, 40, 36], faixa(.55, .8, granulado(p, 260)) * .7 + faixa(.95, 1, Math.hypot(p[0], p[2]) / r) * .8), {textura: 512, brilho: .28, nv: 64})});
// Tábua de madeira com veios. O topo fica em y = .022.
const tabua = (rx, rz) => ({forma: forma(bloco(t => { const c = Math.cos(t), s = Math.sin(t), k = (Math.abs(c) ** 5 + Math.abs(s) ** 5) ** -.2; return [rx * k, rz * k]; }, .022, {redondo: .2, quina: .12}),
  p => { const veio = granulado([p[0] * .08, p[1], p[2] + .004 * granulado(p, 18)], 300, 3);
    return cor(cor([74, 42, 22], [146, 94, 52], faixa(.3, .72, veio)), [48, 26, 14], faixa(.64, .8, granulado([p[0] * .1, p[1], p[2]], 620, 2))); }, {textura: 512, brilho: .5})});

// Crosta de brasa: marrom tostado, pontos queimados e riscos da grelha.
const crosta = (p, riscos = true) => {
  let c = cor([72, 32, 14], [150, 82, 36], faixa(.35, .72, granulado(p, 120)));
  c = cor(c, [34, 15, 8], faixa(.52, .72, granulado(p, 330)));
  if (riscos) c = cor(c, [26, 12, 7], faixa(.55, .95, Math.sin((p[0] + p[2] * .75) * 260 + granulado(p, 60) * 1.6)) * .9);
  return cor(c, [214, 150, 96], faixa(.74, .84, granulado(p, 900, 2)) * .5);
};
const rugoso = (forca, escala) => p => (granulado(p, escala) - .5) * forca;
const salGrosso = () => forma(bloco(elipse(.0012, .001), .001, {redondo: .6}), () => [238, 232, 222], {nu: 8, nv: 6, textura: 4, brilho: .25});
const salpicar = (n, rx, rz, y, peca) => Array.from({length: n}, (_, i) => {
  const a = i * 2.39996, r = Math.sqrt((i + .5) / n);
  return {forma: peca, em: [Math.cos(a) * r * rx, y, Math.sin(a) * r * rz], giro: giro(i * 37 % 40, i * 71, i * 53 % 30)};
});

function ancho() {
  const carne = forma(bloco(elipse(.082, .062, .34, 3), .036, {redondo: .45, quina: .55, relevo: rugoso(.09, 80)}), p => {
    const gordura = faixa(.62, .74, granulado([p[0] + .02 * granulado(p, 40), p[1] * .3, p[2]], 55, 3));
    return cor(crosta(p), [206, 158, 96], gordura * .75);
  }, {nu: 160, nv: 80, textura: 512, brilho: .42});
  const manteiga = forma(bloco(elipse(.019, .019, .06), .009, {redondo: .25, quina: .45}),
    p => cor([236, 205, 112], [66, 92, 34], faixa(.62, .7, granulado(p, 420, 3))), {textura: 128, brilho: .2});
  const folha = forma(bloco(elipse(.0022, .009, .2), .0016, {redondo: .8}), p => cor([44, 74, 30], [96, 128, 56], granulado(p, 500)), {nu: 12, nv: 8, textura: 32});
  const alecrim = Array.from({length: 22}, (_, i) => ({forma: folha, em: [.058 + (i % 2 ? .004 : -.004), .013 + i * .0002, -.05 + i * .0042], giro: giro(8, i % 2 ? 52 : -52, 0)}));
  return exportar([prato(.135), {forma: carne, em: [-.012, .008, .004], giro: giro(0, 14)}, {forma: manteiga, em: [-.022, .0445, 0], giro: giro(3, 0, 4)},
    ...alecrim, ...salpicar(34, .065, .045, .0448, salGrosso())], .27);
}

function picanha() {
  // Uma fatia deitada: miolo rosado, casca tostada na borda e a capa de gordura em um dos lados.
  const fatia = semente => forma(bloco(t => { const s = Math.sin(t), k = 1 + .1 * (granulado([Math.cos(t), s, semente], 2) - .5);
    return [.03 * k, (s > 0 ? .052 : .046) * k]; }, .013, {redondo: .25, quina: .3, relevo: rugoso(.05, 110)}), (p, u, v) => {
    const borda = faixa(.93, 1, Math.hypot(p[0] / .03, p[2] / .05)), capa = faixa(.024, .029, p[2] + .004 * granulado(p, 90));
    const rosa = cor(cor([168, 52, 52], [206, 96, 88], granulado([p[0] * 3, p[1], p[2]], 130)), [122, 70, 48], faixa(.62, .92, Math.hypot(p[0] / .031, p[2] / .046)));
    let c = cor(rosa, [222, 176, 148], faixa(.68, .78, granulado([p[0], p[1], p[2] * 2.5], 190, 3)) * .5);
    c = cor(c, cor([238, 212, 164], [196, 134, 66], faixa(.4, .7, granulado(p, 160))), capa);
    return cor(c, capa > .5 ? [150, 92, 40] : crosta(p, false), borda);
  }, {nu: 128, nv: 64, textura: 384, brilho: .38});
  const formas = [fatia(1), fatia(2), fatia(3)];
  const fatias = Array.from({length: 6}, (_, i) => ({forma: formas[i % 3], em: [-.085 + i * .032, .03, (i % 2 ? .003 : -.003)], giro: giro(0, i * 2 - 5, i ? 17 : 4)}));
  fatias[0].em[1] = .025;
  return exportar([tabua(.14, .092), ...fatias, ...salpicar(46, .1, .045, .0455, salGrosso())], .28);
}

function costela() {
  const molho = p => {
    let c = cor([92, 24, 10], [158, 62, 22], faixa(.32, .7, granulado(p, 90)));
    c = cor(c, [38, 12, 6], faixa(.55, .72, granulado(p, 240)));
    return cor(c, [222, 148, 78], faixa(.76, .86, granulado(p, 700, 2)) * .6);
  };
  const ripa = s => forma(bloco(elipse(.0175, .066, .16, s), .033, {redondo: .55, quina: .4, relevo: rugoso(.16, 90)}), molho, {nu: 112, nv: 64, textura: 384, brilho: .24});
  const osso = forma(tubo(v => [0, .002 * Math.sin(v * 3), v * .05], v => (.0058 + .0022 * faixa(.75, 1, v)) * Math.min(1, (1 - v) * 9 + .12, v * 30 + .3)),
    p => cor([228, 210, 172], [150, 100, 54], faixa(.5, .72, granulado(p, 160)) + faixa(.012, 0, p[2])), {nu: 24, nv: 32, textura: 128, brilho: .45});
  const ripas = [ripa(1), ripa(2), ripa(3)];
  const pecas = [tabua(.15, .1)];
  for (let i = 0; i < 6; i++) {
    const x = -.0875 + i * .035;
    pecas.push({forma: ripas[i % 3], em: [x, .022, (i % 2) * .003], giro: giro(0, (i - 2.5) * -2.5)}, {forma: osso, em: [x + (i - 2.5) * .0024, .037, .05], giro: giro(-4, (i - 2.5) * 3)});
  }
  return exportar(pecas, .30);
}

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

function tabuaDeQueijos() {
  // Fatia em cunha: contorno de triângulo com a casca na parte de fora.
  const cunha = (raio, altura, massa, casca, furos) => forma((u, v) => {
    const pontos = [[0, 0], [raio, -raio * .34], [raio * 1.04, 0], [raio, raio * .34], [0, 0]];
    const s = u * 4, i = Math.min(3, Math.floor(s)), k = s - i, r = Math.min(1, Math.sin(v * Math.PI) * 6);
    const x = mistura(pontos[i][0], pontos[i + 1][0], k), z = mistura(pontos[i][1], pontos[i + 1][1], k), meio = raio * .62;
    return [meio + (x - meio) * r, altura * faixa(.08, .92, v), z * r];
  }, p => {
    let c = cor(massa, massa.map(x => x * .86), granulado(p, 160));
    if (furos) c = cor(c, massa.map(x => x * .6), faixa(.66, .7, granulado(p, 120, 2)));
    return cor(c, casca, faixa(.93, .97, Math.hypot(p[0], p[2]) / raio));
  }, {nu: 96, nv: 40, textura: 256, brilho: .45});
  const duro = cunha(.082, .032, [238, 196, 98], [164, 92, 32], true), brie = cunha(.068, .028, [244, 232, 190], [236, 232, 220], false);
  const uva = forma(bloco(elipse(.0092, .0092, .08), .0185, {redondo: 1}), p => cor([62, 18, 48], [132, 60, 92], faixa(.3, .75, granulado(p, 150))), {nu: 24, nv: 16, textura: 64, brilho: .18});
  const noz = forma(bloco(elipse(.009, .0075, .35, 7), .011, {redondo: .8, relevo: rugoso(.4, 280)}), p => cor([108, 62, 30], [188, 132, 74], faixa(.35, .7, granulado(p, 300))), {nu: 32, nv: 20, textura: 96});
  const pote = forma(torno([[0, 0], [.022, 0], [.03, .022], [.028, .024], [.025, .02], [0, .019]]), () => [232, 226, 214], {textura: 16, brilho: .2});
  const mel = forma(torno([[0, 0], [.0255, 0], [.0255, .002], [0, .0025]]), p => cor([196, 112, 8], [240, 172, 36], granulado(p, 90)), {textura: 64, brilho: .05, nv: 12});
  const pecas = [tabua(.155, .098), {forma: duro, em: [-.118, .022, -.035], giro: giro(0, -18)}, {forma: duro, em: [-.12, .022, .03], giro: giro(0, 6)},
    {forma: brie, em: [.012, .022, -.05], giro: giro(0, -55)}, {forma: pote, em: [.085, .022, -.038]}, {forma: mel, em: [.085, .0405, -.038]}];
  [[0, 0], [1, 0], [2, 0], [3, 0], [.5, 1], [1.5, 1], [2.5, 1], [1, 2], [2, 2]].forEach(([a, b], i) =>
    pecas.push({forma: uva, em: [.062 + a * .0165, .022 + (i % 3) * .0015, .022 + b * .0155]}));
  [[1, 1.5], [1.5, 2], [2, 1.5]].forEach(([a, b]) => pecas.push({forma: uva, em: [.062 + a * .0165, .035, .012 + b * .0155]}));
  for (let i = 0; i < 9; i++) pecas.push({forma: noz, em: [-.012 + (i % 3) * .017 + (i % 2) * .004, .022, .038 + Math.floor(i / 3) * .014], giro: giro(i * 11, i * 67, i * 7)});
  return exportar(pecas, .30);
}

function bolo() {
  // Fatia de bolo com três camadas de massa, recheio e cobertura brilhante.
  const fatia = forma((u, v) => {
    const cantos = [[-.045, 0], [.045, -.038], [.052, 0], [.045, .038], [-.045, 0]];
    const s = u * 4, i = Math.min(3, Math.floor(s)), k = s - i, r = Math.min(1, Math.sin(v * Math.PI) * 7);
    const x = mistura(cantos[i][0], cantos[i + 1][0], k), z = mistura(cantos[i][1], cantos[i + 1][1], k);
    return [.015 + (x - .015) * r, .07 * faixa(.07, .93, v), z * r];
  }, p => {
    const h = p[1] + .0012 * (granulado(p, 180) - .5);
    let c = cor([54, 24, 14], [104, 56, 32], faixa(.3, .75, granulado(p, 420)));
    if (Math.abs(h - .022) < .0028 || Math.abs(h - .044) < .0028) c = [128, 74, 42];
    const fora = p[0] > .043 ? 1 : 0;
    return cor(c, [36, 15, 9], Math.max(faixa(.061, .064, h), fora));
  }, {nu: 128, nv: 64, textura: 512, brilho: .4});
  const cobertura = forma(bloco(t => [.001 + .03 * (1 + .1 * Math.sin(t * 7)), .02 * (1 + .1 * Math.sin(t * 5))], .006, {redondo: .7}), () => [32, 13, 8], {textura: 16, brilho: .08});
  const framboesa = forma(bloco(elipse(.0095, .0095), .016, {redondo: .9, relevo: p => .16 * Math.sin(p[0] * 1500) * Math.sin(p[2] * 1500)}),
    p => cor([120, 8, 34], [214, 42, 70], granulado(p, 420)), {nu: 48, nv: 32, textura: 128, brilho: .25});
  return exportar([prato(.1), {forma: fatia, em: [-.012, .008, 0]}, {forma: cobertura, em: [.006, .0765, 0]},
    {forma: framboesa, em: [.008, .081, -.004]}, {forma: framboesa, em: [.056, .008, .034]}, {forma: framboesa, em: [.07, .008, .014], giro: giro(70, 30)}], .20);
}

const PRATOS = {tabua: tabuaDeQueijos, linguica, ancho, picanha, costela, bolo};
for (const [nome, fazer] of Object.entries(PRATOS)) writeFileSync(new URL(`../modelos/${nome}.glb`, import.meta.url), fazer());
