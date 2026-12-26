// HARMONIC — ENSAIO: biblioteca de progressões, roteiro de preparação
// pra ensaio/culto e transposição (incl. subida de meio tom).
// Módulo PURO: sem DOM/localStorage. Nomes de acordes com grafia diatônica
// correta (Eb, não D#) via tabelas por tonalidade.
// Bundle Android: namespace EN (import * as EN from './ensaio.js').
import { KEYS, MINOR_KEYS, MINOR_DEGREES, NOTE_SHORT, degreeInfo } from './theory.js';

// ---------- biblioteca de progressões (24) ----------
// { id, nome, graus, menor?, estilo, ctx, dificuldade 1..3, comoOuvir }
export const PROGRESSOES_BIBLIOTECA = [
  // assembleiano / louvor (6)
  { id: 'harpa-base', nome: 'I–IV–V–I · base da Harpa', graus: [1, 4, 5, 1], estilo: 'assembleiano', dificuldade: 1,
    ctx: 'Hino da Harpa Cristã: casa, elevação, tensão, casa. Sustenta o culto inteiro.',
    comoOuvir: 'Segue o baixo do órgão: tônica, sobe pra subdominante, tensão e pouso. Canta a fundamental de cada troca.' },
  { id: 'amem', nome: 'IV–I · o amém', graus: [4, 1], estilo: 'assembleiano', dificuldade: 1,
    ctx: 'Cadência plagal do fim do hino, com a congregação respirando junto.',
    comoOuvir: 'Chegada suave, sem tensão antes: "está consumado", não "ufa, cheguei".' },
  { id: 'corinho', nome: 'vi–IV–I–V · ciclo do corinho', graus: [6, 4, 1, 5], estilo: 'assembleiano', dificuldade: 2,
    ctx: 'Louvor congregacional que gira sem pousar de vez; refrão final costuma subir meio tom.',
    comoOuvir: 'Acha a porta emotiva (vi) e gira junto: depois do V, volta pro vi no tempo 1.' },
  { id: 'hino-emotivo', nome: 'I–vi–IV–V · hino emotivo', graus: [1, 6, 4, 5], estilo: 'assembleiano', dificuldade: 2,
    ctx: 'Apelo e consagração: sai da casa pro vi emotivo e prepara a volta.',
    comoOuvir: 'O segundo acorde escurece sem sair do repouso — é o vi. IV abre, V pede casa.' },
  { id: 'ponte-louvor', nome: 'IV–V–iii–vi · ponte de louvor', graus: [4, 5, 3, 6], estilo: 'assembleiano', dificuldade: 3,
    ctx: 'Ponte que sobe a energia e cai no vi pra recomeçar o ciclo.',
    comoOuvir: 'IV–V sobe; em vez de pousar no I, cai sombreado no iii e desce pro vi. Sente o "quase".' },
  { id: 'final-frase', nome: 'ii–V–I · final de frase do organista', graus: [2, 5, 1], estilo: 'assembleiano', dificuldade: 2,
    ctx: 'Final de frase bem resolvido, jeito de organista raiz fechando a estrofe.',
    comoOuvir: 'Baixo descendo em quintas: preparação menor, tensão maior, casa. Antecipa o pouso.' },
  // pop (4)
  { id: 'pop-quatro', nome: 'I–V–vi–IV · os quatro acordes do pop', graus: [1, 5, 6, 4], estilo: 'pop', dificuldade: 2,
    ctx: 'Metade do pop e muito louvor contemporâneo giram nessa roda.',
    comoOuvir: 'Casa firme, tensão, queda emotiva no vi, abertura no IV — e gira de novo.' },
  { id: 'turnaround', nome: 'I–vi–ii–V · turnaround', graus: [1, 6, 2, 5], estilo: 'pop', dificuldade: 2,
    ctx: 'Anos 50, doo-wop e hino: volta sempre pro começo sem fechar.',
    comoOuvir: 'Depois do vi, o ii menor anda e o V relança. O ciclo nunca descansa de vez.' },
  { id: 'enganosa-pop', nome: 'I–IV–V–vi · resolução enganosa', graus: [1, 4, 5, 6], estilo: 'pop', dificuldade: 2,
    ctx: 'O V promete casa e entrega emoção; a música ganha fôlego.',
    comoOuvir: 'Prepara o pouso no I e ouve o desvio pro vi menor. O "quase" é o efeito.' },
  { id: 'subida-graus', nome: 'I–iii–IV–V · subida por graus', graus: [1, 3, 4, 5], estilo: 'pop', dificuldade: 3,
    ctx: 'Verso que sobe degrau a degrau até a tensão do refrão.',
    comoOuvir: 'Baixo subindo por grau conjunto; o iii é degrau sombreado, não destino.' },
  // sertanejo (4)
  { id: 'modao', nome: 'I–IV–I–V · modão de viola', graus: [1, 4, 1, 5], estilo: 'sertanejo', dificuldade: 1,
    ctx: 'Pergunta e resposta da moda de viola e do sertanejo raiz.',
    comoOuvir: 'Idas e voltas curtas: casa, abertura, casa, pergunta no V.' },
  { id: 'sofrencia-maior', nome: 'I–vi–IV–V · sofrência maior', graus: [1, 6, 4, 5], estilo: 'sertanejo', dificuldade: 2,
    ctx: 'Balada sertaneja: o vi segura a dor antes do refrão abrir.',
    comoOuvir: 'O segundo acorde aperta o coração (vi menor); IV abre o peito, V chama o refrão.' },
  { id: 'universitario', nome: 'I–V–vi–IV · universitário', graus: [1, 5, 6, 4], estilo: 'sertanejo', dificuldade: 2,
    ctx: 'Sertanejo universitário em andamento vivo, roda que não para.',
    comoOuvir: 'Mesma roda do pop, mais rápida: troca no tempo 1 e antecipa o vi.' },
  { id: 'descida-sertaneja', nome: 'vi–V–IV–I · descida do refrão', graus: [6, 5, 4, 1], estilo: 'sertanejo', dificuldade: 2,
    ctx: 'Baixo descendo degrau a degrau até pousar em casa.',
    comoOuvir: 'Segue o baixo descendo: vi, V, IV e o pouso. Quem manda é a linha grave.' },
  // forró (3)
  { id: 'baiao', nome: 'I–V–I–V · vai-e-vem do baião', graus: [1, 5, 1, 5], estilo: 'forró', dificuldade: 1,
    ctx: 'Baião e xote rápido: casa e tensão se alternando no passo.',
    comoOuvir: 'Dois acordes só: repouso e pergunta. Marca o pé e troca junto com o zabumba.' },
  { id: 'xote', nome: 'I–IV–V–I · volta do xote', graus: [1, 4, 5, 1], estilo: 'forró', dificuldade: 1,
    ctx: 'Xote em Ré, Sol, Lá ou Mi — tonalidades da sanfona e do violão.',
    comoOuvir: 'A mesma base da Harpa, dançante: troca rápida, baixo anunciando cada grau.' },
  { id: 'forro-romantico', nome: 'I–vi–IV–V · forró romântico', graus: [1, 6, 4, 5], estilo: 'forró', dificuldade: 2,
    ctx: 'Forró romântico e piseiro melódico: emoção sem sair da roda.',
    comoOuvir: 'O vi emotivo no segundo compasso denuncia a roda; antecipa IV e V.' },
  // bossa / jazz (4)
  { id: 'bossa-251', nome: 'ii–V–I · cadência da bossa', graus: [2, 5, 1], estilo: 'bossa', dificuldade: 2,
    ctx: 'Com sétimas (ii7–V7–Imaj7) é a assinatura da bossa nova.',
    comoOuvir: 'Baixo em quintas e cor de sétima: preparação macia, tensão rica, pouso brilhante.' },
  { id: 'bossa-giro', nome: 'I–vi–ii–V · giro da bossa', graus: [1, 6, 2, 5], estilo: 'bossa', dificuldade: 3,
    ctx: 'Turnaround com sétimas que relança a frase sem fechar.',
    comoOuvir: 'Quatro acordes com sétima girando; o V7 final pede a volta pro I.' },
  { id: 'jazz-ciclo', nome: 'iii–vi–ii–V · ciclo de quintas', graus: [3, 6, 2, 5], estilo: 'bossa', dificuldade: 3,
    ctx: 'Cadeia de dominantes do jazz: cada acorde empurra pro próximo.',
    comoOuvir: 'Baixo caindo em quintas sem parar; sente a gravidade puxando a frase.' },
  { id: 'bossa-ponte', nome: 'IV–iii–vi–ii–V–I · frase completa', graus: [4, 3, 6, 2, 5, 1], estilo: 'bossa', dificuldade: 3,
    ctx: 'Frase longa de MPB: desce sombreada e resolve pelo ii–V–I.',
    comoOuvir: 'Marca os territórios: abertura, sombra, emoção — e a cadência final conhecida.' },
  // menor (3)
  { id: 'ciclo-sofrencia', nome: 'i–VI–III–VII · ciclo da sofrência', graus: [1, 6, 3, 7], menor: true, estilo: 'menor', dificuldade: 2,
    ctx: 'Pop menor e sofrência: gira sem pousar de vez, respiro no III.',
    comoOuvir: 'Casa apertada, elevação no VI, luz no III, volta suave no VII.' },
  { id: 'hino-menor', nome: 'i–iv–V–i · hino menor', graus: [1, 4, 5, 1], menor: true, estilo: 'menor', dificuldade: 2,
    ctx: 'Hino menor solene: lamento, V maior do harmônico, casa.',
    comoOuvir: 'O V maior apertando antes do pouso menor denuncia o menor harmônico.' },
  { id: 'andaluza', nome: 'i–VII–VI–V · descida andaluza', graus: [1, 7, 6, 5], menor: true, estilo: 'menor', dificuldade: 3,
    ctx: 'Baixo desce degrau a degrau até o V: drama por construção.',
    comoOuvir: 'Segue o baixo descendo sem respirar; o V final é o destino da queda.' },
];

