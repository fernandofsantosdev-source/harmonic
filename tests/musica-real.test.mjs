import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extrairYoutubeId, funcaoDoGrau, criarJuiz, buscaYoutubeUrl } from '../js/musica-real.js';

test('extrai ID de todos os formatos de link', () => {
  const id = 'dQw4w9WgXcQ';
  for (const u of [id, `https://www.youtube.com/watch?v=${id}`,
    `https://youtube.com/watch?v=${id}&t=42s`, `https://youtu.be/${id}?si=abc`,
    `https://m.youtube.com/watch?v=${id}`, `https://music.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/embed/${id}`, `https://www.youtube.com/shorts/${id}`,
    `youtube.com/watch?v=${id}`])
    assert.equal(extrairYoutubeId(u), id, u);
  for (const u of ['', 'https://vimeo.com/123', 'https://youtube.com/watch?v=curto', null, 42])
    assert.equal(extrairYoutubeId(u), null, String(u));
});

test('funções maior e menor', () => {
  assert.deepEqual([1,2,3,4,5,6,7].map(g => funcaoDoGrau(g)),
    ['T','S','T','S','D','T','D']);
  assert.deepEqual([1,2,3,4,5,6,7].map(g => funcaoDoGrau(g, true)),
    ['T','S','T','S','D','T','D']);
});

test('juiz: acerto avança, repetição não pune, ciclo repete', () => {
  const j = criarJuiz([1,5,6,4]);
  assert.equal(j.responder(1).tipo, 'acerto');
  assert.equal(j.responder(1).tipo, 'repeticao'); // acorde ainda soando
  assert.equal(j.erros, 0);
  assert.equal(j.responder(4).tipo, 'erro');      // era V
  assert.equal(j.responder(5).tipo, 'acerto');
  j.responder(6);
  const fim = j.responder(4);
  assert.equal(fim.voltaCompleta, true);
  assert.equal(j.voltas, 1);
  assert.equal(j.esperado, 1); // recomeçou o ciclo
});

test('juiz modo função aceita qualquer grau da função', () => {
  const j = criarJuiz([6,4,1,5]);
  assert.equal(j.responder('T', 'funcao').tipo, 'acerto'); // vi é tônica
  assert.equal(j.responder('D', 'funcao').tipo, 'erro');   // era IV (S)
  assert.equal(j.responder('S', 'funcao').tipo, 'acerto');
});

test('busca youtube monta query', () => {
  assert.match(buscaYoutubeUrl('Oceanos', 'Hillsong'), /youtube\.com\/results\?search_query=Oceanos/);
});
