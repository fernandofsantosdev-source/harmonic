// Testes das videoaulas — rodar: node --test tests/videoaulas.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIDEOAULAS, ESTADOS_MASCOTE, mascoteSVG, videoaulaById, totalCenas }
  from '../js/videoaulas.js';
import * as T from '../js/theory.js';

const midiValido = n => Number.isInteger(n) && n >= 24 && n <= 96;

function somValido(som, ctx) {
  assert.equal(typeof som, 'object', `${ctx}: som é objeto`);
  const temConteudo = som.graus || som.notas || som.acordes;
  assert.ok(temConteudo, `${ctx}: som tem graus, notas ou acordes`);
  if (som.graus) {
    assert.ok(Array.isArray(som.graus) && som.graus.length >= 1, `${ctx}: graus não vazio`);
    assert.ok(som.graus.every(g => Number.isInteger(g) && g >= 1 && g <= 7),
      `${ctx}: graus entre 1 e 7`);
  }
  if (som.keyId) {
    const keys = som.menor ? T.MINOR_KEYS : T.KEYS;
    assert.ok(keys.some(k => k.id === som.keyId), `${ctx}: keyId válido (${som.keyId})`);
  }
  if (som.menor !== undefined) assert.equal(typeof som.menor, 'boolean', `${ctx}: menor booleano`);
  if (som.setima !== undefined) assert.equal(typeof som.setima, 'boolean', `${ctx}: setima booleano`);
  if (som.notas) {
    assert.ok(Array.isArray(som.notas) && som.notas.length >= 1, `${ctx}: notas não vazio`);
    assert.ok(som.notas.every(midiValido), `${ctx}: notas MIDI válidas`);
  }
  if (som.acordes) {
    assert.ok(Array.isArray(som.acordes) && som.acordes.length >= 1, `${ctx}: acordes não vazio`);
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

test('pelo menos 6 aulas, ids únicos e campos completos', () => {
  assert.ok(VIDEOAULAS.length >= 6, `>= 6 aulas (${VIDEOAULAS.length})`);
  const ids = new Set();
  for (const a of VIDEOAULAS) {
    assert.ok(a.id && !ids.has(a.id), `id único: ${a.id}`);
    ids.add(a.id);
    assert.ok(a.titulo && a.desc, `${a.id}: título e descrição`);
    assert.ok(a.duracaoMin > 0, `${a.id}: duração positiva`);
    assert.ok(Array.isArray(a.cenas) && a.cenas.length >= 6 && a.cenas.length <= 10,
      `${a.id}: 6-10 cenas (${a.cenas?.length})`);
  }
});

test('toda cena tem fala, legenda e estado válido; som estruturalmente válido', () => {
  for (const a of VIDEOAULAS) {
    a.cenas.forEach((c, i) => {
      const ctx = `${a.id} cena ${i + 1}`;
      assert.ok(typeof c.fala === 'string' && c.fala.trim().length >= 20, `${ctx}: fala`);
      assert.ok(typeof c.legenda === 'string' && c.legenda.trim(), `${ctx}: legenda`);
      assert.ok(ESTADOS_MASCOTE.includes(c.mascote), `${ctx}: estado válido (${c.mascote})`);
      if (c.destaque !== undefined)
        assert.ok(typeof c.destaque === 'string' && c.destaque.trim(), `${ctx}: destaque texto`);
      if (c.som !== undefined) somValido(c.som, ctx);
    });
    assert.ok(a.cenas.some(c => c.som), `${a.id}: pelo menos uma cena com som`);
  }
});

test('verificação: certa está nas opções e opções são únicas', () => {
  for (const a of VIDEOAULAS) {
    const v = a.verificacao;
    assert.ok(v && v.pergunta && v.explica, `${a.id}: pergunta e explicação`);
    assert.ok(Array.isArray(v.opcoes) && v.opcoes.length >= 3, `${a.id}: 3+ opções`);
    const valores = v.opcoes.map(o => o.v);
    assert.equal(new Set(valores).size, valores.length, `${a.id}: opções únicas`);
    assert.ok(v.opcoes.every(o => o.v !== undefined && o.label), `${a.id}: opções com v e label`);
    assert.ok(valores.includes(v.certa), `${a.id}: certa está nas opções`);
  }
});

test('videoaulaById e totalCenas', () => {
  for (const a of VIDEOAULAS) {
    assert.equal(videoaulaById(a.id), a, `acha ${a.id}`);
    assert.equal(totalCenas(a), a.cenas.length, `totalCenas(${a.id})`);
    assert.equal(totalCenas(a.id), a.cenas.length, `totalCenas por id (${a.id})`);
  }
  assert.equal(videoaulaById('nao-existe'), null);
  assert.equal(totalCenas(null), 0);
});

test('mascoteSVG retorna svg para cada estado, com classes e aria-hidden', () => {
  for (const estado of ESTADOS_MASCOTE) {
    const svg = mascoteSVG(estado);
    assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'), `${estado}: é svg`);
    assert.ok(svg.includes('aria-hidden="true"'), `${estado}: aria-hidden`);
    assert.ok(svg.includes('viewBox="0 0 240 240"'), `${estado}: viewBox consistente`);
    for (const classe of ['mascote-boca', 'mascote-braco', 'mascote-corpo'])
      assert.ok(svg.includes(classe), `${estado}: classe ${classe}`);
    assert.ok(svg.includes(`mascote--${estado}`), `${estado}: classe do estado`);
  }
});

test('estados do mascote diferem entre si e estado inválido cai no neutro', () => {
  const svgs = ESTADOS_MASCOTE.map(e => mascoteSVG(e));
  assert.equal(new Set(svgs).size, ESTADOS_MASCOTE.length, 'todos os estados diferem');
  assert.equal(mascoteSVG('inexistente'), mascoteSVG('neutro'));
  assert.equal(mascoteSVG(), mascoteSVG('neutro'));
});