export const progressoesPorEstilo = estilo =>
  PROGRESSOES_BIBLIOTECA.filter(p => p.estilo === estilo);
export const progressaoById = id =>
  PROGRESSOES_BIBLIOTECA.find(p => p.id === id) || null;

// ---------- nomes de acordes (grafia diatônica) ----------
// Campo maior por tonalidade: [I, ii, iii, IV, V, vi, vii°]
const CAMPO_MAIOR = {
  C: ['C', 'Dm', 'Em', 'F', 'G', 'Am', 'B°'],
  G: ['G', 'Am', 'Bm', 'C', 'D', 'Em', 'F#°'],
  D: ['D', 'Em', 'F#m', 'G', 'A', 'Bm', 'C#°'],
  A: ['A', 'Bm', 'C#m', 'D', 'E', 'F#m', 'G#°'],
  E: ['E', 'F#m', 'G#m', 'A', 'B', 'C#m', 'D#°'],
  B: ['B', 'C#m', 'D#m', 'E', 'F#', 'G#m', 'A#°'],
  'F#': ['F#', 'G#m', 'A#m', 'B', 'C#', 'D#m', 'E#°'],
  F: ['F', 'Gm', 'Am', 'Bb', 'C', 'Dm', 'E°'],
  Bb: ['Bb', 'Cm', 'Dm', 'Eb', 'F', 'Gm', 'A°'],
  Eb: ['Eb', 'Fm', 'Gm', 'Ab', 'Bb', 'Cm', 'D°'],
  Ab: ['Ab', 'Bbm', 'Cm', 'Db', 'Eb', 'Fm', 'G°'],
  Db: ['Db', 'Ebm', 'Fm', 'Gb', 'Ab', 'Bbm', 'C°'],
};
// Campo menor (natural + V maior harmônico): [i, ii°, III, iv, V, VI, VII]
const CAMPO_MENOR = {
  Am: ['Am', 'B°', 'C', 'Dm', 'E', 'F', 'G'],
  Em: ['Em', 'F#°', 'G', 'Am', 'B', 'C', 'D'],
  Bm: ['Bm', 'C#°', 'D', 'Em', 'F#', 'G', 'A'],
  'F#m': ['F#m', 'G#°', 'A', 'Bm', 'C#', 'D', 'E'],
  Dm: ['Dm', 'E°', 'F', 'Gm', 'A', 'Bb', 'C'],
  Gm: ['Gm', 'A°', 'Bb', 'Cm', 'D', 'Eb', 'F'],
  Cm: ['Cm', 'D°', 'Eb', 'Fm', 'G', 'Ab', 'Bb'],
  Fm: ['Fm', 'G°', 'Ab', 'Bbm', 'C', 'Db', 'Eb'],
  // destinos comuns da subida de meio tom a partir dos menores acima
  Bbm: ['Bbm', 'C°', 'Db', 'Ebm', 'F', 'Gb', 'Ab'],
  'C#m': ['C#m', 'D#°', 'E', 'F#m', 'G#', 'A', 'B'],
  'G#m': ['G#m', 'A#°', 'B', 'C#m', 'D#', 'E', 'F#'],
  Ebm: ['Ebm', 'F°', 'Gb', 'Abm', 'Bb', 'Cb', 'Db'],
  Abm: ['Abm', 'Bb°', 'Cb', 'Dbm', 'Eb', 'Fb', 'Gb'],
};

