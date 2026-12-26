// Testes do Jornal — rodar: node --test tests/jornal.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARTIGOS, TEMAS_JORNAL, artigoDoDia, buscarArtigos } from '../js/jornal.js';
import * as T from '../js/theory.js';

const TREINAR_OK = new Set(['compare', 'function', 'recognition', 'anticipation',
  'interval', 'bass', 'cadence', 'menor', 'ritmo', 'leitura', 'ditado-completo',
  'ritmo-leitura', 'mic', 'ferramentas', 'acordes', 'escalas', 'modulacao',
  'sing', 'dictation', 'secundarias', 'metrica', 'inversoes', 'tensoes',
  'melodia', 'afinacao']);
const TEMAS_OK = new Set(TEMAS_JORNAL.map(t => t.id).filter(id => id !== 'todos'));

function validaExemplo(ex, onde) {
  assert.ok(ex && typeof ex === 'object', `${onde}: exemplo existe`);
  assert.ok(typeof ex.titulo === 'string' && ex.titulo.length > 0, `${onde}: titulo`);
  assert.ok(typeof ex.descricao === 'string' && ex.descricao.length > 0, `${onde}: descricao`);
  const temSom = ex.graus || ex.notas || ex.acordes;
  assert.ok(temSom, `${onde}: tem graus, notas ou acordes`);
  if (ex.graus) {
    assert.ok(Array.isArray(ex.graus) && ex.graus.length >= 1, `${onde}: graus é lista`);
    for (const g of ex.graus)
      assert.ok(Number.isInteger(g) && g >= 1 && g <= 7, `${onde}: grau ${g} entre 1 e 7`);
  }
  if (ex.keyId) {
    const ids = ex.menor ? T.MINOR_KEYS.map(k => k.id) : T.KEYS.map(k => k.id);
    assert.ok(ids.includes(ex.keyId), `${onde}: keyId ${ex.keyId} válido${ex.menor ? ' (menor)' : ''}`);
  }
  if (ex.notas) {
    assert.ok(Array.isArray(ex.notas) && ex.notas.length >= 1, `${onde}: notas é lista`);
    for (const n of ex.notas)
      assert.ok(Number.isInteger(n) && n >= 21 && n <= 108, `${onde}: nota MIDI ${n} entre 21 e 108`);
  }
  if (ex.acordes) {
    assert.ok(Array.isArray(ex.acordes) && ex.acordes.length >= 1, `${onde}: acordes é lista`);
    for (const acorde of ex.acordes) {
      assert.ok(Array.isArray(acorde) && acorde.length >= 2, `${onde}: acorde com 2+ notas`);
      for (const n of acorde)
        assert.ok(Number.isInteger(n) && n >= 21 && n <= 108, `${onde}: nota de acorde ${n} entre 21 e 108`);
    }
  }
  if (ex.bpm != null) assert.ok(ex.bpm >= 30 && ex.bpm <= 240, `${onde}: bpm plausível`);
  if (ex.beats != null) assert.ok(ex.beats >= 1 && ex.beats <= 8, `${onde}: beats plausível`);
}

test('pelo menos 24 artigos, ids únicos, campos completos', () => {
  assert.ok(ARTIGOS.length >= 24, `24+ artigos (tem ${ARTIGOS.length})`);
  const ids = new Set();
  for (const a of ARTIGOS) {
    assert.ok(a.id && !ids.has(a.id), `id único: ${a.id}`);
    ids.add(a.id);
    assert.ok(typeof a.titulo === 'string' && a.titulo.length > 3, `${a.id}: titulo`);
    assert.ok(TEMAS_OK.has(a.tema), `${a.id}: tema "${a.tema}" está em TEMAS_JORNAL`);
    assert.ok(typeof a.resumo === 'string' && a.resumo.length > 10, `${a.id}: resumo`);
    assert.ok(Array.isArray(a.corpo) && a.corpo.length >= 3 && a.corpo.length <= 5,
      `${a.id}: corpo com 3-5 parágrafos (tem ${a.corpo?.length})`);
    for (const p of a.corpo)
      assert.ok(typeof p === 'string' && p.length > 40, `${a.id}: parágrafo substancial`);
    if (a.treinar) {
      assert.ok(TREINAR_OK.has(a.treinar.type), `${a.id}: treinar.type "${a.treinar.type}" válido`);
      assert.ok(typeof a.treinar.label === 'string' && a.treinar.label.length > 0, `${a.id}: treinar.label`);
    }
  }
});

test('temas obrigatórios presentes', () => {
  const ids = new Set(ARTIGOS.map(a => a.id));
  for (const id of ['harmonia-negativa', 'serie-harmonica', 'por-que-o-v-resolve',
    'tritono', 'temperamento-igual', 'circulo-de-quintas', 'modos-gregos',
    'cadencia-de-engano', 'emprestimo-modal', 'sistema-nashville', 'subida-meio-tom',
    'ouvido-absoluto-relativo', 'menor-triste', 'baixo-e-inversao', 'blue-note',
    'swing', 'seis-por-oito', 'capotraste', 'voz-e-tessitura', 'pedal-point',
    'ostinato', 'pergunta-resposta', 'timbre-harmonicos', 'a440', 'refrao-que-gruda'])
    assert.ok(ids.has(id), `artigo obrigatório: ${id}`);
});

