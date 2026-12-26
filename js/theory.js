// HARMONIC — motor de teoria musical (puro, testável, sem DOM/áudio)
// Convenção: notas em MIDI (60 = Dó central). Graus 1..7 no campo maior.

export const NOTE_NAMES = ['Dó','Dó#','Ré','Ré#','Mi','Fá','Fá#','Sol','Sol#','Lá','Lá#','Si'];
export const NOTE_SHORT = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];

// Tonalidades maiores: tônica em MIDI (oitava confortável p/ piano) e nome
export const KEYS = [
  { id:'C',  name:'Dó maior',    tonic:60 },
  { id:'G',  name:'Sol maior',   tonic:55 },
  { id:'D',  name:'Ré maior',    tonic:62 },
  { id:'A',  name:'Lá maior',    tonic:57 },
  { id:'E',  name:'Mi maior',    tonic:64 },
  { id:'F',  name:'Fá maior',    tonic:53 },
  { id:'Bb', name:'Si♭ maior',   tonic:58 },
  { id:'Eb', name:'Mi♭ maior',   tonic:63 },
  { id:'Ab', name:'Lá♭ maior',   tonic:56 },
  { id:'B',  name:'Si maior',    tonic:59 },
  { id:'F#', name:'Fá# maior',   tonic:54 },
  { id:'Db', name:'Ré♭ maior',   tonic:61 },
];
export const keyById = id => KEYS.find(k => k.id === id) || KEYS[0];

const SCALE = [0, 2, 4, 5, 7, 9, 11]; // semitons dos graus no maior

export const DEGREES = [
  { n:1, roman:'I',   quality:'maj', fn:'T', name:'Tônica',
    feel:'Repouso. É a casa: a música pode parar aqui sem pedir continuação.',
    behavior:'Ponto de partida e de chegada. Depois de tensão, voltar ao I é a resolução mais forte do campo maior.',
    relation:'É a própria referência — todos os outros graus são ouvidos em relação a ele.' },
  { n:2, roman:'ii',  quality:'min', fn:'S', name:'Supertônica',
    feel:'Movimento suave, sensação de "indo para algum lugar" sem urgência.',
    behavior:'Prepara o V (ii–V–I é a cadência mais usada do jazz e do louvor). Raramente é ponto final.',
    relation:'Um tom acima da tônica. Compartilha duas notas com o IV, por isso soa como família subdominante.' },
  { n:3, roman:'iii',  quality:'min', fn:'T', name:'Mediante',
    feel:'Repouso com sombra: estável, mas melancólico em comparação ao I.',
    behavior:'Substitui o I em passagens suaves e costuma caminhar para o vi ou para o IV.',
    relation:'Compartilha duas notas com o I (Mi e Sol em Dó maior), por isso herda parte do repouso.' },
  { n:4, roman:'IV',  quality:'maj', fn:'S', name:'Subdominante',
    feel:'Abertura e respiro. Afasta da casa sem criar urgência — sensação de "céu aberto".',
    behavior:'Prepara o V ou volta ao I (IV–I é a cadência plagal, o "amém" dos hinos).',
    relation:'Quarta justa acima da tônica. É o grau que mais aparece em louvor depois do I e do V.' },
  { n:5, roman:'V',   quality:'maj', fn:'D', name:'Dominante',
    feel:'Tensão e expectativa. O ouvido pede resolução — ficar parado no V incomoda.',
    behavior:'Puxa para o I com força por causa da sensível (a nota meio tom abaixo da tônica). V–I é a cadência perfeita.',
    relation:'Quinta justa acima da tônica. Com sétima (V7), a tensão aumenta ainda mais.' },
  { n:6, roman:'vi',  quality:'min', fn:'T', name:'Submediante',
    feel:'Repouso emotivo. É a relativa menor: mesma família do I, com coração apertado.',
    behavior:'Recebe a resolução enganosa (V–vi) e abre o ciclo mais famoso do pop e do louvor: vi–IV–I–V.',
    relation:'Compartilha duas notas com o I. Em Dó maior é Lá menor — a tônica do campo menor relativo.' },
  { n:7, roman:'vii°', quality:'dim', fn:'D', name:'Sensível',
    feel:'Tensão máxima e instabilidade. Quase ninguém descansa aqui.',
    behavior:'Funciona como um V sem a fundamental: resolve no I quase obrigatoriamente.',
    relation:'Meio tom abaixo da tônica — é essa nota, a sensível, que cria a força de atração do V.' },
];
export const degreeInfo = n => DEGREES[n - 1];