const ehMenorId = keyId => typeof keyId === 'string' && /m$/.test(keyId) && !CAMPO_MAIOR[keyId];
const pcDe = tonic => ((tonic % 12) + 12) % 12;

function campoDe(keyId, menor) {
  if (menor || ehMenorId(keyId)) {
    if (CAMPO_MENOR[keyId]) return CAMPO_MENOR[keyId];
    const mk = MINOR_KEYS.find(k => k.id === keyId);
    const tonic = mk ? mk.tonic : null;
    if (tonic === null) return CAMPO_MENOR.Am;
    // genérico (grafia por sustenido): fundamental + qualidade do grau menor
    return MINOR_DEGREES.map(d => {
      const raiz = NOTE_SHORT[pcDe(tonic + d.root)];
      return raiz + (d.quality === 'min' ? 'm' : d.quality === 'dim' ? '°' : '');
    });
  }
  return CAMPO_MAIOR[keyId] || CAMPO_MAIOR.C;
}

function comSetima(nome, grau, menor) {
  const raiz = nome.replace(/(m|°)$/, '');
  if (nome.endsWith('°')) return raiz + 'ø7';
  if (nome.endsWith('m')) return nome + '7';
  // maior: V (e V do menor) vira dominante 7; I/IV/III/VI/VII viram maj7
  return raiz + (grau === 5 ? '7' : 'maj7');
}

