import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quebrarFrases, escolherVoz, falarTom, diagnosticoVoz } from '../js/voz.js';

class Utt { constructor(t) { this.text = t; } }
const vozPt = { name: 'Google português', lang: 'pt-BR' };
const vozEn = { name: 'English', lang: 'en-US', default: true };

test('quebra frases longas sem perder texto', () => {
  const texto = 'Primeira frase curta. ' + 'palavra '.repeat(60) + 'fim.';
  const f = quebrarFrases(texto);
  assert.ok(f.length >= 3);
  assert.ok(f.every(x => x.length <= 185));
  assert.equal(quebrarFrases('').length, 0);
});
test('escolhe pt-BR, depois pt, depois qualquer', () => {
  assert.equal(escolherVoz([vozEn, vozPt]), vozPt);
  assert.equal(escolherVoz([vozEn]), vozEn);
  assert.equal(escolherVoz([]), null);
});
function synthFake({ vozes = [vozPt], comportamento = 'ok', atrasarVozes = false } = {}) {
  const s = { speaking: false, pending: false, paused: false, faladas: [], cancelou: 0,
    getVoices: () => (atrasarVozes && !s._pronto ? [] : vozes),
    cancel() { s.cancelou++; },
    resume() { s.paused = false; },
    speak(u) {
      s.faladas.push(u.text);
      if (comportamento === 'ok') setTimeout(() => { u.onstart && u.onstart(); u.onend && u.onend(); }, 1);
      if (comportamento === 'erro') setTimeout(() => u.onerror && u.onerror({ error: 'synthesis-failed' }), 1);
      if (comportamento === 'mudo') { /* nunca chama nada */ }
    } };
  if (atrasarVozes) setTimeout(() => { s._pronto = true; s.onvoiceschanged && s.onvoiceschanged(); }, 250);
  return s;
}
test('fala normal com voz pt', async () => {
  const s = synthFake();
  const r = await falarTom('Olá, eu sou o Tom.', { synth: s, Utterance: Utt });
  assert.equal(r.falou, true); assert.match(r.voz, /português/);
});
test('vozes atrasadas (voiceschanged) ainda falam', async () => {
  const s = synthFake({ atrasarVozes: true });
  const r = await falarTom('Voz atrasada.', { synth: s, Utterance: Utt, voicesTimeoutMs: 2000 });
  assert.equal(r.falou, true);
});
test('sem voz nenhuma: tenta mesmo assim e reporta', async () => {
  const s = synthFake({ vozes: [], comportamento: 'erro' });
  const r = await falarTom('Sem voz.', { synth: s, Utterance: Utt, voicesTimeoutMs: 300 });
  assert.equal(r.falou, false); assert.ok(s.faladas.length >= 1);
});
test('onend nunca dispara: watchdog resolve', async () => {
  const s = synthFake({ comportamento: 'mudo' });
  const ini = Date.now();
  const r = await falarTom('Oi.', { synth: s, Utterance: Utt });
  assert.ok(Date.now() - ini < 8000);
  assert.equal(r.motivo, 'sem-inicio');
});
test('sem speechSynthesis não quebra', async () => {
  const r = await falarTom('Oi.', { synth: null, Utterance: null });
  assert.equal(r.falou, false);
  const d = await diagnosticoVoz({ synth: null });
  assert.equal(d.ok, false);
});
test('não cancela colado quando nada está falando', async () => {
  const s = synthFake();
  await falarTom('Sem cancel.', { synth: s, Utterance: Utt });
  assert.equal(s.cancelou, 0);
});
