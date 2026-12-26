// Testes da Escola Completa — rodar: node --test tests/escola.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/escola.js';

// --- 1. Ditado -------------------------------------------------------------

test('ditado: tamanho, pool e bpm por nível', () => {
  const esperado = { 1: [4, [1, 3, 5], 72], 2: [5, [1, 2, 3, 5, 6], 80],
    3: [6, [1, 2, 3, 4, 5, 6], 88], 4: [7, [1, 2, 3, 4, 5, 6, 7], 96],
    5: [8, [1, 2, 3, 4, 5, 6, 7], 104] };
  for (let nivel = 1; nivel <= 5; nivel++) {
    const d = E.gerarDitado({ nivel, rng: E.criarRng(42 + nivel) });
    const [tam, pool, bpm] = esperado[nivel];
    assert.equal(d.graus.length, tam);
    assert.deepEqual(d.pool, pool);
    assert.equal(d.bpm, bpm);
    assert.ok(d.graus.every(g => pool.includes(g)), `graus fora do pool: ${d.graus}`);
  }
  // nível fora da faixa é limitado, não quebra
  assert.equal(E.gerarDitado({ nivel: 99, rng: E.criarRng(1) }).nivel, 5);
  assert.equal(E.gerarDitado({ nivel: 0, rng: E.criarRng(1) }).nivel, 1);
});

test('ditado: rng semeado é determinístico e saltos respeitam o nível', () => {
  const a = E.gerarDitado({ nivel: 4, rng: E.criarRng(7) });
  const b = E.gerarDitado({ nivel: 4, rng: E.criarRng(7) });
  assert.deepEqual(a.graus, b.graus);
  const saltoMax = { 1: 2, 2: 3, 3: 3, 4: 4, 5: 6 };
  for (let nivel = 1; nivel <= 5; nivel++) {
    for (let seed = 1; seed <= 60; seed++) {
      const { graus } = E.gerarDitado({ nivel, rng: E.criarRng(seed * 31 + nivel) });
      for (let i = 1; i < graus.length; i++) {
        assert.ok(Math.abs(graus[i] - graus[i - 1]) <= saltoMax[nivel],
          `salto grande demais nível ${nivel}: ${graus}`);
      }
    }
  }
});

test('ditado: pousa em 1 ou 5 na maioria das frases', () => {
  let pousos = 0, total = 0;
  for (let nivel = 1; nivel <= 5; nivel++) {
    for (let seed = 1; seed <= 80; seed++) {
      const { graus } = E.gerarDitado({ nivel, rng: E.criarRng(seed * 17 + nivel) });
      total++;
      if ([1, 5].includes(graus[graus.length - 1])) pousos++;
    }
  }
  assert.ok(pousos / total > 0.7, `pousos ${pousos}/${total}`);
});

test('corrigirDitado: placar, posição e feedback', () => {
  const perfeito = E.corrigirDitado([1, 3, 5, 1], [1, 3, 5, 1]);
  assert.deepEqual(perfeito.porPosicao, [true, true, true, true]);
  assert.equal(perfeito.acertos, 4);
  assert.equal(perfeito.pct, 100);
  assert.match(perfeito.feedback, /inteira certa/);

  const parcial = E.corrigirDitado({ graus: [1, 3, 5, 1] }, [1, 2, 5]);
  assert.deepEqual(parcial.porPosicao, [true, false, true, false]);
  assert.equal(parcial.acertos, 2);
  assert.equal(parcial.total, 4);
  assert.equal(parcial.pct, 50);
  assert.ok(parcial.feedback.length > 10);

  const sobrando = E.corrigirDitado([1, 5], [1, 5, 3]);
  assert.equal(sobrando.acertos, 2);
  assert.match(sobrando.feedback, /a mais/);
});

test('trecho: recorta com clamp, base 0 e fim exclusivo', () => {
  assert.deepEqual(E.trecho([1, 3, 5, 1], 0, 2), [1, 3]);
  assert.deepEqual(E.trecho([1, 3, 5, 1], 2), [5, 1]);
  assert.deepEqual(E.trecho({ graus: [1, 3, 5] }, -5, 99), [1, 3, 5]);
  assert.deepEqual(E.trecho([1, 3, 5], 2, 1), []);
});

// --- 2. Ritmo --------------------------------------------------------------