/**
 * transporGraus(graus, keyId, opts?) -> [{ grau, roman, acorde, baixo }]
 * opts: { menor?: bool, setima?: bool }. keyId maior ('G', 'Eb'...) ou
 * menor ('Am', 'Dm'...). baixo = fundamental (nome sem qualidade).
 */
export function transporGraus(graus, keyId = 'C', opts = {}) {
  const menor = !!opts.menor || ehMenorId(keyId);
  const campo = campoDe(keyId, menor);
  return (graus || []).map(grau => {
    const base = campo[grau - 1] || '?';
    const acorde = opts.setima ? comSetima(base, grau, menor) : base;
    return {
      grau,
      roman: menor ? MINOR_DEGREES[grau - 1].roman : degreeInfo(grau).roman,
      acorde,
      baixo: base.replace(/(m|°)$/, ''),
    };
  });
}

export const acordesDe = (graus, keyId, opts) =>
  transporGraus(graus, keyId, opts).map(x => x.acorde);

/**
 * subidaMeioTom(keyId) -> { de, para, semitons:1, menor, grausIguais:true,
 *   acordesAntes, acordesDepois, baixo, oQueMuda:[...] }
 * de/para: { id, name } (name pt-BR quando a tonalidade é conhecida).
 * Os GRAUS não mudam — muda o endereço: cada acorde e cada baixo sobem
 * meio tom. Ex.: G -> Ab; Eb -> E; Am -> Bbm.
 */
