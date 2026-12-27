import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const aparelho = createRequire(import.meta.url)('../aparelho.js');

const iphone = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148';
const android = 'Mozilla/5.0 (Linux; Android 14; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const pc = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const mac = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';

test('iPhone no Safari: câmera pronta', () => {
  const a = aparelho(iphone, 5, true);
  assert.equal(a.sistema, 'iphone');
  assert.equal(a.camera, true);
  assert.match(a.aviso, /iPhone/);
});
test('iPhone em navegador sem câmera (Brave, app): manda abrir no Safari', () => {
  const a = aparelho(iphone, 5, false);
  assert.equal(a.camera, false);
  assert.match(a.aviso, /Safari/);
});
test('iPhone no Chrome também abre a câmera', () => {
  assert.equal(aparelho(iphone + ' CriOS/130.0', 5, false).camera, true);
});
test('Android: versão Android', () => {
  const a = aparelho(android, 5, false);
  assert.equal(a.sistema, 'android');
  assert.equal(a.camera, true);
  assert.match(a.aviso, /Android/);
});
test('iPad que se apresenta como Mac conta como iPhone/iPad', () => {
  assert.equal(aparelho(mac, 5, true).sistema, 'iphone');
});
test('computador: avisa para abrir no celular', () => {
  for (const ua of [pc, mac]) {
    const a = aparelho(ua, 0, false);
    assert.equal(a.sistema, 'outro');
    assert.match(a.aviso, /celular/);
  }
});

test('app do Google no iPhone não abre a câmera: manda abrir no Safari', () => {
  const a = aparelho(iphone + ' GSA/340.0', 5, false);
  assert.equal(a.camera, false); assert.match(a.aviso, /Safari/);
});
test('Firefox no Android não abre a câmera: manda abrir no Chrome', () => {
  const a = aparelho('Mozilla/5.0 (Android 14; Mobile; rv:130.0) Gecko/130.0 Firefox/130.0', 5, false);
  assert.equal(a.sistema, 'android'); assert.equal(a.camera, false); assert.match(a.aviso, /Chrome/);
});
