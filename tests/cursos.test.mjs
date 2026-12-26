// Testes dos cursos didáticos — rodar: node tests/cursos.test.mjs
import * as CU from '../js/cursos.js';
import * as T from '../js/theory.js';
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log(`✗ ${msg}`); } else console.log(`✓ ${msg}`); };

const EXERCICIOS = new Set(['compare','function','recognition','anticipation','application',
  'interval','bass','cadence','secundarias','metrica','leitura','inversoes','tensoes',
  'modulacao','melodia','afinacao','bpm','eq','menor','absoluto','acordes','escalas',
  'ritmo','dictation','sing','custom','degree-focus','confusion','path']);

ok(CU.CURSOS.length >= 6, `pelo menos 6 cursos (${CU.CURSOS.length})`);
const ids = new Set();
for (const c of CU.CURSOS) {
  const aulas = CU.aulasDoCurso(c);
  ok(aulas.length >= 4 && aulas.length <= 8, `${c.id}: 4-8 aulas (${aulas.length})`);
  ok(c.modulos.length >= 1 && c.titulo && c.descricao, `${c.id}: título, descrição e módulos`);
  for (const a of aulas) {
    ok(!ids.has(a.id), `id único: ${a.id}`); ids.add(a.id);
    ok(a.titulo && a.objetivo && a.texto.length >= 3 && a.atencao && a.resumo,
      `${a.id}: objetivo, texto, atenção e resumo`);
    ok(a.exemplos.length >= 1, `${a.id}: pelo menos 1 exemplo sonoro`);
    for (const ex of a.exemplos) {
      if (ex.graus) ok(ex.graus.every(g => g >= 1 && g <= 7), `${a.id}: graus válidos em "${ex.titulo}"`);
      if (ex.menor) ok(T.MINOR_KEYS.some(k => k.id === ex.keyId), `${a.id}: tonalidade menor válida`);
      else if (ex.keyId) ok(T.KEYS.some(k => k.id === ex.keyId), `${a.id}: tonalidade maior válida`);
      if (ex.notas) ok(ex.notas.every(n => n >= 24 && n <= 96), `${a.id}: notas MIDI válidas`);
      if (ex.acordes) ok(ex.acordes.every(ns => ns.length >= 3), `${a.id}: acordes com 3+ notas`);
    }
    if (a.exercicio) ok(EXERCICIOS.has(a.exercicio.type),
      `${a.id}: exercício existente (${a.exercicio.type})`);
    const loc = CU.localizarAula(c.id, a.id);
    ok(loc && loc.aula === a, `${a.id}: localizarAula encontra`);
  }
}
console.log(fail ? `\n${fail} falha(s)` : '\nTodos os testes passaram.');
process.exit(fail ? 1 : 0);