export function subidaMeioTom(keyId = 'C') {
  const menor = ehMenorId(keyId);
  let de, para;
  if (menor) {
    const mk = MINOR_KEYS.find(k => k.id === keyId);
    const tonic = mk ? mk.tonic : 57;
    const novoPc = pcDe(tonic + 1);
    // prefere destino com grafia conhecida na tabela
    const destino = Object.keys(CAMPO_MENOR).find(id => {
      const k = MINOR_KEYS.find(x => x.id === id);
      const raizPc = { C: 0, 'C#': 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, Bb: 10, B: 11 }[id.replace(/m$/, '')];
      return (k ? pcDe(k.tonic) : raizPc) === novoPc;
    }) || NOTE_SHORT[novoPc] + 'm';
    de = { id: keyId, name: mk ? mk.name : keyId };
    const mkPara = MINOR_KEYS.find(k => k.id === destino);
    para = { id: destino, name: mkPara ? mkPara.name : destino.replace(/m$/, '') + ' menor' };
  } else {
    const atual = KEYS.find(k => k.id === keyId) || KEYS[0];
    const nova = KEYS.find(k => pcDe(k.tonic) === pcDe(atual.tonic + 1));
    de = { id: atual.id, name: atual.name };
    para = { id: nova.id, name: nova.name };
  }
  const todos = [1, 2, 3, 4, 5, 6, 7];
  const acordesAntes = acordesDe(todos, de.id, { menor });
  const acordesDepois = acordesDe(todos, para.id, { menor });
  return {
    de, para, semitons: 1, menor, grausIguais: true,
    acordesAntes, acordesDepois,
    baixo: `Cada baixo sobe meio tom junto: o baixo do I vai de ${acordesAntes[0].replace(/(m|°)$/, '')} pra ${acordesDepois[0].replace(/(m|°)$/, '')}, o do IV de ${acordesAntes[3].replace(/(m|°)$/, '')} pra ${acordesDepois[3].replace(/(m|°)$/, '')}, o do V de ${acordesAntes[4].replace(/(m|°)$/, '')} pra ${acordesDepois[4].replace(/(m|°)$/, '')}.`,
    oQueMuda: [
      `A casa muda de endereço: ${de.name} vira ${para.name} — meio tom acima, geralmente no refrão final.`,
      'Os graus NÃO mudam: quem era vi–IV–I–V continua vi–IV–I–V, só que na tonalidade nova.',
      'Cada acorde e cada baixo sobem meio tom; a mão transpõe inteira, sem repensar a progressão.',
      `A pista da subida: o último acorde antes dela costuma funcionar como V do tom novo (${acordesDepois[4]} apontando pra ${acordesDepois[0]}). Sente a tensão estranha e prepara a mão.`,
      'Não "corrige" de volta pro tom antigo: subida de meio tom é modulação de propósito, não desafinação.',
    ],
  };
}

// ---------- roteiro de ensaio / culto ----------
/**
 * roteiroEnsaio(keyId, opts?) -> etapas [{ titulo, desc, graus?, acordes?, bpm? }]
 * keyId maior (padrão assembleiano) ou menor ('Am'...). opts.bpm ajusta o
 * andamento base. Inclui antecipação da subida de meio tom e o passo a
 * passo pra tirar música de ouvido.
 */
