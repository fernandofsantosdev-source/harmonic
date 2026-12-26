// Testes de condução de vozes — rodar: node --test tests/voicing.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../js/theory.js';
import * as A from '../js/audio.js';

const pc = m => ((m % 12) + 12) % 12;
const pcs = notes => notes.map(pc).sort((a, b) => a - b);
const PROGS = { 'I–V–vi–IV': [1, 5, 6, 4], 'ii–V–I': [2, 5, 1], 'vi–IV–I–V': [6, 4, 1, 5] };

for (const [name, degrees] of Object.entries(PROGS)) {
  test(`${name}: conduzida move menos que posição fundamental (todas as tonalidades)`, () => {
    for (const key of T.KEYS) {
      for (const seventh of [false, true]) {
        const raw = degrees.map(d => T.chordFor(key, d, { seventh }));
        const led = T.voiceLeadSequence(raw);
        assert.ok(
          T.sequenceMovementCost(led) < T.sequenceMovementCost(raw),
          `${key.id} seventh=${seventh}: conduzida ${T.sequenceMovementCost(led)} ` +
          `!< fundamental ${T.sequenceMovementCost(raw)}`);
      }
    }
  });
}

test('classes de altura, campos e nº de vozes preservados; baixo na fundamental', () => {
  for (const key of T.KEYS) {
    for (const degrees of Object.values(PROGS)) {
      const raw = degrees.map(d => T.chordFor(key, d, { seventh: true }));
      const led = T.voiceLeadSequence(raw);
      led.forEach((c, i) => {
        assert.deepEqual(pcs(c.notes), pcs(raw[i].notes), `${key.id} acorde ${i}: classes`);
        assert.equal(c.notes.length, raw[i].notes.length);
        assert.equal(pc(c.bass), pc(c.root), `${key.id} acorde ${i}: baixo é a fundamental`);
        assert.equal(c.degree, raw[i].degree);
        assert.equal(c.roman, raw[i].roman);
        assert.equal(c.quality, raw[i].quality);
        assert.equal(c.fn, raw[i].fn);
        assert.equal(c.root, raw[i].root);
      });
    }
  }
});

test('registro confortável: vozes 55–79, baixo 36–55, sem cruzar (ordenadas)', () => {
  for (const key of T.KEYS) {
    for (const degrees of [...Object.values(PROGS), [1, 4, 5, 1], [4, 5, 3, 6]]) {
      for (const seventh of [false, true]) {
        const led = T.progressionChords(key, degrees, { seventh });
        for (const c of led) {
          assert.ok(c.notes.every(n => n >= 55 && n <= 79), `${key.id}: ${c.notes}`);
          assert.ok(c.bass >= 36 && c.bass <= 55, `${key.id}: baixo ${c.bass}`);
          assert.deepEqual(c.notes, [...c.notes].sort((a, b) => a - b));
          assert.ok(c.bass < c.notes[0], `${key.id}: baixo abaixo das vozes`);
        }
      }
    }
  }
});

test('determinístico e não muta a entrada', () => {
  const raw = [1, 5, 6, 4].map(d => T.chordFor(T.keyById('Eb'), d, { seventh: true }));
  const snapshot = JSON.parse(JSON.stringify(raw));
  const a = T.voiceLeadSequence(raw);
  const b = T.voiceLeadSequence(raw);
  assert.deepEqual(a, b);
  assert.deepEqual(raw, snapshot);
});

test('nota comum fica parada (I–V em Dó mantém o Sol)', () => {
  const [i, v] = T.progressionChords(T.keyById('C'), [1, 5]);
  assert.ok(i.notes.some(n => v.notes.includes(n)), `${i.notes} -> ${v.notes}`);
});

test('rawChord e minorChord também conduzem', () => {
  const rawSeq = [T.rawChord(60, 'maj'), T.rawChord(67, 'dom7'), T.rawChord(57, 'm7'), T.rawChord(65, 'maj')];
  const led = T.voiceLeadSequence(rawSeq);
  assert.ok(T.sequenceMovementCost(led) < T.sequenceMovementCost(rawSeq));
  led.forEach((c, i) => assert.equal(pc(c.bass), pc(rawSeq[i].root)));

  const am = T.MINOR_KEYS[0];
  const minorRaw = [1, 6, 3, 7].map(d => T.minorChord(am, d));
  const minorLed = T.voiceLeadSequence(minorRaw);
  assert.ok(T.sequenceMovementCost(minorLed) < T.sequenceMovementCost(minorRaw));
  minorLed.forEach((c, i) => assert.equal(pc(c.bass), pc(minorRaw[i].root)));
});

test('acorde sem root: infere do baixo (convenção bass = root - 12)', () => {
  const led = T.voiceLeadSequence([
    { notes: [60, 64, 67], bass: 48 },
    { notes: [62, 66, 69, 72], bass: 50 }, // D7 avulso estilo app.js
    { notes: [67, 71, 74], bass: 55 },
  ]);
  assert.deepEqual(led.map(c => pc(c.bass)), [0, 2, 7]);
  assert.deepEqual(led.map(c => c.root), [60, 62, 67]);
});

test('melodia de nota única passa intacta', () => {
  const melody = [72, 76, 79].map(n => ({ notes: [n], bass: n }));
  assert.deepEqual(T.voiceLeadSequence(melody), melody);
});

test('voiceMovementCost: identidade 0, passo mínimo, voz sem par', () => {
  assert.equal(T.voiceMovementCost([60, 64, 67], [60, 64, 67]), 0);
  assert.equal(T.voiceMovementCost([60, 64, 67], [60, 64, 69]), 2);
  assert.equal(T.voiceMovementCost([60, 64, 67], [59, 62, 67]), 3);
  assert.ok(T.voiceMovementCost([60, 64, 67], [60, 64, 67, 71]) > 0);
  // aceita objetos-acorde
  assert.equal(T.voiceMovementCost({ notes: [60] }, { notes: [62] }), 2);
});

test('progressionChords equivale a chordFor + voiceLeadSequence', () => {
  const key = T.keyById('G');
  assert.deepEqual(
    T.progressionChords(key, [2, 5, 1], { seventh: true }),
    T.voiceLeadSequence([2, 5, 1].map(d => T.chordFor(key, d, { seventh: true }))));
});

test('audio MediaSession: no-op seguro sem navigator.mediaSession (Node)', () => {
  assert.equal(A.setNowPlaying({ title: 'I–V–vi–IV' }), false);
  assert.equal(A.setNowPlaying(null), false);
  assert.equal(A.setPlaybackState('playing'), false);
  assert.equal(A.setPlaybackState('bogus'), false);
  assert.equal(A.setMediaHandlers({ play() {}, pause() {}, stop() {} }), false);
});
