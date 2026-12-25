// Testes do motor de teoria — rodar: node tests/theory.test.mjs
import * as T from '../js/theory.js';
let fail = 0;
const eq = (got, want, msg) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) { fail++; console.log(`✗ ${msg}: esperado ${JSON.stringify(want)}, veio ${JSON.stringify(got)}`); }
  else console.log(`✓ ${msg}`);
};
const C = T.keyById('C'), G = T.keyById('G'), Bb = T.keyById('Bb');

// graus em Dó maior: C Dm Em F G Am Bdim
eq([1,2,3,4,5,6,7].map(d => T.chordName(C, d)), ['C','Dm','Em','F','G','Am','B°'], 'campo de Dó maior');
eq([1,2,3,4,5,6,7].map(d => T.chordName(G, d)), ['G','Am','Bm','C','D','Em','F#°'], 'campo de Sol maior');
eq(T.chordName(Bb, 4), 'D#', 'IV de Si♭ (Mi♭ enarmônico)');
// notas do acorde
eq(T.chordFor(C, 1).notes, [60, 64, 67], 'I em Dó = Dó-Mi-Sol');
eq(T.chordFor(C, 5, { seventh: true }).notes, [67, 71, 74, 77], 'V7 em Dó = Sol-Si-Ré-Fá');
eq(T.chordFor(C, 7).notes, [71, 74, 77], 'vii° em Dó = Si-Ré-Fá');
eq(T.chordFor(C, 1, { inversion: 1 }).notes, [64, 67, 72], '1ª inversão do I');
eq(T.chordFor(C, 1).bass, 48, 'baixo do I uma oitava abaixo');
// funções
eq([1,2,3,4,5,6,7].map(d => T.degreeInfo(d).fn), ['T','S','T','S','D','T','D'], 'funções T/S/D');
// sétimas diatônicas
eq([1,2,3,4,5,6,7].map(d => T.degreeQuality(d, true)),
   ['maj7','m7','m7','maj7','dom7','m7','m7b5'], 'qualidades com sétima');
// antecipação cobre todos os graus e V aceita I e vi
eq(Object.keys(T.ANTICIPATION).length, 7, 'antecipação cobre 7 graus');
eq(T.ANTICIPATION[5].map(x => x.d), [1, 6], 'depois do V: I ou vi (enganosa)');
// progressões só usam graus válidos
eq(T.PROGRESSIONS.every(p => p.degrees.every(d => d >= 1 && d <= 7)), true, 'progressões válidas');
// frequência
eq(Math.round(T.midiFreq(69)), 440, 'Lá 440');
eq(Math.round(T.midiFreq(60)), 262, 'Dó central ~262Hz');

console.log(fail ? `\n${fail} FALHA(S)` : '\nTodos os testes passaram.');
process.exit(fail ? 1 : 0);