test('ritmo: compasso, subdivisão e tempos dentro do compasso', () => {
  for (let nivel = 1; nivel <= 5; nivel++) {
    for (let seed = 1; seed <= 40; seed++) {
      const p = E.gerarPadraoRitmo({ nivel, rng: E.criarRng(seed * 13 + nivel) });
      assert.ok(['4/4', '3/4', '6/8'].includes(p.compasso));
      assert.ok([2, 3, 4].includes(p.subdivisao));
      assert.equal(p.duracaoBeats, { '4/4': 4, '3/4': 3, '6/8': 2 }[p.compasso]);
      if (p.compasso === '6/8') assert.equal(p.subdivisao, 3);
      assert.equal(p.tempos[0], 0, 'primeira batida é a âncora');
      assert.ok(p.tempos.length >= 3);
      assert.deepEqual(p.tempos, [...p.tempos].sort((x, y) => x - y));
      for (const t of p.tempos) {
        assert.ok(t >= 0 && t < p.duracaoBeats);
        // tempo cai na grade da subdivisão
        assert.ok(Math.abs(t * p.subdivisao - Math.round(t * p.subdivisao)) < 1e-4, `fora da grade: ${t}`);
      }
    }
  }
  // nível 1 é sempre 4/4 com colcheias
  const p1 = E.gerarPadraoRitmo({ nivel: 1, rng: E.criarRng(3) });
  assert.equal(p1.compasso, '4/4');
  assert.equal(p1.subdivisao, 2);
  // determinístico com seed
  assert.deepEqual(
    E.gerarPadraoRitmo({ nivel: 5, rng: E.criarRng(9) }).tempos,
    E.gerarPadraoRitmo({ nivel: 5, rng: E.criarRng(9) }).tempos);
});

test('corrigirRitmo: alinha pelo primeiro toque e mede o erro', () => {
  // bpm 60 = 1000 ms por beat; padrão começa "aos 5000 ms" p/ o aluno
  const r = E.corrigirRitmo([0, 1, 2, 3], [5000, 6050, 6950, 8000], 60, 120);
  assert.deepEqual(r.porBatida.map(b => b.erroMs), [0, 50, -50, 0]);
  assert.deepEqual(r.porBatida.map(b => b.ok), [true, true, true, true]);
  assert.equal(r.acertos, 4);
  assert.equal(r.total, 4);

  // fora da tolerância reprova; tendência de atraso aparece no feedback
  const atrasado = E.corrigirRitmo([0, 1, 2], [0, 1300, 2300], 60, 120);
  assert.deepEqual(atrasado.porBatida.map(b => b.ok), [true, false, false]);
  assert.match(atrasado.feedback, /atrasar/);
});

test('corrigirRitmo: offset dado faz falta no início contar erro', () => {
  // sem a primeira batida, mas com offset conhecido: não desloca o resto
  const r = E.corrigirRitmo([0, 1, 2], [1000, 2000], 60, 120, { offsetMs: 0 });
  assert.deepEqual(r.porBatida.map(b => b.ok), [false, true, true]);
  assert.equal(r.porBatida[0].toqueMs, null);
  assert.equal(r.porBatida[0].erroMs, null);

  const semToque = E.corrigirRitmo([0, 1], [], 60);
  assert.equal(semToque.acertos, 0);
  assert.match(semToque.feedback, /Nenhum toque/);

  // aceita o objeto do gerador (tempos + bpm)
  const padrao = { tempos: [0, 0.5, 1], bpm: 120 };
  const ok = E.corrigirRitmo(padrao, [0, 250, 500], undefined, 100);
  assert.equal(ok.acertos, 3);
});

test('figurasPadrao: nomes pt-BR pela duração', () => {
  assert.deepEqual(
    E.figurasPadrao({ tempos: [0, 1, 2, 3], duracaoBeats: 4, compasso: '4/4' }),
    ['semínima', 'semínima', 'semínima', 'semínima']);
  assert.deepEqual(
    E.figurasPadrao({ tempos: [0, 0.5, 1, 2], duracaoBeats: 4, compasso: '4/4' }),
    ['colcheia', 'colcheia', 'semínima', 'mínima']);
  assert.deepEqual(
    E.figurasPadrao({ tempos: [0, 0.25, 0.5, 0.75], duracaoBeats: 1, compasso: '4/4' }),
    ['semicolcheia', 'semicolcheia', 'semicolcheia', 'semicolcheia']);
  // 6/8: beat = semínima pontuada; terço de beat = colcheia
  assert.deepEqual(
    E.figurasPadrao({ tempos: [0, 1], duracaoBeats: 2, compasso: '6/8' }),
    ['semínima pontuada', 'semínima pontuada']);
  assert.deepEqual(
    E.figurasPadrao({ tempos: [0, 1 / 3, 2 / 3], duracaoBeats: 1, compasso: '6/8' }),
    ['colcheia', 'colcheia', 'colcheia']);
});