export function roteiroEnsaio(keyId = 'G', opts = {}) {
  const menor = ehMenorId(keyId);
  const bpmBase = opts.bpm || (menor ? 72 : 80);
  const nomeTom = menor
    ? (MINOR_KEYS.find(k => k.id === keyId) || {}).name || keyId
    : (KEYS.find(k => k.id === keyId) || KEYS[0]).name;
  const etapa = (titulo, desc, graus, bpm, extra = {}) => ({
    titulo, desc,
    ...(graus ? { graus, acordes: acordesDe(graus, keyId, { menor }) } : {}),
    ...(bpm ? { bpm } : {}),
    ...extra,
  });
  const subida = subidaMeioTom(keyId);
  const ciclo = menor ? [1, 6, 3, 7] : [6, 4, 1, 5];

  const etapas = menor ? [
    etapa(`1 · Achar a casa menor (${nomeTom})`,
      'Toca i–iv–V–i devagar e canta a fundamental do i. É o endereço da noite: tudo se ouve em relação a ele.',
      [1, 4, 5, 1], bpmBase - 8),
    etapa('2 · Hino menor e o V maior',
      'Repete i–iv–V–i sentindo o V maior (harmônico) apertar antes do pouso. Se tensionou forte e pousou no escuro, é ele.',
      [1, 4, 5, 1], bpmBase),
    etapa('3 · Ciclo que gira',
      'i–VI–III–VII em roda, troca no tempo 1. Acha o respiro no III e volta suave pelo VII.',
      ciclo, bpmBase + 4),
    etapa('4 · Descida andaluza',
      'i–VII–VI–V seguindo o baixo descendo degrau a degrau. Baixo firme, sem enfeitar por cima da voz.',
      [1, 7, 6, 5], bpmBase),
  ] : [
    etapa(`1 · Achar a casa (${nomeTom})`,
      'Toca I–IV–V–I devagar, cantando a fundamental de cada acorde. É o endereço da noite: tudo se ouve em relação ao I.',
      [1, 4, 5, 1], bpmBase - 8),
    etapa('2 · Hino da Harpa: pergunta e resposta',
      'I–IV–I–V–I com tríade limpa e baixo na fundamental, jeito órgão segurando a congregação. Fecha com o amém IV–I.',
      [1, 4, 1, 5, 1, 4, 1], bpmBase - 4),
    etapa('3 · Corinho que gira',
      'vi–IV–I–V em roda, troca no tempo 1 de cada compasso. Primeira volta simples; na segunda, já sabendo o caminho, enfeita se couber.',
      ciclo, bpmBase + 8),
    etapa('4 · Ponte e final de frase',
      'Ponte IV–V–iii–vi quebrando a roda e devolvendo pro vi; depois ii–V–I fechando a frase com baixo em quintas.',
      [4, 5, 3, 6, 2, 5, 1], bpmBase),
  ];

  etapas.push(
    etapa('5 · Antecipar a subida de meio tom',
      `No refrão final a banda sobe meio tom: ${subida.de.name} vira ${subida.para.name}. Os graus continuam os mesmos (${menor ? 'i–VI–III–VII' : 'vi–IV–I–V'}), cada acorde e cada baixo sobem meio tom. ${subida.baixo} Treina o ciclo já no tom novo pra mão não travar na hora.`,
      ciclo, bpmBase + 8,
      { subida: { de: subida.de, para: subida.para, acordesDepois: acordesDe(ciclo, subida.para.id, { menor }) } }),
    etapa('6 · Tirar de ouvido — passo 1: achar a tônica',
      'Ouve o fim do refrão e canta a nota em que a melodia descansa. Na maioria das vezes ela é a tônica: esse acorde é o I (ou i, se menor). Começo não é endereço — quem manda é o pouso.'),
    etapa('7 · Tirar de ouvido — passo 2: baixo primeiro',
      'Canta a linha do baixo nos tempos fortes, sem tentar o acorde inteiro. O baixo marcando a fundamental anuncia o grau: anota a sequência de baixos antes de qualquer cifra.'),
    etapa('8 · Tirar de ouvido — passo 3: função de cada acorde',
      'Classifica cada acorde pelo sentimento: repousa (I, iii, vi), prepara (ii, IV) ou tensiona (V, vii°). Função primeiro corta as opções; grau depois.'),
    etapa('9 · Tirar de ouvido — passo 4: fechar os graus',
      'Com casa, baixo e função, fecha o grau de cada compasso e confere contra os ciclos conhecidos (vi–IV–I–V, I–IV–V–I, ii–V–I). Se a roda é conhecida, antecipa em vez de correr atrás.'),
    etapa('10 · Tirar de ouvido — passo 5: conferir e transpor',
      `Toca junto na primeira volta simples, abaixo da voz, trocando no tempo 1. Errou? Não para: volta pro ${menor ? 'i' : 'I ou vi'} no próximo tempo forte e reentra. Depois confere a mesma progressão meio tom acima (${subida.para.name}) — grau transpõe, nome de acorde não.`),
  );
  return etapas;
}