export const FUNCTIONS = {
  T: { name:'Tônica',       desc:'Repouso e estabilidade. Graus I, iii e vi — a música pode respirar aqui.' },
  S: { name:'Subdominante', desc:'Afastamento e preparação. Graus ii e IV — sai de casa, mas sem urgência.' },
  D: { name:'Dominante',    desc:'Tensão que pede resolução. Graus V e vii° — o ouvido espera a volta pra casa.' },
};

const QUALITY_INTERVALS = {
  maj: [0, 4, 7], min: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8],
  maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], dom7: [0, 4, 7, 10], m7b5: [0, 3, 6, 10],
};

// Nota fundamental (MIDI) do grau numa tonalidade
export function degreeRoot(key, degree) {
  return key.tonic + SCALE[degree - 1];
}

// Qualidade diatônica, com opção de sétima diatônica (Imaj7, ii7, iii7, IVmaj7, V7, vi7, viiø7)
export function degreeQuality(degree, seventh = false) {
  if (!seventh) return degreeInfo(degree).quality;
  return { 1:'maj7', 2:'m7', 3:'m7', 4:'maj7', 5:'dom7', 6:'m7', 7:'m7b5' }[degree];
}

/**
 * Monta o acorde de um grau.
 * opts: { seventh, inversion (0,1,2), open (voicing aberto), bassOctave }
 * Retorna { degree, roman, root, bass, notes:[midi...], quality, fn }
 */
export function chordFor(key, degree, opts = {}) {
  const root = degreeRoot(key, degree);
  const quality = opts.quality || degreeQuality(degree, !!opts.seventh);
  let notes = QUALITY_INTERVALS[quality].map(i => root + i);
  const inv = opts.inversion || 0;
  for (let i = 0; i < inv; i++) notes.push(notes.shift() + 12);
  if (opts.open && notes.length >= 3) {
    // abre a voicing: segunda nota sobe uma oitava
    notes = [notes[0], notes[2], notes[1] + 12, ...notes.slice(3).map(n => n + 12)]
      .sort((a, b) => a - b);
  }
  const bass = root - 12; // fundamental uma oitava abaixo
  return { degree, roman: degreeInfo(degree).roman, root, bass, notes, quality, fn: degreeInfo(degree).fn };
}

// Acorde avulso fora do campo (maior/menor/dim/aum/sétimas) a partir de uma fundamental MIDI
export function rawChord(root, quality = 'maj', opts = {}) {
  let notes = QUALITY_INTERVALS[quality].map(i => root + i);
  const inv = opts.inversion || 0;
  for (let i = 0; i < inv; i++) notes.push(notes.shift() + 12);
  return { root, bass: root - 12, notes, quality };
}

export const midiName = m => NOTE_NAMES[((m % 12) + 12) % 12];
export const midiShort = m => NOTE_SHORT[((m % 12) + 12) % 12];
export const midiFreq = m => 440 * Math.pow(2, (m - 69) / 12);

// Nome do acorde na tonalidade, ex.: em Sol maior, grau 5 = "D"
export function chordName(key, degree, seventh = false) {
  const root = degreeRoot(key, degree);
  const q = degreeQuality(degree, seventh);
  const suffix = { maj:'', min:'m', dim:'°', maj7:'maj7', m7:'m7', dom7:'7', m7b5:'ø7' }[q] || '';
  return midiShort(root) + suffix;
}