// --- 3. Transpositor de cifra ----------------------------------------------

test('parseAcorde: válidos e inválidos', () => {
  assert.deepEqual(E.parseAcorde('C'), { rootPc: 0, sufixo: '', baixoPc: null });
  assert.deepEqual(E.parseAcorde('Am'), { rootPc: 9, sufixo: 'm', baixoPc: null });
  assert.deepEqual(E.parseAcorde('G7'), { rootPc: 7, sufixo: '7', baixoPc: null });
  assert.deepEqual(E.parseAcorde('F#m7b5'), { rootPc: 6, sufixo: 'm7b5', baixoPc: null });
  assert.deepEqual(E.parseAcorde('Bb/D'), { rootPc: 10, sufixo: '', baixoPc: 2 });
  assert.deepEqual(E.parseAcorde('C/E'), { rootPc: 0, sufixo: '', baixoPc: 4 });
  assert.deepEqual(E.parseAcorde('Dsus4'), { rootPc: 2, sufixo: 'sus4', baixoPc: null });
  assert.deepEqual(E.parseAcorde('Eadd9'), { rootPc: 4, sufixo: 'add9', baixoPc: null });
  assert.deepEqual(E.parseAcorde('G/B'), { rootPc: 7, sufixo: '', baixoPc: 11 });
  assert.deepEqual(E.parseAcorde('C6/9'), { rootPc: 0, sufixo: '6/9', baixoPc: null });
  assert.deepEqual(E.parseAcorde('Cmaj7'), { rootPc: 0, sufixo: 'maj7', baixoPc: null });
  assert.deepEqual(E.parseAcorde('C7M'), { rootPc: 0, sufixo: '7M', baixoPc: null });
  // palavra comum não é acorde
  for (const palavra of ['Casa', 'Amor', 'Deus', 'Alegria', 'Fé', 'Graça', 'am', 'N.C.', '', 'H7', 'C/9', 'Cxyz']) {
    assert.equal(E.parseAcorde(palavra), null, palavra);
  }
});

test('nomeNota: sustenido, bemol e volta de oitava', () => {
  assert.equal(E.nomeNota(0), 'C');
  assert.equal(E.nomeNota(1), 'C#');
  assert.equal(E.nomeNota(1, true), 'Db');
  assert.equal(E.nomeNota(10, true), 'Bb');
  assert.equal(E.nomeNota(13), 'C#');
  assert.equal(E.nomeNota(-2, true), 'Bb');
});

test('transporCifra: acordes sobem, letra e layout ficam', () => {
  assert.equal(E.transporCifra('C  Am  F  G7', 2), 'D  Bm  G  A7');
  assert.equal(E.transporCifra('F#m7b5  B7  Em', 3), 'Am7b5  D7  Gm');
  assert.equal(E.transporCifra('C/E  Dsus4  Eadd9  G/B', 2), 'D/F#  Esus4  F#add9  A/C#');
  assert.equal(E.transporCifra('Bb/D  Eb', 2, { preferirBemol: true }), 'C/E  F');
  assert.equal(E.transporCifra('C  Am', 1, { preferirBemol: true }), 'Db  Bbm');
  assert.equal(E.transporCifra('C  Am', 1, { preferirBemol: false }), 'C#  A#m');
  // sem opção, quem tinha bemol mantém bemol; descendo prefere bemol
  assert.equal(E.transporCifra('Bb  F', 2), 'C  G');
  assert.equal(E.transporCifra('D  A', -2), 'C  G');
  // letra comum intacta, inclusive linhas misturadas
  const cifra = 'C              G\nCasa de Deus, Amor maior\nAm             F\nGraça e Fé pra cantar';
  assert.equal(E.transporCifra(cifra, 2),
    'D              A\nCasa de Deus, Amor maior\nBm             G\nGraça e Fé pra cantar');
  // pontuação colada e barras de compasso
  assert.equal(E.transporCifra('| C | Am, G |', 2), '| D | Bm, A |');
  // múltiplo de 12 não reescreve enarmonia
  assert.equal(E.transporCifra('Bb  F#m', 12), 'Bb  F#m');
  assert.equal(E.transporCifra('Bb  F#m', 0), 'Bb  F#m');
});

