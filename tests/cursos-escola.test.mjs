// Testes dos cursos da escola — rodar: node --test tests/cursos-escola.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as CE from '../js/cursos-escola.js';
import * as T from '../js/theory.js';

const EXERCICIOS = new Set([
  'compare', 'function', 'recognition', 'anticipation', 'interval', 'bass',
  'cadence', 'menor', 'ritmo', 'leitura', 'ditado-completo', 'ritmo-leitura',
  'mic', 'ferramentas', 'acordes', 'escalas', 'modulacao', 'sing', 'dictation',
]);

const ESPERADO = {
  'leitura-partitura': 5,
  'intervalos-escalas': 5,
  'harmonia-avancada': 5,
  'acordes-campo': 4,
  'cifras-culto': 4,
};

const midiValida = n => Number.isInteger(n) && n >= 24 && n <= 96;

test('estrutura: 5 cursos esperados, com ico/accent/nivel/titulo/descricao/modulos', () => {
  assert.equal(CE.CURSOS_ESCOLA.length, 5);
  assert.deepEqual(CE.CURSOS_ESCOLA.map(c => c.id).sort(), Object.keys(ESPERADO).sort());
  for (const c of CE.CURSOS_ESCOLA) {
    for (const campo of ['id', 'ico', 'accent', 'nivel', 'titulo', 'descricao']) {
      assert.ok(typeof c[campo] === 'string' && c[campo].length > 0, `${c.id}: campo ${campo}`);
    }
    assert.match(c.accent, /^#[0-9a-f]{6}$/i, `${c.id}: accent é cor hex`);
    assert.ok(Array.isArray(c.modulos) && c.modulos.length >= 1, `${c.id}: módulos`);
    for (const m of c.modulos) {
      assert.ok(m.titulo && Array.isArray(m.aulas) && m.aulas.length >= 1, `${c.id}: módulo "${m.titulo}"`);
    }
    assert.equal(CE.aulasDoCursoEscola(c).length, ESPERADO[c.id], `${c.id}: nº de aulas`);
  }
  assert.equal(CE.totalAulasEscola(), 23);
});

test('ids de curso e de aula são únicos', () => {
  const cursoIds = CE.CURSOS_ESCOLA.map(c => c.id);
  assert.equal(new Set(cursoIds).size, cursoIds.length);
  const aulaIds = CE.CURSOS_ESCOLA.flatMap(c => CE.aulasDoCursoEscola(c).map(a => a.id));
  assert.equal(aulaIds.length, 23);
  assert.equal(new Set(aulaIds).size, aulaIds.length, `ids duplicados: ${aulaIds}`);
});

test('toda aula: texto>=3, exemplos>=2 válidos, exercício na lista permitida', () => {
  for (const c of CE.CURSOS_ESCOLA) {
    for (const a of CE.aulasDoCursoEscola(c)) {
      assert.ok(a.titulo && a.objetivo && a.atencao && a.resumo, `${a.id}: título/objetivo/atenção/resumo`);
      assert.ok(Array.isArray(a.texto) && a.texto.length >= 3 && a.texto.length <= 4,
        `${a.id}: texto com 3-4 parágrafos (${a.texto?.length})`);
      assert.ok(a.texto.every(p => typeof p === 'string' && p.length > 40), `${a.id}: parágrafos reais`);
      assert.ok(Array.isArray(a.exemplos) && a.exemplos.length >= 2 && a.exemplos.length <= 3,
        `${a.id}: 2-3 exemplos (${a.exemplos?.length})`);
      for (const ex of a.exemplos) {
        assert.ok(ex.titulo && ex.descricao, `${a.id}: exemplo com título e descrição`);
        assert.ok(ex.graus || ex.notas || ex.acordes, `${a.id}: "${ex.titulo}" é tocável (graus/notas/acordes)`);
        if (ex.graus) {
          assert.ok(Array.isArray(ex.graus) && ex.graus.length >= 2, `${a.id}: graus em "${ex.titulo}"`);
          assert.ok(ex.graus.every(g => Number.isInteger(g) && g >= 1 && g <= 7),
            `${a.id}: graus 1-7 em "${ex.titulo}"`);
        }
        if (ex.notas) {
          assert.ok(Array.isArray(ex.notas) && ex.notas.length >= 2, `${a.id}: notas em "${ex.titulo}"`);
          assert.ok(ex.notas.every(midiValida), `${a.id}: notas MIDI válidas em "${ex.titulo}"`);
        }
        if (ex.acordes) {
          assert.ok(Array.isArray(ex.acordes) && ex.acordes.length >= 2, `${a.id}: acordes em "${ex.titulo}"`);
          for (const acorde of ex.acordes) {
            assert.ok(Array.isArray(acorde) && acorde.length >= 3, `${a.id}: acorde com 3+ notas`);
            assert.ok(acorde.every(midiValida), `${a.id}: notas MIDI válidas no acorde`);
            assert.equal(new Set(acorde).size, acorde.length, `${a.id}: sem nota repetida no acorde`);
          }
        }
        if (ex.menor) {
          assert.ok(T.MINOR_KEYS.some(k => k.id === ex.keyId), `${a.id}: keyId menor válido (${ex.keyId})`);
        } else if (ex.keyId) {
          assert.ok(T.KEYS.some(k => k.id === ex.keyId), `${a.id}: keyId maior válido (${ex.keyId})`);
        }
        if (ex.bpm !== undefined) assert.ok(ex.bpm >= 40 && ex.bpm <= 220, `${a.id}: bpm plausível`);
        if (ex.beats !== undefined) assert.ok(ex.beats > 0 && ex.beats <= 8, `${a.id}: beats plausível`);
        if (ex.instrumento !== undefined) {
          assert.ok(['piano', 'organ', 'guitar', 'band'].includes(ex.instrumento),
            `${a.id}: instrumento conhecido (${ex.instrumento})`);
        }
      }
      assert.ok(a.exercicio && EXERCICIOS.has(a.exercicio.type),
        `${a.id}: exercício permitido (${a.exercicio?.type})`);
      assert.ok(a.exercicio.label, `${a.id}: exercício com label`);
    }
  }
});

test('aulasDoCursoEscola e localizarAulaEscola no contrato de CU.localizarAula', () => {
  assert.deepEqual(CE.aulasDoCursoEscola(null), []);
  assert.equal(CE.localizarAulaEscola('nao-existe', 'x'), null);
  assert.equal(CE.localizarAulaEscola('leitura-partitura', 'nao-existe'), null);
  for (const c of CE.CURSOS_ESCOLA) {
    const aulas = CE.aulasDoCursoEscola(c);
    aulas.forEach((a, idx) => {
      const loc = CE.localizarAulaEscola(c.id, a.id);
      assert.ok(loc, `${a.id}: localizada`);
      assert.equal(loc.curso, c);
      assert.equal(loc.aula, a);
      assert.equal(loc.idx, idx);
      assert.equal(loc.total, aulas.length);
      assert.equal(loc.anterior, aulas[idx - 1] || null);
      assert.equal(loc.proxima, aulas[idx + 1] || null);
    });
  }
});