// Progressões nomeadas (graus). ctx: onde aparece / o que sentir
export const PROGRESSIONS = [
  { id:'plagal',   name:'I – IV – V – I',        degrees:[1,4,5,1],   style:'base',
    ctx:'A espinha dorsal da música ocidental: casa, abertura, tensão, casa.' },
  { id:'pop',      name:'I – V – vi – IV',       degrees:[1,5,6,4],   style:'pop',
    ctx:'O ciclo de quatro acordes de metade do pop e de muito louvor contemporâneo.' },
  { id:'251',      name:'ii – V – I',            degrees:[2,5,1],     style:'jazz',
    ctx:'A cadência do jazz e da bossa: preparação, tensão, resolução. Sente o ii empurrando pro V.' },
  { id:'louvor1',  name:'vi – IV – I – V',       degrees:[6,4,1,5],   style:'louvor',
    ctx:'O ciclo congregacional mais usado: começa emotivo no vi e gira sem parar.' },
  { id:'turn',     name:'I – vi – ii – V',       degrees:[1,6,2,5],   style:'base',
    ctx:'O turnaround clássico dos anos 50 e dos hinos: volta sempre pro começo.' },
  { id:'louvor2',  name:'I – IV – vi – V',       degrees:[1,4,6,5],   style:'louvor',
    ctx:'Variação de louvor: o vi no terceiro compasso segura a emoção antes do V relançar.' },
  { id:'decep',    name:'I – IV – V – vi',       degrees:[1,4,5,6],   style:'base',
    ctx:'Resolução enganosa: o V promete o I, mas entrega o vi. O ouvido sente o "quase".' },
  { id:'andaluz',  name:'vi – V – IV – III*',    degrees:[6,5,4,3],   style:'pop',
    ctx:'Descida de baixo passo a passo (aqui simplificada no campo maior). O baixo manda no sentimento.' },
  { id:'hino',     name:'I – V – I – IV – I – V – I', degrees:[1,5,1,4,1,5,1], style:'louvor',
    ctx:'Estrutura de hino tradicional: idas e voltas curtas entre casa e tensão.' },
  { id:'ponte',    name:'IV – V – iii – vi',     degrees:[4,5,3,6],   style:'louvor',
    ctx:'Ponte comum de louvor: sobe a energia e cai no vi pra recomeçar o ciclo.' },
];

// Cadências para exercício
export const CADENCES = [
  { id:'perfeita', name:'Perfeita (V–I)',      degrees:[5,1], feel:'Conclusão forte: tensão resolvendo em casa.' },
  { id:'plagal',   name:'Plagal (IV–I)',       degrees:[4,1], feel:'O "amém": volta suave, sem tensão forte antes.' },
  { id:'enganosa', name:'Enganosa (V–vi)',     degrees:[5,6], feel:'Promete casa, entrega emoção. A música continua.' },
  { id:'meia',     name:'Meia cadência (…–V)', degrees:[1,5], feel:'Frase suspensa: termina na tensão, pedindo continuação.' },
];

// Intervalos (semitons) p/ ouvido relativo, com referência de sensação
export const INTERVALS = [
  { semis:1,  name:'2ª menor', feel:'Atrito máximo — a sensível puxando pra tônica.' },
  { semis:2,  name:'2ª maior', feel:'Passo vizinho, movimento de escala.' },
  { semis:3,  name:'3ª menor', feel:'Cor menor: é o que faz um acorde soar triste/emotivo.' },
  { semis:4,  name:'3ª maior', feel:'Cor maior: brilho e definição do acorde maior.' },
  { semis:5,  name:'4ª justa', feel:'A distância da tônica pro IV. Abertura.' },
  { semis:6,  name:'Trítono',  feel:'O intervalo da tensão do V7. Instável, pede resolução.' },
  { semis:7,  name:'5ª justa', feel:'A distância da tônica pro V. Força e estabilidade.' },
  { semis:8,  name:'6ª menor', feel:'Salto emotivo, muito usado em melodia de louvor.' },
  { semis:9,  name:'6ª maior', feel:'A distância da tônica pro vi. Doçura.' },
  { semis:11, name:'7ª maior', feel:'Quase a oitava: brilho tenso do Imaj7.' },
  { semis:12, name:'Oitava',   feel:'A mesma nota, outro andar. Repouso absoluto.' },
];

// O que provavelmente vem depois (antecipação) — respostas aceitas com justificativa
export const ANTICIPATION = {
  1: [ { d:4, why:'I–IV é o afastamento mais natural: abre sem tensionar.' },
       { d:5, why:'I–V cria a pergunta que pede resposta.' },
       { d:6, why:'I–vi mantém o repouso com cor emotiva.' } ],
  2: [ { d:5, why:'ii prepara o V: é a função dele no campo.' },
       { d:1, why:'ii–I acontece, mas soa como volta antecipada, menos conclusiva.' } ],
  3: [ { d:6, why:'iii–vi é a descida suave clássica.' },
       { d:4, why:'iii–IV sobe por grau conjunto, muito usado em ponte.' } ],
  4: [ { d:5, why:'IV–V aumenta a energia em direção à tensão.' },
       { d:1, why:'IV–I é a cadência plagal, o "amém".' },
       { d:2, why:'IV–ii troca dentro da mesma função subdominante.' } ],
  5: [ { d:1, why:'V–I é a resolução que o ouvido mais espera.' },
       { d:6, why:'V–vi é a resolução enganosa: troca casa por emoção.' } ],
  6: [ { d:4, why:'vi–IV abre o ciclo mais usado do louvor e do pop.' },
       { d:2, why:'vi–ii prepara a volta via ii–V–I.' },
       { d:5, why:'vi–V relança a tensão direto.' } ],
  7: [ { d:1, why:'vii° resolve no I quase obrigatoriamente.' } ],
};

