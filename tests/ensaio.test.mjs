// Testes do ENSAIO (módulo puro) — node --test tests/ensaio.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as EN from '../js/ensaio.js';

test('biblioteca íntegra: ~24 progressões, graus 1..7, campos completos', () => {
  const lib = EN.PROGRESSOES_BIBLIOTECA;
  assert.equal(lib.length, 24);
  const ids = new Set(lib.map(p => p.id));
  assert.equal(ids.size, lib.length);
  for (const p of lib) {
    assert.ok(p.id && p.nome && p.estilo && p.ctx && p.comoOuvir, p.id);
    assert.ok(p.dificuldade >= 1 && p.dificuldade <= 3, p.id);
    assert.ok(Array.isArray(p.graus) && p.graus.length >= 2, p.id);
    assert.ok(p.graus.every(g => Number.isInteger(g) && g >= 1 && g <= 7), p.id);
    if (p.menor !== undefined) assert.equal(typeof p.menor, 'boolean', p.id);
  }
  for (const estilo of ['assembleiano', 'pop', 'sertanejo', 'forró', 'bossa', 'menor']) {
    assert.ok(EN.progressoesPorEstilo(estilo).length >= 3, estilo);
  }
  assert.ok(lib.filter(p => p.menor).length >= 3);
  assert.equal(EN.progressaoById('corinho').graus.join('-'), '6-4-1-5');
  assert.equal(EN.progressaoById('nao-existe'), null);
});

test('transporGraus: nomes diatônicos corretos (Eb, não D#)', () => {
  assert.deepEqual(EN.acordesDe([1, 4, 5, 1], 'G'), ['G', 'C', 'D', 'G']);
  assert.deepEqual(EN.acordesDe([6, 4, 1, 5], 'Eb'), ['Cm', 'Ab', 'Eb', 'Bb']);
  assert.deepEqual(EN.acordesDe([1, 2, 3, 4, 5, 6, 7], 'Bb'),
    ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'A°']);
  assert.deepEqual(EN.acordesDe([1, 4, 5, 1], 'Am'), ['Am', 'Dm', 'E', 'Am']);
  assert.deepEqual(EN.acordesDe([2, 5, 1], 'F', { setima: true }), ['Gm7', 'C7', 'Fmaj7']);
  const t = EN.transporGraus([6, 4, 1, 5], 'G');
  assert.deepEqual(t.map(x => x.roman), ['vi', 'IV', 'I', 'V']);
  assert.deepEqual(t.map(x => x.baixo), ['E', 'C', 'G', 'D']);
});

test('subida de meio tom: tonalidade, acordes e baixo sobem; graus ficam', () => {
  const g = EN.subidaMeioTom('G');
  assert.equal(g.de.id, 'G');
  assert.equal(g.para.id, 'Ab');
  assert.equal(g.semitons, 1);
  assert.equal(g.grausIguais, true);
  assert.deepEqual(g.acordesAntes, ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#°']);
  assert.deepEqual(g.acordesDepois, ['Ab', 'Bbm', 'Cm', 'Db', 'Eb', 'Fm', 'G°']);
  assert.match(g.baixo, /de G pra Ab/);

  assert.equal(EN.subidaMeioTom('C').para.id, 'Db');
  assert.equal(EN.subidaMeioTom('Eb').para.id, 'E');
  assert.equal(EN.subidaMeioTom('E').para.id, 'F');
  assert.equal(EN.subidaMeioTom('B').para.id, 'C');
  assert.equal(EN.subidaMeioTom('F#').para.id, 'G');

  const am = EN.subidaMeioTom('Am');
  assert.equal(am.para.id, 'Bbm');
  assert.equal(am.menor, true);
  assert.deepEqual(am.acordesDepois, ['Bbm', 'C°', 'Db', 'Ebm', 'F', 'Gb', 'Ab']);
  assert.equal(EN.subidaMeioTom('Dm').para.id, 'Ebm');
  assert.equal(EN.subidaMeioTom('Em').para.id, 'Fm');
});

test('roteiro de ensaio em Sol: progressões assembleianas + subida + tirar de ouvido', () => {
  const r = EN.roteiroEnsaio('G');
  assert.equal(r.length, 10);
  for (const e of r) assert.ok(e.titulo && e.desc, e.titulo);
  // casa e corinho com acordes certos na tonalidade
  assert.deepEqual(r[0].acordes, ['G', 'C', 'D', 'G']);
  assert.deepEqual(r[2].graus, [6, 4, 1, 5]);
  assert.deepEqual(r[2].acordes, ['Em', 'C', 'G', 'D']);
  // etapa da subida: Sol -> Lá♭, mesmo ciclo, acordes novos
  const subida = r.find(e => e.subida);
  assert.equal(subida.subida.de.id, 'G');
  assert.equal(subida.subida.para.id, 'Ab');
  assert.deepEqual(subida.subida.acordesDepois, ['Fm', 'Db', 'Ab', 'Eb']);
  assert.match(subida.desc, /meio tom/);
  // passo a passo de tirar de ouvido, na ordem
  const passos = r.slice(5).map(e => e.titulo);
  assert.match(passos[0], /achar a tônica/);
  assert.match(passos[1], /baixo primeiro/);
  assert.match(passos[2], /função/);
  assert.match(passos[3], /fechar os graus/);
  assert.match(passos[4], /conferir e transpor/);
  // bpm presente nas etapas tocadas
  assert.ok(r.slice(0, 5).every(e => e.bpm > 0));
});

test('roteiro em tonalidade menor e em bemol não quebra', () => {
  const menor = EN.roteiroEnsaio('Am');
  assert.deepEqual(menor[0].acordes, ['Am', 'Dm', 'E', 'Am']);
  assert.equal(menor.find(e => e.subida).subida.para.id, 'Bbm');

  const bemol = EN.roteiroEnsaio('Eb');
  assert.deepEqual(bemol[0].acordes, ['Eb', 'Ab', 'Bb', 'Eb']);
  assert.equal(bemol.find(e => e.subida).subida.para.id, 'E');
});
