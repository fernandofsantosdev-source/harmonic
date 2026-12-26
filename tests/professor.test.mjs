// Testes do PROFESSOR (módulo puro) — node --test tests/professor.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as PR from '../js/professor.js';
import { CURSOS } from '../js/cursos.js';
import { MUSICAS } from '../js/musicas.js';

const blank = () => ({ seen: 0, correct: 0, msTotal: 0 });
const estadoBase = () => ({
  degrees: { 1: blank(), 2: blank(), 3: blank(), 4: blank(), 5: blank(), 6: blank(), 7: blank() },
  confusions: {}, course: {}, aulas: {}, musicas: {}, days: {}, sessions: [], profile: null,
});
const ctx = { cursos: CURSOS, musicas: MUSICAS, hoje: '2026-12-26' };

test('plano iniciante: acolhedor, aula N1 + escuta guiada, sem revisão/confusão', () => {
  const plano = PR.planoDoDia(estadoBase(), ctx);
  assert.equal(plano[0].tipo, 'aula');
  assert.equal(plano[0].rota.name, 'aula');
  assert.equal(plano[0].rota.params.cursoId, CURSOS[0].id);
  assert.equal(plano[0].rota.params.aulaId, CURSOS[0].modulos[0].aulas[0].id);
  assert.ok(plano.some(b => b.tipo === 'escuta-guiada'));
  assert.ok(!plano.some(b => b.tipo === 'revisao' || b.tipo === 'confusao'));
  const musica = plano.find(b => b.tipo === 'musica');
  assert.equal(musica.rota.name, 'musica-jogo');
  const m = MUSICAS.find(x => x.id === musica.rota.params.musicaId);
  assert.equal(m.dificuldade, 1);
  for (const b of plano) {
    assert.ok(b.titulo && b.desc && b.minutos > 0 && b.rota.name && b.rota.params);
  }
});

test('plano com confusão e revisão espaçada mistura os blocos na ordem', () => {
  const s = estadoBase();
  s.degrees[1] = { seen: 30, correct: 25, msTotal: 60000 };
  s.degrees[6] = { seen: 30, correct: 14, msTotal: 90000 }; // fraco
  s.degrees[4] = { seen: 20, correct: 16, msTotal: 40000 };
  s.degrees[5] = { seen: 20, correct: 17, msTotal: 40000 };
  s.confusions = { '1>6': 7, '4>5': 3 };
  s.course = { 6: { stage: 2, best: {}, mastered: false, lastSeen: '2026-12-20' } }; // parado 6 dias
  s.aulas = { [CURSOS[0].modulos[0].aulas[0].id]: { done: true, date: '2026-12-25' } };
  s.sessions = [{ date: '2026-12-25T20:00:00Z', type: 'recognition', seconds: 600, correct: 8, total: 10 }];

  const plano = PR.planoDoDia(s, ctx);
  assert.deepEqual(plano.map(b => b.tipo), ['revisao', 'confusao', 'aula', 'musica', 'adaptativo']);
  assert.equal(plano[0].rota.params.degree, 6);
  assert.match(plano[0].desc, /parado há 6 dias/);
  assert.deepEqual(
    { a: plano[1].rota.params.a, b: plano[1].rota.params.b, type: plano[1].rota.params.type },
    { a: 1, b: 6, type: 'confusion' });
  // próxima aula é a segunda do primeiro curso (primeira concluída)
  assert.equal(plano[2].rota.params.aulaId, CURSOS[0].modulos[0].aulas[1].id);
  // determinístico: mesmo estado+ctx, mesmo plano
  assert.deepEqual(PR.planoDoDia(s, ctx), plano);
});

test('plano sem catálogo no ctx não quebra (só blocos sem catálogo)', () => {
  const plano = PR.planoDoDia(estadoBase(), { hoje: '2026-12-26' });
  assert.ok(plano.length >= 2);
  assert.ok(!plano.some(b => b.tipo === 'aula' || b.tipo === 'musica'));
});

