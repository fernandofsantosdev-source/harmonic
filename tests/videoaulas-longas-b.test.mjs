// Testes das videoaulas longas (parte B) — rodar:
// node --test tests/videoaulas-longas-b.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIDEOAULAS_LONGAS_B } from '../js/videoaulas-longas-b.js';
import * as T from '../js/theory.js';

const ESTADOS = ['neutro', 'falando', 'apontando', 'acerto', 'erro', 'ritmo'];
const KEYS_MAIORES = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'B', 'F#', 'Db'];
const KEYS_MENORES = ['Am', 'Em', 'Bm', 'Dm', 'Gm', 'Cm', 'F#m'];
const palavras = texto => texto.trim().split(/\s+/).filter(Boolean).length;
const midiValido = n => Number.isInteger(n) && n >= 24 && n <= 96;
const cenasDe = aula => aula.capitulos.flatMap(c => c.cenas);

function somValido(som, ctx) {
  assert.equal(typeof som, 'object', `${ctx}: som é objeto`);
  assert.ok(som.graus || som.notas || som.acordes,
    `${ctx}: som tem graus, notas ou acordes`);
  if (som.graus !== undefined) {
    assert.ok(Array.isArray(som.graus) && som.graus.length >= 1,
      `${ctx}: graus não vazio`);
    assert.ok(som.graus.every(g => Number.isInteger(g) && g >= 1 && g <= 7),
      `${ctx}: graus entre 1 e 7`);
  }
  if (som.menor !== undefined)
    assert.equal(typeof som.menor, 'boolean', `${ctx}: menor booleano`);
  if (som.setima !== undefined)
    assert.equal(typeof som.setima, 'boolean', `${ctx}: setima booleano`);
  if (som.keyId !== undefined) {
    const permitidas = som.menor ? KEYS_MENORES : KEYS_MAIORES;
    assert.ok(permitidas.includes(som.keyId),
      `${ctx}: keyId válido (${som.keyId}${som.menor ? ' menor' : ''})`);
    const doMotor = som.menor ? T.MINOR_KEYS : T.KEYS;
    assert.ok(doMotor.some(k => k.id === som.keyId),
      `${ctx}: keyId existe no theory.js (${som.keyId})`);
  }
  if (som.notas !== undefined) {
    assert.ok(Array.isArray(som.notas) && som.notas.length >= 1,
      `${ctx}: notas não vazio`);
    assert.ok(som.notas.every(midiValido), `${ctx}: notas MIDI válidas`);
  }
  if (som.acordes !== undefined) {
    assert.ok(Array.isArray(som.acordes) && som.acordes.length >= 1,
      `${ctx}: acordes não vazio`);
    for (const ac of som.acordes) {
      assert.ok(Array.isArray(ac) && ac.length >= 3, `${ctx}: acorde com 3+ notas`);
      assert.ok(ac.every(midiValido), `${ctx}: notas do acorde MIDI válidas`);
    }
  }
  if (som.bpm !== undefined)
    assert.ok(som.bpm >= 40 && som.bpm <= 200, `${ctx}: bpm plausível`);
  if (som.beats !== undefined)
    assert.ok(som.beats > 0 && som.beats <= 8, `${ctx}: beats plausível`);
}

test('são 2 aulas longas, ids esperados, duração de 10 a 15 min', () => {
  assert.equal(VIDEOAULAS_LONGAS_B.length, 2);
  assert.deepEqual(VIDEOAULAS_LONGAS_B.map(a => a.id),
    ['longa-ouvido-assembleiano', 'longa-antecipacao-progressoes']);
  for (const a of VIDEOAULAS_LONGAS_B) {
    assert.ok(a.titulo && a.desc, `${a.id}: título e descrição`);
    assert.ok(a.duracaoMin >= 10 && a.duracaoMin <= 15,
      `${a.id}: duração 10-15 min (${a.duracaoMin})`);
  }
});

test('palavras por aula entre 1300 e 1900; capítulos e cenas na faixa', () => {
  for (const a of VIDEOAULAS_LONGAS_B) {
    const total = cenasDe(a).reduce((soma, c) => soma + palavras(c.fala), 0);
    assert.ok(total >= 1300 && total <= 1900,
      `${a.id}: ${total} palavras (esperado 1300-1900)`);
    assert.ok(a.capitulos.length >= 5 && a.capitulos.length <= 7,
      `${a.id}: 5-7 capítulos (${a.capitulos.length})`);
    for (const cap of a.capitulos) {
      assert.ok(cap.titulo && cap.titulo.trim(), `${a.id}: capítulo com título`);
      assert.ok(cap.cenas.length >= 4 && cap.cenas.length <= 7,
        `${a.id} / ${cap.titulo}: 4-7 cenas (${cap.cenas.length})`);
    }
  }
});

test('toda cena: fala de 35-80 palavras, legenda curta, mascote válido', () => {
  for (const a of VIDEOAULAS_LONGAS_B) {
    a.capitulos.forEach((cap, ci) => cap.cenas.forEach((c, si) => {
      const ctx = `${a.id} cap ${ci + 1} cena ${si + 1}`;
      const n = palavras(c.fala);
      assert.ok(n >= 35 && n <= 80, `${ctx}: fala com ${n} palavras (35-80)`);
      assert.ok(typeof c.legenda === 'string' && c.legenda.trim(),
        `${ctx}: legenda presente`);
      assert.ok(c.legenda.length <= 70,
        `${ctx}: legenda curta (${c.legenda.length} caracteres)`);
      assert.ok(ESTADOS.includes(c.mascote), `${ctx}: mascote válido (${c.mascote})`);
      if (c.destaque !== undefined)
        assert.ok(typeof c.destaque === 'string' && c.destaque.trim(),
          `${ctx}: destaque texto`);
      if (c.pausa !== undefined) {
        assert.ok(typeof c.pausa === 'string' && c.pausa.trim().length >= 15,
          `${ctx}: pausa é pergunta pro aluno`);
        assert.ok(c.pausa.includes('?'), `${ctx}: pausa termina em pergunta`);
      }
      if (c.som !== undefined) somValido(c.som, ctx);
    }));
  }
});

test('som sincronizado em pelo menos metade das cenas; 3+ pausas por aula', () => {
  for (const a of VIDEOAULAS_LONGAS_B) {
    const cenas = cenasDe(a);
    const comSom = cenas.filter(c => c.som).length;
    assert.ok(comSom * 2 >= cenas.length,
      `${a.id}: som em ${comSom}/${cenas.length} cenas (pelo menos metade)`);
    const pausas = cenas.filter(c => c.pausa).length;
    assert.ok(pausas >= 3, `${a.id}: pelo menos 3 pausas (${pausas})`);
  }
});

test('verificação: certa está nas opções e opções são únicas', () => {
  for (const a of VIDEOAULAS_LONGAS_B) {
    const v = a.verificacao;
    assert.ok(v && v.pergunta && v.explica, `${a.id}: pergunta e explicação`);
    assert.ok(Array.isArray(v.opcoes) && v.opcoes.length >= 3,
      `${a.id}: 3+ opções`);
    const valores = v.opcoes.map(o => o.v);
    assert.equal(new Set(valores).size, valores.length, `${a.id}: opções únicas`);
    assert.ok(v.opcoes.every(o => o.v !== undefined && o.label),
      `${a.id}: opções com v e label`);
    assert.ok(valores.includes(v.certa), `${a.id}: certa está nas opções`);
  }
});