// Pares confundíveis (p/ treino adaptativo)
export const CONFUSABLE = [[4,5],[1,6],[1,3],[2,4],[5,7],[3,6],[2,5]];

export const rand = arr => arr[Math.floor(Math.random() * arr.length)];
export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// ---------- CAMPO MENOR (natural + V maior do harmônico) ----------
export const MINOR_KEYS = [
  { id:'Am', name:'Lá menor', tonic:57 }, { id:'Em', name:'Mi menor', tonic:52 },
  { id:'Bm', name:'Si menor', tonic:59 }, { id:'F#m', name:'Fá# menor', tonic:54 },
  { id:'Dm', name:'Ré menor', tonic:50 }, { id:'Gm', name:'Sol menor', tonic:55 },
  { id:'Cm', name:'Dó menor', tonic:60 }, { id:'Fm', name:'Fá menor', tonic:53 },
];
export const MINOR_DEGREES = [
  { n:1, roman:'i',   root:0,  quality:'min', name:'Tônica menor', feel:'Casa com coração apertado: repouso melancólico.' },
  { n:2, roman:'ii°', root:2,  quality:'dim', name:'Supertônica diminuta', feel:'Instável, prepara o V com urgência.' },
  { n:3, roman:'III', root:3,  quality:'maj', name:'Relativa maior', feel:'A luz dentro do menor: respiro e esperança.' },
  { n:4, roman:'iv',  root:5,  quality:'min', name:'Subdominante menor', feel:'Afastamento escuro, clima de lamento.' },
  { n:5, roman:'V',   root:7,  quality:'maj', name:'Dominante (harmônico)', feel:'Tensão máxima: a sensível puxa pro i sem piedade.' },
  { n:6, roman:'VI',  root:8,  quality:'maj', name:'Submediante maior', feel:'Elevação emotiva, o acorde do refrão de sofrência.' },
  { n:7, roman:'VII', root:10, quality:'maj', name:'Subtônica', feel:'Volta suave pra casa, sem a urgência do V.' },
];
const QUALITY_IV = { maj:[0,4,7], min:[0,3,7], dim:[0,3,6] };
export function minorChord(key, degree, seventh = false) {
  const info = MINOR_DEGREES[degree - 1];
  const root = key.tonic + info.root;
  const iv = [...QUALITY_IV[info.quality]];
  if (seventh) iv.push(info.quality === 'maj' && degree === 5 ? 10 : info.quality === 'dim' ? 9 : 10);
  return { notes: iv.map(i => root + i), bass: root - 12, degree, root };
}
export const MINOR_PROGRESSIONS = [
  { name:'i – VI – III – VII', degrees:[1,6,3,7], ctx:'O ciclo da sofrência e do pop menor: gira sem nunca pousar de vez.' },
  { name:'i – iv – V – i', degrees:[1,4,5,1], ctx:'Hino menor clássico: lamento, tensão, casa.' },
  { name:'i – VII – VI – V', degrees:[1,7,6,5], ctx:'Descida andaluza: o baixo desce degrau a degrau até o V.' },
  { name:'ii° – V – i', degrees:[2,5,1], ctx:'Cadência menor de conservatório e bossa.' },
  { name:'i – VI – iv – V', degrees:[1,6,4,5], ctx:'Balada menor: eleva no VI, escurece no iv, resolve.' },
  { name:'i – III – VII – VI', degrees:[1,3,7,6], ctx:'Respiro na relativa maior antes de voltar pro escuro.' },
];

