// Testes da biblioteca de músicas — rodar: node tests/musicas.test.mjs
import * as MU from '../js/musicas.js';
import * as T from '../js/theory.js';
let fail = 0;
const ok = (cond, msg) => { if (!cond) { fail++; console.log(`✗ ${msg}`); } else console.log(`✓ ${msg}`); };

ok(MU.MUSICAS.length >= 200, `pelo menos 200 músicas (${MU.MUSICAS.length})`);
const ids = new Set();
for (const estilo of MU.ESTILOS_MUSICAS) {
  const lista = MU.musicasPorEstilo(estilo);
  ok(lista.length >= 10, `${estilo}: ${lista.length} músicas`);
}
for (const m of MU.MUSICAS) {
  if (ids.has(m.id)) ok(false, `id duplicado: ${m.id}`);
  ids.add(m.id);
  const keyOk = m.menor ? T.MINOR_KEYS.some(k => k.id === m.tonalidade)
                        : T.KEYS.some(k => k.id === m.tonalidade);
  if (!keyOk) ok(false, `${m.id}: tonalidade inválida ${m.tonalidade}`);
  if (!m.graus.every(g => g >= 1 && g <= 7)) ok(false, `${m.id}: grau fora de 1-7`);
  if (![1, 2, 3].includes(m.dificuldade)) ok(false, `${m.id}: dificuldade inválida`);
  if (!['piano','guitar','organ','strings','pad','band'].includes(m.instrumento))
    ok(false, `${m.id}: instrumento inválido`);
}
ok(ids.size === MU.MUSICAS.length, 'ids únicos');
ok(MU.musicaById('inexistente') === null, 'musicaById inexistente retorna null');
console.log(fail ? `\n${fail} falha(s)` : '\nTodos os testes passaram.');
process.exit(fail ? 1 : 0);
