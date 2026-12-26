// Testes das videoaulas longas C — rodar: node --test tests/videoaulas-longas-c.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VIDEOAULAS_LONGAS_C } from '../js/videoaulas-longas-c.js';

const ESTADOS = ['neutro', 'falando', 'apontando', 'acerto', 'erro', 'ritmo'];
const KEYS_MAIORES = ['C', 'G', 'D', 'A', 'E', 'F', 'Bb', 'Eb', 'Ab', 'B', 'F#', 'Db'];
const KEYS_MENORES = ['Am', 'Em', 'Bm', 'Dm', 'Gm', 'Cm', 'F#m'];

const palavras = s => s.trim().split(/\s+/).filter(Boolean).length;
const todasCenas = aula => aula.capitulos.flatMap(c => c.cenas);
const midiValido = n => Number.isInteger(n) && n >= 24 && n <= 96;

function somValido(som, ctx) {
  assert.equal(typeof som, 'object', `${ctx}: som é objeto`);
  assert.ok(som.graus || som.notas || som.acordes,
    `${ctx}: som tem graus, notas ou acordes`);
  if (som.graus !== undefined) {
    assert.ok(Array.isArray(som.graus) && som.graus.length >= 1, `${ctx}: graus não vazio`);
    assert.ok(som.graus.every(g => Number.isInteger(g) && g >= 1 && g <= 7),
      `${ctx}: graus entre 1 e 7`);
  }
  if (som.keyId !== undefined) {
    const validas = som.menor ? KEYS_MENORES : KEYS_MAIORES;
    assert.ok(validas.includes(som.keyId), `${ctx}: keyId válido (${som.keyId})`);
  }
  if (som.menor !== undefined)
    assert.equal(typeof som.menor, 'boolean', `${ctx}: menor booleano`);
  if (som.setima !== undefined)
    assert.equal(typeof som.setima, 'boolean', `${ctx}: setima booleano`);
  if (som.notas !== undefined) {
    assert.ok(Array.isArray(som.notas) && som.notas.length >= 1, `${ctx}: notas não vazio`);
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

test('são exatamente as 6 aulas longas C, com ids e duração certos', () => {
  assert.equal(VIDEOAULAS_LONGAS_C.length, 6);
  assert.deepEqual(VIDEOAULAS_LONGAS_C.map(a => a.id),
    ['longa-campo-menor', 'longa-cadencias-completas', 'longa-ritmo-metrica-groove',
     'longa-melodia-ditado-intervalos', 'longa-harmonia-avancada', 'longa-tirar-musica-de-ouvido']);
  for (const a of VIDEOAULAS_LONGAS_C) {
    assert.ok(a.titulo && a.desc, `${a.id}: título e descrição`);
    assert.ok(a.duracaoMin >= 10 && a.duracaoMin <= 15,
      `${a.id}: duração de 10-15 min (${a.duracaoMin})`);
    assert.ok(Array.isArray(a.capitulos) && a.capitulos.length >= 5 && a.capitulos.length <= 7,
      `${a.id}: 5-7 capítulos (${a.capitulos?.length})`);
    for (const cap of a.capitulos) {
      assert.ok(cap.titulo, `${a.id}: capítulo com título`);
      assert.ok(Array.isArray(cap.cenas) && cap.cenas.length >= 4 && cap.cenas.length <= 7,
        `${a.id} / ${cap.titulo}: 4-7 cenas (${cap.cenas?.length})`);
    }
  }
});

test('palavras: 1300-1900 por aula e 35-80 por fala', () => {
  for (const a of VIDEOAULAS_LONGAS_C) {
    const cenas = todasCenas(a);
    const total = cenas.reduce((s, c) => s + palavras(c.fala), 0);
    assert.ok(total >= 1300 && total <= 1900,
      `${a.id}: total de palavras das falas entre 1300 e 1900 (${total})`);
    cenas.forEach((c, i) => {
      const n = palavras(c.fala);
      assert.ok(n >= 35 && n <= 80, `${a.id} cena ${i + 1}: fala de 35-80 palavras (${n})`);
    });
  }
});

test('toda cena tem legenda curta e estado válido do Tom', () => {
  for (const a of VIDEOAULAS_LONGAS_C) {
    todasCenas(a).forEach((c, i) => {
      const ctx = `${a.id} cena ${i + 1}`;
      assert.ok(typeof c.legenda === 'string' && c.legenda.trim(), `${ctx}: legenda`);
      assert.ok(c.legenda.length <= 60, `${ctx}: legenda curta (${c.legenda.length} chars)`);
      assert.ok(ESTADOS.includes(c.mascote), `${ctx}: estado válido (${c.mascote})`);
      if (c.destaque !== undefined)
        assert.ok(typeof c.destaque === 'string' && c.destaque.trim(), `${ctx}: destaque texto`);
    });
  }
});

test('som sincronizado em pelo menos metade das cenas, sempre válido', () => {
  for (const a of VIDEOAULAS_LONGAS_C) {
    const cenas = todasCenas(a);
    const comSom = cenas.filter(c => c.som);
    assert.ok(comSom.length * 2 >= cenas.length,
      `${a.id}: som em pelo menos metade das cenas (${comSom.length}/${cenas.length})`);
    cenas.forEach((c, i) => {
      if (c.som !== undefined) somValido(c.som, `${a.id} cena ${i + 1}`);
    });
  }
});

test('pelo menos 3 pausas por aula, sempre pergunta pro aluno', () => {
  for (const a of VIDEOAULAS_LONGAS_C) {
    const pausas = todasCenas(a).filter(c => c.pausa);
    assert.ok(pausas.length >= 3, `${a.id}: pelo menos 3 pausas (${pausas.length})`);
    for (const c of pausas) {
      assert.ok(typeof c.pausa === 'string' && c.pausa.trim().endsWith('?'),
        `${a.id}: pausa é pergunta (${c.pausa})`);
      assert.ok(palavras(c.pausa) >= 5, `${a.id}: pausa com conteúdo`);
    }
  }
});

test('verificação: certa está nas opções e opções são únicas', () => {
  for (const a of VIDEOAULAS_LONGAS_C) {
    const v = a.verificacao;
    assert.ok(v && v.pergunta && v.explica, `${a.id}: pergunta e explicação`);
    assert.ok(Array.isArray(v.opcoes) && v.opcoes.length >= 3, `${a.id}: 3+ opções`);
    const valores = v.opcoes.map(o => o.v);
    assert.equal(new Set(valores).size, valores.length, `${a.id}: opções únicas`);
    assert.ok(v.opcoes.every(o => o.v !== undefined && o.label),
      `${a.id}: opções com v e label`);
    assert.ok(valores.includes(v.certa), `${a.id}: certa está nas opções`);
  }
});