// ---------- CONDUÇÃO DE VOZES (voice leading) ----------
// Reposiciona as vozes superiores por oitavas (classes de altura preservadas,
// nº de vozes preservado) minimizando o movimento total da sequência inteira
// (programação dinâmica/Viterbi sobre os voicings candidatos de cada acorde).
// Notas comuns ficam paradas naturalmente (custo 0). Baixo sempre na
// fundamental, oitava escolhida p/ movimento curto (grau/quinta) em registro grave.
export const VOICE_LEAD_DEFAULTS = {
  low: 55,        // Sol3: piso das vozes superiores
  high: 79,       // Sol5: teto das vozes superiores
  bassLow: 36,    // Dó2
  bassHigh: 55,   // Sol3
  center: 65,     // centro de registro preferido das vozes superiores
};

const pcOf = m => ((m % 12) + 12) % 12;
const notesOf = x => (Array.isArray(x) ? x : x.notes);

/**
 * Custo de movimento entre dois conjuntos de notas (semitons somados,
 * pareamento ótimo sem cruzamento; voz sem par custa 6).
 * Aceita arrays de MIDI ou objetos-acorde. 0 = vozes paradas.
 */
export function voiceMovementCost(a, b) {
  const A = [...notesOf(a)].sort((x, y) => x - y);
  const B = [...notesOf(b)].sort((x, y) => x - y);
  const UNMATCHED = 6;
  // DP sobre as listas ordenadas (pareamento sem cruzamento é ótimo na reta)
  let prev = Array.from({ length: B.length + 1 }, (_, j) => j * UNMATCHED);
  for (let i = 1; i <= A.length; i++) {
    const cur = [i * UNMATCHED];
    for (let j = 1; j <= B.length; j++) {
      cur[j] = Math.min(
        prev[j - 1] + Math.abs(A[i - 1] - B[j - 1]), // pareia A[i-1]–B[j-1]
        prev[j] + UNMATCHED,                          // A[i-1] sem par
        cur[j - 1] + UNMATCHED,                       // B[j-1] sem par
      );
    }
    prev = cur;
  }
  return prev[B.length];
}

/** Movimento total de uma sequência (vozes superiores + baixo, se houver). */
export function sequenceMovementCost(chords, { includeBass = true } = {}) {
  let total = 0;
  for (let i = 1; i < chords.length; i++) {
    total += voiceMovementCost(chords[i - 1].notes, chords[i].notes);
    if (includeBass && chords[i - 1].bass != null && chords[i].bass != null) {
      total += Math.abs(chords[i].bass - chords[i - 1].bass);
    }
  }
  return total;
}

// Todos os voicings (ordenados, sem duplicar) das classes de altura do acorde
// dentro de [low, high], cada um com seu custo intrínseco de registro/forma.
function voicingCandidates(chord, o) {
  const perNote = chord.notes.map(n => {
    const opts = [];
    for (let m = n; m <= o.high; m += 12) if (m >= o.low) opts.push(m);
    for (let m = n - 12; m >= o.low; m -= 12) if (m <= o.high) opts.push(m);
    return opts.length ? opts : [Math.min(o.high, Math.max(o.low, n))];
  });
  const seen = new Map();
  const combo = new Array(perNote.length);
  const walk = i => {
    if (i === perNote.length) {
      const notes = [...combo].sort((x, y) => x - y);
      const key = notes.join(',');
      if (seen.has(key)) return;
      const mean = notes.reduce((s, n) => s + n, 0) / notes.length;
      let cost = Math.abs(mean - o.center) * 0.6;
      for (let k = 1; k < notes.length; k++) {
        const gap = notes[k] - notes[k - 1];
        if (gap === 0) cost += 3;                    // uníssono: voz desperdiçada
        else if (gap > 12) cost += (gap - 12) * 0.8; // buraco no meio do acorde
        else if (gap < 2 && notes[k - 1] < 60) cost += 1.5; // 2ª menor grave = lama
      }
      seen.set(key, { notes, cost });
      return;
    }
    for (const m of perNote[i]) { combo[i] = m; walk(i + 1); }
  };
  walk(0);
  // ordem determinística p/ desempate estável
  return [...seen.values()].sort((a, b) =>
    a.cost - b.cost || a.notes.join(',').localeCompare(b.notes.join(',')));
}