test('explicação alternativa: null no 1º erro, específica do par no 2º+', () => {
  assert.equal(PR.explicacaoAlternativa(1, 6, 1), null);
  const ex = PR.explicacaoAlternativa(1, 6, 2);
  assert.equal(ex.parClassico, true);
  assert.equal(ex.angulo, 'baixo');
  assert.match(ex.texto, /podia acabar aqui/);
  assert.deepEqual({ a: ex.comparacao.a, b: ex.comparacao.b }, { a: 1, b: 6 });
  // ângulo muda com a sequência
  assert.equal(PR.explicacaoAlternativa(1, 6, 3).angulo, 'nota-comum');
  assert.match(PR.explicacaoAlternativa(1, 6, 3).texto, /dividem/);
  assert.equal(PR.explicacaoAlternativa(4, 5, 5).angulo, 'comparacao-ab');
  assert.match(PR.explicacaoAlternativa(4, 5, 2).texto, /amém/);
  // par não clássico: genérica inteligente, sem fingir dica específica
  const gen = PR.explicacaoAlternativa(2, 7, 2);
  assert.equal(gen.parClassico, false);
  assert.match(gen.texto, /função/);
});

test('nível 1..5 sobe com amostra+acerto e segura com acerto baixo', () => {
  assert.equal(PR.nivelDificuldade(estadoBase()).nivel, 1);
  assert.equal(PR.nivelDificuldade(estadoBase()).taxa, null);

  const forte = estadoBase();
  for (const n of [1, 2, 3, 4, 5, 6, 7]) forte.degrees[n] = { seen: 80, correct: 74, msTotal: 0 };
  const nv = PR.nivelDificuldade(forte);
  assert.equal(nv.nivel, 5);
  assert.ok(nv.justificativa.length > 10);
  assert.equal(nv.amostras, 560);

  const fraco = estadoBase();
  for (const n of [1, 2, 3, 4, 5, 6, 7]) fraco.degrees[n] = { seen: 80, correct: 24, msTotal: 0 };
  assert.ok(PR.nivelDificuldade(fraco).nivel <= 2);

  const medio = estadoBase();
  for (const n of [1, 4, 5, 6]) medio.degrees[n] = { seen: 15, correct: 11, msTotal: 0 };
  assert.equal(PR.nivelDificuldade(medio).nivel, 3);
});

test('parâmetros de exercício são progressivos de verdade', () => {
  const p1 = PR.parametrosExercicio(1), p3 = PR.parametrosExercicio(3), p5 = PR.parametrosExercicio(5);
  assert.deepEqual(p1.grausPool, [1, 4, 5]);
  assert.equal(p1.setima, false);
  assert.equal(p3.setima, true);
  assert.equal(p3.grausPool.length, 7);
  assert.equal(p5.inversoes, true);
  assert.ok(p5.tonalidades.length > p3.tonalidades.length);
  assert.ok(p5.bpm > p3.bpm && p3.bpm > p1.bpm);
  // aceita o objeto de nivelDificuldade e clamp fora da faixa
  assert.equal(PR.parametrosExercicio({ nivel: 4 }).nivel, 4);
  assert.equal(PR.parametrosExercicio(99).nivel, 5);
  assert.equal(PR.parametrosExercicio(0).nivel, 1);
});

test('evolução sem log: fonte atual, sem histórico inventado', () => {
  const s = estadoBase();
  s.degrees[1] = { seen: 10, correct: 8, msTotal: 20000 };
  s.sessions = [{ date: '2026-12-25T20:00:00Z', type: 'recognition', seconds: 300, correct: 8, total: 10 }];
  const ev = PR.evolucaoPorGrau(s);
  assert.equal(ev.fonte, 'atual');
  assert.equal(ev.graus[1].taxa, 0.8);
  assert.equal(ev.graus[1].tempoMedioMs, 2000);
  assert.deepEqual(ev.graus[1].serie, []);
  assert.equal(ev.graus[7].taxa, null); // sem amostras, sem inventar
});

test('evolução com log datado: fonte histórico, série acumulada por dia', () => {
  const s = estadoBase();
  s.degrees[6] = { seen: 4, correct: 3, msTotal: 0 };
  s.respostas = [
    { date: '2026-12-20T10:00:00Z', degree: 6, correct: false },
    { date: '2026-12-20T11:00:00Z', degree: 6, correct: true },
    { date: '2026-12-22T10:00:00Z', degree: 6, correct: true },
    { date: '2026-12-22T10:05:00Z', degree: 6, correct: true },
    { date: '2026-12-22T10:06:00Z', degree: 1, correct: true },
  ];
  const ev = PR.evolucaoPorGrau(s);
  assert.equal(ev.fonte, 'historico');
  assert.deepEqual(ev.graus[6].serie, [
    { data: '2026-12-20', seen: 2, correct: 1, taxa: 0.5 },
    { data: '2026-12-22', seen: 4, correct: 3, taxa: 0.75 },
  ]);
  assert.equal(ev.graus[3].serie.length, 0);
});