test('TEMAS_JORNAL tem label pra cada tema usado', () => {
  for (const t of TEMAS_JORNAL)
    assert.ok(t.id && typeof t.label === 'string' && t.label.length > 0, `tema ${t.id} com label`);
  const usados = new Set(ARTIGOS.map(a => a.tema));
  for (const tema of usados) assert.ok(TEMAS_OK.has(tema), `tema usado ${tema} listado`);
});

test('demo e demoAB estruturalmente válidos', () => {
  let comDemo = 0;
  for (const a of ARTIGOS) {
    if (a.demo) { validaExemplo(a.demo, `${a.id}.demo`); comDemo++; }
    if (a.demoAB) {
      assert.ok(a.demoAB.rotuloA && a.demoAB.rotuloB, `${a.id}: demoAB com rótulos`);
      validaExemplo(a.demoAB.a, `${a.id}.demoAB.a`);
      validaExemplo(a.demoAB.b, `${a.id}.demoAB.b`);
      comDemo++;
    }
  }
  assert.ok(comDemo >= 20, `quase todo artigo tem demo (tem ${comDemo})`);
});

test('harmonia negativa: o espelho confere com a fórmula', () => {
  const art = ARTIGOS.find(a => a.id === 'harmonia-negativa');
  assert.ok(art?.demoAB, 'artigo tem demoAB');
  const { a, b } = art.demoAB;
  assert.equal(a.acordes.length, 4, 'progressão de 4 acordes');
  assert.equal(b.acordes.length, 4, 'espelho de 4 acordes');
  // A é I–V–vi–IV em Dó: classes de altura C, G, Am, F
  const pcs = acorde => [...new Set(acorde.map(n => ((n % 12) + 12) % 12))].sort((x, y) => x - y);
  assert.deepEqual(a.acordes.map(pcs), [[0, 4, 7], [2, 7, 11], [0, 4, 9], [0, 5, 9]],
    'A = C, G, Am, F');
  // Eixo no ponto médio entre tônica (Dó=0) e dominante (Sol=7): pc' = (7 − pc) mod 12;
  // em altura, eixo entre Mi♭4 (63) e Mi4 (64): m' = 127 − m.
  for (let i = 0; i < 4; i++) {
    const esperado = a.acordes[i].map(m => 127 - m).sort((x, y) => x - y);
    assert.deepEqual([...b.acordes[i]].sort((x, y) => x - y), esperado,
      `acorde ${i + 1} do espelho = 127 − m de cada nota`);
    const pcsEspelho = a.acordes[i].map(m => ((7 - (m % 12)) % 12 + 12) % 12).sort((x, y) => x - y);
    assert.deepEqual(pcs(b.acordes[i]), pcsEspelho, `acorde ${i + 1}: pc' = (7 − pc) mod 12`);
  }
  // Resultado nomeado: Cm – Fm – E♭ – Gm
  assert.deepEqual(b.acordes.map(pcs), [[0, 3, 7], [0, 5, 8], [3, 7, 10], [2, 7, 10]],
    'espelho = Cm, Fm, E♭, Gm');
  // Tônica e dominante trocam de lugar no espelho
  assert.equal(((7 - 0) % 12 + 12) % 12, 7, 'Dó espelha pra Sol');
  assert.equal(((7 - 7) % 12 + 12) % 12, 0, 'Sol espelha pra Dó');
});

test('artigoDoDia é determinístico e varia entre datas', () => {
  assert.equal(artigoDoDia('2026-12-26'), artigoDoDia('2026-12-26'), 'mesma data, mesmo artigo');
  assert.ok(ARTIGOS.includes(artigoDoDia('2026-12-26')), 'retorna um artigo da lista');
  const vistos = new Set();
  for (let d = 1; d <= 28; d++)
    vistos.add(artigoDoDia(`2026-12-${String(d).padStart(2, '0')}`).id);
  for (let d = 1; d <= 28; d++)
    vistos.add(artigoDoDia(`2027-01-${String(d).padStart(2, '0')}`).id);
  assert.ok(vistos.size >= 10, `varia entre datas (${vistos.size} artigos em 56 dias)`);
  assert.ok(ARTIGOS.includes(artigoDoDia()), 'sem argumento também retorna artigo');
});

test('buscarArtigos: sem acento, por tema e combinando', () => {
  assert.ok(buscarArtigos('tritono').some(a => a.id === 'tritono'), '"tritono" acha "trítono"');
  assert.ok(buscarArtigos('HARMONIA NEGATIVA').some(a => a.id === 'harmonia-negativa'),
    'maiúsculas e várias palavras');
  assert.ok(buscarArtigos('capotraste').some(a => a.id === 'capotraste'), 'busca no título');
  assert.ok(buscarArtigos('congregacao').length >= 1, '"congregacao" acha "congregação" no corpo');
  assert.equal(buscarArtigos('xyzzy-inexistente').length, 0, 'termo inexistente = vazio');
  assert.equal(buscarArtigos('').length, ARTIGOS.length, 'termo vazio = todos');
  assert.equal(buscarArtigos('', 'todos').length, ARTIGOS.length, 'tema "todos" = todos');
  const ritmo = buscarArtigos('', 'ritmo');
  assert.ok(ritmo.length >= 1 && ritmo.every(a => a.tema === 'ritmo'), 'filtro só por tema');
  const combo = buscarArtigos('louvor', 'igreja');
  assert.ok(combo.length >= 1 && combo.every(a => a.tema === 'igreja'), 'termo + tema combinam');
  assert.equal(buscarArtigos('tritono', 'ritmo').length, 0, 'termo fora do tema = vazio');
});