function chooseBass(rootPc, prevBass, originalBass, lowestUpper, o) {
  let best = null, bestCost = Infinity;
  for (let m = o.bassLow; m <= o.bassHigh; m++) {
    if (pcOf(m) !== rootPc) continue;
    let cost;
    if (prevBass == null) {
      // primeiro acorde: perto do baixo original, com leve preferência pelo miolo grave
      cost = Math.abs(m - (originalBass ?? 46)) + Math.abs(m - 46) * 0.3;
    } else {
      // movimento curto manda (grau conjunto/quinta vencem salto); miolo desempata
      cost = Math.abs(m - prevBass) + Math.abs(m - 46) * 0.35;
    }
    if (lowestUpper != null && m > lowestUpper - 4) cost += (m - (lowestUpper - 4)) * 2;
    if (lowestUpper != null && m >= lowestUpper) cost += 100; // baixo nunca invade as vozes
    if (cost < bestCost - 1e-9) { bestCost = cost; best = m; }
  }
  return best;
}

/**
 * Conduz uma sequência de acordes ({ notes, root?, bass?, ... }) com vozes suaves.
 * - Preserva todos os campos do acorde (degree/roman/quality/fn/root...) e as
 *   classes de altura/nº de vozes; só muda oitavas de notes e a oitava do bass.
 * - root ausente é inferido como bass + 12 (convenção chordFor/rawChord) ou,
 *   sem bass, a nota mais grave; o baixo sai sempre na fundamental.
 * - Acordes de 0–1 nota (melodia nota a nota) passam intactos e não ancoram
 *   a condução do acorde seguinte.
 * - Não muta a entrada. Determinístico.
 * opts: { low, high, bassLow, bassHigh, center } (ver VOICE_LEAD_DEFAULTS).
 */
export function voiceLeadSequence(chords, opts = {}) {
  const o = { ...VOICE_LEAD_DEFAULTS, ...opts };
  const leadable = chords.map(c => c && Array.isArray(c.notes) && c.notes.length >= 2);
  const candLists = chords.map((c, i) => (leadable[i] ? voicingCandidates(c, o) : null));

  // Viterbi: custo = forma/registro de cada voicing + movimento entre vizinhos.
  // Âncora inicial leve na posição original p/ não trocar de registro à toa.
  const dp = [], back = [];
  chords.forEach((c, i) => {
    if (!leadable[i]) { dp.push(null); back.push(null); return; }
    const prevIdx = (() => { for (let j = i - 1; j >= 0; j--) if (leadable[j]) return j; return -1; })();
    dp.push(candLists[i].map(cand => {
      if (prevIdx === -1) return cand.cost + voiceMovementCost(c.notes, cand.notes) * 0.25;
      return Infinity;
    }));
    back.push(candLists[i].map(() => -1));
    if (prevIdx !== -1) {
      candLists[i].forEach((cand, ci) => {
        candLists[prevIdx].forEach((prevCand, pi) => {
          const total = dp[prevIdx][pi] + cand.cost +
            voiceMovementCost(prevCand.notes, cand.notes);
          if (total < dp[i][ci] - 1e-9) { dp[i][ci] = total; back[i][ci] = pi; }
        });
      });
    }
  });
  const chosen = new Array(chords.length).fill(null);
  let lastIdx = -1;
  for (let j = chords.length - 1; j >= 0; j--) if (leadable[j]) { lastIdx = j; break; }
  if (lastIdx !== -1) {
    let ci = 0;
    dp[lastIdx].forEach((v, k) => { if (v < dp[lastIdx][ci] - 1e-9) ci = k; });
    for (let i = lastIdx; i >= 0;) {
      if (!leadable[i]) { i--; continue; }
      chosen[i] = candLists[i][ci].notes;
      ci = back[i][ci];
      i--;
      while (i >= 0 && !leadable[i]) i--;
      if (ci === -1) break;
    }
  }

  let prevBass = null;
  return chords.map((c, i) => {
    if (!leadable[i]) return { ...c, notes: [...(c?.notes ?? [])] };
    const root = c.root ?? (c.bass != null ? c.bass + 12 : Math.min(...c.notes));
    const notes = chosen[i];
    const bass = chooseBass(pcOf(root), prevBass, c.bass, notes[0], o);
    prevBass = bass;
    return { ...c, root, bass, notes: [...notes] };
  });
}

/**
 * Progressão de graus já conduzida: progressionChords(key, [1,5,6,4], { seventh })
 * opts: { seventh, quality, open } p/ chordFor + opções de voiceLeadSequence.
 */
export function progressionChords(key, degrees, opts = {}) {
  const { seventh, quality, open, ...leadOpts } = opts;
  const chords = degrees.map(d => chordFor(key, d, { seventh, quality, open }));
  return voiceLeadSequence(chords, leadOpts);
}