test('transporCifra: token isolado A-G é acorde (regra documentada)', () => {
  // 'A' artigo transpõe junto — preço conhecido da regra, documentado no módulo
  assert.equal(E.transporCifra('A casa', 2), 'B casa');
  // mas palavra grudada na letra, não
  assert.equal(E.transporCifra('Amor e Casa', 2), 'Amor e Casa');
});

// --- 4. Campo harmônico ----------------------------------------------------

test('campoHarmonico maior: Dó, Fá (com Bb) e funções', () => {
  const doMaior = E.campoHarmonico(0, 'maior');
  assert.deepEqual(doMaior.map(g => g.acorde),
    ['Cmaj7', 'Dm7', 'Em7', 'Fmaj7', 'G7', 'Am7', 'Bm7b5']);
  assert.deepEqual(doMaior.map(g => g.romano), ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'viiø']);
  assert.deepEqual(doMaior.map(g => g.funcao),
    ['Tônica', 'Subdominante', 'Tônica', 'Subdominante', 'Dominante', 'Tônica', 'Dominante']);
  assert.deepEqual(doMaior.map(g => g.grau), [1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(doMaior[0].notasPc, [0, 4, 7, 11]); // Cmaj7
  assert.deepEqual(doMaior[4].notasPc, [7, 11, 2, 5]); // G7
  // grafia diatônica: IV de Fá é Bb, não A#
  assert.deepEqual(E.campoHarmonico(5, 'maior').map(g => g.acorde),
    ['Fmaj7', 'Gm7', 'Am7', 'Bbmaj7', 'C7', 'Dm7', 'Em7b5']);
  // aceita nome da tônica
  assert.equal(E.campoHarmonico('D', 'maior')[4].acorde, 'A7');
});

test('campoHarmonico menor: V maior e vii° do harmônico', () => {
  const laMenor = E.campoHarmonico(9, 'menor');
  assert.deepEqual(laMenor.map(g => g.acorde),
    ['Am7', 'Bm7b5', 'Cmaj7', 'Dm7', 'E7', 'Fmaj7', 'G#dim7']);
  assert.deepEqual(laMenor.map(g => g.romano),
    ['i', 'iiø', '♭III', 'iv', 'V', '♭VI', 'vii°']);
  assert.equal(laMenor[4].funcao, 'Dominante');
  assert.deepEqual(laMenor[4].notasPc, [4, 8, 11, 2]); // E7: Mi Sol# Si Ré
  assert.equal(E.campoHarmonico(2, 'menor')[4].acorde, 'A7'); // V de Ré menor
  assert.equal(E.campoHarmonico(2, 'menor')[6].acorde, 'C#dim7');
});

// --- 5. Metrônomo ----------------------------------------------------------

test('bpmValido: clamp 30..240', () => {
  assert.equal(E.bpmValido(10), 30);
  assert.equal(E.bpmValido(300), 240);
  assert.equal(E.bpmValido(90.6), 91);
  assert.equal(E.bpmValido('abc'), 80);
});

test('temposMetronomo: agenda, acento e subdivisão', () => {
  const simples = E.temposMetronomo({ bpm: 60, compasso: '4/4', compassos: 2 });
  assert.deepEqual(simples.map(t => t.beat), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(simples.map(t => t.acento),
    [true, false, false, false, true, false, false, false]);
  assert.ok(simples.every(t => t.subdiv === false));
  assert.equal(simples[1].ms, 1000);
  assert.equal(simples[4].compasso, 1);

  const sub = E.temposMetronomo({ bpm: 120, compasso: '3/4', subdivisao: 2 });
  assert.equal(sub.length, 6);
  assert.deepEqual(sub.map(t => t.beat), [0, 0.5, 1, 1.5, 2, 2.5]);
  assert.deepEqual(sub.map(t => t.subdiv), [false, true, false, true, false, true]);
  assert.equal(sub[2].ms, 500);

  // 6/8: 2 tempos, subdivisão 3 = as 6 colcheias
  const seisOito = E.temposMetronomo({ bpm: 60, compasso: '6/8', subdivisao: 3 });
  assert.equal(seisOito.length, 6);
  assert.deepEqual(seisOito.filter(t => !t.subdiv).map(t => t.beat), [0, 1]);
});

// --- 6. Pauta SVG ----------------------------------------------------------

test('pautaSVG: 5 linhas, clave, notas e sustenido', () => {
  const svg = E.pautaSVG([60, 64, 67, 72], { clave: 'sol' }); // Dó Mi Sol Dó
  assert.match(svg, /^<svg /);
  assert.equal((svg.match(/class="linha-pauta"/g) || []).length, 5);
  assert.equal((svg.match(/class="nota"/g) || []).length, 4);
  assert.ok(svg.includes('𝄞'));
  assert.ok(!svg.includes('<script'));

  const comSustenido = E.pautaSVG([61, 66], { clave: 'sol' }); // Dó# Fá#
  assert.equal((comSustenido.match(/class="acidente"/g) || []).length, 2);
  assert.ok(comSustenido.includes('>#</text>'));

  const fa = E.pautaSVG([43, 47, 50], { clave: 'fa' }); // Sol2 Si2 Ré3
  assert.ok(fa.includes('𝄢'));
  assert.equal((fa.match(/class="nota"/g) || []).length, 3);
});

test('pautaSVG: nota mais aguda fica mais alta; suplementar e segurança', () => {
  const svg = E.pautaSVG([60, 72], { clave: 'sol' });
  const cys = [...svg.matchAll(/class="nota" cx="([\d.]+)" cy="([\d.]+)"/g)]
    .map(m => Number(m[2]));
  assert.ok(cys[1] < cys[0], 'Dó5 acima do Dó central na pauta');
  // Dó central em clave de sol pede linha suplementar
  assert.ok(svg.includes('linha-suplementar'));
  // clave inválida cai pra sol; entrada vazia desenha pauta limpa
  assert.ok(E.pautaSVG([], { clave: '"><script>' }).includes('𝄞'));
  assert.ok(!E.pautaSVG([], { clave: 'x' }).includes('<script'));
  assert.equal((E.pautaSVG([]).match(/class="nota"/g) || []).length, 0);
  // aceita objetos { midi }
  assert.equal((E.pautaSVG([{ midi: 69 }]).match(/class="nota"/g) || []).length, 1);
});

// --- 7. Trilha Escola Completa ---------------------------------------------

test('TRILHA_ESCOLA: 6 níveis misturando aula, exercício e ferramenta', () => {
  assert.equal(E.TRILHA_ESCOLA.length, 6);
  assert.deepEqual(E.TRILHA_ESCOLA.map(n => n.nivel), [1, 2, 3, 4, 5, 6]);
  const tiposExercicio = new Set(['compare', 'function', 'recognition', 'anticipation',
    'interval', 'bass', 'cadence', 'menor', 'ritmo', 'leitura',
    'ditado-completo', 'ritmo-leitura', 'mic', 'ferramentas']);
  const usados = new Set();
  for (const nivel of E.TRILHA_ESCOLA) {
    assert.ok(nivel.titulo && nivel.desc, `nível ${nivel.nivel} sem título/desc`);
    assert.ok(nivel.etapas.length >= 5);
    const tipos = new Set(nivel.etapas.map(e => e.tipo));
    assert.ok(tipos.has('aula') && tipos.has('exercicio') && tipos.has('ferramenta'),
      `nível ${nivel.nivel} não mistura os três tipos`);
    for (const etapa of nivel.etapas) {
      assert.ok(etapa.label, 'etapa sem label');
      if (etapa.tipo === 'exercicio') {
        assert.ok(tiposExercicio.has(etapa.ref), `ref de exercício desconhecida: ${etapa.ref}`);
        usados.add(etapa.ref);
      }
      if (etapa.tipo === 'aula') {
        assert.match(etapa.ref, /^(fund|leitura|harmonia|cifras)-[a-z-]+$/);
      }
      if (etapa.tipo === 'ferramenta') assert.equal(etapa.ref, 'ferramentas');
    }
  }
  // a trilha usa (quase) todo o repertório de exercícios
  for (const ref of ['compare', 'function', 'recognition', 'anticipation', 'interval',
    'bass', 'cadence', 'menor', 'ritmo', 'leitura', 'ditado-completo',
    'ritmo-leitura', 'mic']) {
    assert.ok(usados.has(ref), `exercício fora da trilha: ${ref}`);
  }
  assert.ok(E.AULAS_ESCOLA_IDS.includes('fund-casa'));
  assert.equal(new Set(E.AULAS_ESCOLA_IDS).size, E.AULAS_ESCOLA_IDS.length);
});
