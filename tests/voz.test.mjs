import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quebrarFrases, escolherVoz, falarTom, diagnosticoVoz, ponteNativa, pararVoz } from '../js/voz.js';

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

function ponteFake({ pronta = true, comportamento = 'ok' } = {}) {
  const janela = {};
  const ponte = { faladas: [], parou: 0,
    isReady: () => pronta,
    vozes: () => JSON.stringify(['Voz nativa pt-BR (Android)']),
    stop() { ponte.parou++; },
    speak(texto, id) {
      ponte.faladas.push([texto, id]);
      if (comportamento === 'ok') setTimeout(() => janela.__harmonicTtsDone(id), 1);
      if (comportamento === 'erro') setTimeout(() => janela.__harmonicTtsError(id, 'tts-quebrado'), 1);
      if (comportamento === 'recusa') return false;
      return true;
    } };
  return { ponte, janela };
}
test('ponte nativa tem prioridade sobre speechSynthesis', async () => {
  const { ponte, janela } = ponteFake();
  const s = synthFake();
  const r = await falarTom('Olá, eu sou o Tom. Vamos evoluir.', { ponte, janela, synth: s, Utterance: Utt });
  assert.equal(r.falou, true);
  assert.equal(r.caminho, 'nativo');
  assert.equal(ponte.faladas.length, 2, 'uma chamada por frase, com id');
  assert.ok(ponte.faladas.every(([, id]) => typeof id === 'string' && id.length));
  assert.equal(s.faladas.length, 0, 'WebView nem foi chamada');
});
test('ponte não pronta ou ausente cai pra WebView', async () => {
  const { ponte, janela } = ponteFake({ pronta: false });
  assert.equal(ponteNativa({ ponte }), null);
  const s = synthFake();
  const r = await falarTom('Oi.', { ponte, janela, synth: s, Utterance: Utt });
  assert.equal(r.caminho, 'web');
  assert.equal(s.faladas.length, 1);
});
test('erro na ponte nativa cai pra WebView; sem WebView reporta nativo', async () => {
  const { ponte, janela } = ponteFake({ comportamento: 'erro' });
  const s = synthFake();
  const r = await falarTom('Oi.', { ponte, janela, synth: s, Utterance: Utt });
  assert.equal(r.falou, true); assert.equal(r.caminho, 'web');
  const r2 = await falarTom('Oi.', { ponte, janela, synth: null, Utterance: null });
  assert.equal(r2.falou, false); assert.equal(r2.caminho, 'nativo');
  assert.match(r2.motivo, /tts-quebrado/);
});
test('callback perdido na ponte: watchdog resolve sem travar', async () => {
  const { ponte, janela } = ponteFake({ comportamento: 'mudo' });
  const ini = Date.now();
  const r = await falarTom('Oi.', { ponte, janela, synth: null, Utterance: null });
  assert.equal(r.falou, true); assert.equal(r.caminho, 'nativo');
  assert.ok(Date.now() - ini < 8000);
});
test('cancelamento para a ponte e pararVoz limpa os dois caminhos', async () => {
  const { ponte, janela } = ponteFake({ comportamento: 'mudo' });
  const r = await falarTom('Frase longa do Tom aqui.', { ponte, janela, synth: null, Utterance: null,
    cancelado: () => true });
  assert.equal(r.motivo, 'cancelado');
  const s = synthFake();
  pararVoz({ ponte, synth: s });
  assert.ok(ponte.parou >= 1); assert.equal(s.cancelou, 1);
});
test('diagnóstico reporta o caminho ativo', async () => {
  const { ponte } = ponteFake();
  const d = await diagnosticoVoz({ ponte });
  assert.equal(d.caminho, 'nativo'); assert.equal(d.ok, true);
  assert.match(d.vozEscolhida, /nativa/);
  const d2 = await diagnosticoVoz({ ponte: null, synth: synthFake() });
  assert.equal(d2.caminho, 'web');
  const d3 = await diagnosticoVoz({ ponte: null, synth: null });
  assert.equal(d3.caminho, 'sem-voz');
});
