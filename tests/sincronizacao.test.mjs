// Testes da sincronização por código/arquivo (sem nuvem) —
// rodar: node --test tests/sincronizacao.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CHAVES_PROGRESSO, montarPacote, pacoteParaCodigo, codigoParaPacote, resumoPacote }
  from '../js/sincronizacao.js';

const dados = {
  'harmonic-v1': JSON.stringify({ settings: { instrument: 'piano-real' }, sessions: [{}, {}], aulas: { a1: { done: true }, a2: { done: false } } }),
  'harmonic-jornal': JSON.stringify({ lidos: ['a', 'b'] }),
  'harmonic-videoaulas': JSON.stringify({ 'longa-campo-menor': { concluida: true } }),
};

test('código faz roundtrip completo do progresso', () => {
  const pacote = montarPacote(dados, new Date('2026-12-26T12:00:00Z'));
  const codigo = pacoteParaCodigo(pacote);
  assert.match(codigo, /^HARMONIC1\./);
  const volta = codigoParaPacote(codigo);
  assert.deepEqual(volta.dados, pacote.dados);
  assert.equal(volta.exportadoEm, pacote.exportadoEm);
});

test('código adulterado é recusado pelo checksum', () => {
  const codigo = pacoteParaCodigo(montarPacote(dados));
  const adulterado = codigo.slice(0, -3) + (codigo.endsWith('aaa') ? 'bbb' : 'aaa');
  assert.equal(codigoParaPacote(adulterado), null);
  assert.equal(codigoParaPacote('HARMONIC1.lixo.1234'), null);
  assert.equal(codigoParaPacote(''), null);
});

test('arquivo JSON do pacote novo importa; backup antigo só com settings também', () => {
  const pacote = montarPacote(dados);
  assert.deepEqual(codigoParaPacote(JSON.stringify(pacote)).dados, pacote.dados);
  const antigo = codigoParaPacote(JSON.stringify({ settings: { volume: 0.5 } }));
  assert.ok(antigo.dados['harmonic-v1'].includes('volume'));
});

test('pacote sem harmonic-v1 é recusado', () => {
  const semPrincipal = montarPacote({ 'harmonic-jornal': '{}' });
  assert.equal(codigoParaPacote(pacoteParaCodigo(semPrincipal)), null);
});

test('resumo conta aulas concluídas e sessões pra confirmação', () => {
  const r = resumoPacote(montarPacote(dados, new Date('2026-12-26T12:00:00Z')));
  assert.equal(r.aulasConcluidas, 1);
  assert.equal(r.sessoes, 2);
  assert.ok(r.chaves.every(c => CHAVES_PROGRESSO.includes(c)));
});
